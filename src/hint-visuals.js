// One persistent set of overlays. Ghost meshes borrow the optical catalogue's
// geometry. Nothing joins the picking lists, the physical board or the tray.
export function createHintVisuals(THREE,parent,vec,clone){
 const group=new THREE.Group();
 parent.add(group);
 function overlay(geometry,color,opacity){
  const material=new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,depthTest:false});
  const mesh=new THREE.Mesh(geometry,material);
  mesh.rotation.x=-Math.PI/2;
  mesh.renderOrder=19;
  group.add(mesh);
  return mesh;
 }
 const crystal=overlay(new THREE.RingGeometry(.53,.61,48),0xffd685,.92);
 const area=overlay(new THREE.RingGeometry(1.43,1.52,64),0x92eaff,.76);
 const lane=new THREE.Group();
 const strip=new THREE.PlaneGeometry(1,.066);
 for(const side of [-1,1]){
  const rail=overlay(strip,0xffbc47,.94);
  rail.position.z=side*.184;
  lane.add(rail);
 }
 group.add(lane);
 const ghost=new THREE.Group();
 const glass=new THREE.MeshStandardMaterial({color:0x79d9ff,emissive:0x124278,
  transparent:true,opacity:.43,depthWrite:false,roughness:.36,metalness:.18});
 group.add(ghost);
 let key;
 function show(hint,deck){
  const h=hint?.crystal,b=hint?.beam,a=hint?.area,m=hint?.preview;
  crystal.visible=!!h;
  if(h)crystal.position.copy(vec(h.x,h.y,.08));
  area.visible=!!a;
  if(a)area.position.copy(vec(a.x,a.y,.09));
  lane.visible=!!b;
  if(b){
   const start=vec(b.x,b.y,.78),end=vec(b.nx,b.ny,.78);
   lane.position.lerpVectors(start,end,.5);
   lane.rotation.y=-Math.atan2(end.z-start.z,end.x-start.x);
   lane.scale.x=start.distanceTo(end);
  }
  const next=m&&[m.type,m.color,deck].join('/');
  if(next!==key){
   ghost.clear();
   key=null;
   const model=m&&clone(m,deck);
   if(model){
    model.traverse(node=>{if(node.isMesh){
     node.material=glass;
     node.castShadow=node.receiveShadow=false;
     node.renderOrder=17;
    }});
    key=next;
    ghost.add(model);
   }
  }
  ghost.visible=Boolean(m&&key);
  if(m){
   ghost.position.copy(vec(m.x,m.y,.095));
   ghost.rotation.y=-m.rot*Math.PI/4;
  }
 }
 show(null);
 return {show,update(time,still){
  const pulse=still?0:Math.sin(time*.004);
  crystal.scale.setScalar(1+.075*pulse);
  glass.opacity=.44+.06*pulse;
 }};
}
