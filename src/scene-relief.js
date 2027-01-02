import {DepthTexture,HalfFloatType,NearestFilter,ShaderMaterial,Vector4,WebGLRenderTarget} from 'three';
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';

// Use the same non-linear depth as the scene. The coefficients also work
// when the phone or the overhead view uses an off-centre projection.
const depthGLSL=`
 uniform sampler2D sceneDepth;
 uniform vec4 clipRange;
 float eyeDistance(vec2 uv){
  return clipRange.x / (clipRange.y - textureLod(sceneDepth,uv,0.).r * clipRange.z);
 }
`;

const gather=`
 ${depthGLSL}
 uniform sampler2D radiance;
 uniform vec4 frustum;
 varying vec2 vUv;
 vec3 positionAt(vec2 uv){
  return vec3(uv*frustum.xy+frustum.zw,-1.)*eyeDistance(uv);
 }
 // Recover a local tangent from the side that stays on the same surface.
 vec3 differential(vec3 p,vec2 stepUV){
  vec3 a=p-positionAt(vUv-stepUV), b=positionAt(vUv+stepUV)-p;
  return abs(a.z)<abs(b.z)?a:b;
 }
 void main(){
  vec3 p=positionAt(vUv);
  float z=-p.z;
  gl_FragColor=vec4(0.,0.,0.,z);
  if(z>min(106.,clipRange.y*.985))return;
  vec2 texel=1./vec2(textureSize(sceneDepth,0));
  vec3 n=normalize(cross(differential(p,vec2(texel.x,0.)),differential(p,vec2(0.,texel.y))));
  float pitch=texel.y*frustum.y*z;
  float bias=max(.012,.44*pitch);
  // Fixed interleaving avoids crawling noise when animation is paused.
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float phi=6.2831853*jitter;
  vec2 direction=vec2(cos(phi),sin(phi));
  vec3 shade=vec3(0.);
  for(int i=0;i<TAPS;i++){
   float t=(float(i)+.5+.45*jitter)/float(TAPS);
   float radius=max(1.7*pitch,.063+2.6*t*t);
   vec2 q=vUv+direction*(radius/z)/frustum.xy;
   direction=mat2(-.73737,.67549,-.67549,-.73737)*direction;
   vec3 delta=positionAt(q)-p;
   float d2=dot(delta,delta);
   float horizon=max(0.,(dot(n,delta)-bias)*inversesqrt(d2+.0001)-.047);
   float weight=horizon*max(0.,1.-d2*.104);
   // Limited colour bleed from illuminated neighbours into the recess.
   // Screen edges do not repeat or mirror silhouettes.
   vec2 edge=min(q,1.-q);
   weight*=smoothstep(0.,.008,min(edge.x,edge.y));
   // Keep the entire depth spiral and its normalisation. Only fetch HDR
   // radiance for neighbours that actually contribute to the integral.
   if(weight==0.)continue;
   vec3 lit=textureLod(radiance,q,0.).rgb;
   vec3 bounce=lit/(lit+.55);
   shade+=weight*(vec3(1.,.98,.93)-.77*bounce);
  }
  float fade=1.-smoothstep(42.,86.,z);
  gl_FragColor=vec4(min(vec3(.58),shade*(2.85*fade/float(TAPS))),z);
 }
`;

