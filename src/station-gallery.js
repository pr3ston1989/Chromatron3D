import {CAMPAIGN_FOOTING_Y} from './campaign-worlds.js';

export const stationGalleryUrl=new URL('../assets/models/scenery/station-service-gallery.glb',import.meta.url).href;
export const dishUrl=new URL('../assets/models/scenery/observatory-feed-dish.glb',import.meta.url).href;
export const reelUrl=new URL('../assets/models/scenery/shipyard-umbilical-reel.glb',import.meta.url).href;
export const radiatorUrl=new URL('../assets/models/scenery/observatory-radiator.glb',import.meta.url).href;
export const manifoldUrl=new URL('../assets/models/scenery/shipyard-manifold.glb',import.meta.url).href;

// Keep the coping level even where the toe extends below the usual plinth.
export function galleryBase(world){
 if(world==='observatory'||world==='shipyard')return -3.50;
 const depth=world==='forge' ? 1.26 : world==='sanctuary' ? .55 : 0;
 return CAMPAIGN_FOOTING_Y-depth;
}

// Each asset contains one elevation. The same transform is used for the
// four faces of the land piers and for the orbital docking bays.
export function loadPierGallery(loader,world){
 const url=new URL(`../assets/models/scenery/${world}-gallery.glb`,import.meta.url);
 const corner=new URL(`../assets/models/scenery/${world}-corbel.glb`,import.meta.url);
 const lantern=new URL(`../assets/models/scenery/${world}-lantern.glb`,import.meta.url);
 const bridge=new URL(`../assets/models/scenery/${world}-span.glb`,import.meta.url);
 const sill=loader.loadAsync(bridge.href).catch(error=>{
  console.warn('Gallery bridge unavailable',world,error);
  return null;
 });
 const centre=loader.loadAsync(lantern.href).catch(error=>{
  console.warn('Pier light unavailable',world,error);
  return null;
 });
 const fitting=loader.loadAsync(corner.href).catch(error=>{
  console.warn('Corner unavailable',world,error);
  return null;
 });
 return Promise.all([loader.loadAsync(url.href),fitting,centre,sill]).then(([asset,part,light,span])=>{
  if(span){
   span.scene.position.y=-3.50-galleryBase(world);
   asset.scene.add(span.scene);
  }
  if(light){
   light.scene.position.set(0,-3.50-galleryBase(world),10.65);
   asset.scene.add(light.scene);
  }
  if(part){
   part.scene.position.set(10.02,-3.50-galleryBase(world),10.02);
   part.scene.rotation.y=Math.PI/4;
   asset.scene.add(part.scene);
  }
  return asset.scene;
 }).catch(error=>{
  console.warn('Gallery unavailable',world,error);
  return null;
 });
}

// Each quadrant has two hangers sunk into the plinth. The gap between
// quadrants keeps the four existing corner shoes and their braces clear.
export function mountServiceRing(THREE,parent,source,y){
 if(!source)return;
 const rotation=new THREE.Matrix4(),instance=new THREE.Matrix4();
 source.updateMatrixWorld(true);
 source.traverse(node=>{
  if(!node.isMesh)return;
  const rail=new THREE.InstancedMesh(node.geometry,node.material,4);
  for(let i=0;i<4;i++){
   rotation.makeRotationY(i*Math.PI/2);
   rail.setMatrixAt(i,instance.multiplyMatrices(rotation,node.matrixWorld));
  }
  rail.position.y=y;
  rail.receiveShadow=true;
  rail.computeBoundingSphere();
  parent.add(rail);
 });
}
const equipmentUrls={
 observatory:new URL('../assets/models/scenery/observatory-solar-table.glb',import.meta.url).href,
 shipyard:new URL('../assets/models/scenery/shipyard-pallet-cradle.glb',import.meta.url).href
};

// The mounting heels penetrate the hull. The moving head projects beyond its
// north sill, inside the narrow strip visible above the board on a portrait map.
export function mountEdgeMachine(parent,model,world){
 const observatory=world==='observatory';
 model.position.set(observatory?3.5:3.35,-3.15,-9.48);
 model.rotation.y=Math.PI;
 parent.add(model);
 const head=model.getObjectByName(observatory?'Dish_azimuth':'Reel_drum');
 head.rotation.order='YXZ';
 model.traverse(part=>{if(part.isMesh)part.receiveShadow=true});
 head.traverse(part=>{if(part.isMesh)part.castShadow=false});
 if(observatory){
  head.rotation.x=.58;
  return seconds=>{head.rotation.y=.3+.84*Math.sin(seconds*.22)};
 }
 return seconds=>{head.rotation.x=2.6*Math.sin(seconds*.35)};
}

export async function loadStationGallery(loader,world){
 const [gallery,bay]=await Promise.all([stationGalleryUrl,equipmentUrls[world]].map(url=>loader.loadAsync(url)));
 bay.scene.position.set(-1.0,0,1.78);
 gallery.scene.add(bay.scene);
 return gallery.scene;
}

export function dryDockRailEnds(THREE,dock){
 const landing=dock.localToWorld(new THREE.Vector3(-6.90,.35,2.18));
 return [[9.25,landing.y,landing.z],landing.toArray()];
}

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
 const tracking=model.getObjectByName('Tracking_wings'),sled=model.getObjectByName('Freight_sled');
 const railCentre=sled?.position.z;
 return seconds=>{
  if(carriage)carriage.position.x=-8*Math.cos(seconds*Math.PI/12);
  if(tracking)tracking.rotation.x=.25+.42*Math.sin(seconds*.22);
  if(sled)sled.position.z=railCentre+.73*Math.sin(seconds*.46);
 };
}
