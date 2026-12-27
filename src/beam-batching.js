/**
 * Combine all segments of each laser layer and color into one draw call.
 * Camera-facing ribbons expand in the vertex shader as the player orbits.
 */
export function createBeamBatcher(THREE,parent){
 const ribbons=new Map();
 const masks=[];
 function addRibbon(a,b,width,orientation,material,order=6,ports=null,coverage=null){
  const direction=b.clone().sub(a);
  if(direction.lengthSq()<1e-6)return;
  const cameraFacing=orientation==='camera';
  let points=[a,a,b,b];
  if(!cameraFacing){
   const sideways=orientation==='vertical'
    ?new THREE.Vector3(0,1,0)
    :new THREE.Vector3(-direction.z,0,direction.x).normalize();
   sideways.multiplyScalar(width*.5);
   points=[a.clone().sub(sideways),a.clone().add(sideways),b.clone().add(sideways),b.clone().sub(sideways)];
  }
  let batch=ribbons.get(material);
  if(!batch){batch={vertices:[],uvs:[],beamAxes:cameraFacing?[]:null,contacts:[],routes:[],order};ribbons.set(material,batch)}
  batch.routes.push(coverage);
  const length=direction.length();
  for(const index of [0,1,2,0,2,3]){
   batch.vertices.push(...points[index].toArray());
   if(cameraFacing)batch.beamAxes.push(direction.x,direction.y,direction.z,width);
   // Interpolate signed metres to each port, not a fraction of the
   // segment. The focus is the same size for short and long paths.
   const along=index<2?0:length;
   batch.contacts.push(along-(ports?.[0]??-4),length-along-(ports?.[1]??-4));
  }
  batch.uvs.push(0,0,0,1,1,1, 0,0,1,1,1,0);
 }
 function flush(){
  let drawCalls=0,segments=0;
  for(const [material,batch] of ribbons){
   if(!batch.vertices.length)continue;
   const geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.Float32BufferAttribute(batch.vertices,3));
   geometry.setAttribute('uv',new THREE.Float32BufferAttribute(batch.uvs,2));
   if(batch.beamAxes)geometry.setAttribute('beamAxis',new THREE.Float32BufferAttribute(batch.beamAxes,4));
   geometry.setAttribute('portDistance',new THREE.Float32BufferAttribute(batch.contacts,2));
   const route=new THREE.BufferAttribute(new Float32Array(batch.routes.length*12),2);
   route.setUsage(THREE.DynamicDrawUsage);
   masks.push({routes:batch.routes,route});
   batch.routes.forEach((span,i)=>{
    if(!span)return;
    for(let k=0;k<6;k++)route.setX(i*6+k,batch.uvs[(i*6+k)*2]?span.to:span.from);
   });
   geometry.setAttribute('route',route);
   const mesh=new THREE.Mesh(geometry,material);
   mesh.frustumCulled=false;
   mesh.renderOrder=batch.order;
   mesh.name='batched-laser-ribbon';
   parent.add(mesh);
   drawCalls++;segments+=batch.vertices.length/18;
  }
  ribbons.clear();
  return {drawCalls,segments};
 }
 // Six vertices share one mask. Leave unaffected buffers on the GPU.
 function dimEdges(keys){
  for(const {routes,route} of masks){
   let changed=false;
   routes.forEach((span,i)=>{
    if(!span)return;
    let mask=0;
    if(keys)for(let k=0;k<span.keys.length;k++)if(keys.has(span.keys[k]))mask|=1<<k;
    if(route.getY(i*6)===mask)return;
    for(let k=0;k<6;k++)route.setY(i*6+k,mask);
    changed=true;
   });
   if(changed)route.needsUpdate=true;
  }
 }
 return {addRibbon,flush,dimEdges};
}
