// The tracer works on cell edges. Render a continuous span up to the next
// instrument, gap or change of colour, including half cells at the collector.
export function beamSpans(segments, positions, directed=false){
 const edges=new Map();
 for(const s of segments){
  let {x,y,nx,ny,color}=s;
  if(!directed&&(nx<x||(nx===x&&ny<y)))[x,y,nx,ny]=[nx,ny,x,y];
  // Four signed half-cell coordinates in [-.5,14.5] and one RGB mask.
  // Two opposite directed rays must still be distinct for the photon pass.
  const key=((((2*x+1)*32+2*y+1)*32+2*nx+1)*32+2*ny+1)*8+(directed?color:0);
  if(edges.has(key))edges.get(key).color|=color;
  else edges.set(key,{x,y,nx,ny,color});
 }
 const lines=new Map();
 for(const edge of edges.values()){
  const dx=Math.sign(edge.nx-edge.x),dy=Math.sign(edge.ny-edge.y);
  const direction=3*(dx+1)+(dy+1);
  const key=(direction*8+edge.color)*128+2*(edge.y*dx-edge.x*dy);
  if(!lines.has(key))lines.set(key,[]);
  lines.get(key).push(edge);
 }
 const spans=[];
 for(const line of lines.values()){
  const dx=Math.sign(line[0].nx-line[0].x),dy=Math.sign(line[0].ny-line[0].y);
  line.sort((a,b)=>(a.x-b.x)*dx+(a.y-b.y)*dy);
  let previous;
  for(const edge of line){
   if(previous&&previous.nx===edge.x&&previous.ny===edge.y&&!positions.has(edge.x+','+edge.y)){
    previous.nx=edge.nx;previous.ny=edge.ny;
   }else{
    previous=edge;spans.push(edge);
   }
  }
 }
 return spans;
}

const flatVertex=`
 attribute vec2 route;
 varying vec2 interval;
 attribute vec2 portDistance;
 varying vec2 focus;
 varying vec2 vUv;
 void main(){
  interval=route;
  focus=portDistance;
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const facingVertex=`
 attribute vec2 route;
 varying vec2 interval;
 attribute vec2 portDistance;
 varying vec2 focus;
 attribute vec4 beamAxis;
 varying vec2 vUv;
 void main(){
  interval=route;
  vUv=uv;
  vec4 eye=modelViewMatrix*vec4(position,1.);
  vec3 axis=normalize(mat3(modelViewMatrix)*beamAxis.xyz);
  focus=portDistance;
  vec3 across=cross(axis,normalize(eye.xyz));
  eye.xyz+=across/max(length(across),.0001)*(uv.y-.5)*beamAxis.w;
  gl_Position=projectionMatrix*eye;
 }`;

// Integrate the filament over the approximate pixel footprint. A thin,
// high-radiance centre and a broader coloured sheath survive minification.
const previewFade=`
 uniform float uVisibility;
 varying vec2 interval;
 float liveIntensity(){
  if(interval.y<.5)return uVisibility;
  int mask=int(interval.y+.5);
  return ((mask >> int(clamp(interval.x,0.,15.))) & 1)==0?uVisibility:.09;
 }
