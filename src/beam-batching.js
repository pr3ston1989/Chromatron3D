// A level owns a bounded set of wavelength/layer pairs. Keep their programs,
// attributes and meshes through wheel turns, including a temporarily dark ray.
export function createBeamBuffers({fixedLightSlots=false}={}){
 const materials=new Map(),meshes=new Map(),effects=new Map(),lights=[];
 function detach(){
  for(const mesh of meshes.values())mesh.removeFromParent();
  for(const mesh of effects.values())mesh.removeFromParent();
  for(const light of lights)light.removeFromParent();
 }
 function dispose(){
  detach();
  for(const mesh of meshes.values())mesh.geometry.dispose();
  for(const mat of materials.values())mat.dispose();
  for(const mesh of effects.values()){
   mesh.geometry.dispose();
   mesh.material.dispose();
  }
  effects.clear();
  for(const light of lights)light.dispose();
  lights.length=0;
  materials.clear();
  meshes.clear();
 }
 return {materials,meshes,effects,lights,fixedLightSlots,detach,dispose};
}

const corner=[0,1,2,0,2,3];
function storage(THREE,vertices,facing){
 const geometry=new THREE.BufferGeometry();
 function attribute(name,size){
  const buffer=new THREE.BufferAttribute(new Float32Array(vertices*size),size);
  if(name!=='uv')buffer.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute(name,buffer);
  return buffer;
 }
 attribute('position',3);
 const uv=attribute('uv',2);
 for(let i=0;i<vertices;i+=6)uv.array.set([0,0,0,1,1,1,0,0,1,1,1,0],i*2);
 if(facing)attribute('beamAxis',4);
 attribute('portDistance',2);
 attribute('route',2);
 return geometry;
}

/** One draw per beam layer and wavelength. A single upload includes the
 *  signed distances to both ports and the preview mask for every span. */
export function createBeamBatcher(THREE,parent,cache=null){
 const ribbons=new Map();
 const masks=[];
 function addRibbon(a,b,width,orientation,material,order=6,ports=null,coverage=null){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  const lengthSq=dx*dx+dy*dy+dz*dz;
  if(lengthSq<1e-6)return;
  const facing=orientation==='camera';
  let batch=ribbons.get(material);
  if(!batch){
   batch={parts:[],routes:[],facing,order};
   ribbons.set(material,batch);
  }
  // The caller moves both endpoints down to the deck after the first
  // two layers. Snapshot coordinates, without cloning six vectors per quad.
  let sx=0,sy=0,sz=0;
  if(orientation==='vertical')sy=width*.5;
  else if(!facing){
   const half=width*.5/(Math.sqrt(dx*dx+dz*dz)||1);
   sx=-dz*half;
   sz=dx*half;
  }
  batch.parts.push({ax:a.x,ay:a.y,az:a.z,bx:b.x,by:b.y,bz:b.z,
   dx,dy,dz,sx,sy,sz,width,ports,length:Math.sqrt(lengthSq)});
  batch.routes.push(coverage);
 }
 function flush(){
  let drawCalls=0,segments=0;
  for(const [material,{parts,routes,facing,order}] of ribbons){
   const count=parts.length*6;
   let mesh=cache?.meshes.get(material);
   if(!mesh){
    mesh=new THREE.Mesh(storage(THREE,count,facing),material);
    mesh.frustumCulled=false;
    mesh.renderOrder=order;
    mesh.name='batched-laser-ribbon';
    cache?.meshes.set(material,mesh);
   }else if(mesh.geometry.attributes.position.count<count){
    const previous=mesh.geometry.attributes.position.count;
    mesh.geometry.dispose();
    mesh.geometry=storage(THREE,Math.max(count,previous*2),facing);
   }
   const geo=mesh.geometry;
   const {position,beamAxis,portDistance,route}=geo.attributes;
   masks.push({routes,route});
   for(let i=0;i<parts.length;i++){
    const p=parts[i],span=routes[i];
    for(let k=0;k<6;k++){
     const v=i*6+k,index=corner[k],left=index<2,sign=index===0||index===3?-1:1;
     position.setXYZ(v,(left?p.ax:p.bx)+sign*p.sx,(left?p.ay:p.by)+sign*p.sy,(left?p.az:p.bz)+sign*p.sz);
     if(facing)beamAxis.setXYZW(v,p.dx,p.dy,p.dz,p.width);
     const along=left?0:p.length;
     portDistance.setXY(v,along-(p.ports?.[0]??-4),p.length-along-(p.ports?.[1]??-4));
     route.setXY(v,span?(left?span.from:span.to):0,0);
    }
   }
   // Three computes the transparent sort centre from the entire attribute,
   // including unused capacity. Keep its tail inside the current bounds.
   for(let i=count;i<position.count;i++)position.copyAt(i,position,0);
   geo.boundingSphere=null;
   geo.setDrawRange(0,count);
   position.needsUpdate=portDistance.needsUpdate=route.needsUpdate=true;
   if(facing)beamAxis.needsUpdate=true;
   parent.add(mesh);
   drawCalls++;
   segments+=parts.length;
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