// Joint bilateral upsample in the existing grade. Reject neighbours on
// other depth layers so cliffs cannot darken the sky or the puzzle edge.
export const resolveRelief=`
 #ifdef SCENE_RELIEF
 ${depthGLSL}
 uniform sampler2D relief;
 uniform vec4 frustum;
 uniform mat4 cameraWorld;
 uniform vec3 uAir,uBounce,uSun,uHaze,uFoot;
 uniform float uShoulder;
 uniform vec3 uShaftTint,uShaftShape;
 // Keep the entire work surface sharp even when the depth sample belongs
 // to the scenery behind a transparent beam, force field or placement ghost.
 vec3 landscapeLayers(vec2 uv,float z,out vec3 p){
  vec3 ray=mat3(cameraWorld)*vec3(uv*frustum.xy+frustum.zw,-1.);
  vec3 origin=cameraWorld[3].xyz;
  p=origin+ray*z;
  float ring=max(abs(p.x),abs(p.z));
  float along=(origin.y-.78)/max(.001,-ray.y);
  vec2 onTable=abs(origin.xz+ray.xz*along);
  float mask=smoothstep(10.3,12.3,max(onTable.x,onTable.y));
  // Wide falloff from the platform to the working docks, then the skyline.
  float span=max(ring-10.,abs(p.y)-2.);
  float land=mask*(1.-smoothstep(clipRange.y*.94,clipRange.y*.985,z));
  // Separate near machinery from the distant ridge. Sample the valley
  // floor in world space so the falloff stays put through a camera pan.
  return land*vec3(smoothstep(.15,12.,span),smoothstep(.0,3.8,span),
                   smoothstep(1.7,13.,-p.y));
 }
 // Integrate an aperture over the final metres of the view ray. The
 // integral of a cosine across a segment is its midpoint times sinc.
 // Rays nearly parallel to a shaft keep hard bands. Crossing rays see
 // their average. The fragment at the actual depth ends the integral.
 float aperture(vec2 midpoint,vec2 halfSpan,vec2 frequency,float phase){
  float arc=abs(dot(halfSpan,frequency));
  float visibility=arc<.01?1.:sin(arc)/arc;
  return visibility*cos(dot(midpoint,frequency)+phase);
 }
 vec3 focusLandscape(sampler2D source,vec3 light,vec2 uv,float z,float seconds,out vec3 terrain){
  vec3 p;
  vec3 layers=landscapeLayers(uv,z,p);
  terrain=vec3(0.);
  if(layers.y<.002)return light;
  float farField=layers.x;
  vec2 size=vec2(textureSize(source,0));
  // z * (2 / projection[1][1]) is the visible height in metres here.
  // A quay beside the camera can be as far from the board as a ridge.
  // Resolve its lattice and moving parts, even at grazing angles. Keep
  // the skyline soft when the camera swings towards the distant bank.
  float reach=smoothstep(32.,63.,z*clipRange.w);
  float skyline=smoothstep(31.,53.,max(abs(p.x),abs(p.z)));
  float recession=1.-(1.-reach)*(1.-skyline);
  float spread=mix(.56,1.,recession);
  vec2 pitch=clamp(size.y/900.,.82,3.)*farField*spread/size;
  // Reject taps across either side of a silhouette. This protects both
  // the bright handrail and the dark drop immediately behind it.
  vec2 v=vec2(1.34,.63);
  vec3 sum=light;
  float count=1.;
  for(int i=0;i<4;i++){
   vec2 q=uv+v*pitch;
   float gap=z-eyeDistance(q);
   float weight=1.-smoothstep(.15,.55+.016*z,abs(gap));
   sum+=weight*textureLod(source,q,0.).rgb;
   count+=weight;
   v=vec2(-v.y,v.x);
  }
  light=mix(light,sum/count,farField*mix(.34,.86,recession));
  float sparkle=smoothstep(.24,1.08,max(light.r,max(light.g,light.b)));
  // Protect beacons and luminous rock. Let the recesses of the
  // foreground retain cool fill, instead of tinting every surface equally.
  float y=dot(light,vec3(.2126,.7152,.0722));
  float shade=1.-smoothstep(.065,.64,y);
  float nearWeight=layers.y*(1.-.56*farField);
  vec3 fill=mix(vec3(.94),uBounce,shade);
  light*=mix(vec3(1.),fill,nearWeight*(1.-sparkle));
  // Project each fragment back to a common layer of air perpendicular
  // to the sun. Irregular pools of light stay fixed in world space even
  // while orbiting. The terrain itself determines the depth of the veil.
  vec2 opening=p.xz-uSun.xz*(p.y/uSun.y);
  vec3 towardsEye=normalize(cameraWorld[3].xyz-p);
  vec2 slope=towardsEye.xz-uSun.xz*(towardsEye.y/uSun.y);
  float drift=seconds*uShaftShape.y;
  vec2 surface=opening*uShaftShape.x;
  vec2 halfSpan=slope*min(z*.38,3.+4.*farField)*uShaftShape.x;
  vec2 mid=surface+halfSpan;
  float veil=sin(dot(surface,vec2(.43,-.22))+drift+.74*sin(surface.y*.63+drift*.51));
  float shafts=smoothstep(-.44,1.,veil+.42*sin(dot(surface,vec2(.71,.34))-drift*.8));
  float bands=aperture(mid,halfSpan,vec2(.41,-.22),drift-1.43)
        +.54*aperture(mid,halfSpan,vec2(.77,-.36),drift*1.61)
        +.32*aperture(mid,halfSpan,vec2(1.16,-.52),drift*2.34+.67);
  float shaft=smoothstep(.03,1.66,bands);
  // The sides of a pier cast a short soft footprint. The spread grows
  // toward the toe, ending on its own level, never on a roof above.
  vec2 quadrant=abs(p.xz);
  vec2 seat=vec2(min(quadrant.x,quadrant.y),max(quadrant.x,quadrant.y))-uFoot.xy;
  float height=p.y-uFoot.z;
  vec2 edge=max(abs(seat)-vec2(.94,.63),vec2(0.));
  float heel=(1.-smoothstep(.0,2.1,dot(edge,edge)))*(1.-smoothstep(.12,1.75,abs(height)));
  float land=layers.y*(1.-smoothstep(27.,48.,max(quadrant.x,quadrant.y)));
  float slip=sin(dot(p.xz,vec2(2.81,1.17))+veil*3.1+p.y*1.3);
  terrain=vec3(land*smoothstep(.72,3.2,-p.y),heel*land,.5+.5*slip);
  // Split the cold shadow side of each landmark from the light through
  // its roof. Darken near banks more than the receding silhouette.
  float front=smoothstep(-11.,11.,dot(p.xz,towardsEye.xz));
  float density=uShaftShape.z;
  vec3 shadeColour=vec3(.42,.52,.67)+.27*uBounce;
  vec3 keyColour=vec3(.96)+.25*uShaftTint;
  light*=mix(vec3(1.),mix(shadeColour,keyColour,shafts),
             land*(.57+density*.41)*(1.-.7*sparkle));
  light*=1.-land*(.115+.19*front)*(1.-.4*sparkle);
  float sunward=smoothstep(-13.,17.,dot(p,uSun));
  float haze=uHaze.x*(.36+.64*sunward)*(.24+.76*shafts);
  float fall=layers.y*(.23+.40*farField)+layers.z*.63;
  vec3 lower=light*uBounce+uAir*(.038+.054*shade);
  light=mix(light,lower,layers.z*(.83-.61*sparkle));
  light*=1.-uHaze.y*min(1.,fall)*(1.-.33*sunward);
  // Roll off bright lamps without clipping an individual colour channel.
  float peak=max(light.r,max(light.g,light.b));
  float excess=max(0.,peak-.24);
  // Reduce the visual weight of lamps and pale architecture on the
  // nearest bank. Use one scalar in linear light to preserve hue.
  float shoulder=uShoulder*nearWeight*smoothstep(.12,.83,peak);
  light/=1.+layers.y*uHaze.z*excess/(1.+.32*excess)+shoulder;
  float air=farField*(.052+.075*shade)+haze*(.32*layers.y+.52*farField);
  air*=1.-.53*front;
  light=mix(light,uAir,air*(1.-.74*sparkle)*(1.-.32*layers.z));
  float scatter=density*shaft*(.26+.74*farField)*layers.y*(1.-.69*front);
  vec3 mist=uShaftTint*(.087+.18*uHaze.x)+.31*uAir;
  return light*(1.-.11*scatter)+scatter*mist;
 }
 vec3 shadeRecesses(vec3 light,vec2 uv,float z,vec3 terrain){
  float peak=max(light.r,max(light.g,light.b));
  if(z>106.||peak>=1.15)return light;
  vec2 size=vec2(textureSize(relief,0));
  vec2 base=floor(uv*size)+.5;
  float tolerance=.045+z*clipRange.w/size.y;
  vec4 sum=vec4(0.,0.,0.,.12);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
   vec2 point=base+vec2(float(x),float(y));
   vec4 tap=textureLod(relief,point/size,0.);
   vec2 d=point-uv*size;
   float gap=(z-tap.a)/tolerance;
   float weight=1./((1.+dot(d,d))*(1.+gap*gap));
   sum+=vec4(tap.rgb,1.)*weight;
  }
  vec3 recess=sum.rgb/sum.a;
  float protect=1.-smoothstep(.42,1.15,peak);
  // Carry the reflected colour of adjacent stone, foliage or metal into
  // terrain seams. The bilateral resolve already rejected unrelated depths.
  float joint=smoothstep(.035,.34,dot(recess,vec3(.3333)));
  float shade=terrain.x*joint*(.27+.11*terrain.z)+.49*terrain.y;
  vec3 soil=light*mix(vec3(.44),uBounce*.73,terrain.z)+.062*uAir;
  light=mix(light,soil,shade*protect);
  return light*(1.-recess*protect);
 }
 #endif
`;

