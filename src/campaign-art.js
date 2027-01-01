import {CAMPAIGN_FOOTING_Y,scenerySeed} from './campaign-worlds.js';
import {mountCourt} from './court-materials.js';
import {mountOreRopeway} from './forge-ropeway.js';
import {mountFinishingPress} from './forge-press.js';
import {applyPanelSurface} from './panel-surface.js';
import {finishTable,loadWorkshop,mountVerge,workshopPaint} from './optical-workshops.js';
import {createGrottoPool,finishGrottoRock} from './grotto-surface.js';
import {createBiomeBasin} from './biome-basin.js';
import {applyOpticFinish} from './optic-textures.js';
import {applyLandmarkFinish,createSurveyLights,createVentPlumes,ventMouths} from './landmark-surfaces.js';
import {applyJellyPulse,applyMantaMotion,createSeawater,createBubbleStream,deepWater,swimManta} from './seawater.js';
import {createScenicDrift} from './scenic-drift.js';
import {createCampaignTraffic} from './campaign-traffic.js';
import {finishTerrain} from './terrain-surface.js';
import {coatLandscapeGlass} from './landscape-glass.js';
import {createScenicProbe} from './scenic-probe.js';
import {animateVegetation} from './vegetation-motion.js';
import {createGroundContact} from './scree.js';
import {createGardenLighting} from './garden-lighting.js';
import {createGrottoLighting} from './grotto-lighting.js';
import {createFrostLighting} from './frost-lighting.js';
import {createForgeLighting} from './forge-lighting.js';
import {createSanctuaryLighting} from './sanctuary-lighting.js';
import {galleryBase,loadPierGallery,mountServiceRing} from './station-gallery.js';
import {lightGallery} from './gallery-light.js';
import {mountPierAtmosphere} from './pier-atmosphere.js';
import {exhibits,mountExhibit} from './kinetic-stations.js';
import {loadAtelier,mountAtelier,mounts} from './atelier.js';
import {mountFitting,seats} from './landmark-fittings.js';
import {mountShore} from './shorelines.js';
import {mountHorizon} from './horizons.js';
import {mountWatershed,skylineAir,skylineTint} from './watershed.js';

const scenery=import.meta.glob('../assets/models/scenery/*.glb',{eager:true,import:'default',query:'?url'});
const platforms=import.meta.glob('../assets/models/overhaul-platform-*.glb',{eager:true,import:'default',query:'?url'});
const urlFor=(base,id)=>base['../assets/models/'+id+'.glb'];
const atmosphereKinds={sunset:1,cavern:2,aurora:3,embers:4,current:5,twilight:6};
const pivotNames={calibration:'Calibration_Pivot',waterwheel:'Sluice_Wheel',radiometer:'Radiometer_Pivot',outlet:'Outlet_rotor',corer:'Coring_spindle',blastFan:'Blast_impeller',orrery:'Orrery_spindle',clepsydra:'Clepsydra_pointer'};

function sequence(seed){
 let state=seed;
 return ()=>{
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return state/4294967296;
 };
}

