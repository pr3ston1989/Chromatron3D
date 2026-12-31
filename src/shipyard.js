import {chondriteURL,mountOuterTrail} from './orbital-rocks.js';
import {loadKeel,mountKeel} from './orbital-keel.js';
import {scenerySeed} from './campaign-worlds.js';
import {applyPanelSurface} from './panel-surface.js';
import {lightShipyard} from './shipyard-lighting.js';
import {lightGallery} from './gallery-light.js';
import {mountPierAtmosphere} from './pier-atmosphere.js';
import {mountExhibit} from './kinetic-stations.js';
import {loadAtelier,mountAtelier} from './atelier.js';
import {mountFitting} from './landmark-fittings.js';
import {mountShore} from './shorelines.js';
import {mountHorizon} from './horizons.js';

import {createOrbitalSky} from './orbital-benchmark.js';
import {applyOpticFinish} from './optic-textures.js';
import {coatLandscapeGlass} from './landscape-glass.js';
import {createScenicDrift} from './scenic-drift.js';
import {createCampaignTraffic,stationFlights} from './campaign-traffic.js';
import {mountSlipway,positionTankCradle,positionYardTug,positionWelder} from './shipyard-slipway.js';
import {dryDockRailEnds,galleryBase,loadPierGallery,loadStationGallery,manifoldUrl,mountEdgeMachine,mountServiceRing,placeStationGallery,reelUrl} from './station-gallery.js';

const terminalUrl=new URL('../assets/models/scenery/shipyard-transfer-dock.glb',import.meta.url).href;
const berthUrl=new URL('../assets/models/scenery/shipyard-cargo-berth.glb',import.meta.url).href;
const slipwayUrl=new URL('../assets/models/scenery/shipyard-slipway.glb',import.meta.url).href;
const refitUrl=new URL('../assets/models/scenery/shipyard-refit.glb',import.meta.url).href;
const outfittingUrl=new URL('../assets/models/scenery/shipyard-outfitting.glb',import.meta.url).href;
const arrayUrl=new URL('../assets/models/scenery/shipyard-array.glb',import.meta.url).href;
const fendersUrl=new URL('../assets/models/scenery/shipyard-fenders.glb',import.meta.url).href;
const tankUrl=new URL('../assets/models/scenery/shipyard-tank-cradle.glb',import.meta.url).href;
const tugUrl=new URL('../assets/models/scenery/shipyard-cargo-tug.glb',import.meta.url).href;
const serviceArmUrl=new URL('../assets/models/scenery/shipyard-service-arm.glb',import.meta.url).href;
const courierUrl=new URL('../assets/models/scenery/ambient-quay-courier.glb',import.meta.url).href;

