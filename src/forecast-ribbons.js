import {Color,DynamicDrawUsage,InstancedBufferGeometry,InstancedBufferAttribute,Mesh,
 PlaneGeometry,ShaderMaterial,DoubleSide} from 'three';

// One camera-facing, continuous ribbon per changed span. The brightest
// strokes are arrowheads, so a still frame also communicates direction.
const vertex=`
 attribute vec4 endpoints;
 attribute vec4 spectrum;
 varying vec3 hue;
 varying vec4 lane;
 void main(){
  vec3 start=vec3(endpoints.x,.78,endpoints.y);
  vec3 end=vec3(endpoints.z,.78,endpoints.w);
  vec3 axis=mat3(modelViewMatrix)*(end-start);
  vec4 eye=modelViewMatrix*vec4(mix(start,end,uv.x),1.);
  vec3 side=cross(normalize(axis),normalize(eye.xyz));
  eye.xyz+=side/max(length(side),.0001)*(uv.y-.5)*.81;
  hue=spectrum.rgb;
  lane=vec4(uv,length(axis),spectrum.a);
  gl_Position=projectionMatrix*eye;
 }
`;
const fragment=`
 uniform float seconds;
 varying vec3 hue;
 varying vec4 lane;
 void main(){
  float along=lane.x*lane.z;
  float y=(lane.y-.5)*.81;
  float r=abs(y);
  float aa=clamp(length(vec2(dFdx(y),dFdy(y))),.005,.09);
  float focus=exp(-r*r/(.00125+aa*aa*.32));
  float border=1.-smoothstep(.086-aa*.6,.086+aa*.6,r);
  float aura=exp(-r*r*22.);
  vec3 ink=vec3(.006,.021,.054);
  vec3 color=mix(ink,hue*1.32+.095,focus);
  vec3 body=mix(hue,color,border);
  float opacity=max(.36*aura,.98*border);

  // Opposite flows get opposing arrowheads, never a false single direction.
  float count=max(1.,floor(lane.z/2.5+.45));
  float spacing=lane.z/count;
  float phase=mix(1.-lane.x,lane.x,step(0.,lane.w));
  float offset=(fract(phase*count)-.5)*spacing;
  float d=lane.w==0.?abs(offset)-.24:offset;
  float arrow=max(abs(d+.89*r-.092)-.069,r-.207);
  float width=clamp(fwidth(along)+aa,.019,.14)*.46;
  float outer=1.-smoothstep(.042-width,.042+width,arrow);
  float fill=1.-smoothstep(-.024-width,-.024+width,arrow);
  float pulse=.5+.5*cos(seconds*3.1-floor(phase*count)*1.3);
  float show=smoothstep(.70,1.26,spacing);
  body=mix(body,ink,show*outer);
  body=mix(body,hue*(1.55+pulse*.45)+vec3(.82),show*fill);
  gl_FragColor=vec4(body,max(opacity,show*outer));
 }
`;

export function createForecastRibbons(world,point,palette){
 // Each cell has at most eight outgoing edges (including boundary hits).
 const size=15*15*8;
 const colors=palette.map(color=>new Color(color));
 const geometry=new InstancedBufferGeometry();
 const plane=new PlaneGeometry(1,1);
 geometry.setIndex(plane.index);
 for(const name of ['position','uv'])geometry.setAttribute(name,plane.attributes[name]);
 function attribute(name){
  const values=new InstancedBufferAttribute(new Float32Array(size*4),4).setUsage(DynamicDrawUsage);
  geometry.setAttribute(name,values);
  return values;
 }
 const endpoints=attribute('endpoints'),spectrum=attribute('spectrum');
 const material=new ShaderMaterial({uniforms:{seconds:{value:0}},vertexShader:vertex,fragmentShader:fragment,
  transparent:true,depthWrite:false,side:DoubleSide,forceSinglePass:true,toneMapped:false});
 const mesh=new Mesh(geometry,material);
 mesh.name='Projected light path';
 mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=15;
 world.add(mesh);
 let previous;
 return function show(path,seconds){
  material.uniforms.seconds.value=seconds;
  if(path===previous)return;
  previous=path;
  geometry.instanceCount=path?.spans.length??0;
  mesh.visible=geometry.instanceCount>0;
  if(!mesh.visible)return;
  path.spans.forEach(({x,y,nx,ny,color,flow},i)=>{
   const a=point(x,y),b=point(nx,ny),c=colors[color];
   endpoints.setXYZW(i,a.x,a.z,b.x,b.z);
   spectrum.setXYZW(i,c.r,c.g,c.b,flow);
  });
  for(const a of [endpoints,spectrum]){
   a.clearUpdateRanges();
   a.addUpdateRange(0,geometry.instanceCount*4);
   a.needsUpdate=true;
  }
 };
}
