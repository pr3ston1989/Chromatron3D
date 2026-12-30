import {DX,DY} from './optics.js';

// The deck and its reflection share one texel per occupied socket. The
// opposing ports on each axis share a byte, one RGB mask per nibble.
// The optical tracer already supplies the half-rays to optic-illumination.
export function stampSignals(packed,rays,pieces,route){
 packed.fill(0);
 if(!rays)return;
 if(route?.length){
  // During inspection the two ends of a jump stay separate. No coloured
  // light is invented on a tile crossed by an unrelated laser.
  for(const {source,target,bands} of route){
   const dx=Math.sign(target.x-source.x),dy=Math.sign(target.y-source.y);
   const dir=DX.findIndex((v,i)=>v===dx&&DY[i]===dy);
   if(dir<0)continue;
   const a=4*(source.y*15+source.x)+(dir&3);
   const b=4*(target.y*15+target.x)+(dir&3);
   packed[a]|=bands[0]<<(dir&4);
   packed[b]|=bands.at(-1)<<((dir+4)&4);
  }
  return;
 }
 for(const p of pieces){
  if(p.inTray||p.type==='occupiedSquare'||p.type==='wall')continue;
  const base=(p.y*15+p.x)*4;
  for(let i=0;i<4;i++)packed[base+i]=rays[2*base+i]|(rays[2*base+i+4]<<4);
 }
}

// Project the lens highlights only onto the mounting footprint. The
// surface roughness of each biome sets the breadth of the reflection.
export const signalLight=`
 uniform sampler2D socketSignal;
 vec3 portLight(vec2 cell,vec2 v,float width){
  vec4 bits=floor(texture2D(socketSignal,(cell+7.5)/15.)*255.+.5);
  vec4 along=vec4(-v.y,(v.x-v.y)*.707107,v.x,(v.x+v.y)*.707107);
  vec4 mask=mix(floor(bits/16.),mod(bits,16.),step(vec4(0.),along));
  vec4 d=along.zwxy;
  vec4 weight=exp(-d*d*width)*smoothstep(vec4(.03),vec4(.34),abs(along));
  return vec3(dot(weight,mod(mask,2.)),dot(weight,mod(floor(mask*.5),2.)),
              dot(weight,mod(floor(mask*.25),2.)));
 }`;

// The deck lies in y=0. Intersect each vertex's line to the reflected
// eye with that plane, in world metres. The texture covers [-10,10]²,
// independent of the screen resolution, camera crop or optical zoom.
const shared=new WeakMap();
export function deckUniforms(THREE){
 if(!shared.has(THREE))shared.set(THREE,{
  reflectedInstruments:{value:null},socketSignal:{value:null},
  reflectionScale:{value:0},beamDensity:{value:null},crowding:{value:0}
 });
 return shared.get(THREE);
}

const vertexShader=signalLight+`
 uniform vec3 eye;
 varying vec4 reflected;
 void main(){
  vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
  float w=eye.y+p.y;
  vec2 hit=p.xz*eye.y+eye.xz*p.y;
  gl_Position=vec4(hit*.1,.59*p.y*eye.y-w,w);
  vec3 n=normalize(mat3(instanceMatrix)*normal);
  float daylight=.54+.5*max(dot(n,vec3(-.6,.48,.64)),0.);
  float weight=1.-smoothstep(.65,2.1,p.y);
  vec2 cell=floor(p.xz/1.30+.5);
  vec2 local=p.xz-cell*1.30;
  vec3 light=portLight(cell,local,36.);
  float glass=exp(-19.*(p.y-.78)*(p.y-.78));
  vec3 surface=instanceColor*(daylight+.15*max(n.y,0.));
  #ifdef USE_COLOR
   surface*=color.rgb;
  #endif
  reflected=vec4(surface+light*(.15+.81*glass),1.)*weight;
 }`;

