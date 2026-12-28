// The deck lies in y=0. Intersect each vertex's line to the reflected
// eye with that plane, in world metres. The texture covers [-10,10]²,
// independent of the screen resolution, camera crop or optical zoom.
const shared=new WeakMap();
export function deckUniforms(THREE){
 if(!shared.has(THREE))shared.set(THREE,{
  reflectedInstruments:{value:null},
  reflectionScale:{value:0}
 });
 return shared.get(THREE);
}

const vertexShader=`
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
  reflected=vec4(instanceColor*daylight,1.)*weight;
 }`;

export function createDeckReflection(THREE,group){
 const uniforms=deckUniforms(THREE);
 const proxy=new THREE.Scene(),lens=new THREE.Camera();
 const eye=new THREE.Vector3();
 const paint=new THREE.ShaderMaterial({
  uniforms:{eye:{value:eye}},vertexShader,
  fragmentShader:'varying vec4 reflected; void main(){gl_FragColor=reflected;}'
 });
 const batches=new Map();
 let sheet,revision,signal,settling=false,captures=0;
 function release(){
  for(const item of batches.values())item.batch.dispose();
  batches.clear();
  proxy.clear();
  revision=signal=undefined;
  uniforms.reflectionScale.value=0;
  uniforms.reflectedInstruments.value=null;
  sheet?.dispose();
  sheet=null;
 }
 function setQuality(quality){
  const size=quality==='ultra'?768:quality==='cinematic'?512:0;
  if((sheet?.width??0)===size)return;
  release();
  if(!size)return;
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
 function prepare(renderer,camera,models,result,moving){
  if(!sheet)return;
  // Include one last sample when the rotation or lift tween settles.
  if(revision===models&&result===signal&&!moving&&!settling&&eye.equals(camera.position))return;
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
   signal=result;revision=models;settling=moving;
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
