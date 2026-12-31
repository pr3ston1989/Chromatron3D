// Group only stationary opaque parts. Keep the original meshes in the
// hierarchy for exact pointer tests, signal tinting and model inspection.
// The display and deck reflection see the same instanced geometry.
export function batchFixedOptics(THREE,group,movable,settling=false){
 const batches=new THREE.Group(), layouts=new Map(),local=new THREE.Matrix4();
 const inverse=group.matrixWorld.clone().invert();
 for(const body of group.children){
  const piece=body.userData.piece;
  if(!piece||movable.has(piece.type))continue;
  body.traverseVisible(mesh=>{
   if(!mesh.isMesh||mesh.isInstancedMesh||!mesh.userData.catalogMesh||
      mesh.children.length||mesh.material.transparent||Array.isArray(mesh.material)||
      mesh.matrixWorld.determinant()<=0)return;
   // These two shaders reconstruct a view ray from each individual model
   // matrix. Keeping their draw calls separate preserves refraction.
   if(['Resonance crystal','Dispersive flint'].includes(mesh.material.name))return;
   const key=mesh.geometry.id+':'+mesh.renderOrder+':'+mesh.castShadow+':'+mesh.receiveShadow;
   if(!layouts.has(key))layouts.set(key,{parts:[],byPaint:new Map()});
   layouts.get(key).parts.push(mesh);
  });
 }
 for(const [key,layout] of layouts)if(layout.parts.length<2)layouts.delete(key);
 if(!layouts.size)return null;
 batches.name='Stationary optical fittings';
 group.add(batches);
 function arrange(){
  for(const {parts,byPaint} of layouts.values()){
   for(const item of byPaint.values())item.sources.length=0;
   for(const mesh of parts){
    const paint=mesh.material;
    if(!byPaint.has(paint))byPaint.set(paint,{sources:[]});
    byPaint.get(paint).sources.push(mesh);
   }
   for(const [paint,item] of byPaint){
    const {sources}=item;
    const count=sources.length;
    const first=sources[0];
    if(count<2){
     if(item.draw)item.draw.visible=false;
     if(first)first.visible=true;
     continue;
    }
    if(!item.draw){
     // Capacity is bounded by the fixed models of this geometry on the
     // current board. An incident colour change need not resize the buffer.
     const draw=item.draw=new THREE.InstancedMesh(first.geometry,paint,parts.length);
     draw.castShadow=first.castShadow;
     draw.receiveShadow=first.receiveShadow;
     draw.renderOrder=first.renderOrder;
     draw.userData.catalogMesh=true;
     draw.userData.instances=[];
     batches.add(draw);
    }
    const {draw}=item;
    draw.visible=true;
    draw.count=draw.userData.instances.length=count;
    for(let i=0;i<count;i++){
     sources[i].visible=false;
     draw.userData.instances[i]=sources[i].userData.piece;
    }
   }
  }
  stamp();
 }
 function stamp(){
  for(const {byPaint} of layouts.values())for(const {draw,sources} of byPaint.values()){
   if(!draw?.visible)continue;
   for(let i=0;i<sources.length;i++)
    draw.setMatrixAt(i,local.multiplyMatrices(inverse,sources[i].matrixWorld));
   draw.instanceMatrix.needsUpdate=true;
   draw.boundingSphere=null;
  }
 }
 arrange();
 return {
  arrange,
  // Two identical receivers can share a draw until one lights up. Compile
  // both layouts without changing the visible instances or their hit meshes.
  prepareReceivers(samples){
   for(const {parts,byPaint} of layouts.values()){
    const source=parts.find(m=>m.userData.piece.type==='target');
    if(!source)continue;
    const {geometry,material}=source;
    if(!material.userData.seatReturn&&!['Receiver lock','Incident meter','glow'].includes(material.name))continue;
    if(parts.every(part=>!part.visible))samples.add(new THREE.Mesh(geometry,material));
    if(![...byPaint.values()].some(item=>item.draw)){
     samples.add(new THREE.InstancedMesh(geometry,material,1));
    }
   }
  },
  // Fixed optics can move only during the entrance animation. Their
  // matrices stay on the GPU throughout all subsequent player moves.
  settle(moving){
   if(!settling)return;
   settling=moving;
   group.updateWorldMatrix(true,true);
   stamp();
  }
 };
}
