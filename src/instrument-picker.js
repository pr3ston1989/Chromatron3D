// Bounding boxes are valid between moves. While an instrument is gliding
// or rotating, use Three's normal picking path with its live matrices.
export function createInstrumentPicker(THREE){
 const candidates=[],hits=[],point=new THREE.Vector3();
 const wall=new THREE.Mesh();
 let groups;
 function build(surfaces){
  const byPiece=new Map(),parts=[],matrix=new THREE.Matrix4();
  function include(piece,mesh,transform=null){
   if(!byPiece.has(piece)){
    const entry={box:new THREE.Box3(),items:[]};
    parts.push(entry);
    byPiece.set(piece,entry);
   }
   const entry=byPiece.get(piece);
   if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
   const box=mesh.geometry.boundingBox.clone().applyMatrix4(transform??mesh.matrixWorld);
   entry.items.push({piece,mesh,box,transform,order:serial++,near:0});
   entry.box.union(box);
  }
  let serial=0;
  for(const mesh of surfaces){
   if(mesh.isInstancedMesh&&mesh.userData.instances){
    for(let i=0;i<mesh.count;i++){
     mesh.getMatrixAt(i,matrix);
     include(mesh.userData.instances[i],mesh,mesh.matrixWorld.clone().multiply(matrix));
    }
   }else if(mesh.isMesh)include(mesh.userData.piece,mesh);
   else parts.push({items:[{mesh,piece:mesh.userData.piece,order:serial++,near:0}]});
  }
  return parts;
 }
 function invalidate(){
  groups=null;
  candidates.length=hits.length=0;
 }
 function pick(ray,surfaces,moving=false){
  if(moving){
   invalidate();
   const hit=ray.intersectObjects(surfaces,false,hits)[0];
   return hit?.object.userData.instances?.[hit.instanceId]??hit?.object.userData.piece??null;
  }
  groups??=build(surfaces);
  candidates.length=0;
  for(const group of groups){
   if(group.box&&!ray.ray.intersectsBox(group.box))continue;
   for(const item of group.items){
    if(item.box){
     if(!ray.ray.intersectBox(item.box,point))continue;
     item.near=item.box.containsPoint(ray.ray.origin)?0:point.distanceTo(ray.ray.origin);
    }
    candidates.push(item);
   }
  }
  // A farther box cannot beat a nearer triangle. Compare the original
  // surface order for ties so two touching silhouettes remain predictable.
  candidates.sort((a,b)=>a.near-b.near);
  let nearest=Infinity,order=Infinity,selected=null;
  for(const item of candidates){
   if(item.near>nearest+1e-6)break;
   if(!item.mesh.layers.test(ray.layers))continue;
   let surface=item.mesh;
   if(item.transform){
    // Share the GPU buffers. A single scratch mesh stands in for whichever
    // wall instance is under the pointer, as in InstancedMesh.raycast.
    wall.geometry=surface.geometry;
    wall.material=surface.material;
    wall.matrixWorld.copy(item.transform);
    surface=wall;
   }
   hits.length=0;
   surface.raycast(ray,hits);
   for(const hit of hits){
    if(hit.distance<nearest||hit.distance===nearest&&item.order<order){
     nearest=hit.distance;
     order=item.order;
     selected=item.piece;
    }
   }
  }
  return selected;
 }
 return {invalidate,pick};
}
