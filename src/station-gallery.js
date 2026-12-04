export const stationGalleryUrl=new URL('../assets/models/scenery/station-service-gallery.glb',import.meta.url).href;

// The Blender gallery runs along local X, with a deck 0.68 m above its base.
export function placeStationGallery(THREE,parent,model,from,to){
 const start=new THREE.Vector3(...from),end=new THREE.Vector3(...to);
 const span=end.clone().sub(start);
 model.position.copy(start).lerp(end,.5);
 model.scale.x=span.length()/24;
 model.rotation.order='YXZ';
 model.rotation.y=-Math.atan2(span.z,span.x);
 model.rotation.z=Math.atan2(span.y,Math.hypot(span.x,span.z));
 model.traverse(part=>{
  if(part.isMesh){part.castShadow=true;part.receiveShadow=true}
 });
 parent.add(model);
 const carriage=model.getObjectByName('Gallery_carriage');
 return seconds=>{
  if(carriage)carriage.position.x=-8*Math.cos(seconds*Math.PI/12);
 };
}