export class SceneRelief extends Pass{
 constructor(camera,grade){
  super();
  this.camera=camera;
  this.grade=grade;
  this.enabled=false;
  this.needsSwap=false;
  this.samples=0;
  this.sheet=new WebGLRenderTarget(1,1,{depthBuffer:false,type:HalfFloatType,
   minFilter:NearestFilter,magFilter:NearestFilter});
  this.sheet.texture.name='Recess lighting';
  this.uniforms={sceneDepth:{value:null},clipRange:{value:new Vector4()},
   frustum:{value:new Vector4()},radiance:{value:null}};
  Object.assign(grade.uniforms,{sceneDepth:this.uniforms.sceneDepth,clipRange:this.uniforms.clipRange,
   frustum:this.uniforms.frustum,cameraWorld:{value:camera.matrixWorld},
   relief:{value:this.sheet.texture}});
  this.quad=new FullScreenQuad(new ShaderMaterial({
   name:'Scene relief',uniforms:this.uniforms,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:gather
  }));
 }
 setQuality(mode,target){
  const samples=mode==='ultra'?28:mode==='cinematic'?16:0;
  if(this.samples===samples)return;
  this.samples=samples;
  if(this.enabled!==Boolean(samples)){
   // Only the scene target needs sampleable depth. Changing attachment
   // requires rebuilding its framebuffer, never a second geometry pass.
   target.dispose();
   target.depthTexture=samples?new DepthTexture(target.width,target.height):null;
   this.enabled=Boolean(samples);
   if(samples)this.grade.material.defines.SCENE_RELIEF=1;
   else{
    delete this.grade.material.defines.SCENE_RELIEF;
    this.sheet.dispose();
    this.uniforms.sceneDepth.value=this.uniforms.radiance.value=null;
   }
   this.grade.material.needsUpdate=true;
  }
  this.quad.material.defines.TAPS=samples;
  this.quad.material.needsUpdate=true;
 }
 prepare(composer){
  // EffectComposer swaps the two targets after its screen pass as well.
  if(this.enabled&&composer.readBuffer!==composer.renderTarget2)composer.swapBuffers();
 }
 setSize(w,h){
  this.sheet.setSize(Math.max(1,Math.ceil(w/2)),Math.max(1,Math.ceil(h/2)));
 }
 render(renderer,writeBuffer,readBuffer){
  const {near,far,projectionMatrix:{elements:m}}=this.camera;
  this.uniforms.sceneDepth.value=readBuffer.depthTexture;
  this.uniforms.radiance.value=readBuffer.texture;
  this.uniforms.frustum.value.set(2/m[0],2/m[5],(m[8]-1)/m[0],(m[9]-1)/m[5]);
  this.uniforms.clipRange.value.set(near*far,far,far-near,2/m[5]);
  renderer.setRenderTarget(this.sheet);
  this.quad.render(renderer);
 }
 dispose(){
  this.sheet.dispose();
  this.quad.material.dispose();
  this.quad.dispose();
 }
}
