// The pulse, glints, sparks and crystal caustics each own one dynamic batch
// per board. Storage grows only when a new route no longer fits. Detaching
// parks the buffers, so a temporarily dark target can reuse its caustic.
function layout(THREE,fields,capacity,instances){
 const geometry=instances?new THREE.InstancedBufferGeometry():new THREE.BufferGeometry();
 if(instances){
  geometry.setIndex([0,1,2,0,2,3]);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([
   -.5,-.5,0, .5,-.5,0, .5,.5,0, -.5,.5,0
  ],3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
 }
 const Attribute=instances?THREE.InstancedBufferAttribute:THREE.BufferAttribute;
 for(const [key,width] of Object.entries(fields)){
  const a=new Attribute(new Float32Array(capacity*width),width);
  geometry.setAttribute(key,a.setUsage(THREE.DynamicDrawUsage));
 }
 return geometry;
}

function upload(attribute,count){
 attribute.clearUpdateRanges();
 attribute.addUpdateRange(0,count*attribute.itemSize);
 attribute.needsUpdate=true;
}

export function laserBatch(THREE,parent,cache,name,count,fields,order,makeMaterial,type='mesh'){
 const instances=type==='glints';
 let mesh=cache?.effects.get(name);
 if(!mesh){
  const Factory=type==='points'?THREE.Points:THREE.Mesh;
  mesh=new Factory(layout(THREE,fields,count,instances),makeMaterial());
  mesh.renderOrder=order;
  mesh.frustumCulled=false;
  mesh.name=name;
  cache?.effects.set(name,mesh);
 }else{
  const capacity=mesh.geometry.attributes[instances?'origin':'position'].count;
  if(count>capacity){
   mesh.geometry.dispose();
   mesh.geometry=layout(THREE,fields,Math.max(count,capacity*2),instances);
  }
  mesh.visible=true;
 }
 // A zero-length batch is a parked shader sample. It has no scene parent,
 // draw call or upload until a laser actually produces the effect.
 if(!count)return mesh;
 const g=mesh.geometry;
 if(instances)g.instanceCount=count;
 else g.setDrawRange(0,count);
 for(const key in fields)upload(g.attributes[key],count);
 const {uTime}=mesh.material.uniforms;
 if(uTime)uTime.value=0;
 parent.add(mesh);
 return mesh;
}

const glowFields={origin:3,signal:4,diameter:1};
export function contactGlints(THREE,parent,cache,texture,contacts){
 if(!contacts.length)return null;
 // Identical camera-facing quad and linear-light texture as a SpriteMaterial.
 // All glints are additive, so their relative depth order does not matter.
 const mesh=laserBatch(THREE,parent,cache,'laser-glints',contacts.length,glowFields,12,()=>new THREE.ShaderMaterial({
  transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:true,
  uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
   flareMap:{value:texture},uVisibility:{value:1},uTime:{value:0},pulse:{value:0}},
  vertexShader:`
   #include <common>
   #include <fog_pars_vertex>
   uniform float uTime,pulse;
   attribute vec3 origin;
   attribute vec4 signal;
   attribute float diameter;
   varying vec4 tint;
   varying vec2 coord;
   void main(){
    tint=signal;
    coord=uv;
    vec4 mvPosition=modelViewMatrix*vec4(origin,1.);
    float size=diameter*(1.+pulse*sin(uTime*7.+origin.x*.4));
    mvPosition.xy+=position.xy*size;
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <common>
   #include <fog_pars_fragment>
   uniform sampler2D flareMap;
   uniform float uVisibility;
   varying vec4 tint;
   varying vec2 coord;
   void main(){
    gl_FragColor=tint*texture2D(flareMap,coord);
    gl_FragColor.a*=uVisibility;
    #include <colorspace_fragment>
    #include <fog_fragment>
   }`
 }),'glints');
 const {origin,signal,diameter}=mesh.geometry.attributes;
 const {uVisibility,uTime,pulse}=mesh.material.uniforms;
 pulse.value=0;
 let mask=null;
 for(let i=0;i<contacts.length;i++){
  const {at,color,opacity,scale}=contacts[i];
  origin.setXYZ(i,at.x,at.y,at.z);
  signal.setXYZW(i,color.r,color.g,color.b,opacity);
  diameter.setX(i,scale);
 }
 return {
  update(seconds){uTime.value=seconds;pulse.value=.055},
  expose(inspecting,path){
   uVisibility.value=inspecting?.19:1;
   const dim=path?.dim??null;
   if(mask===dim)return;
   mask=dim;
   for(let i=0;i<contacts.length;i++){
    const {impact,opacity}=contacts[i];
    signal.setW(i,impact!==null&&dim?.has(impact)?0:opacity);
   }
   upload(signal,contacts.length);
  }
 };
}