/** One cached decorative layer, loaded atomically while the regular stage remains playable. */
export function createShipyard(THREE,scene,world,{loader,assets,onReady,lightSupport}){
 const root=new THREE.Group();
 root.name='Orbital Shipyard';
 root.userData.scenicOnly=true;
 root.visible=false;
 const sky=createOrbitalSky(THREE,{planet:[.62,-.762,-.54],sun:[.76,-.245,-.55],moon:[.411,-.245,-.881],dawn:true});
 sky.visible=false;
 scene.add(sky);
 let wanted=false,status='idle',nodes,drift=0;
 const trafficTime={value:0},acoustics={seconds:0};
 const torch={value:new THREE.Vector3()};
 function sync(){
  root.visible=sky.visible=wanted&&status==='ready';
  if(root.visible&&root.parent!==world)world.add(root);
  if(!root.visible&&root.parent===world)world.remove(root);
 }
 function startLoading(){
  status='loading';
  const load=url=>loader.loadAsync(url).then(asset=>asset.scene);
  const kit=[assets.platform,assets.dock,assets.craft,terminalUrl,berthUrl,tugUrl,
   courierUrl,serviceArmUrl,reelUrl,slipwayUrl,fendersUrl,tankUrl,refitUrl,manifoldUrl,outfittingUrl,arrayUrl].map(load);
  Promise.all([...kit,loadStationGallery(loader,'shipyard'),loadPierGallery(loader,'shipyard'),load(chondriteURL),loadKeel(loader,'shipyard'),
   loadAtelier(loader,'shipyard')])
  .then(([platform,dock,scout,terminal,berth,tug,craft,serviceArm,reel,slipway,fenders,tank,refit,manifold,outfitting,array,gallery,bays,rocks,keel,atelier])=>{
   mountServiceRing(THREE,root,bays,galleryBase('shipyard'));
   mountServiceRing(THREE,root,manifold,-7.41);
   platform.position.y=-3.768;
   const finishKeel=mountKeel(THREE,root,keel,'shipyard',trafficTime);
   platform.traverse(node=>{
    if(!node.isMesh)return;
    node.receiveShadow=true;
    const material=node.material;
    node.castShadow=material.name==='Load-bearing plinth'||material.name==='Main cladding';
    if(material.name==='Inlay seam')material.color.setHex(0x3c4b65);
    if(material.name==='Embedded power indicator'){
     material.emissiveIntensity=.08;
     material.color.setHex(0x152139);
    }
    if(material.name==='Machined upper bevel')material.color.setHex(0xbdcde2);
    if(material.name==='Uniform playing surface'){
     material.color.setHex(0x858fa3);
     applyPanelSurface(THREE,material,'shipyard',.037);
     material.metalness=.29;
    }
   });
   const place=(object,x,y,z,scale,yaw)=>{
    object.position.set(x,y,z);object.scale.setScalar(scale);object.rotation.y=yaw;
    root.add(object);
   };
   place(terminal,-5.8,-7.55,-19.5,1.22,0);
   place(outfitting,0,-3.70952,0,1,0);
   place(berth,3.45,-4.95,18.45,1.04,0);
   berth.add(refit.getObjectByName('Dispatch'));
   place(dock,33.2,-4.08,-2.4,1.10,0);
   const radiator=refit.getObjectByName('Radiator');
   place(refit.getObjectByName('Transfer_ring'),0,-5.86,0,1,0);
   dock.add(refit.getObjectByName('Freighter'));
   const welder=refit.getObjectByName('Welding_head');
   dock.add(welder);
   positionWelder(welder,torch.value,0);
   platform.add(refit.getObjectByName('Apron_lights'));
   // Extend the terminal's aft beam, clear of the moving hydrogen tank.
   radiator.position.set(1.09,1.21,-5.17);
   terminal.add(radiator);
   const inspect=mountSlipway(slipway);
   root.add(slipway);
   platform.add(fenders);
   terminal.add(tank);
   positionTankCradle(tank,0);
   for(const base of [dock,berth,terminal,fenders,outfitting])base.traverse(part=>{if(part.isMesh)part.receiveShadow=true});
   // The working rail lands on the near walkway of the dry dock.
   const galleryMotion=placeStationGallery(THREE,root,gallery,...dryDockRailEnds(THREE,dock));
   const reelMotion=mountEdgeMachine(root,reel,'shipyard');
   gallery.getObjectByName('Gallery_carriage').traverse(node=>{if(node.isMesh)node.castShadow=false});
   gallery.getObjectByName('Freight_sled').traverse(node=>{if(node.isMesh)node.castShadow=false});
   terminal.traverse(mesh=>{
    if(!mesh.isMesh)return;
    if(mesh.material.emissive.getHex()>0)mesh.material.emissiveIntensity=.56;
   });
   const gantry=berth.getObjectByName('Cargo_Gantry');
   const gantryOrigin=gantry.position.x;
   for(const [rimZ,end] of [
    [-9.2,terminal.localToWorld(new THREE.Vector3(0,.82,2.22))],
    [9.2,berth.localToWorld(new THREE.Vector3(-.27,.82,-4.04))]
   ]){
    const arm=serviceArm.clone(true),start=new THREE.Vector3(end.x,-3.22,rimZ);
    const direction=end.clone().sub(start);
    arm.position.copy(start).lerp(end,.5);
    arm.scale.x=(direction.length()+.6)/10.66;
    arm.rotation.order='YXZ';
    arm.rotation.y=-Math.atan2(direction.z,direction.x);
    arm.rotation.z=Math.atan2(direction.y,Math.hypot(direction.x,direction.z));
    root.add(arm);
   }
   root.add(platform,scout,tug);
   const finished=new Set();
   const track=mountExhibit(THREE,'shipyard',array,terminal,[{mesh:outfitting}]);
   root.traverse(mesh=>{
    if(!mesh.isMesh||mesh.material.isShaderMaterial||finished.has(mesh.material))return;
    finished.add(mesh.material);
    if(mesh.geometry.getAttribute('uv')&&/ (bevel|body)$/.test(mesh.material.name))
     applyOpticFinish(THREE,mesh.material,'brushed');
    lightShipyard(mesh.material,trafficTime,torch);
    coatLandscapeGlass(THREE,mesh.material,trafficTime);
   });
   bays?.traverse(node=>{
    if(!node.isMesh)return;
    lightGallery(node.material,'shipyard',trafficTime);
    lightSupport?.(node.material);
   });
   finishKeel();
   const scan=mountAtelier(THREE,'shipyard',atelier.main,gantry,trafficTime);
   mountFitting(THREE,'shipyard',atelier.fitting,berth,trafficTime);
   mountShore(THREE,'shipyard',root,atelier.shore,trafficTime);
   mountHorizon(THREE,'shipyard',root,atelier.horizon,trafficTime);
   for(const x of [-1.05,1.05])tug.add(createScenicDrift(THREE,trafficTime,{
    count:12,origin:[x,.37,-1.60],spread:[.16,.15,.13],travel:[0,.03,-1.27],
    tint:0x55c7fc,size:.18,length:.41,opacity:.64,rate:1.65
   }));
   scout.scale.setScalar(1.15);
   scout.rotation.y=-.34;
   const courier=createCampaignTraffic(THREE,craft,stationFlights.shipyard);
   root.add(courier.root);
   acoustics.traffic=courier;
   mountOuterTrail(THREE,root,rocks,true);
   const pierAtmosphere=mountPierAtmosphere(THREE,root,'shipyard',trafficTime);
   nodes={scout,tug,courier,gantry,gantryOrigin,galleryMotion,reelMotion,inspect,tank,welder,pierAtmosphere,track,scan};
   status='ready';
  }).catch(error=>{status='error';console.error('Orbital shipyard',error)}).then(()=>{
   sync();
   onReady();
  });
 }
 function setLevel(enabled,campaign,index){
  wanted=enabled;
  if(wanted)drift=campaign==='demo'?0:scenerySeed(campaign,index)/4294967296-.5;
  if(wanted&&status==='idle')startLoading();
  sync();
 }
 function update(seconds,still){
  if(!root.visible)return;
  const t=still?0:seconds;
  acoustics.seconds=t;
  trafficTime.value=t;
  nodes.pierAtmosphere?.();
  nodes.galleryMotion(t);
  nodes.inspect(t);
  nodes.track(t);
  nodes.scan(t);
  positionWelder(nodes.welder,torch.value,t);
  positionTankCradle(nodes.tank,t);
  nodes.reelMotion(t);
  const {scout,tug,courier,gantry,gantryOrigin}=nodes;
  gantry.position.x=gantryOrigin+2.245*(1-Math.cos(t*.29));
  courier.update(seconds,still);
  scout.position.set(33.2+drift*2.4+Math.sin(t*.13)*3,1.6+Math.sin(t*.24)*.30,-8.7+Math.cos(t*.13)*2.3);
  positionYardTug(tug,t,drift);
 }
 return {setLevel,update,acoustics,isVisible:()=>root.visible,getStatus:()=>status,
  getGantryTravel:()=>root.visible?nodes.gantry.position.x-nodes.gantryOrigin:null};
}
