import {receiverInputs,beamDirection} from './analysis.js';
import {port,shiftsAt} from './optics.js';

const through=new Set(['mirror','dualReflector','doppler','bender','splitter','tangler',
 'prism','filter','multiFilter','conduit','twister','quadBender','starburst']);
const maxLegs=24;

// Read the actual incoming side of the Doppler on the paired path.
// Parallel beams and projected screen crossings are not evidence of a pair.
export function linkedLegs(read,links,leg){
 const {source,target,bands}=leg;
 const dx=Math.sign(target.x-source.x),dy=Math.sign(target.y-source.y);
 const dir=beamDirection(dx,dy),seen=new Set(),inputs=[];
 for(let i=1;i<bands.length;i++){
  const delta=bands[i-1]^bands[i];
  if(!delta)continue;
  const point={x:source.x+dx*i,y:source.y+dy*i};
  const events=shiftsAt(links,point,dir);
  if(!events)continue;
  for(const [key,{doppler,dir:input,mask}] of events){
   if(!(mask&delta)||seen.has(key))continue;
   const path=read(doppler,input);
   if(!path)continue;
   seen.add(key);
   inputs.push({...path,point});
  }
 }
 return inputs;
}

// Trace one selected path through real input/output connections. Only
// allocate alternatives at the next junction, never a tree of all paths.
// No segment connects the two ends of a teleporter. Re-entering a device
// through another port is legal, but revisiting the same output ends a loop.
export function tracePath(read,links,source,target,choices=[]){
 if(!source||!target)return [];
 const dir=beamDirection(target.x-source.x,target.y-source.y);
 const first=read(target,dir);
 if(first?.source!==source)return [];
 const chain=[first],visited=new Set();
 let out=port(source,dir);
 while(chain.length<maxLegs){
  visited.add(out);
  const inputs=links.get(out);
  if(!inputs)break;
  const options=[];
  for(const entry of inputs.values()){
   const leg=read(entry.piece,entry.dir);
   if(leg&&!visited.has(port(leg.source,entry.dir)))options.push({...leg,dir:entry.dir});
  }
  if(!options.length)break;
  options.sort((a,b)=>a.source.y-b.source.y||a.source.x-b.source.x);
  const index=options[choices[chain.length]]?choices[chain.length]:0;
  const leg=options[index];
  chain.push({...leg,index,options});
  out=port(leg.source,leg.dir);
 }
 return chain;
}


// Without a live link index, never cross a portal, a logic gate,
// a fork with multiple parents or a repeated cell. Honour spectral changes
// along the path rather than tinting every segment with the final colour.
export function incidentChain(segments,pieces,source,target){
 const chain=[],visited=new Set();
 while(source&&target&&chain.length<maxLegs&&!visited.has(source)){
  const bands=incomingBand(segments,source,target);
  if(!bands.length)break;
  chain.push({source,target,bands});
  if(!through.has(source.type))break;
  visited.add(source);
  const inputs=receiverInputs(pieces,{segments},source);
  if(inputs.length!==1)break;
  target=source;
  source=inputs[0].source;
 }
 return chain;
}

// The normal beam mesh merges colours travelling in either direction.
// Reconstruct just the incoming side for inspection. Use the actual mask
// of each edge, including a mid-flight change of an entangled photon.
export function incomingBand(segments,source,target){
 const dx=Math.sign(target.x-source.x),dy=Math.sign(target.y-source.y);
 const length=Math.max(Math.abs(target.x-source.x),Math.abs(target.y-source.y));
 if(!length||length>14||source.x+dx*length!==target.x||source.y+dy*length!==target.y)return [];
 const bands=new Array(length).fill(0);
 for(const {x,y,nx,ny,color} of segments){
  if(nx-x!==dx||ny-y!==dy)continue;
  const i=dx?(x-source.x)*dx:(y-source.y)*dy;
  if(i>=0&&i<length&&source.x+i*dx===x&&source.y+i*dy===y)bands[i]|=color;
 }
 return bands.includes(0)?[]:bands;
}