export function createDeckReflection(THREE,group,rayMap){
 const uniforms=deckUniforms(THREE);
 const proxy=new THREE.Scene(),lens=new THREE.Camera();
 const eye=new THREE.Vector3();
 const paint=new THREE.ShaderMaterial({
  uniforms:{eye:{value:eye},socketSignal:uniforms.socketSignal},vertexColors:true,vertexShader,
  fragmentShader:'varying vec4 reflected; void main(){gl_FragColor=reflected;}'
 });
 const batches=new Map();
 let sheet,revision,signal,selection,settling=false,captures=0;
 function release(){
  for(const item of batches.values())item.batch.dispose();
  batches.clear();
  proxy.clear();
  revision=signal=undefined;
  uniforms.reflectionScale.value=0;
  uniforms.reflectedInstruments.value=null;
  uniforms.socketSignal.value?.dispose();
  uniforms.socketSignal.value=null;
  uniforms.beamDensity.value?.dispose();
  uniforms.beamDensity.value=null;
  uniforms.crowding.value=0;
  selection=null;
  sheet?.dispose();
  sheet=null;
 }
 function setQuality(quality){
  const size=quality==='ultra'?768:quality==='cinematic'?512:0;
  if((sheet?.width??0)===size)return;
  release();
  if(!size)return;
  const map=new THREE.DataTexture(new Uint8Array(15*15*4),15,15);
  map.name='Aperture light on deck';
  uniforms.socketSignal.value=map;
  const density=new THREE.DataTexture(new Uint8Array(225),15,15,THREE.RedFormat);
  density.name='Local beam contrast';
  density.minFilter=density.magFilter=THREE.LinearFilter;
  uniforms.beamDensity.value=density;
  sheet=new THREE.WebGLRenderTarget(size,size,{
   generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter
  });
  sheet.texture.name='Optics on deck';
 }
 // Reference the existing Blender buffers. Identical heads, sockets and
 // wall sections use instanced transforms, with their own enamel or glass.
 function collect(){
  for(const item of batches.values()){item.parts.length=0;item.count=0}
  group.traverseVisible(mesh=>{
   if(!mesh.isMesh||mesh.isReflector||!mesh.material.color||
    !(mesh.userData.piece||mesh.userData.instances))return;
   const geometry=mesh.geometry;
   let item=batches.get(geometry);
   if(!item)batches.set(geometry,item={parts:[],count:0});
   item.parts.push(mesh);
   item.count+=mesh.isInstancedMesh?mesh.count:1;
  });
  for(const [geo,item] of batches){
   if(item.batch&&item.count&&item.count<=item.batch.instanceMatrix.count)continue;
   if(item.batch){proxy.remove(item.batch);item.batch.dispose()}
   if(!item.count){batches.delete(geo);continue}
   item.batch=new THREE.InstancedMesh(geo,paint,item.count);
   item.batch.frustumCulled=false;
   proxy.add(item.batch);
  }
 }
 const matrix=new THREE.Matrix4(),ink=new THREE.Color(),background=new THREE.Color(),glow=new THREE.Color();
 function stamp({parts,batch}){
  let i=0;
  for(const part of parts){
   const mat=part.material;
   ink.copy(mat.color);
   if(mat.emissive)ink.add(glow.copy(mat.emissive).multiplyScalar(mat.emissiveIntensity*.7));
   if(part.isInstancedMesh){
    for(let j=0;j<part.count;j++){
     part.getMatrixAt(j,matrix);
     batch.setMatrixAt(i,matrix.premultiply(part.matrixWorld));
     batch.setColorAt(i++,ink);
    }
   }else{
    batch.setMatrixAt(i,part.matrixWorld);
    batch.setColorAt(i++,ink);
   }
  }
  batch.count=i;
  batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=true;
 }
 function prepare(renderer,camera,models,result,moving,pieces=[],route=null,contrast=null){
  if(!sheet)return;
  // Include one last sample when the rotation or lift tween settles.
  const relight=revision!==models||result!==signal||route!==selection;
  if(!relight&&!moving&&!settling&&eye.equals(camera.position))return;
  if(relight){
   // The density field follows the whole puzzle. Selecting a single
   // incident route must not make the entire surface change brightness.
   if(result!==signal||revision===undefined){
    uniforms.crowding.value=contrast?.crowding??0;
    const density=uniforms.beamDensity.value;
    if(contrast)density.image.data.set(contrast.density);
    else density.image.data.fill(0);
    density.needsUpdate=true;
   }
   const map=uniforms.socketSignal.value;
   stampSignals(map.image.data,rayMap?.image.data,pieces,route);
   map.needsUpdate=true;
  }
  group.updateWorldMatrix(true,true);
  if(revision!==models)collect();
  eye.copy(camera.position);
  for(const item of batches.values())stamp(item);
  const target=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
  renderer.getClearColor(background);
  const shadows=renderer.shadowMap.needsUpdate;
  try{
   renderer.setRenderTarget(sheet);
   renderer.setClearColor(0,0);
   renderer.clear();
   renderer.render(proxy,lens);
   uniforms.reflectedInstruments.value=sheet.texture;
   uniforms.reflectionScale.value=sheet.width/20;
   signal=result;revision=models;settling=moving;selection=route;
   captures++;
  }finally{
   renderer.shadowMap.needsUpdate=shadows;
   renderer.setRenderTarget(target);
   renderer.setClearColor(background,alpha);
  }
 }
 return {setQuality,prepare,dispose(){release();paint.dispose()},
  get size(){return sheet?.width??0},get captures(){return captures}};
}