`;
const filament=`
 ${previewFade}
 uniform vec3 uColor;
 uniform float uHighlight;
 uniform float uCrowding;
 varying vec2 vUv;
 varying vec2 focus;
 void main(){
  float r=2.*vUv.y-1.;
  #ifdef ICE_WHITE
   // Leave room for a feathered penumbra without growing the white line.
   r*=.36/.246;
  #endif
  // The length of the gradient gives diagonal and axial beams the same
  // footprint. Preserve the spectrum on both shoulders of the hot core.
  vec2 gradient=vec2(dFdx(r),dFdy(r));
  float sigma=dot(gradient,gradient)/6.;
  float variance=.032+sigma;
  float hot=sqrt(.032/variance)*exp(-r*r/variance);
  float sheath=exp(-r*r/(.182+sigma));
  float opacity=(1.-smoothstep(.69,1.,abs(r)))*min(1.,2.05*sheath);
  vec3 radiance=uColor*1.05+(uColor*.95+vec3(.78))*hot*uHighlight;
  // The opaque filament covers the centre of its halo. Carry the glint
  // onto that centre, just outside the lens where it remains visible.
  vec2 port=focus-.042;
  float z=min(abs(port.x),abs(port.y));
  float glint=exp(-116.*z*z-2.7*r*r);
  radiance+=vec3(.88)*glint;
  opacity=max(opacity,glint);
  #ifdef ICE_WHITE
   // Premix a soft graphite underlay in this same ribbon. Measure both
   // edges in screen pixels and keep the contact spark above the shade.
   float aa=clamp(.52*length(gradient),.042,.32);
   float cover=1.-smoothstep(.41-aa,.54+aa,abs(r));
   float shadow=1.-smoothstep(.81-aa,1.12+aa,abs(r));
   vec3 frostInk=vec3(.008,.025,.056);
   float ink=shadow*(.79+.10*uCrowding);
   float centre=max(cover,glint);
   opacity=centre+ink*(1.-centre);
   radiance=(centre*radiance+ink*(1.-centre)*frostInk)/max(.0001,opacity);
  #else
  // A fine ink edge maintains separation from bright deck reflections.
  // Reserve the hot centre and both colour shoulders at laptop resolutions.
  float shoulder=smoothstep(.43,.88-.11*uCrowding,abs(r));
  float border=shoulder*uCrowding;
  radiance=mix(radiance,vec3(.006,.013,.028),.91*border);
  opacity=min(1.,opacity+.56*border*(1.-smoothstep(.76,1.,abs(r))));
  #endif
  gl_FragColor=vec4(radiance,opacity*liveIntensity());
 }`;
const scatter=`
 ${previewFade}
 uniform vec3 uColor;
 uniform float uStrength;
 varying vec2 vUv;
 varying vec2 focus;
 void main(){
  float r=2.*vUv.y-1.;
  float light=(.56*exp(-16.*r*r)+.44*exp(-3.9*r*r))*(1.-smoothstep(.73,1.,abs(r)));
  float z=min(abs(focus.x),abs(focus.y));
  #ifdef DECK_LIGHT
   // A narrow caustic fans out past the foot, still in the same pass
   // as the diffuse light on the plates. No light across a blocked port.
   float fan=exp(-6.*z*z-3.1*r*r)*(1.-smoothstep(.72,1.,abs(r)));
   float lip=exp(-55.*z*z-10.*r*r);
   gl_FragColor=vec4(uColor,uStrength*liveIntensity()*(light+.57*fan+.59*lip));
  #else
   // Only the contacting half-ray lights this face. The opposite side
   // of a filter therefore shows the transmitted colour independently.
   float halo=exp(-25.*z*z-4.9*r*r);
   float spot=exp(-125.*z*z-14.*r*r);
   vec3 energy=uColor*uStrength*(light+.77*halo)+vec3(.69)*spot;
   gl_FragColor=vec4(energy,liveIntensity());
  #endif
 }`;

export function beamMaterial(THREE,color,layer,surfaceGlow,exposure=1,crowding=0,snowLight=false,cache=null){
 const core=layer==='filament',floor=layer==='floor';
 const key=color+':'+layer+(snowLight?':snow':'');
 const cached=cache?.get(key);
 const spectrum=cached?.uniforms.uColor.value??new THREE.Color(color);
 // White carries substantially more luminance than a single primary.
 // Keep its halo from swallowing adjacent optics on a mixed-light bench.
 const luminance=.2126*spectrum.r+.7152*spectrum.g+.0722*spectrum.b;
 const scatterPower=(floor?surfaceGlow*1.16:.71)/(1.+.96*luminance);
 const spill=snowLight?(floor?.34:.53):1;
 const strength=scatterPower*spill*exposure*(1.-.49*crowding);
 if(cached){
  cached.uniforms.uStrength.value=strength;
  cached.uniforms.uHighlight.value=exposure;
  cached.uniforms.uCrowding.value=crowding;
  cached.uniforms.uVisibility.value=1;
  return cached;
 }
 const shader=new THREE.ShaderMaterial({
  defines:floor?{DECK_LIGHT:1}:core&&snowLight?{ICE_WHITE:1}:{},
  uniforms:{uColor:{value:spectrum},uStrength:{value:strength},
   uHighlight:{value:exposure},uVisibility:{value:1},uCrowding:{value:crowding}},
  vertexShader:floor?flatVertex:facingVertex,fragmentShader:core?filament:scatter,
  transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,forceSinglePass:true,
  blending:core?THREE.NormalBlending:THREE.AdditiveBlending
 });
 cache?.set(key,shader);
 return shader;
}