// One depth-tested ribbon. Axial distances follow the full optical leg,
// so the light blooms at a lens and never at an intervening grid seam.
export function createIncidentStrip(THREE,parent,point,palette){
 const geometry=new THREE.BufferGeometry();
 function attribute(name,size){
  const buffer=new THREE.BufferAttribute(new Float32Array((maxLegs+1)*14*6*size),size);
  buffer.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute(name,buffer);
  return buffer;
 }
 const position=attribute('position',3),coord=attribute('uv',2),tint=attribute('tint',3);
 const heading=attribute('heading',4),ends=attribute('ends',2);
 const axis=new THREE.Vector3(),color=new THREE.Color();
 const material=new THREE.ShaderMaterial({
  transparent:true,depthTest:true,depthWrite:false,side:THREE.DoubleSide,
  forceSinglePass:true,toneMapped:false,
  uniforms:{clock:{value:0}},
  vertexShader:`
   attribute vec4 heading;
   attribute vec3 tint;
   attribute vec2 ends;
   varying vec3 hue;
   varying vec2 route;
   varying vec2 lens;
   void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    vec3 side=cross(mat3(modelViewMatrix)*heading.xyz,normalize(eye.xyz));
    eye.xyz+=side/max(length(side),.0001)*uv.y*heading.w;
    route=uv;
    lens=ends;
    hue=tint;
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   uniform float clock;
   varying vec3 hue;
   varying vec2 route;
   varying vec2 lens;
   void main(){
    float r=abs(route.y);
    float aa=clamp(.53*fwidth(route.y),.012,.23);
    float wave=fract(route.x*.37-clock*.64);
    float pulse=smoothstep(.48,.92,wave)*(1.-smoothstep(.92,1.,wave));
    float hit=1.-smoothstep(0.,.39,min(lens.x,lens.y));
    float width=.215+.034*pulse+.075*hit;
    float fill=1.-smoothstep(width-aa,width+aa+.085,r);
    // Filter the narrow core analytically so its energy survives minification.
    float variance=.009+.004*pulse+.014*hit;
    float spread=variance+aa*aa*.72;
    float core=exp(-r*r/spread)*sqrt(variance/spread);
    float halo=exp(-r*r*(4.8-1.6*hit))*(1.-smoothstep(.74,1.,r));
    float white=min(hue.r,min(hue.g,hue.b));
    vec3 energy=hue*(1.15+.34*pulse+.53*hit)+vec3(.86+.82*pulse+hit)*core;
    // Keep contrast on ice without drawing a black keyline around every colour.
    vec3 fringe=mix(hue*.56,vec3(.13,.25,.49),white);
    vec3 light=mix(fringe,hue*(1.+hit),smoothstep(.34,.79,r));
    float veil=halo*(.48+.38*hit+.12*pulse+.19*white);
    gl_FragColor=vec4(mix(light,energy,fill),mix(veil,1.,fill));
   }`
 });
 const mesh=new THREE.Mesh(geometry,material);
 mesh.name='incident-spectrum';
 mesh.visible=false;
 mesh.frustumCulled=false;
 mesh.renderOrder=13;
 parent.add(mesh);
 function set(legs,selected=0,partner=null){
  let n=0,offset=0;
  const active=legs[selected]?selected:0;
  const paths=partner?[...legs,partner]:legs;
  for(const [leg,{source,target,bands}] of paths.entries()){
   const a=point(source.x,source.y,.78),b=point(target.x,target.y,.78);
   const length=a.distanceTo(b),step=length/bands.length;
   axis.subVectors(b,a).normalize();
   offset-=length;
   for(const [i,mask] of bands.entries()){
    color.set(palette[mask]);
    for(const k of [0,1,2,0,2,3]){
     const along=Math.min(length-.31,Math.max(.38,(i+Number(k>=2))*step));
     position.setXYZ(n,a.x+axis.x*along,a.y+axis.y*along,a.z+axis.z*along);
     heading.setXYZW(n,axis.x,axis.y,axis.z,leg===active||leg===legs.length?.374:.248);
     coord.setXY(n,offset+along,k===1||k===2?1:-1);
     ends.setXY(n,along-.38,length-.31-along);
     tint.setXYZ(n++,color.r,color.g,color.b);
    }
   }
  }
  geometry.setDrawRange(0,n);
  ends.needsUpdate=heading.needsUpdate=position.needsUpdate=coord.needsUpdate=tint.needsUpdate=true;
  return paths;
 }
 return {mesh,set,update(seconds){material.uniforms.clock.value=seconds}};
}