export function gradientSky(THREE){
 const uniforms={
  dark:{value:new THREE.Color()}, glow:{value:new THREE.Color()},
  kind:{value:0}, time:{value:0},bankMist:{value:new THREE.Color(0)}
 };
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),new THREE.ShaderMaterial({
  uniforms,depthWrite:false,side:THREE.BackSide,
  vertexShader:`
   varying vec3 direction;
   void main(){
    direction=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
    gl_Position.z=gl_Position.w;
   }`,
  fragmentShader:`
   ${deepWater}
   ${skylineAir}
   uniform vec3 bankMist;
   varying vec3 direction;
   uniform vec3 dark, glow;
   uniform float kind,time;
   float hash2(vec2 cell){
    vec3 p=fract(cell.xyx*.1031);
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
   }
   // Each octave spans an integer number of cells around the horizon.
   // Wrap both neighbours before hashing, including the last-to-first pair.
   float noise2(vec2 p,float period){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    vec2 columns=mod(i.xx+vec2(0.,1.),period);
    vec2 a=vec2(columns.x,i.y),b=vec2(columns.y,i.y);
    return mix(mix(hash2(a),hash2(b),f.x),
               mix(hash2(a+vec2(0.,1.)),hash2(b+vec2(0.,1.)),f.x),f.y);
   }
   float veil(float turn,float height,float drift,vec3 cycles){
    vec3 x=turn*cycles+drift*vec3(1.,2.04,5.17);
    return .58*noise2(vec2(x.x,height),cycles.x)
          +.28*noise2(vec2(x.y,height*2.04)+7.,cycles.y)
          +.14*noise2(vec2(x.z,height*5.17)-2.,cycles.z);
   }
   void main(){
    vec3 ray=normalize(direction);
    float elevation=(ray.y+.38)*2.45;
    float horizon=exp(-elevation*elevation);
    float atmosphere=horizon*(.29+.31*smoothstep(-.8,.9,ray.x));
    float angle=dot(ray.xz,ray.xz)<1.e-10?0.:atan(ray.x,ray.z);
    float turn=angle*.15915494309;
    float pole=1.-smoothstep(.93,1.,abs(ray.y));
    float clouds=mix(.5,veil(turn,ray.y*12.,time*.012,vec3(19.,39.,98.)),pole);
    vec3 color=mix(dark,glow,atmosphere*(.63+.37*clouds));
    if(kind==1.){
     float facing=dot(ray,normalize(vec3(.76,-.40,-.60)));
     float sunset=exp(-(1.-facing)*16.)*.54+exp(-(1.-facing)*102.)*.37;
     float disk=smoothstep(.99955,.99982,facing);
     color+=vec3(.85,.39,.17)*(sunset+disk*1.29)*(1.-.31*clouds);
     color+=vec3(.16,.076,.034)*smoothstep(.34,.8,clouds)*horizon;
    }else if(kind==2.){
     // Skylight enters through a fissure high beyond the playable deck.
     float across=ray.x*.73+ray.z*.68;
     float upwell=exp(-6.*(ray.y+.57)*(ray.y+.57));
     float cleft=across-.48*ray.y-.49;
     float spill=exp(-5.*cleft*cleft);
     float shafts=exp(-75.*cleft*cleft)+.50*exp(-180.*(cleft+.28)*(cleft+.28));
     color=mix(dark,glow,.05+.29*upwell*clouds)+upwell*spill*vec3(.034,.058,.114);
     color+=vec3(.017,.031,.056)*upwell*shafts*(.49+.61*clouds);
    }else if(kind==3.){
     float drift=.13*sin(time*.16);
     float fold=.048*sin(angle*4.+drift)+.023*sin(angle*9.+.28+drift);
     float base=ray.y+.51+fold;
     float filaments=noise2(vec2(turn*289.+drift,ray.y*4.+time*.063),289.);
     float ribbon=smoothstep(-.046,.001,base)*exp(-23.*max(0.,base));
     float higher=base-.098-.026*sin(angle*8.-drift);
     float afterglow=smoothstep(-.059,.016,higher)*exp(-26.*max(0.,higher));
     float reach=.29+.71*smoothstep(-.52,.64,ray.x);
     color+=reach*(vec3(.025,.169,.130)*ribbon*(.56+.63*filaments)
                +vec3(.070,.064,.149)*afterglow*(.32+.52*filaments));
     vec2 cells=vec2(turn*2476.,ray.y*288.);
     float pin=1.-smoothstep(.085,.205,length(fract(cells)-.5));
     float stars=step(.990,hash2(floor(cells)))*pin*smoothstep(-.49,-.24,ray.y);
     color+=vec3(.19,.23,.34)*stars*pole;
    }else if(kind==4.){
     float heat=pow(clouds,2.65)*exp(-8.*abs(ray.y+.40));
     float soot=veil(turn,ray.y*17.,.06*time,vec3(50.,103.,260.));
     float smoke=pole*smoothstep(.26,.78,soot)*exp(-12.*abs(ray.y+.39+.12*sin(angle*4.)));
     color+=vec3(.119,.037,.017)*heat+vec3(.092,.034,.027)*smoke;
    }else if(kind==5.){
     float longitude=ray.x*.81+ray.z*.58;
     float surface=smoothstep(-.77,.05,ray.y);
     float openWater=longitude-.38;
     float water=surface*exp(-2.8*openWater*openWater);
     float drift=longitude-.57*ray.y-.011*sin(time*.38);
     float shaftA=drift-.33,shaftB=drift-.59;
     float shafts=.69*exp(-73.*shaftA*shaftA)+.47*exp(-171.*shaftB*shaftB);
     float filaments=pow(.5+.5*cos(31.*drift+2.5*clouds),5.);
     float wavefront=smoothstep(.42,.87,veil(longitude,11.*ray.y+time*.053,0.,vec3(13.,27.,67.)));
     color=mix(dark,glow,.11+.30*surface*clouds);
     color+=vec3(.024,.112,.142)*water*(.63+.64*shafts+.18*filaments);
     color+=vec3(.009,.053,.075)*water*wavefront;
     color=mix(deepWaterColor(ray),color,smoothstep(-.23,.02,ray.y));
    }else if(kind==6.){
     color+=vec3(.06,.052,.12)*horizon*clouds;
    }
    if(bankMist.g>0.)color=skylineAir(color,ray,bankMist,time,1.);
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }));
 mesh.name='Campaign world atmosphere';mesh.renderOrder=-100;mesh.frustumCulled=false;mesh.visible=false;
 return mesh;
}

/** Lazy family cache. Returning to a level just repositions existing objects. */
export function createCampaignArt(THREE,scene,world,{loader,onReady,lightSupport}){
 const sky=gradientSky(THREE);
 scene.add(sky);
 const cache=new Map(),sources=new Map();
 const tint=new THREE.Color(),white=new THREE.Color(0xffffff);
 const dummy=new THREE.Object3D(),instanceMatrix=new THREE.Matrix4();
 let requested=null,active=null;
 const load=url=>{
  if(!sources.has(url))sources.set(url,loader.loadAsync(url).then(result=>result.scene));
  return sources.get(url);
 };
 function sync(){
  // Invisible children still participate in Three's matrix traversal on
  // every render (including reflections). Keep inactive roots off the scene.
  if(active&&active!==requested){
   active.root.visible=false;
   world.remove(active.root);
  }
  active=requested?.status==='ready'?requested:null;
  sky.visible=Boolean(active);
  if(!active)return;
  const {definition,root}=active;
  if(root.parent!==world)world.add(root);
  root.visible=true;
  // The dome sits at far depth. In the challenge harbours the solid
  // shore and water can reject most sky fragments before shading.
  sky.renderOrder=definition.region||definition.air==='aurora'?100:-100;
  const {dark,glow,kind}=sky.material.uniforms;
  dark.value.setHex(definition.sky);
  glow.value.setHex(definition.haze);
  sky.material.uniforms.bankMist.value.setHex(skylineTint(definition.id)??0);
  kind.value=atmosphereKinds[definition.air]??0;
 }
 function mountPlatform(record,base,kit,{garden,cavern,sanctuary,forge,ocean}={}){
  const {root,definition}=record;
  record.platform=base.clone(true);
  record.platform.position.y=-3.768;
  mountVerge(THREE,root,kit);
  const enamel=workshopPaint[definition.deck];
  const frame={'Main cladding':'Naval enamel','Brackets and fasteners':'Copper fittings',
   'Undercarriage strut':'Titanium chamfers'};
  const materials=new Map();
  record.platform.traverse(node=>{
   if(!node.isMesh)return;
   const material=node.material;
   const playFace=['Uniform playing surface','Machined upper bevel','Inlay seam'].includes(material.name);
   node.receiveShadow=(!ocean&&!sanctuary)||playFace;
   node.castShadow=material.name==='Load-bearing plinth'||material.name==='Main cladding';
   if(!materials.has(material)){
    const paint=material.clone();
    if(frame[material.name]&&enamel){
     paint.color.lerp(tint.setHex(enamel[frame[material.name]]),definition.masonry?.45:.76);
     paint.roughness=.43;
    }
    if(material.name==='Uniform playing surface'||material.name==='Machined upper bevel'){
     paint.color.multiplyScalar(definition.face);
     if(definition.deckTint)paint.color.multiply(tint.setHex(definition.deckTint));
    }
    if(material.name==='Inlay seam')paint.color.multiplyScalar(definition.groove);
    if(material.name==='Uniform playing surface'){
     applyPanelSurface(THREE,paint,definition.finish??definition.id,sanctuary?.031:undefined);
     finishTable(paint,definition.deck,record.scenicTime);
    }
    garden?.(paint,'deck');
    cavern?.(paint,'deck');
    sanctuary?.(paint,playFace?'deck':undefined);
    if(!playFace){
     forge?.(paint);
     ocean?.(paint);
    }
    materials.set(material,paint);
   }
   node.material=materials.get(material);
  });
  root.add(record.platform);
 }
 function mountDust(record){
  const {root,definition}=record;
  const positions=new Float32Array(33*3);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  record.dust=new THREE.Points(geometry,new THREE.PointsMaterial({
   color:definition.dust,size:definition.id==='frost'?.16:.115,
   depthWrite:false,transparent:true,opacity:.52
  }));
  root.add(record.dust);
 }
 function setup(record,base,scatter,fixtures,foundation,trafficModel,kit,gallery,exhibit,ridges,atelier){
  const {definition,root}=record;
  const plantings=definition.scatter?.[3];
  const probe=createScenicProbe(THREE,definition.id);
  root.add(mountWatershed(THREE,ridges,definition.id,record.scenicTime));
  const garden=definition.id==='heliostat'?createGardenLighting(THREE,record.scenicTime):null;
  const cavern=definition.id==='grotto'?createGrottoLighting(THREE,record.scenicTime):null;
  const glacier=definition.id==='frost'?createFrostLighting(THREE,record.scenicTime):null;
  const forge=definition.id==='forge'?createForgeLighting(THREE,record.scenicTime):null;
  const rayShadow=definition.id==='abyss'?{value:new THREE.Vector3()}:null;
  if(rayShadow)record.rayRight={value:new THREE.Vector2(1,0)};
  const ocean=rayShadow?createSeawater(THREE,record.scenicTime,rayShadow,record.rayRight):null;
  const sanctuary=definition.id==='sanctuary'?createSanctuaryLighting(THREE,record.scenicTime):null;
  if(trafficModel){
   record.traffic=createCampaignTraffic(THREE,trafficModel,definition.traffic);
   root.add(record.traffic.root);
  }
  const groundContact=createGroundContact(THREE,definition.id,record.traffic?.shadow);
  mountPlatform(record,base,kit,{garden,cavern,sanctuary,forge,ocean});
  if(foundation){
   const supports=foundation.clone(true),colors=definition.footing;
   supports.position.y=CAMPAIGN_FOOTING_Y;
   supports.traverse(node=>{
    if(!node.isMesh)return;
    if(colors){
     const suffix=node.material.name.split(' ').at(-1);
     const color=colors[suffix];
     if(color!==undefined){
      node.material=node.material.clone();node.material.color.setHex(color);
      garden?.(node.material);
      cavern?.(node.material,'arcade');
      glacier?.(node.material);
      forge?.(node.material);
      ocean?.(node.material);
      sanctuary?.(node.material);
     }
    }
    node.receiveShadow=!forge&&!ocean&&!sanctuary;
    node.castShadow=node.receiveShadow;
   });
   root.add(supports);
  }
  gallery?.traverse(node=>{
   if(!node.isMesh)return;
   const finish=node.material;
   garden?.(finish);
   cavern?.(finish,'arcade');
   glacier?.(finish);
   forge?.(finish);
   ocean?.(finish);
   sanctuary?.(finish);
   probe.apply(finish);
   lightGallery(finish,definition.id,record.scenicTime);
   lightSupport?.(finish);
  });
  mountServiceRing(THREE,root,gallery,galleryBase(definition.id));
  record.pierAtmosphere=mountPierAtmosphere(THREE,root,definition.id,record.scenicTime);
  record.pool=definition.id==='grotto'?createGrottoPool(THREE,probe.uniforms):createBiomeBasin(THREE,definition.id);
  if(record.pool)root.add(record.pool);
  // Fixtures share their own finishes and glass pass, separate from the board.
  const materials=new Map();
  record.props=fixtures.map((source,i)=>{
   const [id,anchor,scale,yaw,role]=definition.models[i];
   const mesh=source.clone(true);
   const terrain=/(basalt|reef|escarpment|icefall|buttress|terrain|lava-runs|caldera)$/.test(id);
   if(role!=='horizon'){
    mesh.traverse(node=>{
     if(!node.isMesh)return;
     if(!materials.has(node.material)){
      const finish=node.material.clone();
      if(!applyLandmarkFinish(THREE,finish,record.scenicTime)&&id!=='frost-icefall'){
       if(terrain||finish.name==='Amethyst growth faces'||(definition.masonry&&/ (body|bevel|substructure)$/.test(finish.name))){
        finishGrottoRock(THREE,finish,definition.surface);
       }else if(node.geometry.getAttribute('uv')&&/ (body|bevel)$/.test(finish.name)){
        applyOpticFinish(THREE,finish,'brushed');
       }
      }
      if(role==='ground')finishTerrain(THREE,finish,definition.id);
      garden?.(finish);
      cavern?.(finish,id);
      glacier?.(finish);
      forge?.(finish);
      sanctuary?.(finish);
      if(role==='jelly')applyJellyPulse(finish,record.scenicTime);
      else if(ocean){
       if(role==='manta')applyMantaMotion(finish,record.scenicTime);
       ocean(finish);
      }
      animateVegetation(finish,record.scenicTime);
      groundContact(finish,id,role);
      probe.apply(finish);
      materials.set(node.material,finish);
     }
     node.material=materials.get(node.material);
    });
   }
   mesh.position.fromArray(anchor);
   if(role==='manta')rayShadow.value=mesh.position;
   mesh.rotation.y=yaw;
   if(Array.isArray(scale))mesh.scale.fromArray(scale);
   else mesh.scale.setScalar(scale);
   if(role==='horizon'){
    const horizon=new Map();
    mesh.traverse(node=>{
     if(!node.isMesh)return;
     if(!horizon.has(node.material)){
      const color=node.material.color.clone().lerp(tint.setHex(definition.fog),.91);
      horizon.set(node.material,new THREE.MeshBasicMaterial({color}));
     }
     node.material=horizon.get(node.material);
    });
   }
   mesh.traverse(node=>{
    if(!node.isMesh)return;
    // Landscapes with baked light already include the static silhouettes.
    node.receiveShadow=role!=='ground'&&!glacier&&!forge&&!ocean&&!sanctuary;
    node.castShadow=node.receiveShadow&&!['horizon','ground','jelly','manta','grass'].includes(role)&&!terrain;
   });
   if(role==='corer')mesh.traverse(node=>{
    if(node.material?.transparent)node.castShadow=false;
   });
   if(role==='vent')mesh.add(createVentPlumes(THREE,record.scenicTime));
   if(id==='forge-tapping-furnace'){
    for(const origin of [[-1.04,15.72,-7.94],[1.34,13.43,-7.08]]){
     mesh.add(createScenicDrift(THREE,record.scenicTime,{
      origin,spread:[.64,.27,.54],travel:[3.7,4.7,.32],count:21,
      size:1.55,length:2.55,tint:0xa699ab,opacity:.115,rate:.28
     }));
    }
   }
   // Local coordinates of the orange outlet on the polar lab roof.
   if(id==='frost-optical-lab')mesh.add(createScenicDrift(THREE,record.scenicTime,{
    origin:[3.46,8.39,-1.34],spread:[.12,.10,.10],travel:[1.58,.65,-.26],
    count:14,size:.50,length:.74,tint:0xd9efff,opacity:.135,rate:.59
   }));
   if(id==='abyss-vent-reef')mesh.add(createBubbleStream(THREE,record.scenicTime,ventMouths,5.6));
   if(id==='abyss-observatory')mesh.add(createBubbleStream(THREE,record.scenicTime,[[-2.27,4.43,-.14]],4.7));
   if(role==='survey')mesh.add(createSurveyLights(THREE));
   root.add(mesh);
   const pivotName=pivotNames[role];
   const pivot=pivotName?mesh.getObjectByName(pivotName):null;
   // The prism pitches about its local axle after the permanent yaw of its seat.
   if(role==='calibration')pivot.rotation.reorder('YXZ');
   const moon=role==='orrery'?pivot.getObjectByName('Lunar_carriage'):null;
   if(['outlet','corer','blastFan','orrery','clepsydra'].includes(role))pivot.traverse(node=>{if(node.isMesh)node.castShadow=false});
   const ropeway=role==='ropeway'?mountOreRopeway(mesh):null;
   const press=role==='press'?mountFinishingPress(mesh):null;
   return {mesh,id,anchor,yaw,role,pivot,moon,ropeway,press};
  });

  const spec=exhibits[definition.id];
  const host=spec.host?record.props.find(prop=>prop.id===spec.host).mesh:root;
  const receivers=record.props.filter(prop=>spec.nearby?.includes(prop.id));
  const finishes=new Set();
  exhibit.traverse(node=>{
   if(!node.isMesh||finishes.has(node.material))return;
   finishes.add(node.material);
   garden?.(node.material);
   cavern?.(node.material,spec.model);
   glacier?.(node.material);
   forge?.(node.material);
   sanctuary?.(node.material);
   ocean?.(node.material);
  });
  record.exhibit=mountExhibit(THREE,definition.id,exhibit,host,receivers);
  // The outside pane attenuates the work light behind it as well as the
  // static scene. Install it after the lamp and its animated receiver.
  for(const material of materials.values())coatLandscapeGlass(THREE,material,record.scenicTime);
  const support=record.props.find(prop=>prop.id===mounts[definition.id].host).mesh;
  record.atelier=mountAtelier(THREE,definition.id,atelier.main,support,record.scenicTime);
  const seat=record.props.find(prop=>prop.id===seats[definition.id].host);
  mountFitting(THREE,definition.id,atelier.fitting,seat.mesh,record.scenicTime);
  mountShore(THREE,definition.id,root,atelier.shore,record.scenicTime);
  record.horizon=mountHorizon(THREE,definition.id,root,atelier.horizon,record.scenicTime);
  record.acoustics={seconds:0,traffic:record.traffic,
   extra:record.props.find(p=>p.role==='manta'||p.id==='frost-icefall'||p.role==='press')?.mesh,
   furnace:record.props.find(p=>p.id==='forge-tapping-furnace')?.mesh};
  record.plantingSurfaces=plantings?record.props.filter(prop=>prop.id==='garden-terrace').map(prop=>prop.mesh):[];
  record.instances=[];
  scatter?.updateMatrixWorld(true);
  scatter?.traverse(node=>{
   if(!node.isMesh)return;
   const mesh=new THREE.InstancedMesh(node.geometry,node.material,plantings?.length??14);
   mesh.name=node.name;
   record.instances.push({mesh,base:node.matrixWorld.clone()});
   root.add(mesh);
  });
  mountDust(record);
 }
 function layout(record,seed){
  if(record.lastSeed===seed)return;
  record.lastSeed=seed;
  const rand=sequence(seed);
  if(record.definition.scatter)placeScatter(record,rand);
  const position=record.dust.geometry.attributes.position;
  for(let i=0;i<position.count;i++){
   const angle=rand()*Math.PI*2,radius=18+rand()*17;
   position.setXYZ(i,Math.cos(angle)*radius,-6+rand()*10,Math.sin(angle)*radius);
  }
  position.needsUpdate=true;record.dust.geometry.computeBoundingSphere();
 }
 function placeScatter(record,rand){
  const [,scale,color,plantings]=record.definition.scatter;
  tint.setHex(color).lerp(white,.77);
  for(const mesh of record.plantingSurfaces)mesh.updateWorldMatrix(true,true);
  const ground=plantings?new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0)):null;
  let count=0;
  for(let i=0;i<(plantings?.length??14);i++){
   if(plantings){
    const [x,z]=plantings[i];
    ground.ray.origin.set(x,0,z);
    const contact=ground.intersectObjects(record.plantingSurfaces,true)[0];
    if(!contact)continue;
    dummy.position.copy(contact.point);
    dummy.position.y-=.11;
   }else{
    const angle=i*2.399+(rand()-.5)*.49;
    const radius=16.8+rand()*17;
    dummy.position.set(Math.cos(angle)*radius,-7.3+rand()*1.85,Math.sin(angle)*radius);
   }
   dummy.rotation.y=rand()*Math.PI*2;
   dummy.scale.setScalar(plantings?plantings[i][2]*(.83+rand()*.32):scale*(.65+rand()*.55));
   dummy.updateMatrix();
   for(const {mesh,base} of record.instances){
    mesh.setMatrixAt(count,instanceMatrix.multiplyMatrices(dummy.matrix,base));
    mesh.setColorAt(count,tint);
   }
   count++;
  }
  for(const {mesh} of record.instances){
   mesh.count=count;
   mesh.instanceMatrix.needsUpdate=true;
   mesh.instanceColor.needsUpdate=true;
   mesh.computeBoundingSphere();
  }
 }
 async function loadStage(record){
  const {root,definition}=record;
  record.scenicTime={value:0};
  for(const current of definition.currents??[])root.add(createScenicDrift(THREE,record.scenicTime,current));
  const deck=load(urlFor(platforms,'overhaul-platform-'+(definition.platform??definition.deck)));
  const kit=loadWorkshop(definition.deck,loader);
  const props=definition.models.map(([id])=>load(urlFor(scenery,'scenery/'+id)));
  if(definition.region){
   // The districts share the coast's datum and the baked reflection survey.
   const actors=load(urlFor(scenery,'scenery/court-life')).catch(()=>null);
   const beacons=load(urlFor(scenery,'scenery/court-beacons')).catch(()=>null);
   const walls=load(urlFor(scenery,'scenery/court-foundations')).catch(()=>null);
   const skyline=load(urlFor(scenery,'scenery/ridge-'+definition.region)).catch(()=>null);
   const trim=load(urlFor(scenery,'scenery/canopy-'+definition.region)).catch(()=>null);
   const landmark=load(urlFor(scenery,'scenery/hall-'+definition.region)).catch(()=>null);
   const [base,fittings,coast,traffic,lamps,district,bearings,ridge,canopy,hall]=
    await Promise.all([deck,kit,props[0],actors,beacons,props[1],walls,skyline,trim,landmark]);
   mountPlatform(record,base,fittings);
   mountCourt(THREE,record,coast,traffic,lamps,district,bearings,ridge,canopy,hall);
   mountDust(record);
   record.props=[];
   record.acoustics={seconds:0};
   return;
  }
  const scatter=definition.scatter?load(urlFor(scenery,'scenery/'+definition.scatter[0])):null;
  const foundation=load(urlFor(scenery,'scenery/biome-deck-'+(definition.masonry?'arcade':'truss')));
  const traffic=definition.traffic?load(urlFor(scenery,'scenery/'+definition.traffic.model)).catch(()=>null):null;
  const gallery=loadPierGallery(loader,definition.id);
  const exhibit=load(urlFor(scenery,'scenery/'+exhibits[definition.id].model));
  const watershed=load(urlFor(scenery,'scenery/'+definition.id+'-watershed'));
  const atelier=loadAtelier(loader,definition.id);
  const [base,detail,supports,trafficModel,fittings,bays,actor,ridges,workshop,...models]=
   await Promise.all([deck,scatter,foundation,traffic,kit,gallery,exhibit,watershed,atelier,...props]);
  setup(record,base,detail,models,supports,trafficModel,fittings,bays,actor,ridges,workshop);
 }
 function setLevel(definition,campaign,index){
  requested=null;
  if(definition){
   if(!cache.has(definition.id)){
    const root=new THREE.Group();root.name=definition.en;root.visible=false;
    const record={root,definition,status:'loading'};
    cache.set(definition.id,record);
    loadStage(record).then(()=>{
     record.status='ready';
     if(requested===record)layout(record,record.seed);
    }).catch(()=>{record.status='error'}).then(()=>{
     if(requested===record){sync();onReady()}
    });
   }
   requested=cache.get(definition.id);
   requested.seed=scenerySeed(campaign,index);
   if(requested.status==='ready')layout(requested,requested.seed);
  }
  sync();
 }
 function update(seconds,still,camera){
  if(!active)return;
  const t=still?0:seconds;
  active.acoustics.seconds=t;
  active.scenicTime.value=t;
  active.pierAtmosphere?.();
  active.exhibit?.(t);
  active.atelier?.(t);
  active.horizon?.(t);
  active.traffic?.update(seconds,still);
  sky.material.uniforms.time.value=t;
  if(active.pool)active.pool.material.uniforms.seconds.value=t;
  active.dust.rotation.y=t*(active.definition.id==='abyss'?.028:.009);
  for(const {mesh,yaw,role,anchor,pivot,moon,ropeway,press} of active.props){
   if(press)press.update(t);
   if(role==='manta')swimManta(mesh,anchor,t,active.rayRight.value);
   if(ropeway)ropeway.update(t);
   if(role==='iris'||role==='turn')mesh.rotation.y=yaw+Math.sin(t*.26)*.23;
   if(role==='calibration'&&pivot)pivot.rotation.x=Math.sin(t*.43)*.53;
   if(role==='clepsydra')pivot.rotation.y=-t*Math.PI/30;
   // The race feeds the top buckets from local +X toward the millpond at -X.
   if(role==='waterwheel'&&pivot)pivot.rotation.z=t*.34;
   if(role==='radiometer'&&pivot)pivot.rotation.x=Math.sin(t*.32)*.31;
   if(role==='corer')pivot.rotation.y=t*1.72;
   if(role==='blastFan')pivot.rotation.y=t*.83;
   if(role==='orrery'){
    pivot.rotation.y=t*.24;
    moon.rotation.y=t*.37;
   }
   if(role==='outlet')pivot.rotation.y=active.definition.id==='sanctuary'?Math.sin(t*.21)*.72:t*.68;
   if(role==='survey'){
    // Patrol the space between the dock and vent field, with a fixed pose at t = 0.
    const pass=t*.23;
    mesh.position.set(anchor[0]+2.75*Math.sin(pass),anchor[1]+.34*Math.sin(t*.54),anchor[2]+1.56*(1-Math.cos(pass)));
    mesh.rotation.y=yaw+.72*Math.sin(pass-.41)+.29;
    mesh.rotation.z=.10*Math.sin(t*.50);
   }
   if(role==='left'||role==='right'||role==='turn'||role==='iris')
    mesh.visible=mesh.position.x*camera.x+mesh.position.z*camera.z<8;
  }
 }
 return {setLevel,update,get acoustics(){return active?.acoustics},isVisible:()=>Boolean(active),getStatus:()=>requested?.status??null,
  getMotionTimes:()=>({finishTime:active?.scenicTime.value??null,poolTime:active?.pool?.material.uniforms.seconds.value??null,
   visibleTraffic:active?.traffic?.root.visible?active.traffic.root.name:null,
   outletAngle:active?.props.find(prop=>prop.role==='outlet')?.pivot.rotation.y??null,
    corerAngle:active?.props.find(prop=>prop.role==='corer')?.pivot.rotation.y??null,
   blastFanAngle:active?.props.find(prop=>prop.role==='blastFan')?.pivot.rotation.y??null,
   pressTravel:active?.props.find(prop=>prop.press)?.press.travel??null,
   ropewayTravel:active?.props.find(prop=>prop.ropeway)?.ropeway.travel??null,
   orreryAngle:active?.props.find(prop=>prop.role==='orrery')?.pivot.rotation.y??null,
   clepsydraAngle:active?.props.find(prop=>prop.role==='clepsydra')?.pivot.rotation.y??null,
   waterwheelAngle:active?.props.find(prop=>prop.role==='waterwheel')?.pivot?.rotation.z??null,
   radiometerAngle:active?.props.find(prop=>prop.role==='radiometer')?.pivot?.rotation.x??null})};
}
