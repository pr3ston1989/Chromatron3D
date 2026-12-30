import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {lightGallery,galleryLamp} from '../src/gallery-light.js';
import {mountPierAtmosphere} from '../src/pier-atmosphere.js';
import {keelBase,mountKeel} from '../src/orbital-keel.js';
import {mountWatershed} from '../src/watershed.js';
import {createGroundContact} from '../src/scree.js';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CLASSIC_TYPE_NAMES} from '../src/classic-pieces.js';
import {CAMPAIGN_FOOTING_Y,CAMPAIGN_WORLDS,campaignWorld} from '../src/campaign-worlds.js';
import {GROTTO_POOL_Y} from '../src/grotto-surface.js';
import {mountOuterTrail} from '../src/orbital-rocks.js';
import {weatherField,volumeSwitch} from '../src/scenic-light.js';
import {createCinematicPass} from '../src/cinematic-pass.js';
import {createGardenLighting} from '../src/garden-lighting.js';
import {createSanctuaryLighting} from '../src/sanctuary-lighting.js';
import {createFrostLighting} from '../src/frost-lighting.js';
import {createForgeLighting} from '../src/forge-lighting.js';
import {createGrottoLighting} from '../src/grotto-lighting.js';
import {animateVegetation} from '../src/vegetation-motion.js';
import {mountOreRopeway} from '../src/forge-ropeway.js';
import {mountFinishingPress} from '../src/forge-press.js';
import {mountSlipway,positionTankCradle,positionYardTug,positionWelder} from '../src/shipyard-slipway.js';
import {exhibits,mountExhibit} from '../src/kinetic-stations.js';
import {mountAtelier,mounts} from '../src/atelier.js';
import {swimManta,createSeawater,applyMantaMotion,applyJellyPulse} from '../src/seawater.js';
import {applyLandmarkFinish,createSurveyLights} from '../src/landmark-surfaces.js';
import {dryDockRailEnds,galleryBase,loadPierGallery,loadStationGallery,mountEdgeMachine,mountServiceRing,placeStationGallery} from '../src/station-gallery.js';

const {Box3,Raycaster,Vector3}=THREE;

async function loadScenery([id,anchor=[0,0,0],scale=1,yaw=0]){
  const file=readFileSync(new URL('../assets/models/scenery/'+id+'.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
  scene.position.fromArray(anchor);
  if(Array.isArray(scale))scene.scale.fromArray(scale);
  else scene.scale.setScalar(scale);
  scene.rotation.y=yaw;
  scene.updateMatrixWorld(true);
  return scene;
}

test('garden receiver and cavern objective stay centred on their moving mounts after Blender export',async()=>{
 for(const [id,material,axial] of [['heliostat','Solar furnace aperture',.21],['grotto','Spectrometer objective',.19]]){
  const {host,position,tilt}=exhibits[id];
  const model=await loadScenery([host]);
  const origin=new Vector3(...position),axis=new Vector3(0,1,0).applyAxisAngle(new Vector3(1,0,0),tilt);
  const hit=new Raycaster(origin.clone().add(axis),axis.clone().negate()).intersectObject(model,true)[0];
  assert.equal(hit?.object.material.name,material,id+' centreline');
  assert.ok(Math.abs(1-hit.distance-axial)<.03,id+' focal depth');
  if(id==='grotto'){
   const uv=hit.uv;
   assert.ok(Math.hypot(uv.x,1-uv.y)<.015,'centre of the optical coating');
   const geometry=hit.object.geometry;
   for(let i=0;i<geometry.attributes.position.count;i++){
    const point=new Vector3().fromBufferAttribute(geometry.attributes.position,i).sub(origin);
    const radius=point.addScaledVector(axis,-axis.dot(point)).length()/.56;
    const coords=geometry.attributes.uv;
    assert.ok(Math.abs(radius-Math.hypot(coords.getX(i),1-coords.getY(i)))<.009,'coating follows the tilted lens');
   }
  }
 }
});

test('the ray casts its shadow across the fins and reef animation shares the paused clock',async()=>{
 const anchor=campaignWorld('demo',5).models.find(([id])=>id==='abyss-manta')[1];
 const manta=await loadScenery(['abyss-manta']);
 const right=new THREE.Vector2(),clock={value:0};
 const initial=manta.position.clone();
 for(let i=0;i<=72;i++){
  swimManta(manta,anchor,i/2,right);
  if(!i)initial.copy(manta.position);
  const lateral=new Vector3(1,0,0).applyQuaternion(manta.quaternion);
  const forward=new Vector3(0,0,-1).applyQuaternion(manta.quaternion);
  assert.ok(Math.abs(right.length()-1)<1e-6);
  assert.ok(right.dot(new THREE.Vector2(lateral.x,lateral.z))>.98);
  assert.ok(Math.abs(right.dot(new THREE.Vector2(forward.x,forward.z)))<1e-6);
 }
 assert.ok(manta.position.distanceTo(initial)<1e-5);
 let flecks=0;
 manta.traverse(node=>{
  if(node.material?.name==='Manta opal flecks')flecks+=node.geometry.index.count/3;
 });
 assert.equal(flecks,32*4,'32 hexagonal wing markings');
 for(const [apply,uniform,change] of [[applyMantaMotion,'strokeTime',/objectNormal.xz-=liftSlope/],
                                     [applyJellyPulse,'seaTime',/transformed.xz\+=freeEnd/]]){
  const finish=new THREE.MeshStandardMaterial();
  apply(finish,clock);
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  finish.onBeforeCompile(shader);
  assert.equal(shader.uniforms[uniform],clock);
  assert.match(shader.vertexShader,change);
 }
});

test('campaign ateliers follow their parent, reset their pivots and stay outside the play area',async()=>{
 const budget={observatory:4500,shipyard:4300,frost:5100,forge:4900,heliostat:9400,grotto:4600,sanctuary:5500,abyss:15100};
 const boost=volumeSwitch(THREE);
 const saved=boost.value;
 try{
  for(const {id,models} of CAMPAIGN_WORLDS){
   const spec=mounts[id];
   const actor=await loadScenery([id+'-atelier']);
   const parent=spec.host?await loadScenery(models.find(([name])=>name===spec.host)):new THREE.Group();
   const time={value:0};
   boost.value=false;
   const update=mountAtelier(THREE,id,actor,parent,time);
   assert.equal(actor.parent,parent);
   assert.deepEqual(actor.position.toArray(),spec.position);
   const pivot=spec.pivot&&actor.getObjectByName(spec.pivot);
   const pose=()=>{pivot.updateMatrix();return pivot.matrix.toArray()};
   const initial=pivot&&pose();
   const wake=actor.getObjectByName(id+'-wake');
   assert.equal(Boolean(wake),['grotto','forge','sanctuary','heliostat'].includes(id));
   if(wake){
    assert.equal(wake.visible,false);
    assert.equal(wake.material.uniforms.seconds,time);
    assert.ok(wake.geometry.instanceCount<=60);
    assert.equal(wake.material.depthWrite,false);
   }
   let triangles=0,draws=0;
   const materials=new Set();
   actor.traverse(n=>{
    if(!n.isMesh||n===wake)return;
    draws++;
    const g=n.geometry;
    triangles+=g.index.count/3;
    assert.equal(g.attributes.color.count,g.attributes.position.count);
    assert.equal(g.attributes.uv.count,g.attributes.position.count);
    materials.add(n.material);
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'};
    n.material.onBeforeCompile(shader);
    assert.equal(shader.uniforms.atelierTime,time);
    if(['Tentacles','Irises'].includes(n.parent.name))assert.match(shader.vertexShader,/transformed\.xz/);
   });
   assert.ok(triangles>=1200&&triangles<=budget[id],id+' '+triangles);
   assert.ok(draws<=14&&materials.size>=5,id+' '+draws);
   boost.value=true;
   time.value=3.1;
   update(time.value);
   if(wake)assert.equal(wake.visible,true);
   if(pivot)assert.notDeepEqual(pose(),initial);
   parent.updateMatrixWorld(true);
   if(spec.host)actor.traverse(n=>{
    if(!n.isMesh||n===wake)return;
    const pos=n.geometry.attributes.position,p=new Vector3();
    for(let i=0;i<pos.count;i++){
     p.fromBufferAttribute(pos,i).applyMatrix4(n.matrixWorld);
     assert.ok(Math.max(Math.abs(p.x),Math.abs(p.z))>8,id+' enters deck');
    }
   });
   time.value=0;
   update(0);
   if(pivot)assert.deepEqual(pose(),initial);
  }
 }finally{boost.value=saved}
});

test('each anemone colony grows through the visible surface of the seabed',async()=>{
 const ground=CAMPAIGN_WORLDS.find(w=>w.id==='abyss').models.find(([name])=>name===mounts.abyss.host);
 const sea=await loadScenery(ground);
 const stems=await loadScenery(['abyss-atelier',mounts.abyss.position]);
 const rock=sea.children.slice();
 sea.add(stems);
 sea.updateMatrixWorld(true);
 const sheet=PNG.sync.read(readFileSync(new URL('../assets/materials/abyss-light.png',import.meta.url)));
 const at=v=>Math.floor((v/96+.5)*sheet.width);
 for(const [x,z] of [[2.1,16.9],[5.15,20.55],[-7,13.4],[-16.8,-1.88]]){
  const down=new Raycaster(new Vector3(x,10,z),new Vector3(0,-1,0));
  const substrate=down.intersectObjects(rock,true)[0].point.y;
  const crown=down.intersectObject(stems.getObjectByName('Corallites'),true)[0].point.y;
  assert.ok(crown-substrate>.54&&crown-substrate<1.38,[x,z,crown,substrate].join());
  assert.ok(sheet.data[4*(at(x)+sheet.width*at(z))+1]>155,'missing shelter under '+[x,z]);
 }
});

test('both ridgelines close the distant terrain around all six basins in one draw',async()=>{
 for(const id of ['heliostat','grotto','frost','forge','abyss','sanctuary']){
  const model=await loadScenery([id+'-watershed']);
  const clock={value:0};
  mountWatershed(THREE,model,id,clock);
  model.updateMatrixWorld(true);
  let draws=0;
  model.traverse(node=>{
   if(!node.isMesh)return;
   draws++;
   assert.equal(node.material.uniforms.clock,clock);
   assert.ok(node.geometry.index.count<=9000*3);
   assert.equal(node.castShadow,false);
   assert.equal(node.receiveShadow,false);
  });
  assert.equal(draws,1);
  const ray=new Raycaster(new Vector3(0,-14,0),new Vector3(),0,111);
  for(let i=0;i<72;i++){
   const a=(i+.17)*Math.PI/36;
   ray.ray.direction.set(Math.sin(a),0,Math.cos(a));
   const hits=ray.intersectObject(model,true);
   assert.ok(hits.length>=2,id+' open at '+i*5+' degrees');
   assert.ok(hits[0].distance>42&&hits.at(-1).distance>hits[0].distance+11,id);
  }
 }
});

test('the meridian shelves extend into the sanctuary hillside without moving the instrument',async()=>{
 const fixtures=campaignWorld('demo',6).models;
 const [terrain,ruin]=await Promise.all(['sanctuary-terrain','sanctuary-meridian'].map(name=>
  loadScenery(fixtures.find(([id])=>id===name))
 ));
 ruin.traverse(node=>{if(node.isMesh)node.material.side=THREE.DoubleSide});
 for(const [x,z] of [[-6.7,-.38],[-.8,-.58],[4.9,-1.16],[6.38,.53],[6.85,-2.09],[4.38,-3.67]]){
  const ray=new Raycaster(ruin.localToWorld(new Vector3(x,0,z)).setY(12),new Vector3(0,-1,0));
  const floor=ray.intersectObject(terrain,true)[0].point.y;
  const heights=ray.intersectObject(ruin,true).map(hit=>hit.point.y);
  assert.ok(heights.at(-1)<floor,'exposed underside at '+x);
  assert.ok(heights.some(y=>Math.abs(y+8.50)<.001),'original shelf elevation at '+x);
 }
});

test('one tileable linear field supplies the rock, foliage and sky materials',()=>{
 let loads=0;
 const api={...THREE,TextureLoader:class{
  load(url){
   loads++;
   const field=PNG.sync.read(readFileSync(new URL(url)));
   assert.deepEqual([field.width,field.height],[512,512]);
   for(let c=0;c<3;c++){
    let delta=0;
    for(let i=0;i<512;i++){
     const x=4*i+c,y=4*i*512+c;
     delta+=Math.abs(field.data[y]-field.data[y+4*511]);
     delta+=Math.abs(field.data[x]-field.data[x+4*511*512]);
    }
    assert.ok(delta/1024<28,'no discontinuity at the tile edge');
   }
   return new THREE.Texture();
  }
 }};
 const field=weatherField(api);
 assert.equal(weatherField(api),field);
 assert.equal(loads,1);
 assert.equal(field.value.colorSpace,THREE.NoColorSpace);
 assert.equal(field.value.wrapS,THREE.RepeatWrapping);
 assert.equal(field.value.wrapT,THREE.RepeatWrapping);
});

test('surveyed environments follow cinematic quality changes on resident materials',()=>{
 const api={...THREE,TextureLoader:class{
  load(url,ready){const map=new THREE.Texture();ready?.(map);return map}
 }};
 const cine=createCinematicPass(api,class{constructor(shader){this.uniforms=shader.uniforms}});
 const gate=volumeSwitch(api);
 assert.equal(gate.value,false);
 const clock={value:0};
 for(const factory of [createGardenLighting,createGrottoLighting,createFrostLighting,
                       createForgeLighting,createSeawater,createSanctuaryLighting]){
  const finish=new THREE.MeshStandardMaterial();
  factory(api,clock,{value:new Vector3()})(finish,'rock');
  const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,
                fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  finish.onBeforeCompile(shader);
  assert.equal(shader.uniforms.cinematicVolume,gate);
  assert.match(shader.fragmentShader,/outgoingLight=lightVolume\(/);
 }
 for(const quality of ['cinematic','performance','cinematic','balanced']){
  cine.setQuality(quality);
  assert.equal(gate.value,quality==='cinematic');
 }
});

test('campaign shorelines are rooted in the surveyed soil and stay below play',async()=>{
 for(const [id,budget,points] of [
  ['heliostat-citron',18000,[[13.1,34],[26.8,1.17],[10.96,-6.1]]],
  ['frost-pressure-ridge',13500,[[3,-11.87],[14.2,25.9]]],
  ['grotto-rimstone',10000,[[-2.87,10.43],[10.01,18.55]]],
  ['forge-runoff',12000,[[-4.77,10.27],[-1.6,-30.7]]],
  ['abyss-mantle',15000,[[-24,-11],[.73,15.08],[23.3,4.2]]],
  ['sanctuary-lotus',14000,[[11.9,-8.6],[-3.33,-10.71],[34.55,-6.32]]]
 ]){
  const world=CAMPAIGN_WORLDS.find(w=>w.id===id.split('-')[0]);
  const entry=world.models.find(([key])=>key===id);
  const [detail,floor]=await Promise.all([entry,world.models.find(m=>m[4]==='ground')].map(loadScenery));
  const box=new Box3().setFromObject(detail);
  assert.ok(box.max.y<-3&&Math.abs(box.min.y-entry[1][1])<.001,id);
  const materials=new Set();
  let faces=0;
  detail.traverse(n=>{
   if(!n.isMesh)return;
   materials.add(n.material);
   n.material.side=THREE.DoubleSide;
   faces+=n.geometry.index.count/3;
   assert.ok(n.geometry.attributes.color,id+' includes cavity occlusion');
   const {name}=n.material;
   if(/^(Serac |Sea pen |Kelp mantle|Abyss clam mantle|Drip basin surface)/.test(name)){
    const {uv}=n.geometry.attributes;
    for(const value of uv.array)
     assert.ok(value>=0&&value<=1,name+' expects normalised coordinates');
   }
  });
  assert.ok(faces>0&&faces<=budget&&materials.size<=10,id+' draw budget');
  for(const [x,z] of points){
   const ray=new Raycaster(new Vector3(x,10,z),new Vector3(0,-1,0));
   const ground=ray.intersectObject(floor,true)[0].point.y;
   const hits=ray.intersectObject(detail,true);
   assert.ok(hits[0]?.point.y>ground&&hits.at(-1)?.point.y<=ground,
    id+' at '+[x,z]+' straddles the ground at '+ground);
  }
 }
});

test('orbital service decks use four instanced sectors with eight load-bearing brackets',async()=>{
 for(const [world,radius,top,offset] of [['observatory',14.15,-6.10,-6.80],['shipyard',15.04,-5.51,0]]){
  const root=new THREE.Group(),time={value:0};
  root.position.y=offset;
  const source=await loadScenery([world+'-keel']);
  const finish=mountKeel(THREE,root,source,world,time);
  finish();
  root.updateMatrixWorld(true);
  const bounds=new Box3().setFromObject(root);
  assert.ok(Math.abs(bounds.min.y-keelBase)<.001&&Math.abs(bounds.max.y-top)<.001);
  let faces=0;
  for(const node of root.children){
   assert.ok(node.isInstancedMesh&&node.count===4);
   faces+=node.geometry.index.count/3;
   const shader={uniforms:{},fragmentShader:THREE.ShaderLib.standard.fragmentShader};
   node.material.onBeforeCompile(shader);
   assert.equal(shader.uniforms.keelTime,time);
   assert.match(shader.fragmentShader,/float sweep=/);
   node.material.side=THREE.DoubleSide;
  }
  assert.ok(faces>0&&faces<=4200&&root.children.length<=7);
  for(let i=0;i<8;i++){
   const a=(i+.5)*Math.PI/4;
   const origin=new Vector3(radius*Math.cos(a),0,radius*Math.sin(a));
   const hit=new Raycaster(origin,new Vector3(0,-1,0)).intersectObject(root,true)[0];
   assert.ok(hit&&Math.abs(hit.point.y-top)<.01,world+' hanger '+i);
  }
 }
});

test('planted materials share the scenery clock and preserve their attachment weights',async()=>{
 const time={value:0};
 for(const [id,name,mask] of [
  ['sanctuary-plum','Plum petals','smoothstep(1.54,5.68,position.y)'],
  ['heliostat-garden-spring','Olive crown shade','smoothstep(1.42,6.2,position.y)'],
  ['abyss-dropoff','Laminaria stipe','uv.x*uv.x'],
  ['abyss-eelgrass','Eelgrass base','smoothstep(.35,2.96,position.y)']
 ]){
  const plant=await loadScenery([id]);
  let found=false;
  plant.traverse(mesh=>{
   if(mesh.material?.name!==name)return;
   found=true;
   const mat=mesh.material;
   const key=mat.customProgramCacheKey();
   assert.ok(animateVegetation(mat,time));
   assert.notEqual(mat.customProgramCacheKey(),key);
   const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader};
   mat.onBeforeCompile(shader);
   assert.equal(shader.uniforms.flowSeconds,time);
   assert.ok(shader.vertexShader.includes('float bend='+mask+';'));
  });
  assert.ok(found,name);
 }
 const stone=new THREE.MeshStandardMaterial();
 stone.name='Limestone pier';
 assert.equal(animateVegetation(stone,time),false);
});

test('debris fans follow the measured soil outside the deck and carry soft shadows',async()=>{
 for(const id of ['heliostat','grotto','frost','forge','abyss','sanctuary']){
  const {models}=CAMPAIGN_WORLDS.find(w=>w.id===id);
  const debris=await loadScenery(models.find(([name])=>name===id+'-scree'));
  const {width,height,data}=PNG.sync.read(readFileSync(new URL('../assets/materials/'+id+'-contact.png',import.meta.url)));
  assert.deepEqual([width,height],[1024,1024]);
  let lit=0,penumbra=0,shadow=0;
  for(let i=3;i<data.length;i+=4){
   if(data[i]>246)lit++;
   else if(data[i]<110)shadow++;
   else penumbra++;
  }
  assert.ok(Math.min(lit,shadow,penumbra)>500,id+' shadow range');
  let count=0,embedded=0,visible=0,near=0,faces=0;
  const p=new Vector3();
  debris.traverse(mesh=>{
   if(!mesh.isMesh)return;
   const pos=mesh.geometry.attributes.position;
   faces+=mesh.geometry.index.count/3;
   for(let j=0;j<pos.count;j++){
    p.fromBufferAttribute(pos,j).applyMatrix4(mesh.matrixWorld);
    assert.ok(Math.max(Math.abs(p.x),Math.abs(p.z))>9.75&&p.y<-1,id+' board clearance');
    const at=4*(Math.floor((p.x/96+.5)*width)+width*Math.floor((p.z/96+.5)*height));
    const rise=p.y-(data[at]/8-27);
    assert.ok(Math.abs(rise)<1.5,id+' soil registration');
    if(rise<0)embedded++;
    if(rise>.08)visible++;
    if(data[at+1]>20)near++;
    count++;
   }
  });
  assert.ok(faces>0&&faces<=22000,id+' mesh budget');
  assert.ok(embedded>count*.10&&visible>count*.16&&near>count*.46,id+' rock contact');
 }
});

test('distant ranges intersect the bed, clear traffic and appear in the reflection survey',async()=>{
 const sites={
  heliostat:[[-35,20],[18,53]],grotto:[[-24,-26],[33,-37]],
  frost:[[31,31],[-32,14],[-23,-10]],forge:[[-17,-34],[35,-21]],
  abyss:[[-29,-27],[19,-33]],sanctuary:[[46,12],[-16,32]]
 };
 const down=new Raycaster(new Vector3(),new Vector3(0,-1,0));
 function column(mesh,x,z){
  down.ray.origin.set(x,10,z);
  return down.intersectObject(mesh).map(hit=>hit.point.y);
 }
 for(const [id,locations] of Object.entries(sites)){
  const {models,traffic}=CAMPAIGN_WORLDS.find(world=>world.id===id);
  const [range,bed]=await Promise.all(['range','terrain'].map(
   suffix=>loadScenery(models.find(([name])=>name===id+'-'+suffix))));
  const probe=PNG.sync.read(readFileSync(new URL('../assets/materials/'+id+'-probe.png',import.meta.url)));
  assert.deepEqual([probe.width,probe.height],[512,512]);
  let triangles=0,passes=0;
  range.traverse(mesh=>{
   if(!mesh.isMesh)return;
   mesh.material.side=THREE.DoubleSide;
   assert.ok(mesh.geometry.attributes.color);
   triangles+=mesh.geometry.index.count/3;
   passes++;
  });
  assert.ok(passes<=5&&triangles<=(id==='frost'?36000:24000),id+' range budget');
  assert.ok(new Box3().setFromObject(range).max.y<-1,id+' below deck');
  for(const [x,z] of locations){
   const hits=column(range,x,z);
   const ground=column(bed,x,z)[0];
   assert.ok(hits.at(-1)<ground&&hits[0]>ground+2,id+' grounded at '+x+','+z);
   if(Math.max(Math.abs(x),Math.abs(z))>=48)continue;
   const u=Math.floor((.5+x/96)*512),v=Math.floor((.5+z/96)*512);
   const index=4*(u+512*v),height=probe.data[index+3]/8-27;
   assert.ok(height>=hits[0]-.85&&probe.data[index]+probe.data[index+1]+probe.data[index+2]>0,
    id+' reflected silhouette at '+x+','+z);
  }
  if(id==='frost')for(const [x,z] of [[28.75,6.9],[19.5,2.21],[20,-1.47]])
   assert.equal(column(range,x,z).length,0,'polar bridge and drill sites');
  for(let i=0;i<=24;i++){
   const p=new Vector3(...traffic.from).lerp(new Vector3(...traffic.to),i/24);
   assert.ok((column(range,p.x,p.z)[0]??-Infinity)<p.y-1.6,id+' scenic route clearance');
  }
 }
});

test('the chondrite trail stays outside the orbital docks and below the beam plane',async()=>{
 const rock=await loadScenery(['orbital-chondrite']);
 for(const yard of [true,false]){
  const trail=mountOuterTrail(THREE,new THREE.Group(),rock,yard);
  assert.ok(trail.children.length>0&&trail.children.length<=3);
  const matrix=new THREE.Matrix4();
  for(const part of trail.children){
   assert.ok(part.isInstancedMesh&&part.count<=36);
   for(let i=0;i<part.count;i++){
    part.getMatrixAt(i,matrix);
    const centre=new Vector3().setFromMatrixPosition(matrix);
    assert.ok(Math.hypot(centre.x,centre.z)>55);
   }
  }
  assert.ok(new Box3().setFromObject(trail).max.y<-1);
 }
});

test('surface relief stays outside the play area and registers in each projected light survey',async()=>{
 for(const [id,sx,sz] of [
  ['heliostat',.75,-8/12],['sanctuary',1.04,.48],['grotto',-15/11,-9/11],
  ['frost',-.5,.75],['forge',-.5,.75],['abyss',-.48,-.28]
 ]){
  const {models}=CAMPAIGN_WORLDS.find(world=>world.id===id);
  for(const type of ['relief','bedding']){
   const layer=await loadScenery(models.find(([name])=>name===id+'-'+type));
   const file=id==='heliostat'?'garden':id;
   const sheet=PNG.sync.read(readFileSync(new URL('../assets/materials/'+file+'-light.png',import.meta.url)));
   const quadrants=new Set(),point=new Vector3();
   let triangles=0,passes=0,covered=0,samples=0;
   layer.traverse(part=>{
    if(!part.isMesh)return;
    passes++;
    if(type==='relief'&&['heliostat','sanctuary'].includes(id)){
     assert.equal(part.material.side,THREE.DoubleSide,'leaves and petals visible from both sides');
    }
    const {position,color}=part.geometry.attributes;
    assert.equal(position.count,color.count);
    triangles+=part.geometry.index.count/3;
    for(let i=0;i<position.count;i++){
     point.fromBufferAttribute(position,i).applyMatrix4(part.matrixWorld);
     const {x,y,z}=point;
     assert.ok(y<-.75&&Math.max(Math.abs(x),Math.abs(z))>9.75,id+' clear of optics');
     quadrants.add(Math.sign(x)+','+Math.sign(z));
     if(i%31)continue;
     // Sample a small neighbourhood because thin leaf edges are sub-texel.
     const u=Math.floor((.5+(x-sx*(y+8))/96)*sheet.width);
     const v=Math.floor((.5+(z-sz*(y+8))/96)*sheet.height);
     if(u<1||v<1||u>=sheet.width-1||v>=sheet.height-1)continue;
     let high=-Infinity;
     for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
      high=Math.max(high,sheet.data[4*((v+dz)*sheet.width+u+dx)]/8-27);
     }
     if(high>=y-.22)covered++;
     samples++;
    }
   });
   const bedding=type==='bedding';
   assert.ok(passes<=(bedding?3:5)&&triangles>0&&triangles<=(bedding?16500:21000),id+' detail budget');
   assert.equal(quadrants.size,4,id+' distributed on every side');
   assert.ok(samples>100&&covered/samples>.90,id+' shadow coverage '+covered+'/'+samples);
  }
 }
});

test('the eight galleries keep distinct animated lights and match their contact surfaces',async()=>{
 const api={...THREE,TextureLoader:class{
  load(url,ready){ready(new THREE.Texture())}
 }};
 const keys=new Set();
 for(const {id} of CAMPAIGN_WORLDS){
  const scene=await loadScenery([id+'-gallery']);
  const light=scene.getObjectsByProperty('isMesh',true).find(n=>n.material.name===id+' Light');
  assert.ok(light?.material.emissive.getHex()>0,id);
  const clock={value:0},previous={value:1};
  const paint=light.material;
  paint.onBeforeCompile=shader=>{shader.uniforms.previous=previous};
  lightGallery(paint,id,clock);
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  paint.onBeforeCompile(shader);
  assert.equal(shader.uniforms.previous,previous);
  assert.equal(shader.uniforms.galleryClock,clock);
  assert.match(shader.vertexShader,/galleryPosition=position/);
  assert.match(shader.fragmentShader,/totalEmissiveRadiance\*\(source/);
  keys.add(paint.customProgramCacheKey());
  if(id==='observatory'||id==='shipyard')continue;
  const terrain=new THREE.MeshStandardMaterial();
  createGroundContact(api,id)(terrain,id+'-terrain','ground');
  assert.equal(terrain.defines.GALLERY_LAMP,galleryLamp(id));
  assert.doesNotMatch(terrain.defines.GALLERY_LAMP,/undefined|NaN/);
 }
 assert.equal(keys.size,8);
});

test('all eight corner fittings are seated under the chamfer, lit and instanced below the tiles',async()=>{
 const loader={loadAsync:async url=>({scene:await loadScenery([url.split('/').at(-1).slice(0,-4)])})};
 for(const {id} of CAMPAIGN_WORLDS){
  const asset=await loadPierGallery(loader,id);
  const root=new THREE.Group(),clock={value:0};
  mountServiceRing(THREE,root,asset,galleryBase(id));
  root.updateMatrixWorld(true);
  const parts=root.children.filter(m=>m.material.name.startsWith('Corbel '));
  assert.equal(parts.length,5,id);
  let triangles=0;
  const bounds=new Box3(),matrix=new THREE.Matrix4();
  for(const node of parts){
   assert.equal(node.count,4);
   assert.ok(node.geometry.attributes.color&&node.geometry.attributes.uv);
   triangles+=node.geometry.index.count/3;
   node.getMatrixAt(0,matrix);
   node.geometry.computeBoundingBox();
   bounds.union(node.geometry.boundingBox.clone().applyMatrix4(matrix.premultiply(node.matrixWorld)));
   lightGallery(node.material,id,clock);
   const shader={...THREE.ShaderLib.standard,uniforms:{}};
   node.material.onBeforeCompile(shader);
   assert.equal(shader.uniforms.corbelTime,clock);
   assert.match(shader.vertexShader,/cornerPhase=1.713/);
   assert.equal(shader.fragmentShader.includes('float caustic='),['abyss','frost','grotto'].includes(id));
   assert.equal(shader.vertexShader.includes('transformed.x+='),['heliostat','abyss'].includes(id));
   assert.doesNotMatch(shader.fragmentShader,/undefined|NaN/);
  }
  assert.ok(triangles<=2600,id);
  assert.ok(bounds.max.y<-.20&&Math.abs(bounds.min.y+3.5)<.001,id);
  for(const axis of ['x','z']){
   assert.ok(bounds.min[axis]>7.5&&bounds.min[axis]<9.3,id+' heel');
   assert.ok(bounds.max[axis]>10.9&&bounds.max[axis]<13,id+' reach');
  }
 }
});

test('pier lanterns sit inside the sill, light the facing and stay below the playing surface',async()=>{
 const loader={loadAsync:async url=>({scene:await loadScenery([url.split('/').at(-1).slice(0,-4)])})};
 for(const {id} of CAMPAIGN_WORLDS){
  const asset=await loadPierGallery(loader,id);
  const root=new THREE.Group(),clock={value:0};
  mountServiceRing(THREE,root,asset,galleryBase(id));
  root.updateMatrixWorld(true);
  const parts=root.children.filter(m=>m.material.name.startsWith('Lantern '));
  assert.equal(parts.length,5,id);
  assert.ok(parts.some(m=>m.material.emissive.getHex()>0),id);
  assert.ok(parts.reduce((sum,m)=>sum+m.geometry.index.count/3,0)<=2200,id);
  const bounds=new Box3(),matrix=new THREE.Matrix4();
  const drives=new Set();
  const guides=new Set();
  for(const node of parts){
   assert.equal(node.count,4);
   assert.ok(node.geometry.attributes.color&&node.geometry.attributes.uv);
   const {position,uv1}=node.geometry.attributes;
   assert.equal(uv1.count,position.count,id+' motion weights');
   for(let i=0;i<position.count;i++){
    const drive=uv1.getX(i);
    drives.add(drive);
    if(!drive&&uv1.getY(i)>0&&node.material.name.endsWith(' 4')){
     guides.add(Math.sign(position.getX(i)));
    }
    if(position.getY(i)<1.6)assert.equal(drive,0,id+' stationary mounting bracket');
    assert.ok(uv1.getY(i)>=0&&uv1.getY(i)<=1,id+' motion phase');
   }
   node.getMatrixAt(0,matrix);
   node.geometry.computeBoundingBox();
   bounds.union(node.geometry.boundingBox.clone().applyMatrix4(matrix.premultiply(node.matrixWorld)));
   lightGallery(node.material,id,clock);
   const shader={...THREE.ShaderLib.standard,uniforms:{}};
   node.material.onBeforeCompile(shader);
   assert.equal(shader.uniforms.lanternTime,clock);
   assert.equal(shader.uniforms.lampCharge.value,0);
   assert.match(shader.fragmentShader,/saddleDistance/);
   assert.match(shader.vertexShader,/driveLamp\(carried,objectNormal\)/);
   assert.doesNotMatch(shader.vertexShader,/undefined|NaN/);
   assert.match(shader.fragmentShader,/reflectedRail/);
   assert.doesNotMatch(shader.fragmentShader,/undefined|NaN/);
  }
  assert.deepEqual(guides,new Set([-1,1]),id+' pair of signal guides');
  assert.deepEqual(drives,new Set(id==='shipyard'?[-1,0,1]:[0,1]),id+' couplings');
  assert.ok(bounds.max.y<-.2&&Math.abs(bounds.min.y+3.5)<.001,id+' clearance');
  assert.ok(bounds.min.z<9.5&&bounds.max.z>12&&bounds.max.z<13,id+' mounting depth');
  assert.ok(bounds.min.x>-2.25&&bounds.max.x<2.25,id+' clear of adjacent couplers');
  const api={...THREE},quality=volumeSwitch(api);
  assert.equal(mountPierAtmosphere(api,new THREE.Group(),id,clock),undefined);
  const sync=mountPierAtmosphere(api,root,id,clock);
  const field=root.getObjectByName('Pier light · '+id);
  assert.equal(field.visible,false,id+' disabled below cinematic');
  assert.equal(field.material.uniforms.clock,clock);
  assert.ok(bounds.containsPoint(field.material.uniforms.origin.value),id+' anchored to the lamp');
  assert.ok(field.geometry.isInstancedBufferGeometry&&field.geometry.instanceCount===60);
  assert.ok(field.material.forceSinglePass);
  assert.match(field.material.vertexShader,/world.y=min\(-.11/);
  assert.doesNotMatch(field.material.fragmentShader,/undefined|NaN/);
  const partial=new THREE.Group();
  partial.add(parts[0].clone());
  mountPierAtmosphere(api,partial,id,clock);
  assert.equal(partial.getObjectByName('Pier light · '+id).geometry.instanceCount,52,'no light fan without a corner model');
  assert.equal(field.material.depthWrite,false);
  assert.equal(field.material.depthTest,true);
  assert.doesNotMatch(field.material.vertexShader,/undefined|NaN/);
  quality.value=true;sync();assert.equal(field.visible,true);
  quality.value=false;sync();assert.equal(field.visible,false);
 }
});

test('illuminated paired spans bridge the bearings in each biome without crossing the board or the collector',async()=>{
 const loader={loadAsync:async url=>({scene:await loadScenery([url.split('/').at(-1).slice(0,-4)])})};
 for(const {id} of CAMPAIGN_WORLDS){
  const root=new THREE.Group(),clock={value:0};
  mountServiceRing(THREE,root,await loadPierGallery(loader,id),galleryBase(id));
  const spans=root.children.filter(n=>n.material.name==='Span '+id);
  assert.equal(spans.length,1,id);
  const span=spans[0];
  assert.ok(span.isInstancedMesh&&span.count===4);
  assert.ok(span.geometry.index.count/3<=2200);
  const {position,uv1,color}=span.geometry.attributes;
  assert.equal(color.count,position.count);
  const sides=new Set(),glass=new Set();
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),r=position.getZ(i);
   assert.ok(Math.abs(x)>1.65&&Math.abs(x)<6.25&&r>9.15&&r<12,id);
   if(r<9.5)sides.add(Math.sign(x));
   if(uv1.getX(i)===4)glass.add(Math.sign(x));
  }
  assert.deepEqual(sides,new Set([-1,1]));
  assert.deepEqual(glass,sides);
  const box=new Box3().setFromObject(span);
  assert.ok(Math.abs(box.min.y+3.50)<.001&&box.max.y<-.6,id);
  lightGallery(span.material,id,clock);
  const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,
    fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  span.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.spanClock,clock);
  assert.equal(shader.uniforms.lampCharge.value,0);
  assert.doesNotMatch(shader.fragmentShader,/undefined|NaN/);
 }
});

test('each campaign gallery covers four bearing faces without entering the optical deck',async()=>{
 for(const {id,models} of CAMPAIGN_WORLDS){
  const asset=id+'-gallery';
  const side=await loadScenery([asset]);
  const station=['observatory','shipyard'].includes(id);
  const base=galleryBase(id);
  const ring=new THREE.Group();
  mountServiceRing(THREE,ring,side,base);
  let triangles=0,lit=false;
  assert.ok(ring.children.length>0&&ring.children.length<=7,id+' material passes');
  for(const mesh of ring.children){
   assert.ok(mesh.isInstancedMesh&&mesh.count===4);
   assert.ok(mesh.geometry.attributes.color&&mesh.geometry.attributes.uv);
   triangles+=mesh.geometry.index.count/3;
   lit ||= mesh.material.emissive.getHex()!==0&&mesh.material.emissiveIntensity>0;
   assert.ok(Number.isFinite(mesh.boundingSphere.radius));
   mesh.material.side=THREE.DoubleSide;
  }
  const bounds=new Box3().setFromObject(ring);
  assert.ok(triangles<=6800&&lit,id+' budget and light');
  assert.ok(Math.abs(bounds.min.y-base)<.001&&bounds.max.y<-.8,id+' vertical clearance');
  for(const axis of ['x','z']){
   assert.ok(bounds.max[axis]>9.6&&bounds.max[axis]<11.3,id+' meets the sill');
   assert.ok(Math.abs(bounds.min[axis]+bounds.max[axis])<.001);
  }
  if(station)continue;
  const terrain=await loadScenery(models.find(m=>m[4]==='ground'));
  for(let i=0;i<4;i++)for(const x of [-7.24,0,7.24]){
   const origin=new Vector3(x,0,9.12).applyAxisAngle(new Vector3(0,1,0),i*Math.PI/2);
   const ray=new Raycaster(origin,new Vector3(0,-1,0));
   const soil=ray.intersectObject(terrain)[0]?.point.y;
   const toe=ray.intersectObject(ring).at(-1)?.point.y;
   assert.ok(toe<soil,id+' pier '+i+'/'+x+' at '+toe+' must reach ground at '+soil);
  }
 }
});

test('foothills emerge through the surveyed bed below the play surface',async()=>{
 for(const [id,x,z] of [['grotto',.64,13.51],['frost',9.7,-11.8],['forge',-3.29,12.41],['abyss',-5.65,12.34]]){
  const {models}=CAMPAIGN_WORLDS.find(world=>world.id===id);
  const [bed,bank]=await Promise.all(['-terrain','-foothills'].map(
   suffix=>loadScenery(models.find(([name])=>name===id+suffix))));
  let triangles=0;
  bank.traverse(part=>{
   if(!part.isMesh)return;
   triangles+=(part.geometry.index??part.geometry.attributes.position).count/3;
   assert.ok(part.geometry.attributes.color,id+' baked relief');
   part.material.side=THREE.DoubleSide;
  });
  assert.ok(triangles<=19000,id+' detail budget');
  assert.ok(new Box3().setFromObject(bank).max.y<-4,id+' stays below the grid');
  const ray=new Raycaster(new Vector3(x,0,z),new Vector3(0,-1,0));
  const ground=ray.intersectObject(bed)[0].distance;
  const hits=ray.intersectObject(bank);
  assert.ok(hits[0].distance<ground&&hits.at(-1).distance>ground,id+' anchored detail');
 }
});

test('orbital service segments hang from the plinth at both ends in all four quadrants',async()=>{
 for(const [id,height,deck,y,radius] of [
  ['observatory-radiator',-7.26,'../benchmark/station/station-deck',-3.53,12.22],
  ['shipyard-manifold',-7.41,'../overhaul-platform-shipyard',-3.768,12.46]
 ]){
  const root=new THREE.Group(),platform=await loadScenery([deck,[0,y,0]]);
  mountServiceRing(THREE,root,await loadScenery([id]),height);
  root.updateMatrixWorld(true);
  assert.ok(root.children.every(mesh=>mesh.isInstancedMesh&&mesh.count===4));
  assert.ok(new Box3().setFromObject(root).max.y<-1);
  for(let i=0;i<4;i++)for(const sign of [-1,1]){
   const origin=new Vector3(9.23,-10,sign*radius*Math.sin(.37)).applyAxisAngle(new Vector3(0,1,0),i*Math.PI/2);
   const ray=new Raycaster(origin,new Vector3(0,1,0));
   const heel=ray.intersectObject(platform)[0]?.point.y;
   const bracket=ray.intersectObject(root)[0]?.point.y;
   const down=new Raycaster(new Vector3(origin.x,0,origin.z),new Vector3(0,-1,0));
   const crown=down.intersectObject(root)[0]?.point.y;
   assert.ok(bracket<heel&&heel<crown,id+' hanger '+i+'/'+sign+' at '+bracket+' to '+heel);
  }
 }
});

test('modeled landscape detail touches the terrain on every side of the six ground boards',async()=>{
 for(const {id,models} of CAMPAIGN_WORLDS.filter(world=>world.models?.some(([name])=>name.endsWith('-terrain')))){
  const [bed,relief]=await Promise.all(['-terrain',id==='sanctuary'?'-verges':'-outcrops'].map(
   suffix=>loadScenery(models.find(([name])=>name===id+suffix))));
  assert.ok(new Box3().setFromObject(relief).max.y<-.6,id+' keeps the tiles clear');
  const seated=new Set(),down=new Vector3(0,-1,0),point=new Vector3();
  relief.traverse(part=>{
   if(!part.isMesh)return;
   const vertices=part.geometry.attributes.position;
   for(let i=0;i<vertices.count;i+=7){
    point.fromBufferAttribute(vertices,i).applyMatrix4(part.matrixWorld);
    if(Math.max(Math.abs(point.x),Math.abs(point.z))<12)continue;
    const side=Math.abs(point.x)>Math.abs(point.z)?(point.x>0?'east':'west'):(point.z>0?'south':'north');
    if(seated.has(side))continue;
    const hit=new Raycaster(new Vector3(point.x,20,point.z),down).intersectObject(bed,true)[0];
    if(hit&&Math.abs(hit.point.y-point.y)<.45)seated.add(side);
   }
  });
  assert.equal(seated.size,4,id+' has terrain contact north, south, east and west');
 }
});

test('the abyss drop-off frames four sides, with rooted kelp and clear swimming lanes',async()=>{
 const {models,traffic}=campaignWorld('demo',5);
 const [rim,bed]=await Promise.all(['abyss-dropoff','abyss-terrain'].map(id=>loadScenery(models.find(([name])=>name===id))));
 assert.ok(new Box3().setFromObject(rim).max.y<-.6);
 const point=new Vector3(),weights=new Set();
 let triangles=0;
 rim.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const {color,position,uv}=mesh.geometry.attributes;
  assert.equal(color.count,position.count);
  triangles+=mesh.geometry.index.count/3;
  for(let i=0;i<position.count;i++){
   point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
   assert.ok(Math.max(Math.abs(point.x),Math.abs(point.z))>10.9,'outside the deck');
   if(mesh.material.name==='Laminaria stipe')weights.add(uv.getX(i));
  }
 });
 assert.ok(triangles>0&&triangles<=28000);
 assert.ok(weights.has(0)&&weights.has(1)&&weights.size>4,'fixed roots, flexible tips');
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
 function top(mesh,x,z){
  ray.ray.origin.set(x,5,z);
  return ray.intersectObject(mesh,true)[0]?.point.y??-Infinity;
 }
 for(const [x,z] of [[-45,-8],[-22,-43],[44,14],[-19,34]]){
  const floor=top(bed,x,z);
  assert.ok(Number.isFinite(floor)&&top(rim,x,z)>floor+4,'reef relief at '+[x,z]);
  // The foot of each wall must penetrate the local slope.
  ray.ray.origin.set(x,-40,z);
  ray.ray.direction.y=1;
  assert.ok(ray.intersectObject(rim,true)[0]?.point.y<floor,'grounded at '+[x,z]);
  ray.ray.direction.y=-1;
 }
 for(const [x,z] of [[-18,-25],[18,-20]])assert.equal(top(rim,x,z),-Infinity);
 const [x,y,z]=models.find(([id])=>id==='abyss-survey-rov')[1];
 assert.ok(top(rim,x,z)<y-1);
 const start=new Vector3(...traffic.from),end=new Vector3(...traffic.to);
 const [,anchor]=models.find(([id])=>id==='abyss-manta'),manta=new THREE.Group();
 for(let i=0;i<=36;i++){
  point.lerpVectors(start,end,i/36);
  assert.ok(top(rim,point.x,point.z)<point.y-1,'school at '+i);
  swimManta(manta,anchor,i);
  const {x,y,z}=manta.position;
  assert.ok(top(rim,x,z)<y-1,'manta at '+i);
 }
});

test('abyss survey separates deck shadow and exposed sand from moving caustics',()=>{
 const {width,height,data}=PNG.sync.read(readFileSync(new URL('../assets/materials/abyss-light.png',import.meta.url)));
 assert.deepEqual([width,height],[1024,1024]);
 const at=v=>Math.floor((v/96+.5)*width);
 const pixel=(x,z)=>data.subarray(4*(at(x)+width*at(z)));
 const [deck,shelter]=pixel(0,0);
 assert.ok(Math.abs(deck/8-27)<.2&&shelter>200);
 // The old sand sample now lies inside the clam colony. Check its
 // contact shadow and the strip of unoccupied sand three metres away.
 assert.ok(pixel(-25,-10)[1]>180,'the new shell bed shelters the floor');
 for(const [x,z] of [[-25,-7],[-15,0]]){
  const [height,cover]=pixel(x,z);
  assert.ok(height<deck-40&&cover<60);
 }
 const sand=new Set(),rays=new Set();
 for(let i=0;i<data.length;i+=4*43){
  sand.add(data[i+2]);
  rays.add(data[i+3]);
 }
 assert.ok(sand.size>32&&rays.size>32);
});

test('reef colonies reach rock and the manta clears them throughout its circuit',async()=>{
 const {models}=campaignWorld('demo',5);
 const bed=await Promise.all(['abyss-terrain','abyss-current-scarp'].map(id=>loadScenery(models.find(([name])=>name===id))));
 const budgets={'abyss-manta':1900,'abyss-table-corals':3000,'abyss-eelgrass':1200};
 const entry=models.find(([, , , ,role])=>role==='manta');
 const ray=await loadScenery(entry);
 const colonies=[];
 for(const [id,budget] of Object.entries(budgets)){
  const placements=models.filter(([name])=>name===id);
  assert.ok(placements.length&&readFileSync(new URL('../assets/models/scenery/'+id+'.blend',import.meta.url)).length);
  for(const placement of placements){
   const mesh=await loadScenery(placement);
   let triangles=0;
   mesh.traverse(p=>{if(p.isMesh)triangles+=p.geometry.index.count/3});
   assert.ok(triangles>0&&triangles<=budget,id);
   if(id==='abyss-manta')continue;
   const bounds=new Box3().setFromObject(mesh);
   const [x,y,z]=placement[1];
   const contact=new Raycaster(new Vector3(x,0,z),new Vector3(0,-1,0)).intersectObjects(bed)[0];
   assert.ok(contact&&y<contact.point.y&&bounds.max.y>contact.point.y+.5,id+' at '+[x,z]);
   assert.ok(bounds.max.x< -10||bounds.min.x>10);
   colonies.push(bounds);
  }
 }
 for(let i=0;i<=144;i++){
  swimManta(ray,entry[1],i/4);
  const bounds=new Box3().setFromObject(ray);
  bounds.expandByVector(new Vector3(.6,1,.6)); // include flex at the fin tips and tail
  assert.ok(bounds.max.y<-.6&&bounds.max.x< -10,'outside the puzzle at '+i/4);
  assert.ok(colonies.every(box=>!box.intersectsBox(bounds)),'open water at '+i/4);
 }
});

test('four moon jellies have translucent bells and room to drift between the reef and the board',async()=>{
 const {models}=CAMPAIGN_WORLDS.find(world=>world.id==='abyss');
 const reef=await loadScenery(models.find(([id])=>id==='abyss-terrain'));
 const jellies=models.filter(([, , , ,role])=>role==='jelly');
 assert.equal(jellies.length,4);
 for(const placement of jellies){
  const jelly=await loadScenery(placement);
  const bounds=new Box3().setFromObject(jelly);
  const driftMargin=2.2*placement[2];
  assert.ok(bounds.max.x+driftMargin< -9||bounds.min.x-driftMargin>9);
  const centre=bounds.getCenter(new Vector3());
  const ground=new Raycaster(centre,new Vector3(0,-1,0)).intersectObject(reef,true)[0];
  assert.ok(ground&&ground.point.y<bounds.min.y-1);
  let triangles=0,bell=false,canals=false;
  jelly.traverse(node=>{
   if(!node.isMesh)return;
   triangles+=(node.geometry.index?.count??node.geometry.attributes.position.count)/3;
   if(node.material.name==='Jelly mesoglea')bell=node.material.transparent;
   if(node.material.name==='Jelly rose canals')canals=!node.material.transparent;
  });
  assert.ok(bell&&canals);
  assert.ok(triangles<3000);
 }
});

test('both ground spurs reach the deck and their outlet foundations penetrate the landscape',async()=>{
 for(const {id,models} of CAMPAIGN_WORLDS.filter(world=>world.models?.some(([name])=>name.endsWith('-terrain')))){
  const [approaches,ground]=await Promise.all(['-approaches','-terrain'].map(
   suffix=>loadScenery(models.find(([name])=>name===id+suffix))));
  assert.ok(new Box3().setFromObject(approaches).max.y<-.6,id+' has clear sight over both outlets');
  const rotor=approaches.getObjectByName('Outlet_rotor');
  assert.ok(rotor,id+' has a separately mounted rotor');
  const atDeck=new Set(),atBank=new Set(),point=new Vector3(),ray=new Raycaster();
  const cornices={x:[],z:[]},landings={x:[],z:[]};
  ray.ray.direction.set(0,-1,0);
  approaches.traverse(part=>{
   if(!part.isMesh)return;
   const positions=part.geometry.attributes.position;
   for(let i=0;i<positions.count;i++){
    point.fromBufferAttribute(positions,i).applyMatrix4(part.matrixWorld);
    const side=Math.abs(point.x)>Math.abs(point.z)?'x':'z';
    const reach=Math.max(Math.abs(point.x),Math.abs(point.z));
    const across=side==='x'?point.z:point.x;
    if(part.material.name===id+' intake sill'&&Math.abs(point.y+1.46)<.005)cornices[side].push(across);
    if(part.material.name===id+' dressed casing'&&reach>16)landings[side].push(across);
    if(reach<9.75&&point.y>-2.25)atDeck.add(side);
    if(reach<16||part.material.name!==id+' dressed casing'||atBank.has(side))continue;
    ray.ray.origin.set(point.x,10,point.z);
    const contact=ray.intersectObject(ground,true)[0];
    if(contact&&point.y<contact.point.y-.2)atBank.add(side);
   }
  });
  assert.equal(atDeck.size,2,id+' meets perpendicular deck edges');
  assert.equal(atBank.size,2,id+' reaches the ground at both outer ends');
  for(const axis of ['x','z']){
   assert.ok(cornices[axis].length&&landings[axis].length,id+' has a framed portal and an outlet on '+axis);
   const midpoint=coords=>(Math.min(...coords)+Math.max(...coords))/2;
   assert.ok(Math.abs(midpoint(cornices[axis])-midpoint(landings[axis]))<.18,id+' outlet faces the portal on '+axis);
  }
 }
});

test('service links meet their distributor and working landmark outside the puzzle',async()=>{
 const sites=[
  ['heliostat','waterworks',[20,-7.42,-.13],[19.02,-7.98,3.75],'Garden running water',[20,1.35]],
  ['frost','core-survey',[20,-12.74,-1.47],[19.50,-13.53,2.21],'Polar insulated hose',[20.58,1.25]],
  ['forge','spillway',[19.9,-11.90,7],[29.78,-16.70,9.12],'Runout iron',[24.50,8.16]],
  ['abyss','observatory',[-20,-12.78,-3.57],[-15.35,-4.27,-15.52],'Pressure line jacket',[-19.55,-9.41]],
  ['sanctuary','calibration',[20.86,-12.69,-5.2],[35.39,-13.40,4.21],'Worn processional paving',[28.04,1.20]]
 ];
 const directions=[new Vector3(1,0,0),new Vector3(-1,0,0),new Vector3(0,1,0),
  new Vector3(0,-1,0),new Vector3(0,0,1),new Vector3(0,0,-1)];
 for(const [id,landmark,start,end,finish,mid] of sites){
  const {models}=CAMPAIGN_WORLDS.find(world=>world.id===id);
  const [link,source,destination,ground]=await Promise.all(['service-link','approaches',landmark,'terrain']
   .map(suffix=>loadScenery(models.find(([name])=>name===id+'-'+suffix))));
  const ends=[{point:new Vector3(...start),model:source},{point:new Vector3(...end),model:destination}];
  const ray=new Raycaster(),p=new Vector3();
  ray.far=.22;
  let triangles=0;
  link.traverse(part=>{
   if(!part.isMesh)return;
   const pos=part.geometry.attributes.position;
   triangles+=part.geometry.index.count/3;
   for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i).applyMatrix4(part.matrixWorld);
    assert.ok(Math.max(Math.abs(p.x),Math.abs(p.z))>10&&p.y<-.6,id+' clears the playing surface');
    for(const end of ends){
     if(end.contact||p.distanceToSquared(end.point)>1)continue;
     end.contact=directions.some(dir=>{
      ray.set(p,dir);
      return ray.intersectObject(end.model,true).length>0;
     });
    }
   }
  });
  assert.ok(triangles<=5000,id+' keeps a single active service link within budget');
  assert.ok(ends[0].contact,id+' begins on the distributor');
  assert.ok(ends[1].contact,id+' reaches '+landmark);
  ray.far=Infinity;
  ray.set(new Vector3(mid[0],10,mid[1]),directions[3]);
  const surface=ray.intersectObject(link,true).find(hit=>hit.object.material.name===finish);
  const bed=ray.intersectObject(ground,true)[0];
  assert.ok(surface&&bed&&surface.point.y>bed.point.y,id+' working surface is exposed above its terrain');
 }
});

test('each landscape has two grounded, readable patches outside the playable tiles',async()=>{
 const materials={heliostat:'Crocus petals',grotto:'Drip basin surface',frost:'Fractured glacial blue',
  forge:'Cooling lava seams',abyss:'Kelp jade blade',sanctuary:'Meridian patina'};
 for(const [id,finish] of Object.entries(materials)){
  const {models}=CAMPAIGN_WORLDS.find(world=>world.id===id);
  const [detail,ground]=await Promise.all(['-ground-detail','-terrain'].map(
   suffix=>loadScenery(models.find(([name])=>name===id+suffix))));
  const contacts=new Set(),finishes=new Set(),point=new Vector3(),ray=new Raycaster();
  ray.ray.direction.set(0,-1,0);
  let triangles=0;
  detail.traverse(part=>{
   if(!part.isMesh)return;
   finishes.add(part.material.name);
   triangles+=part.geometry.index.count/3;
   const vertices=part.geometry.attributes.position;
   for(let i=0;i<vertices.count;i++){
    point.fromBufferAttribute(vertices,i).applyMatrix4(part.matrixWorld);
    assert.ok(Math.max(Math.abs(point.x),Math.abs(point.z))>10&&point.y<-.6,id+' has no geometry over the grid');
    const side=Math.abs(point.x)>Math.abs(point.z)?'landscape':'portrait';
    if(contacts.has(side))continue;
    ray.ray.origin.set(point.x,10,point.z);
    const hit=ray.intersectObject(ground,true)[0];
    if(hit&&point.y<hit.point.y-.03)contacts.add(side);
   }
  });
  assert.equal(contacts.size,2,id+' meets both banks');
  assert.ok(finishes.has(finish)&&triangles<=7000,id+' keeps its authored finish and mesh budget');
 }
});

test('the polar divide follows the glacier without blocking the bridge, bore or flight path',async()=>{
 const {models,traffic}=campaignWorld('demo',3);
 const [divide,ice]=await Promise.all(['frost-divide','frost-terrain'].map(
  name=>loadScenery(models.find(([id])=>id===name))));
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
 function top(mesh,x,z){
  ray.ray.origin.set(x,20,z);
  return ray.intersectObject(mesh,true)[0]?.point.y;
 }
 let triangles=0,passes=0;
 const clarity=new Set(),layers=new Set();
 const footprint={north:0,south:0,east:0,west:0};
 divide.traverse(part=>{
  if(!part.isMesh)return;
  triangles+=part.geometry.index.count/3;
  passes++;
  if(part.material.name==='Polar headwall schist'){
   // A strip with reversed winding still passes the height check on a
   // folded face. Its signed area seen from the overhead camera is negative.
   const {index,attributes:{position}}=part.geometry;
   const vertices=[new Vector3(),new Vector3(),new Vector3()];
   for(let i=0;i<index.count;i+=3){
    for(let j=0;j<3;j++)vertices[j].fromBufferAttribute(position,index.getX(i+j)).applyMatrix4(part.matrixWorld);
    const [a,b,c]=vertices;
    const sector=Math.abs(a.x)>Math.abs(a.z)?(a.x>0?'east':'west'):(a.z>0?'south':'north');
    footprint[sector]+=.5*b.sub(a).cross(c.sub(a)).y;
   }
  }
  if(!part.material.name.startsWith('Serac '))return;
  const {uv,position}=part.geometry.attributes;
  assert.equal(uv.count,position.count);
  for(let i=0;i<uv.count;i++){
   clarity.add(Math.round(100*uv.getX(i)));
   layers.add(Math.round(100*(1-uv.getY(i))));
  }
 });
 assert.ok(triangles>0&&triangles<=19000&&passes<=5);
 for(const [side,area] of Object.entries(footprint))assert.ok(area>900,side+' ridge faces the sky');
 assert.ok(clarity.size>15&&layers.has(0)&&layers.has(82),'each ice block carries density and height');
 assert.ok(new Box3().setFromObject(divide).max.y<-.6);
 for(const [x,z] of [[-43,9],[-37,16],[-9,32],[55,4],[13,-52]])
  assert.ok(top(divide,x,z)>top(ice,x,z)+2,'the mountain flanks rise above the valley');
 const up=new Raycaster(new Vector3(),new Vector3(0,1,0));
 for(const [x,z] of [[-31,-5],[-17,18],[16,24],[33,-18],[-31,-12]]){
  up.ray.origin.set(x,-40,z);
  const base=up.intersectObject(divide,true)[0]?.point.y;
  const terrain=top(ice,x,z);
  assert.ok(base<terrain&&top(divide,x,z)>terrain+1,'the serac is rooted in the terrain');
 }
 for(const [x,z] of [[28.75,6.9],[19.5,2.21],[20,-1.47]])assert.equal(top(divide,x,z),undefined);
 for(let i=0;i<=24;i++){
  const p=new Vector3().lerpVectors(new Vector3(...traffic.from),new Vector3(...traffic.to),i/24);
  assert.ok((top(divide,p.x,p.z)??-Infinity)<p.y-1.6);
 }
});

test('polar light sheet registers deck shelter and fine fractures within broader scoured ice',()=>{
 const sheet=PNG.sync.read(readFileSync(new URL('../assets/materials/frost-light.png',import.meta.url)));
 assert.deepEqual([sheet.width,sheet.height],[1024,1024]);
 const at=(x,z)=>4*(Math.round(511.5+z*1024/96)*sheet.width+Math.round(511.5+x*1024/96));
 const center=at(0,0),outside=at(12,0);
 assert.ok(sheet.data[center]>200&&sheet.data[center+1]>200);
 assert.ok(sheet.data[outside+1]<90);
 let breaks=0,fringe=0;
 for(let i=0;i<sheet.data.length;i+=4){
  if(sheet.data[i+2]>96)breaks++;
  if(sheet.data[i+3]>96)fringe++;
 }
 assert.ok(breaks>2000&&fringe>breaks*3&&fringe<sheet.width*sheet.height*.1);
});

test('the polar archive meets the station catwalk and the crevasse stays open beneath its bridge',async()=>{
 const {models}=campaignWorld('demo',3);
 const [cirque,lab,bridge,terrain]=await Promise.all(
  ['frost-cirque','frost-optical-lab','frost-core-bridge','frost-terrain'].map(
   id=>loadScenery(models.find(([name])=>name===id))));
 const windows=[];
 lab.traverse(node=>{if(node.material?.name==='Polar observation windows')windows.push(node)});
 assert.equal(windows.length,1);
 assert.ok(windows[0].material.emissive.getHex()>0);
 for(const x of [-3,-1.92,-.54,.54,1.92,3]){
  const outside=lab.localToWorld(new Vector3(x,6.55,-4));
  const inward=lab.localToWorld(new Vector3(x,6.55,0)).sub(outside).normalize();
  const hit=new Raycaster(outside,inward).intersectObject(lab,true)[0];
  assert.equal(hit?.object.material.name,windows[0].material.name,'heated pane faces outwards through its gasket');
 }
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
 function height(scene,x,z,finish){
  ray.ray.origin.set(x,40,z);
  return ray.intersectObject(scene,true).find(hit=>!finish||hit.object.material.name===finish)?.point.y;
 }
 const treads=[12.15,10.5,7.88].map(y=>height(cirque,-16.95,-y,'Archive stair tread'));
 treads.push(height(cirque,-16.24,-7.26,'Archive stair tread'));
 for(const y of [8.14,10.1,12.52])treads.push(height(cirque,-15.53,-y,'Archive stair tread'));
 assert.ok(treads.every((h,i)=>Number.isFinite(h)&&(!i||h>=treads[i-1])),'both flights climb to the station');
 assert.ok(Math.abs(treads.at(-1)-height(lab,-15.53,-12.52,'Polar grated catwalk'))<.06,'last tread meets the separate catwalk');
 const openBed=height(terrain,28.75,6.9);
 assert.ok(height(bridge,28.75,6.9,'Dark polar grating')>openBed+5);
 assert.equal(height(cirque,28.75,6.9),undefined,'no new face caps the fissure below the sampling bridge');
 for(let x=22.75;x<=34.75;x+=.25){
  const d=x-28.75,z=6.9+.19*d+.67*Math.sin(.22*d);
  assert.equal(height(cirque,x,z),undefined,'clear fault at '+x);
  for(const side of [-1,1]){
   const lip=height(cirque,x,z+side*1.6);
   assert.ok(lip>height(terrain,x,z)+.9,'continuous raised shoulder on both sides at '+x);
  }
 }
 for(const [x,z] of [[-17,-31],[40,8]])assert.ok(height(cirque,x,z)>height(terrain,x,z)+7,'both ridges stand above the glacier');
 let triangles=0,pinnedCloth=false,buriedFoundation=false;
 cirque.traverse(part=>{
  if(!part.isMesh)return;
  triangles+=part.geometry.index.count/3;
  if(part.material.name==='Blue moraine gravel'){
   const vertices=part.geometry.attributes.position,point=new Vector3();
   for(let i=0;i<vertices.count&&!buriedFoundation;i++){
    point.fromBufferAttribute(vertices,i).applyMatrix4(part.matrixWorld);
    if(Math.abs(point.x+22.2)<4.4&&Math.abs(point.z+12.5)<2.4){
     buriedFoundation=point.y<height(terrain,point.x,point.z)-.20;
    }
   }
  }
  if(part.material.name==='Polar survey pennant'){
   const uv=part.geometry.attributes.uv;
   const weights=Array.from({length:uv.count},(_,i)=>uv.getX(i));
   pinnedCloth=Math.min(...weights)<.001&&Math.max(...weights)>.999;
  }
 });
 assert.ok(buriedFoundation,'the plinth underneath the core archive enters the underlying slope');
 assert.ok(pinnedCloth,'cloth is pinned at the pole and free at the tip');
 assert.ok(triangles<=12500);
});

test('garden pines take root on the three banks outside the playing field',async()=>{
 const {models}=campaignWorld('demo',1);
 const [hills,terrain]=await Promise.all(['heliostat-pine-banks','heliostat-terrain'].map(
  name=>loadScenery(models.find(([id])=>id===name))));
 const beds=[terrain],timber=[],point=new Vector3();
 let triangles=0;
 hills.traverse(part=>{
  if(!part.isMesh)return;
  const {geometry,material}=part;
  triangles+=geometry.index.count/3;
  if(material.name.startsWith('Hillside '))beds.push(part);
  for(let i=0;i<geometry.attributes.position.count;i++){
   point.fromBufferAttribute(geometry.attributes.position,i).applyMatrix4(part.matrixWorld);
   assert.ok(Math.max(Math.abs(point.x),Math.abs(point.z))>19,'growth stays on the outer slopes');
   if(material.name==='Stone pine russet bark')timber.push(point.clone());
  }
 });
 assert.ok(triangles<=22500,'banks, herbs and pines fit their combined budget');
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
 for(const [x,z] of [[-23.3,-18.4],[-3.5,-39.8],[26.4,25.6]]){
  ray.ray.origin.set(x,40,z);
  const height=ray.intersectObjects(beds,true)[0].point.y;
  const trunk=timber.filter(p=>Math.hypot(p.x-x,p.z-z)<.85);
  assert.ok(trunk.some(p=>p.y<height-.05)&&trunk.some(p=>p.y>height+.6),'trunk crosses the visible soil');
 }
});

test('garden windbreaks flank the valley below the optics and match the daylight bake',async()=>{
 const {models}=campaignWorld('demo',1);
 const [ledge,terrain]=await Promise.all(['heliostat-belvedere','heliostat-terrain'].map(
  name=>loadScenery(models.find(([id])=>id===name))));
 const sheet=PNG.sync.read(readFileSync(new URL('../assets/materials/garden-light.png',import.meta.url)));
 assert.deepEqual([sheet.width,sheet.height],[1024,1024]);
 const banks=new Set(),point=new Vector3(),ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
 let triangles=0;
 ledge.traverse(part=>{
  if(!part.isMesh)return;
  const {geometry,material}=part;
  triangles+=geometry.index.count/3;
  if(material.name!=='Belvedere dry stone')return;
  for(let i=0;i<geometry.attributes.position.count;i++){
   point.fromBufferAttribute(geometry.attributes.position,i).applyMatrix4(part.matrixWorld);
   if(Math.abs(point.z)<22)continue;
   const side=Math.sign(point.z);
   if(banks.has(side))continue;
   ray.ray.origin.set(point.x,10,point.z);
   if(point.y<ray.intersectObject(terrain,true)[0].point.y-.1)banks.add(side);
  }
 });
 assert.equal(banks.size,2);
 assert.ok(triangles>0&&triangles<=12000);
 assert.ok(new Box3().setFromObject(ledge).max.y<-.6);
 // On the downhill side, each footing must cross grade and reach the base
 // of the existing collector slab or spring basin.
 const up=new Raycaster(new Vector3(),new Vector3(0,1,0));
 for(const [x,z,base] of [[-14,-13,-9.1],[5,13,-9.65],[13.2,19,-9.65]]){
  ray.ray.origin.set(x,10,z);
  up.ray.origin.set(x,-40,z);
  const soil=ray.intersectObject(terrain,true)[0].point.y;
  const foot=up.intersectObject(ledge,true)[0]?.point.y;
  const cap=ray.intersectObject(ledge,true)[0]?.point.y;
  assert.ok(foot<soil&&soil<base&&cap>=base,`support at ${x},${z} crosses grade`);
 }
 // Compare independent vertical rays through the two outer terraces with
 // the packed height. An upside-down texture or stale offset must fail.
 for(const [x,z] of [[17,39],[15,-37]]){
  const pixel=v=>Math.floor((v/96+.5)*sheet.width);
  const centre=v=>((pixel(v)+.5)/sheet.width-.5)*96;
  ray.ray.origin.set(centre(x),10,centre(z));
  const surface=ray.intersectObject(ledge,true)[0].point.y;
  const baked=sheet.data[4*(pixel(z)*sheet.width+pixel(x))+1]/8-27;
  assert.ok(Math.abs(surface-baked)<.08,`surface ${surface}, bake ${baked}`);
 }
});

test('mill walk and moon garden have rooted trees, baked ground details and clearance below the board',async()=>{
 for(const [world,sites,passes] of [
  ['heliostat',[[23.7,-2.35],[12.52,6.11],[-22.1,16],[18,16]],4],
  ['sanctuary',[[22.5,-7.51],[29.98,-1.67],[-16.5,6.68],[14,7.32]],5]
 ]){
  const {models}=CAMPAIGN_WORLDS.find(zone=>zone.id===world);
  const [ground,plants]=await Promise.all(['terrain','plantings'].map(
   suffix=>loadScenery(models.find(([id])=>id===world+'-'+suffix))));
  const wood=[],point=new Vector3(),ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  let triangles=0,parts=0;
  plants.traverse(part=>{
   if(!part.isMesh)return;
   parts++;
   const {position,color}=part.geometry.attributes;
   assert.equal(color.count,position.count);
   triangles+=part.geometry.index.count/3;
   if(part.material.name!=='Furrowed bark')return;
   for(let i=0;i<position.count;i++)wood.push(point.fromBufferAttribute(position,i).applyMatrix4(part.matrixWorld).clone());
  });
  assert.ok(triangles>0&&triangles<=26000&&parts<=passes,world);
  assert.ok(new Box3().setFromObject(plants).max.y<-2,world);
  for(const [x,z] of sites){
   ray.ray.origin.set(x,5,z);
   const soil=ray.intersectObject(ground,true)[0].point.y;
   const trunk=wood.filter(p=>Math.hypot(p.x-x,p.z-z)<.85);
   assert.ok(trunk.some(p=>p.y<soil-.05)&&trunk.some(p=>p.y>soil+.65),world+' trunk at '+x+','+z);
  }
  const {width,data}=PNG.sync.read(readFileSync(new URL('../assets/materials/'+
   (world==='heliostat'?'garden':world)+'-light.png',import.meta.url)));
  const pixel=x=>Math.floor((x/96+.5)*width);
  const at=(x,z,c)=>data[4*(pixel(z)*width+pixel(x))+c];
  if(world==='heliostat'){
   assert.ok(at(10.81,-9.05,3)<220,'sand follows the bend of the pump path');
   assert.equal(at(0,0,3),255);
  }else{
   for(const [x,z] of [[16.77,-7.52],[25.42,-2.32],[24.14,6.43],[10.11,-10.97],[-13.6,7.88]]){
    assert.ok(at(x,z,2)>20,'lantern spill at '+x+','+z);
   }
  }
 }
});

test('garden terraces support the winter house and the aqueduct feeds the existing millrace',async()=>{
 const {models}=CAMPAIGN_WORLDS.find(world=>world.id==='heliostat');
 const [garden,mill,ground]=await Promise.all(['heliostat-orangery','heliostat-waterworks','heliostat-terrain'].map(
  name=>loadScenery(models.find(([id])=>id===name))));
 const down=new Raycaster(new Vector3(),new Vector3(0,-1,0));
 function sample(scene,x,z,finish){
  down.ray.origin.set(x,10,z);
  return down.intersectObject(scene,true).find(hit=>!finish||hit.object.material.name===finish)?.point.y;
 }
 const [lower,middle,upper]=[-23.6,-26.6,-30.35].map(z=>sample(garden,0,z,'Orchard herb carpet'));
 assert.ok(lower<middle&&middle<upper,'three walkable elevations climb towards the orangery');
 const plinth=sample(garden,0,-30.35,'Weathered travertine coping');
 assert.ok(plinth>upper&&plinth-upper<.75,'house plinth meets the upper planting terrace');
 const channel=[[28.7,-11.88],[34.6,-4.24],[36.16,2.2],[32.18,12.02],[28.82,10.15]];
 const heights=channel.map(([x,z])=>sample(garden,x,z,'Garden running water'));
 assert.ok(heights.every((h,i)=>Number.isFinite(h)&&(!i||h<heights[i-1])),'water descends continuously to the mill');
 const outlet=channel.at(-1),millrace=sample(mill,...outlet,'Garden running water');
 assert.ok(Math.abs(heights.at(-1)-millrace)<.08,'the two separately authored water surfaces meet');
 const buried=new Set(),point=new Vector3();
 garden.traverse(mesh=>{
  if(mesh.material?.name!=='Terrace honey limestone')return;
  const positions=mesh.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
   point.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);
   const site=point.x>27?'mill':point.z< -20?'terraces':null;
   if(site&&!buried.has(site)&&point.y<sample(ground,point.x,point.z)-.10)buried.add(site);
  }
 });
 assert.equal(buried.size,2,'arcade and retaining walls are founded in the terrain');
});

test('the sanctuary gallery is seated in the hillside and meets the calibration path',async()=>{
 const {models,deck}=campaignWorld('demo',6);
 assert.equal(deck,'sanctuary');
 const [ridge,link,bed]=await Promise.all(['sanctuary-highlands','sanctuary-service-link','sanctuary-terrain']
  .map(id=>loadScenery(models.find(([name])=>name===id))));
 let triangles=0;
 ridge.traverse(node=>{
  if(!node.isMesh)return;
  assert.ok(node.geometry.attributes.color);
  triangles+=(node.geometry.index??node.geometry.attributes.position).count/3;
 });
 assert.ok(triangles>0&&triangles<=42000);
 assert.ok(new Box3().setFromObject(ridge).max.y<-1);
 const ray=new Raycaster();
 function height(model,x,z,up=false){
  ray.ray.origin.set(x,up?-40:5,z);
  ray.ray.direction.set(0,up?1:-1,0);
  return ray.intersectObject(model)[0]?.point.y;
 }
 for(const [x,z] of [[27,15],[-21,22],[-29,-22],[26,-38]]){
  assert.ok(height(ridge,x,z,true)<height(bed,x,z));
  assert.ok(height(ridge,x,z)>-4);
 }
 const start=height(link,34.05,6.83);
 assert.ok(Math.abs(start+13.69)<.22);
 for(let i=0;i<=20;i++){
  const y=height(ridge,34.05-.021*i,6.83+.239*i);
  assert.ok(Math.abs(y-(-13.69+4.91*Math.min(i/19,1)))<.003,'step '+i);
 }
 const {width,height:h,data}=PNG.sync.read(readFileSync(new URL('../assets/materials/sanctuary-light.png',import.meta.url)));
 assert.deepEqual([width,h],[1024,1024]);
 const at=(x,z,c)=>data[4*(Math.floor(width*(x/96+.5))+width*Math.floor(h*(z/96+.5)))+c];
 assert.ok(at(0,0,1)>at(-28,-11,1)+120,'shelter below the table');
 assert.ok(at(9.37,0,2)>40&&at(-9.37,0,2)>40,'arcade lights');
 assert.ok(at(28.04,1.2,3)>210&&at(-28,-11,3)<10,'gravel follows the path');
});

test('both sanctuary instruments stand in the hillside with their orbits above the dial',async()=>{
 const {models}=CAMPAIGN_WORLDS.find(world=>world.id==='sanctuary');
 const ground=await loadScenery(models.find(([id])=>id==='sanctuary-terrain'));
 const sites=models.filter(([, , , ,role])=>role==='orrery');
 assert.equal(sites.length,2);
 for(const entry of sites){
  const instrument=await loadScenery(entry);
  const spindle=instrument.getObjectByName('Orrery_spindle');
  assert.ok(spindle);
  const carriage=spindle.getObjectByName('Lunar_carriage');
  assert.ok(carriage);
  const plinth=new Box3(),dial=new Box3(),planets=new Box3();
  instrument.traverse(mesh=>{
   if(mesh.material?.name==='Dial porphyry')plinth.expandByObject(mesh);
   if(mesh.material?.name==='Midnight chapter dial')dial.expandByObject(mesh);
  });
  carriage.traverse(mesh=>{
   if(mesh.material?.name==='Porcelain moon')planets.expandByObject(mesh);
  });
  assert.ok(!dial.isEmpty()&&!planets.isEmpty()&&planets.min.y>dial.max.y);
  const scale=entry[2];
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   const x=instrument.position.x+1.25*scale*Math.cos(a);
   const z=instrument.position.z+1.25*scale*Math.sin(a);
   const [hit]=new Raycaster(new Vector3(x,10,z),new Vector3(0,-1,0)).intersectObject(ground,true);
   assert.ok(hit&&hit.point.y>plinth.min.y&&hit.point.y<dial.max.y,'stone reaches below grade and dial clears the slope');
  }
 }
});

test('geode drops finish against the mineral lining and all three basalt rims enter the ground',async()=>{
 const {models}=campaignWorld('demo',2);
 const [bank,ground,ridges]=await Promise.all(['grotto-geode-banks','grotto-terrain','grotto-outcrops']
  .map(id=>loadScenery(models.find(([name])=>name===id))));
 const lining=[],falls=new Map(),footings=new Set();
 const sites=[[-28.2,5.3],[5.8,-27],[18.5,17.2]];
 const point=new Vector3(),ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
 for(const [x,z] of [[-20,5.1],[6,-19]])for(const offset of [-1,0,1]){
  ray.ray.origin.set(x+offset,10,z);
  assert.equal(ray.intersectObject(ridges,true).length,0,'slate ridges stay clear of both water outlets');
 }
 let triangles=0;
 bank.traverse(part=>{
  if(!part.isMesh)return;
  const {position,uv}=part.geometry.attributes;
  triangles+=part.geometry.index.count/3;
  if(!['Geode falling drops','Luminous cave pearls','Cave silk'].includes(part.material.name))lining.push(part);
  if(part.material.name==='Geode falling drops'){
   for(let i=0;i<position.count;i++){
    const phase=uv.getY(i);
    if(!falls.has(phase))falls.set(phase,{box:new Box3(),travel:uv.getX(i)});
    falls.get(phase).box.expandByPoint(point.fromBufferAttribute(position,i).applyMatrix4(part.matrixWorld));
   }
  }
  if(part.material.name==='Vesicular host basalt')for(let i=0;i<position.count;i+=5){
   point.fromBufferAttribute(position,i).applyMatrix4(part.matrixWorld);
   assert.ok(Math.hypot(point.x+20,point.z-5.1)>1.55&&Math.hypot(point.x-6,point.z+19)>1.55,
    'host rock leaves working space around both water outlets');
   const site=sites.findIndex(([x,z])=>Math.hypot(point.x-x,point.z-z)<9);
   if(site<0||footings.has(site))continue;
   ray.ray.origin.copy(point).y=20;
   if(ray.intersectObject(ground,true)[0]?.point.y>point.y+.15)footings.add(site);
  }
 });
 assert.equal(footings.size,3);
 assert.ok(triangles<=34000&&new Box3().setFromObject(bank).max.y<-.6);
 assert.ok(falls.size>=6);
 for(const {box,travel} of falls.values()){
  box.getCenter(ray.ray.origin);
  ray.ray.origin.y=box.min.y-.005;
  const hit=ray.intersectObjects([...lining,ground],true)[0];
  assert.ok(hit&&Math.abs(box.min.y-travel-hit.point.y)<.12,
   `bead at ${ray.ray.origin.toArray()} travels ${travel} to ${hit?.object.material.name} at ${hit?.point.y}`);
 }
});

test('both observation galleries have rising rows on solid footings and pinned sail edges',async()=>{
 const {models}=CAMPAIGN_WORLDS.find(world=>world.id==='sanctuary');
 const [court,ground]=await Promise.all(['sanctuary-observation-courts','sanctuary-terrain']
  .map(name=>loadScenery(models.find(([id])=>id===name))));
 const stone=[],cloth=[];
 let triangles=0;
 court.traverse(part=>{
  if(!part.isMesh)return;
  triangles+=(part.geometry.index?.count??part.geometry.attributes.position.count)/3;
  if(['Honed seat lip','Ochre limestone seats','Amphitheatre ashlar'].includes(part.material.name))stone.push(part);
  if(part.material.name.startsWith('Observatory linen')||part.material.name==='Observatory woven linen')cloth.push(part);
 });
 assert.ok(triangles<=31000,'two courts and six planted outcrops share the landscape budget');
 assert.ok(new Box3().setFromObject(court).max.y<-.6,'the highest finial stays below the playable deck');
 assert.equal(cloth.length,2);
 for(const part of cloth){
  const weights=part.geometry.attributes.uv;
  const flex=Array.from({length:weights.count},(_,i)=>weights.getX(i));
  assert.ok(Math.min(...flex)<.001&&Math.max(...flex)>.20,'the wind leaves fixed tie points');
 }
 for(const [, [cx,,cz],scale] of models.filter(([, , , ,role])=>role==='orrery')){
  const aim=cx<0?Math.PI:-Math.PI/2;
  for(const a of [aim+.33,aim-.33]){
   let previous=-Infinity;
   for(let row=0;row<3;row++){
    const r=(4.8+1.10*row)*scale,x=cx+r*Math.cos(a),z=cz+r*Math.sin(a);
    const ray=new Raycaster(new Vector3(x,10,z),new Vector3(0,-1,0));
    const top=ray.intersectObjects(stone)[0]?.point.y;
    const grade=ray.intersectObject(ground,true)[0]?.point.y;
    ray.set(new Vector3(x,-55,z),new Vector3(0,1,0));
    const base=ray.intersectObjects(stone)[0]?.point.y;
    assert.ok(base<grade&&grade<top,'each row straddles the terrain surface');
    assert.ok(top>previous+.30*scale,'the seating rises away from the dial');
    previous=top;
   }
  }
 }
});

test('all six reef clams have a visible siphon and valves set into the seabed',async()=>{
 const {models}=CAMPAIGN_WORLDS.find(world=>world.id==='abyss');
 const [reef,seabed]=await Promise.all(['abyss-ground-detail','abyss-terrain'].map(
  name=>loadScenery(models.find(([id])=>id===name))));
 const vertices=material=>{
  const points=[];
  reef.traverse(mesh=>{
   if(mesh.material?.name!==material)return;
   const positions=mesh.geometry.attributes.position;
   for(let i=0;i<positions.count;i++)points.push(new Vector3().fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld));
  });
  return points;
 };
 // The dark siphon of each clam is a distinct, small cluster on the mantle.
 const mouths=[];
 for(const point of vertices('Clam siphon interior')){
  let box=mouths.find(b=>b.distanceToPoint(point)<.80);
  if(!box){box=new Box3();mouths.push(box)}
  box.expandByPoint(point);
 }
 assert.equal(mouths.length,6);
 const hinges=vertices('Shell growth bands');
 for(const box of mouths){
  const center=box.getCenter(new Vector3()),ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  ray.ray.origin.set(center.x,5,center.z);
  const [surface]=ray.intersectObject(reef,true);
  assert.equal(surface?.object.material.name,'Clam siphon interior','the mouth remains open above the mantle');
  assert.ok(hinges.some(point=>{
   if(Math.hypot(point.x-center.x,point.z-center.z)>1.25)return false;
   ray.ray.origin.set(point.x,5,point.z);
   const [ground]=ray.intersectObject(seabed,true);
   return ground&&point.y<ground.point.y-.05;
  }),'the shell is bedded in the sand');
 }
});

test('both calcite cascades fall into a level basin at the centre of its ripples',async()=>{
 const {models}=CAMPAIGN_WORLDS.find(world=>world.id==='grotto');
 const detail=await loadScenery(models.find(([id])=>id==='grotto-ground-detail'));
 const meshes={};
 detail.traverse(mesh=>{if(mesh.isMesh)meshes[mesh.material.name]=mesh});
 const sheet=meshes['Calcite cascade'],pool=meshes['Drip basin surface'];
 const {position,uv}=sheet.geometry.attributes;
 const point=new Vector3(),ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
 const banks=new Map();
 for(let i=0;i<position.count;i++){
  if(Math.abs(uv.getX(i)-.5)>.001)continue;
  point.fromBufferAttribute(position,i).applyMatrix4(sheet.matrixWorld);
  const bank=point.x>10?'east':'south';
  if(!banks.has(bank))banks.set(bank,new Map());
  banks.get(bank).set(uv.getY(i),point.clone());
 }
 assert.equal(banks.size,2);
 for(const rows of banks.values()){
  const ordered=[...rows].sort(([a],[b])=>a-b).map(([,p])=>p);
  assert.ok(ordered.length>=5);
  for(let i=1;i<ordered.length;i++)assert.ok(ordered[i].y<ordered[i-1].y,'water flows downhill');
  const landing=ordered.at(-1);
  ray.ray.origin.copy(landing);
  const [hit]=ray.intersectObject(pool);
  assert.ok(hit&&hit.distance<.10,'the foot of the sheet meets the pool surface');
  assert.ok(Math.hypot(hit.uv.x-.5,hit.uv.y-.5)<.01,'ripples originate at the impact');
 }
});

test('four garden channels descend from the header tanks above the planted terrain',async()=>{
 const garden=CAMPAIGN_WORLDS.find(world=>world.id==='heliostat');
 const [system,ground]=await Promise.all(['heliostat-irrigation','heliostat-terrain'].map(
  name=>loadScenery(garden.models.find(([id])=>id===name))));
 const starts=new Set(),ends=new Set(),point=new Vector3(),ray=new Raycaster();
 ray.ray.direction.set(0,-1,0);
 system.traverse(mesh=>{
  if(mesh.material?.name!=='Irrigation current')return;
  const {position,uv}=mesh.geometry.attributes;
  const indices=mesh.geometry.index.array;
  for(let i=0;i<indices.length;i+=3){
   const triangle=Array.from(indices.slice(i,i+3)).sort((a,b)=>uv.getY(a)-uv.getY(b));
   const [first,,last]=triangle;
   assert.ok(position.getY(last)<=position.getY(first)+.001,'flow coordinate increases downhill');
   for(const v of triangle){
    if(uv.getX(v)>.001)continue;
    point.fromBufferAttribute(position,v).applyMatrix4(mesh.matrixWorld);
    ray.ray.origin.set(point.x,10,point.z);
    const terrain=ray.intersectObject(ground,true)[0];
    assert.ok(terrain && terrain.point.y < point.y,'surface remains above the ground');
    assert.ok(Math.max(Math.abs(point.x),Math.abs(point.z))>10,'channel is outside the grid');
    const key=[point.x,point.z].map(coord=>coord.toFixed(2)).join(',');
    if(Math.abs(uv.getY(v))<.001)starts.add(key);
    if(uv.getY(v)>7)ends.add(point.x< -10?'west':'north');
   }
  }
 });
 assert.equal(starts.size,4,'each tank has two distinct outlets');
 assert.equal(ends.size,2,'irrigation reaches the far end of both gardens');
});

test('the caldera frames the foundry without crossing either lava channel or the ore route',async()=>{
 const {models,traffic}=CAMPAIGN_WORLDS.find(world=>world.id==='forge');
 const [rim,ground,carrier]=await Promise.all(['forge-caldera','forge-terrain','forge-ore-ropeway'].map(
  name=>loadScenery(models.find(([id])=>name===id))));
 const down=new Raycaster(new Vector3(),new Vector3(0,-1,0));
 function top(mesh,x,z){
  down.ray.origin.set(x,20,z);
  return down.intersectObject(mesh,true)[0]?.point.y??-Infinity;
 }
 let tris=0;
 rim.traverse(part=>{if(part.isMesh)tris+=part.geometry.index.count/3});
 assert.ok(tris<=22000&&new Box3().setFromObject(rim).max.y<-.6);
 for(const [x,z] of [[-26,1],[-16,17],[25,-23],[37,5],[18,43]]){
  assert.ok(top(rim,x,z)>top(ground,x,z)+1,'exposed rim at '+[x,z]);
 }
 for(const [x,z] of [[15.6,-36],[12.8,-28],[10.4,-20],[30.6,8.7],[33.8,15],[35.1,20.7],[39.3,27.8]]){
  for(const dx of [-1,0,1])assert.equal(top(rim,x+dx,z),-Infinity,'open channel at '+[x,z]);
 }
 const drive=mountOreRopeway(carrier);
 for(let i=0;i<=24;i++){
  drive.update(i*13/24);
  carrier.updateMatrixWorld(true);
  for(const skip of ['Loaded_skip','Return_skip']){
   const box=new Box3().setFromObject(carrier.getObjectByName(skip));
   const center=box.getCenter(new Vector3());
   assert.ok(top(rim,center.x,center.z)<box.min.y-.25,'clearance below '+skip);
  }
  const truck=new Vector3(...traffic.from).lerp(new Vector3(...traffic.to),i/24);
  assert.ok(top(rim,truck.x,truck.z)<truck.y-.5);
 }
});

test('the tapping race feeds the gate from a grounded furnace',async()=>{
 const {models}=CAMPAIGN_WORLDS.find(world=>world.id==='forge');
 const [kiln,gate,ground,rim]=await Promise.all(
  ['forge-tapping-furnace','forge-spillway','forge-terrain','forge-caldera'].map(
   name=>loadScenery(models.find(([id])=>name===id))));
 const hot=[],fall=[];
 let tris=0;
 kiln.traverse(part=>{
  if(part.isMesh)tris+=part.geometry.index.count/3;
  if(part.material?.name==='Tapping race')hot.push(part);
 });
 gate.traverse(part=>{if(part.material?.name==='Spillway molten glass')fall.push(part)});
 assert.ok(tris<=3800&&new Box3().setFromObject(kiln).max.y<-.6);
 function at(x,z){
  return new Raycaster(kiln.localToWorld(new Vector3(x,25,z)),new Vector3(0,-1,0));
 }
 for(const x of [-2,2])for(const z of [-6.4,-8.7]){
  const bed=at(x,z).intersectObject(ground,true)[0].point.y;
  assert.ok(bed>kiln.position.y&&bed<kiln.position.y+4.76);
 }
 const lip=at(0,-1.25);
 const outlet=lip.intersectObjects(hot)[0].point.y;
 assert.ok(Math.abs(outlet-lip.intersectObjects(fall)[0].point.y)<.13,'liquid overlaps the gate');
 for(const z of [-2,-3,-4,-5]){
  const ray=at(0,z),pour=ray.intersectObjects(hot)[0].point.y;
  assert.ok(pour>outlet);
  assert.ok((ray.intersectObject(rim,true)[0]?.point.y??-Infinity)<pour);
 }
});

test('the forge light map distinguishes the hot moulds from deeper flows and the sheltered ground',()=>{
 const {width,height,data}=PNG.sync.read(readFileSync(new URL('../assets/materials/forge-light.png',import.meta.url)));
 assert.deepEqual([width,height],[1024,1024]);
 const at=(x,z)=>{
  const i=4*(Math.floor(512+z*1024/96)*width+Math.floor(512+x*1024/96));
  return data.subarray(i,i+4);
 };
 const deck=at(0,0),pan=at(9,15),lava=at(33.8,15);
 assert.ok(deck[0]>200&&deck[1]>200&&deck[2]<10);
 assert.ok(pan[2]>150&&lava[2]>150&&at(15.6,-36)[2]>150);
 assert.ok(pan[3]-lava[3]>8*8,'heat comes from different elevations');
 assert.ok(at(24.5,-6.5)[2]<15,'no heat on the loading siding');
});

test('forge draught plant stands on both banks and connects to both furnace stacks',async()=>{
 const {models}=CAMPAIGN_WORLDS.find(world=>world.id==='forge');
 const [plant,terrain,furnace]=await Promise.all(['forge-draught-plant','forge-terrain','forge-furnace-bank'].map(
  name=>loadScenery(models.find(([id])=>id===name))));
 assert.ok(plant.getObjectByName('Blast_impeller'));
 const down=new Raycaster(new Vector3(),new Vector3(0,-1,0)),point=new Vector3();
 const anchored=new Set(),ends=[[-6.19,-12.50],[-15.05,-16.30]],connected=new Set();
 let triangles=0;
 plant.traverse(mesh=>{
  if(!mesh.isMesh)return;
  triangles+=mesh.geometry.index.count/3;
  const vertices=mesh.geometry.attributes.position;
  for(let i=0;i<vertices.count;i++){
   point.fromBufferAttribute(vertices,i).applyMatrix4(mesh.matrixWorld);
   assert.ok(Math.max(Math.abs(point.x),Math.abs(point.z))>10&&point.y<-.6,'plant stays outside the playable area');
   if(mesh.material.name==='Firebrick plinth'){
    const bank=point.x< -18?'west':point.x> -4?'north':null;
    if(bank&&!anchored.has(bank)){
     down.ray.origin.set(point.x,10,point.z);
     const hit=down.intersectObject(terrain,true)[0];
     if(hit&&point.y<hit.point.y-.05)anchored.add(bank);
    }
   }
   if(mesh.material.name==='Blackened furnace iron')ends.forEach(([x,z],end)=>{
    if(connected.has(end)||Math.hypot(point.x-x,point.z-z)>.55||Math.abs(point.y+4.65)>.51)return;
    down.ray.origin.set(point.x,10,point.z);
    const hit=down.intersectObject(furnace,true)[0];
    if(hit&&hit.point.y>point.y)connected.add(end);
   });
  }
 });
 assert.equal(anchored.size,2,'blower and cyclone feet penetrate basalt');
 assert.equal(connected.size,2,'both duct tips overlap the furnace barrels');
 assert.ok(triangles<=7000);
});

test('forge finishing press is grounded and stops on the billet after the casting pans',async()=>{
 const {models}=campaignWorld('demo',4);
 const [casting,press,terrain]=await Promise.all(['forge-casting-line','forge-finishing-press','forge-terrain'].map(
  name=>loadScenery(models.find(([id])=>id===name))));
 assert.ok(new Box3().setFromObject(press).max.y<-.6);
 const billets=[],feet=[];
 press.traverse(node=>{
  if(node.material?.name==='Billet incandescence')billets.push(node);
  if(node.material?.name==='Foundry basalt bedding')feet.push(node);
 });
 const above=(x,z=0)=>new Raycaster(casting.localToWorld(new Vector3(x,10,z)),new Vector3(0,-1,0));
 for(const [x,z] of [[-3.1,1.8],[0,1.8],[3.1,1.8],[5.7,1.44],[8.52,1.44],[-2.2,2.84]]){
  for(const side of (x===-2.2?[1]:[-1,1])){
   const ray=above(x,z*side);
   const ground=ray.intersectObject(terrain)[0].point.y;
   const bottom=new Raycaster(ray.ray.origin.clone().setY(-30),new Vector3(0,1,0)).intersectObjects(feet)[0];
   assert.ok(bottom&&bottom.point.y<ground,'foundation reaches rock at '+[x,z*side]);
  }
 }
 for(const [x,y] of [[1.86,3.875],[3.80,3.995],[7.30,4.15]]){
  const top=above(x).intersectObjects(billets)[0];
  assert.ok(top&&Math.abs(casting.worldToLocal(top.point).y-y)<1e-4,'billet height at '+x);
 }
 const top=above(7.30).intersectObjects(billets)[0].point.y;
 const motion=mountFinishingPress(press),ram=press.getObjectByName('Forging_ram');
 for(const t of [0,.6,1.3,1.72,1.85,3.8,6]){
  motion.update(t);
  const gap=new Box3().setFromObject(ram).min.y-top;
  assert.ok(t>=1.3&&t<=1.85?Math.abs(gap)<1e-4:gap>0,'die clearance at '+t);
 }
 assert.equal(motion.travel,0);
});

test('forge skips run on both modeled cables from basalt footings to the rail loading point',async()=>{
 const world=CAMPAIGN_WORLDS.find(world=>world.id==='forge');
 const [rig,terrain]=await Promise.all(['forge-ore-ropeway','forge-terrain'].map(
  id=>loadScenery(world.models.find(([name])=>name===id))));
 const a=rig.getObjectByName('Loaded_skip'),b=rig.getObjectByName('Return_skip');
 const drive=mountOreRopeway(rig);
 const railStop=new Vector3(...world.traffic.from);
 const saddle=rig.getObjectByName('Midspan_saddle').getWorldPosition(new Vector3());
 const down=new Raycaster(new Vector3(),new Vector3(0,-1,0)),point=new Vector3();
 const anchors=new Set(),wires=[];
 let triangles=0;
 rig.traverse(mesh=>{
  if(!mesh.isMesh)return;
  triangles+=mesh.geometry.index.count/3;
  if(mesh.material.name==='Weathered zinc')wires.push(mesh);
  if(mesh.material.name!=='Cut basalt footing')return;
  const vertices=mesh.geometry.attributes.position;
  for(let i=0;i<vertices.count;i++){
   point.fromBufferAttribute(vertices,i).applyMatrix4(mesh.matrixWorld);
   const station=point.x<0?'quarry':'rail';
   if(anchors.has(station))continue;
   down.ray.origin.set(point.x,10,point.z);
   const hit=down.intersectObject(terrain,true)[0];
   if(hit&&point.y<hit.point.y-.05)anchors.add(station);
  }
 });
 assert.equal(anchors.size,2);
 assert.ok(triangles<=6500);
 for(const seconds of [0,4.2,6.5,9.1,13,16.3,19.5,26]){
  drive.update(seconds);
  rig.updateMatrixWorld(true);
  assert.ok(Math.abs(rig.getObjectByName('Drive_sheave').rotation.y-drive.travel/1.08)<.001);
  assert.equal(rig.getObjectByName('Tension_sheave').rotation.y,rig.getObjectByName('Drive_sheave').rotation.y);
  for(const skip of [a,b]){
   skip.getWorldPosition(point);
   assert.ok(Math.max(Math.abs(point.x),Math.abs(point.z))>10);
   if(seconds===6.5||seconds===19.5)assert.ok(Math.abs(point.y-saddle.y)<.001);
   down.ray.origin.copy(point).y+=.48;
   const hits=down.intersectObjects(wires,false);
   // At the terminals this vertical ray also intersects the sheave above the wire.
   assert.ok(hits.some(hit=>Math.abs(hit.point.y-point.y)<.13),'cable at '+seconds+'s for '+skip.name);
  }
  assert.equal(rig.getObjectByName('Outbound_ore').visible,Math.floor(seconds/13)%2===0);
  assert.notEqual(rig.getObjectByName('Outbound_ore').visible,rig.getObjectByName('Inbound_ore').visible);
 }
 b.getWorldPosition(point);
 assert.ok(Math.hypot(point.x-railStop.x,point.z-railStop.z)<1.2&&point.y>railStop.y+2);
});

test('abyssal banks meet the floor and leave open water beneath two eroded spans',async()=>{
 const {models}=CAMPAIGN_WORLDS.find(world=>world.id==='abyss');
 const [scarp,terrain]=await Promise.all(['abyss-current-scarp','abyss-terrain'].map(
  name=>loadScenery(models.find(([id])=>id===name))));
 const down=new Raycaster(new Vector3(),new Vector3(0,-1,0));
 const atFloor=(x,z)=>{
  down.ray.origin.set(x,5,z);
  return down.intersectObject(terrain,true)[0].point.y;
 };
 let triangles=0,pinned=false,flexible=false;
 const uprights=new Set(),point=new Vector3();
 scarp.traverse(mesh=>{
  if(!mesh.isMesh)return;
  triangles+=mesh.geometry.index.count/3;
  const {position,uv}=mesh.geometry.attributes;
  for(let i=0;i<position.count;i++){
   point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
   assert.ok(Math.max(Math.abs(point.x),Math.abs(point.z))>10&&point.y<-.6,'scenery outside tiles');
   if(mesh.material.name.startsWith('Sea pen ')){
    if(mesh.material.name==='Sea pen rachis'&&uv.getX(i)<.02)pinned=true;
    if(mesh.material.name==='Sea pen feeding fringe'&&uv.getX(i)>1.3)flexible=true;
   }
   if(mesh.material.name!=='Scoured undercut')continue;
   const bank=point.z>9?'south':point.x < -18&&point.z> -12?'west':point.x>8?'east':'north';
   if(!uprights.has(bank)&&point.y<atFloor(point.x,point.z)-.1)uprights.add(bank);
  }
 });
 assert.equal(uprights.size,4);
 assert.ok(pinned&&flexible,'anchored stems and flexible tips survive GLB export');
 assert.ok(triangles<=25500);
 const upward=new Raycaster(new Vector3(),new Vector3(0,1,0));
 for(const [x,z] of [[-18,-25],[18,-20]]){
  upward.ray.origin.set(x,atFloor(x,z)+.1,z);
  const underside=upward.intersectObject(scarp,true)[0];
  assert.ok(underside&&underside.distance>1,'open swim-through at '+x+','+z);
  down.ray.origin.set(x,5,z);
  assert.ok(down.intersectObject(scarp,true)[0].point.y>underside.point.y+.45,'solid rock roof');
 }
});

test('polar survey tracks follow the glacier from the sample sledge to the corer',async()=>{
 const lab=CAMPAIGN_WORLDS.find(world=>world.id==='frost');
 const [station,glacier]=await Promise.all(['frost-core-survey','frost-terrain'].map(
  name=>loadScenery(lab.models.find(([id])=>id===name))));
 const spindle=station.getObjectByName('Coring_spindle');
 const bore=spindle.getWorldPosition(new Vector3());
 const point=new Vector3(),ray=new Raycaster();
 ray.ray.direction.set(0,-1,0);
 const gap=point=>{
  ray.ray.origin.set(point.x,10,point.z);
  return point.y-ray.intersectObject(glacier,true)[0].point.y;
 };
 const reaches=new Set();
 let tris=0;
 station.traverse(mesh=>{
  if(!mesh.isMesh)return;
  tris+=mesh.geometry.index.count/3;
  const positions=mesh.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
   point.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);
   assert.ok(point.y<-.6 && Math.max(Math.abs(point.x),Math.abs(point.z))>10,
    'survey equipment stays outside the play area');
   if(mesh.material.name!=='Compacted runner bed')continue;
   assert.ok(Math.abs(gap(point)-.055)<.012,'runner marks follow the local snow height');
   if(point.z < -14 && point.x < 5)reaches.add('sledge');
   if(Math.hypot(point.x-bore.x,point.z-bore.z)<2.1)reaches.add('corer');
  }
 });
 assert.equal(reaches.size,2);
 assert.ok(tris<=8000,'the sampled terrain tracks, drill and recovery bench fit the site budget');
 assert.ok(Math.abs(gap(bore))<.01,'spindle turns at the borehole');
 // Follow the steps from their uphill landing down to the snow beside the bore.
 const stairX=bore.x-2.91+1.23, stairZ=bore.z-2.22;
 let previous=Infinity;
 for(let n=0;n<8;n++){
  const x=stairX+2.18*n/7;
  ray.ray.origin.set(x,10,stairZ);
  const tread=ray.intersectObject(station,true)[0];
  assert.ok(tread&&tread.point.y<previous-.04,'each downhill tread is exposed');
  previous=tread.point.y;
  if(n===7)assert.ok(Math.abs(gap(tread.point))<.16,'the final step meets the glacier');
 }
 for(const offset of [-.21,.21]){
  ray.ray.origin.set(bore.x-3.48+offset,10,bore.z+.63);
  assert.equal(ray.intersectObject(station,true)[0]?.object.material.name,'Stratified core ice',
   'both loaded sample channels are open to inspection');
 }
});

test('the observatory tracks on a bearing and the shipyard pallet stays between its rail stops',async()=>{
 const loader={loadAsync:async url=>({scene:await loadScenery([new URL(url).pathname.split('/').pop().replace('.glb','')])})};
 for(const world of ['observatory','shipyard']){
  const gallery=await loadStationGallery(loader,world);
  const update=placeStationGallery(THREE,new THREE.Group(),gallery,[0,-6,0],[24,-6,0]);
  const solar=world==='observatory';
  const part=gallery.getObjectByName(solar?'Tracking_wings':'Freight_sled');
  const pose=()=>solar?part.rotation.x:part.position.z;
  update(0);
  const start=pose();
  update(3);
  assert.ok(Math.abs(start-pose())>.2);
  if(!solar)assert.ok(pose()>=2.07&&pose()<=3.54);
  update(0);
  assert.equal(pose(),start);
 }
});

test('orbital edge instruments are bolted to the hull and move clear of the north rim',async()=>{
 for(const [world,id,part,deckId,deckY,boltY] of [
  ['observatory','observatory-feed-dish','Dish_azimuth','../benchmark/station/station-deck',-3.53,-2.62],
  ['shipyard','shipyard-umbilical-reel','Reel_drum','../overhaul-platform-shipyard',-3.768,-1.2]
 ]){
  const [machine,deck]=await Promise.all([loadScenery([id]),loadScenery([deckId,[0,deckY,0]])]);
  const update=mountEdgeMachine(new THREE.Group(),machine,world);
  const head=machine.getObjectByName(part);
  update(0);
  const parked=head.quaternion.clone();
  for(const time of [2,6,12]){
   update(time);
   machine.updateMatrixWorld(true);
   assert.ok(parked.angleTo(head.quaternion)>.05);
   const bounds=new Box3().setFromObject(head,true);
   assert.ok(bounds.max.z < -9.75 && bounds.min.x > -9.75 && bounds.max.x < 9.75,
    world+' working envelope is beyond the north rim and inside the board width');
  }
  update(0);
  assert.ok(parked.angleTo(head.quaternion)<1e-6);
  for(const offset of [-1.35,1.35]){
   const ray=new Raycaster(new Vector3(machine.position.x+offset,boltY,-20),new Vector3(0,0,1));
   const hull=ray.intersectObject(deck,true)[0],bracket=ray.intersectObject(machine,true)[0];
   assert.ok(hull && bracket && bracket.point.z < hull.point.z && hull.point.z < machine.position.z+.78,
    world+' bracket crosses the outer hull at both fasteners');
  }
 }
});

test('service galleries meet both docks and their carriers shuttle on the tread',async()=>{
 const dock=await loadScenery(['shipyard-graving-dock',[33.2,-4.08,-2.4],1.10]);
 const rail=dryDockRailEnds(THREE,dock),landing=new Vector3(...rail[1]);
 assert.deepEqual(rail[0].slice(1),rail[1].slice(1),'dry dock rail runs level and normal to the hull');
 const ray=new Raycaster(landing.clone().add(new Vector3(0,2,0)),new Vector3(0,-1,0));
 assert.ok(ray.intersectObject(dock,true).some(hit=>Math.abs(hit.point.y-landing.y)<.8),'rail meets the dock walkway');
 for(const [from,to] of [[[12.2,-4.85,7.1],[25,-5.80,-5]],rail]){
  const parent=new THREE.Group(),model=await loadScenery(['station-service-gallery']);
  const update=placeStationGallery(THREE,parent,model,from,to);
  const cart=model.getObjectByName('Gallery_carriage');
  for(const [time,x] of [[0,-8],[6,0],[12,8],[24,-8],[0,-8]]){
   update(time);
   assert.ok(Math.abs(cart.position.x-x)<1e-6);
   assert.ok(Math.abs(cart.position.y-.68)<1e-5);
  }
  for(const [x,end] of [[-12,from],[12,to]]){
   assert.ok(model.localToWorld(new Vector3(x,0,0)).distanceTo(new Vector3(...end))<1e-8);
  }
 }
});

function gltf(path){
 const data=readFileSync(new URL('../public/models/'+path+'.glb',import.meta.url));
 return JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
}

test('garden waterworks and sanctuary ruins use detailed Blender meshes and surface materials',()=>{
 const models=[
  ['heliostat-garden-spring',1,'Garden running water'],
  ['sanctuary-collimator',6,'Sanctuary active lens'],
  ['sanctuary-broken-span',6,'Broken processional span body']
 ];
 for(const [id,level,material] of models){
  assert.ok(campaignWorld('demo',level).models.some(([name])=>name===id),id);
  const file=readFileSync(new URL('../assets/models/scenery/'+id+'.glb',import.meta.url));
  const doc=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  assert.ok(doc.materials.some(entry=>entry.name===material),id+' retains its authored finish');
  const triangles=doc.meshes.flatMap(mesh=>mesh.primitives)
   .reduce((count,primitive)=>count+doc.accessors[primitive.indices].count/3,0);
  assert.ok(triangles>=1500&&triangles<=4900,id+' stays within its module budget');
  assert.ok(readFileSync(new URL('../assets/models/scenery/'+id+'.blend',import.meta.url)).length>0,id+' has an editable source');
 }
});

test('landmark lights use the scenic clock and stay outside the playable surface',async()=>{
 const api={...THREE,TextureLoader:class{
  load(url,ready){const map=new THREE.Texture();ready?.(map);return map}
 }};
 const clock={value:0};
 for(const [biome,id,name,light,pattern] of [
  ['grotto','grotto-survey','Spectrometer objective',createGrottoLighting,/float gleam=/],
  ['abyss','abyss-observatory','Bathyal sonar dome',createSeawater,/2\.6\*sweep/],
  ['forge','forge-casting-line','Foundry induction winding',createForgeLighting,/1\.4\*heat/],
  ['heliostat','heliostat-optical-collector','Solar furnace aperture',createGardenLighting,/sunPulse/],
  ['frost','frost-optical-lab','Polar radar shell',createFrostLighting,/3\.1\*scan/],
  ['sanctuary','sanctuary-collimator','Collimator dichroic halo',createSanctuaryLighting,/1\.85\*alignment/]
 ]){
  const asset=CAMPAIGN_WORLDS.find(w=>w.id===biome).models.find(([key])=>key===id);
  const root=await loadScenery(asset);
  // The polar lab shares its elevation with the last fixed stair tread.
  const ceiling=id==='frost-optical-lab'?0:-.6;
  assert.ok(new Box3().setFromObject(root).max.y<ceiling,id+' has clearance below the board');
  let finish;
  root.traverse(n=>{if(n.material?.name===name)finish=n.material});
  assert.ok(finish?.emissive.getHex()>0,name);
  applyLandmarkFinish(api,finish,clock);
  light(api,clock,{value:new Vector3()})(finish,id);
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  finish.onBeforeCompile(shader);
  assert.equal(shader.uniforms.landmarkTime??shader.uniforms.cavernTime,clock);
  assert.match(shader.fragmentShader,pattern);
 }
});

test('the final forge, grotto and shipyard landmarks preserve their geometry and materials',async()=>{
 const loader=new GLTFLoader();
 const models={
  'shipyard-transfer-dock':[3800,'Freight control windows'],
  'shipyard-service-arm':[1800,'Dock transfer arm pilot lights'],
  'shipyard-cargo-tug':[1400,'Tug ion thrusters'],
  'forge-furnace-bank':[3800,'Furnace refractory throat'],
  'forge-casting-line':[6100,'Foundry flowing metal'],
  'forge-finishing-press':[5800,'Billet incandescence'],
  'forge-spillway':[2600,'Spillway molten glass'],
  'forge-slag-sump':[2310,'Slag seam embers'],
  'forge-lava-runs':[3700,'Forge channel lava'],
  'grotto-pump-causeway':[2300,'Grotto intake gallery pilot lights']
 };
 for(const [id,[budget,finish]] of Object.entries(models)){
  const file=readFileSync(new URL('../assets/models/scenery/'+id+'.glb',import.meta.url));
  const {scene}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
  let triangles=0,finished=false;
  scene.traverse(node=>{
   if(!node.isMesh)return;
   assert.ok(node.geometry.attributes.color,id+' retains Blender cavity shading');
   triangles+=node.geometry.index.count/3;
   if(node.material.name===finish)finished=node.material.emissive.getHex()>0;
  });
  assert.ok(triangles>0&&triangles<=budget,id+' stays within its polygon budget');
  assert.ok(finished,id+' retains its emissive material');
  assert.ok(Math.abs(new Box3().setFromObject(scene).min.y)<1e-5,id+' stands on a Y-up base');
  assert.ok(readFileSync(new URL('../assets/models/scenery/'+id+'.blend',import.meta.url)).length>0);
 }
});

test('shipyard ring carries all four deck shoes, the slipway and the dry dock rail',async()=>{
 const [kit,hull,bay,rail,dock]=await Promise.all([
  loadScenery(['shipyard-refit']),loadScenery(['../overhaul-platform-shipyard',[0,-3.768,0]]),
  loadScenery(['shipyard-slipway']),loadStationGallery({
   loadAsync:async url=>({scene:await loadScenery([url.split('/').pop().replace('.glb','')])})
  },'shipyard'),loadScenery(['shipyard-graving-dock',[33.2,-4.08,-2.4],1.10])
 ]);
 const root=new THREE.Group(),ring=kit.getObjectByName('Transfer_ring');
 ring.position.y=-5.86;
 mountSlipway(bay);
 root.add(ring,hull,bay);
 placeStationGallery(THREE,root,rail,...dryDockRailEnds(THREE,dock));
 root.updateMatrixWorld(true);
 const down=new Raycaster(new Vector3(),new Vector3(0,-1,0));
 function support(part,x,z){
  down.ray.origin.set(x,5,z);
  const top=down.intersectObject(ring)[0].point.y;
  const bottom=down.intersectObject(part).at(-1).point.y;
  assert.ok(top>=bottom&&top-bottom<.23,'bearing at '+[x,z]);
 }
 for(const side of [-1,1]){
  for(const z of [-9.5,9.5])support(hull,side*9.5,z);
  support(bay,-15,side*2.72);
  support(rail,15,side*.85);
 }
 // The overhead orbit still has a tiny Z component. Coplanar internal
 // end caps used to return a false hit at distance zero along diagonals.
 for(const h of [32,56,86]){
  const origin=new Vector3(0,h,h*Math.cos(Math.PI/2));
  for(let i=-7;i<=7;i++)for(const sign of [-1,1]){
   const offset=new Vector3(i*1.3,.11,i*1.3*sign).sub(origin);
   const far=offset.length()-.04;
   const sight=new Raycaster(origin,offset.normalize(),0,far);
   assert.equal(sight.intersectObject(ring).length,0,'unobstructed map diagonal');
  }
 }
 const ship=kit.getObjectByName('Freighter'),head=kit.getObjectByName('Welding_head');
 dock.add(ship,head);
 dock.updateMatrixWorld(true);
 const tip=new Vector3();
 for(let i=0;i<=20;i++){
  positionWelder(head,tip,i*.5);
  const bounds=new Box3().setFromObject(head,true);
  assert.ok(bounds.min.x>33.2-1.10*1.53&&bounds.max.x<33.2+1.10*1.53,'portal clearance');
  down.ray.origin.copy(tip);
  const gap=down.intersectObject(ship)[0].distance;
  assert.ok(gap>.09&&gap<.13,'torch follows the hull seam');
 }
});

test('shipyard inspection rails meet the hull and the scan clears both shuttle fins',async()=>{
 const [bay,hull]=await Promise.all([loadScenery(['shipyard-slipway']),
  loadScenery(['../overhaul-platform-shipyard',[0,-3.768,0]])]);
 const scan=mountSlipway(bay),arch=bay.getObjectByName('Inspection_arch');
 bay.updateMatrixWorld(true);
 const shuttle=new Box3().setFromObject(bay.getObjectByName('Survey_shuttle'),true);
 assert.ok(new Box3().setFromObject(bay,true).max.y<0);
 for(const z of [-3.13,3.13]){
  const across=new Raycaster(new Vector3(0,-2.36,z),new Vector3(-1,0,0));
  const hullFace=new Raycaster(new Vector3(-13,-2.36,z),new Vector3(1,0,0)).intersectObject(hull,true)[0];
  assert.ok(across.intersectObject(bay,true)[0].point.x>hullFace.point.x,'bridge overlaps upright');
 }
 for(const t of [0,1.75,3.5,5.25,7,10.5,14]){
  scan(t);
  bay.updateMatrixWorld(true);
  assert.ok(Math.abs(arch.position.z+3.48*Math.cos(t*Math.PI/7))<.001);
  const spot=arch.getWorldPosition(new Vector3());
  for(const x of [-3.03,3.03]){
   const ray=new Raycaster(spot.clone().add(new Vector3(x*bay.scale.x,1.5,0)),new Vector3(0,-1,0));
   const rail=ray.intersectObjects(bay.getObjectByName('shipyard-slipway').children.filter(c=>c.isMesh))[0];
   assert.ok(rail&&rail.distance<.42,'truck reaches the rail');
  }
  for(const x of [-1.4,0,1.4]){
   const up=new Raycaster(new Vector3(spot.x+x,shuttle.max.y,spot.z),new Vector3(0,1,0));
   assert.ok(up.intersectObject(arch,true)[0]?.distance>.12,'crossbar stays above the tail');
  }
 }
});

test('freight tank rides on both terminal lips and tug stays in the approach lane',async()=>{
 const [terminal,tank,tug]=await Promise.all(['transfer-dock','tank-cradle','cargo-tug']
  .map(name=>loadScenery(['shipyard-'+name])));
 for(let i=0;i<=48;i++){
  positionTankCradle(tank,i/2);
  tank.updateMatrixWorld(true);
  for(const wheel of [-1.10,1.10])for(const z of [-1.352,1.352]){
   const down=new Raycaster(new Vector3(tank.position.x+wheel,1.32,z),new Vector3(0,-1,0));
   const up=new Raycaster(new Vector3(tank.position.x+wheel,1,z),new Vector3(0,1,0));
   assert.ok(Math.abs(down.intersectObject(terminal,true)[0]?.point.y-up.intersectObject(tank,true)[0]?.point.y)<.005);
  }
  for(const drift of [-.5,.5]){
   positionYardTug(tug,i*Math.PI/(24*.24),drift);
   const box=new Box3().setFromObject(tug,true);
   assert.ok(box.min.z>7&&box.max.z<14.76,'keeps clear of the gallery and cargo clamps');
   assert.ok(box.min.x>10.55||box.min.z>10.55,'does not intersect the board');
  }
 }
 for(const [name,budget] of [['slipway',6900],['tank-cradle',1300],['fenders',4400],['refit',30000],['tooling',3400]]){
  const asset=await loadScenery(['shipyard-'+name]);
  let triangles=0;
  asset.traverse(mesh=>{
   if(!mesh.isMesh)return;
   assert.ok(mesh.geometry.attributes.color,'baked contact shading');
   triangles+=mesh.geometry.index.count/3;
  });
  assert.ok(triangles>0&&triangles<=budget);
 }
});

test('the cargo gantry clears the berth deck and stays on both rails throughout its travel',async()=>{
 const id='shipyard-cargo-berth',loader=new GLTFLoader();
 const file=readFileSync(new URL('../assets/models/scenery/'+id+'.glb',import.meta.url));
 const {scene}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
 const gantry=scene.getObjectByName('Cargo_Gantry'),base=scene.getObjectByName(id);
 assert.equal(gantry?.parent,base,'cargo and bridge have a separate moving GLB node');
 assert.ok(readFileSync(new URL('../assets/models/scenery/'+id+'.blend',import.meta.url)).length>0);
 let triangles=0,lamps=false;
 scene.traverse(mesh=>{
  if(!mesh.isMesh)return;
  assert.ok(mesh.geometry.attributes.color,'the mesh has baked contact shading');
  triangles+=mesh.geometry.index.count/3;
  if(mesh.material.name==='Berth docking indicators')lamps=mesh.material.emissive.getHex()>0;
 });
 assert.ok(triangles>=1400&&triangles<=3500,'berth and gantry meet the combined triangle budget');
 assert.ok(lamps,'the GLB preserves the berth lights');
 assert.ok(Math.abs(new Box3().setFromObject(base).min.y)<1e-5,'the foundation has a Y-up origin');
 const fixed=base.children.filter(node=>node!==gantry),down=new Vector3(0,-1,0);
 const home=gantry.position.x;
 for(const movement of [0,2.245,4.49]){
  gantry.position.x=home+movement;
  scene.updateMatrixWorld(true);
  for(const z of [-2.04,2.04]){
   const rail=new Raycaster(new Vector3(gantry.position.x,4,z),down).intersectObjects(fixed,true)[0];
   assert.ok(rail&&rail.point.y>2.44&&rail.point.y<=2.51,'each bogie sits on a continuous rail');
  }
  assert.ok(new Box3().setFromObject(gantry).min.y>1.88,'the load clears the pallet cradles');
 }
});

test('the forge keeps the casting pans and slag sump open and the spillway connected',async()=>{
 const loader=new GLTFLoader();
 async function modelFor(id){
  const file=readFileSync(new URL('../assets/models/scenery/'+id+'.glb',import.meta.url));
  return (await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')).scene;
 }
 const casting=await modelFor('forge-casting-line');
 let exposed=0;
 casting.traverse(mesh=>{
  if(mesh.material?.name!=='Foundry flowing metal')return;
  const {normal}=mesh.geometry.attributes;
  for(let i=0;i<normal.count;i++)if(normal.getY(i)>.97)exposed++;
 });
 assert.ok(exposed>=24,'three pan surfaces have upward-facing molten metal');
 const melt=[];
 let stream;
 casting.traverse(mesh=>{
  if(mesh.material?.name==='Foundry flowing metal')melt.push(mesh);
  if(mesh.material?.name==='Ladle pouring stream')stream=mesh;
 });
 casting.updateMatrixWorld(true);
 const downward=new Vector3(0,-1,0);
 const pool=new Raycaster(new Vector3(-4.22,7,0),downward).intersectObjects(melt)[0];
 assert.ok(pool&&Math.abs(pool.point.y-4.77)<.01,'molten metal sits level inside the tipped ladle');
 assert.ok(stream,'the spout feeds a separate pouring stream');
 const outlet=new Box3().setFromObject(stream);
 const fill=new Raycaster(new Vector3(-2.35,6,0),downward).intersectObjects(melt)[0];
 assert.ok(fill&&Math.abs(outlet.min.y-fill.point.y)<.13,'the stream reaches the metal in the second mould');

 const gate=await modelFor('forge-spillway');
 const [,anchor,scale,yaw]=campaignWorld('demo',4).models.find(([id])=>id==='forge-spillway');
 gate.position.fromArray(anchor);gate.scale.setScalar(scale);gate.rotation.y=yaw;
 gate.updateMatrixWorld(true);
 const spill=new Box3();
 gate.traverse(mesh=>{if(mesh.material?.name==='Spillway molten glass')spill.expandByObject(mesh)});
 assert.ok(spill.min.y<-16.5&&spill.max.y>-11,'the liquid sheet falls from the gate into the basin');
 assert.ok(new Box3().setFromObject(gate).max.y<-.6,'the spillway roof stays below the puzzle');

 const models=campaignWorld('demo',4).models;
 const [channel,terrain]=await Promise.all(['forge-lava-runs','forge-terrain'].map(modelFor));
 channel.position.fromArray(models.find(([id])=>id==='forge-lava-runs')[1]);
 terrain.position.fromArray(models.find(([id])=>id==='forge-terrain')[1]);
 channel.updateMatrixWorld(true);terrain.updateMatrixWorld(true);
 const down=new Vector3(0,-1,0);
 const sump=await modelFor('forge-slag-sump');
 const [,sumpAnchor,sumpScale,sumpYaw]=models.find(([id])=>id==='forge-slag-sump');
 sump.position.fromArray(sumpAnchor);sump.scale.fromArray(sumpScale);sump.rotation.y=sumpYaw;
 sump.updateMatrixWorld(true);
 assert.ok(new Box3().setFromObject(sump).max.y<-1,'the extractor stays below the board');
 const atSump=(x,z)=>{
  const foot=sump.localToWorld(new Vector3(x,0,z));
  return {foot,ray:new Raycaster(foot.clone().setY(20),down)};
 };
 for(const [x,z] of [[-4,0],[3,0],[0,-3],[0,3]]){
  const {foot,ray}=atSump(x,z);
  const ground=ray.intersectObject(terrain,true)[0];
  const rock=ray.intersectObject(sump,true)[0];
  assert.ok(ground&&rock&&ground.point.y>foot.y&&ground.point.y<rock.point.y,
   'the base crosses the slope beneath its exposed rock rim');
 }
 const {ray:sumpCenter}=atSump(.54,-1.05);
 const slag=sumpCenter.intersectObject(sump,true)[0],basin=sumpCenter.intersectObject(terrain,true)[0];
 assert.equal(slag?.object.material.name,'Slag seam embers','the open pit exposes the hot seam');
 assert.ok(basin?.point.y<slag.point.y-.6,'the ground is cut back below the hot seam');
 const inlet=sump.localToWorld(new Vector3(5.25,6.90,0));
 assert.ok(campaignWorld('demo',4).currents.some(({origin,travel})=>
  new Vector3(...origin).distanceTo(inlet)<.25&&travel[1]>0),'dust starts at the paired vent outlets');
 const outfall=gate.localToWorld(new Vector3(0,.23,4.30));
 const liquid=(x,z)=>new Raycaster(new Vector3(x,20,z),down).intersectObject(channel,true)[0];
 const landing=liquid(outfall.x,outfall.z);
 assert.equal(landing?.object.material.name,'Forge channel lava','the gate pours into the liquid mesh');
 assert.ok(landing.point.y>outfall.y&&landing.point.y-outfall.y<.65,'the lower lip is submerged');
 for(const [x,z] of [[15.6,-36],[12.8,-28],[30.6,8.7],[32.4,11.7],[33.8,15],[35.1,20.7]]){
  const surface=liquid(x,z);
  const bed=new Raycaster(new Vector3(x,20,z),down).intersectObject(terrain,true)[0];
  assert.equal(surface?.object.material.name,'Forge channel lava','the flow spans both cuts');
  assert.ok(surface.uv&&surface.uv.x>.36&&surface.uv.x<.64,'UVs follow the center of each channel');
  assert.ok(bed?.point.y<surface.point.y-.50,'the lava stays above the channel bed');
 }
 for(const [source,outlet] of [[[12.8,-28],[15.6,-36]],[[30.6,8.7],[35.1,20.7]]]){
  const upper=liquid(...source),lower=liquid(...outlet);
  assert.ok(lower.point.y<upper.point.y&&lower.uv.y>upper.uv.y,'the animated surface travels downhill');
 }
});

test('the grotto spring and intake meet the lake beneath the puzzle',async()=>{
 const loader=new GLTFLoader(),{models}=campaignWorld('demo',2);
 const placed=async name=>{
  const [,anchor,scale,yaw]=models.find(([id])=>id===name);
  const file=readFileSync(new URL('../assets/models/scenery/'+name+'.glb',import.meta.url));
  const {scene}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
  scene.position.fromArray(anchor);
  if(Array.isArray(scale))scene.scale.fromArray(scale);
  else scene.scale.setScalar(scale);
  scene.rotation.y=yaw;scene.updateMatrixWorld(true);
  return scene;
 };
 const [ground,spring,intake]=await Promise.all(['grotto-terrain','grotto-calcite-spring','grotto-pump-causeway'].map(placed));
 const down=new Vector3(0,-1,0);
 const floorAt=(x,z)=>new Raycaster(new Vector3(x,5,z),down).intersectObject(ground,true)[0]?.point.y;
 assert.ok(floorAt(-19,-8)<GROTTO_POOL_Y-.5,'lake has a submerged bed');
 assert.ok(floorAt(29.6,9.5)<GROTTO_POOL_Y-.5,'the spring basin has a submerged bed');
 const water=new Box3();
 spring.traverse(mesh=>{if(mesh.material?.name==='Grotto falling water')water.expandByObject(mesh,true)});
 assert.ok(water.min.y<GROTTO_POOL_Y&&water.max.y>GROTTO_POOL_Y+2.5,'the cascade descends into the lake');
 const foot=spring.position;
 assert.ok(floorAt(foot.x,foot.z)>=foot.y,'the rock foundation reaches the bed');
 for(const x of [-3.7,-1.37,1.12,3.54]){
  const pier=intake.localToWorld(new Vector3(x,0,0));
  assert.ok(floorAt(pier.x,pier.z)>=pier.y,'intake pier reaches solid ground');
 }
 for(const x of [-4.6,4.6]){
  const end=intake.localToWorld(new Vector3(x,5.96,0));
  assert.ok(Math.abs(end.y-floorAt(end.x,end.z))<.8,'pump walkway meets each shore');
 }
 const mouth=intake.localToWorld(new Vector3(-1.05,3.48,2.12));
 assert.ok(mouth.y<GROTTO_POOL_Y&&mouth.y>floorAt(mouth.x,mouth.z),'pump inlet is immersed above the lake bed');
 assert.ok(new Box3().setFromObject(intake,true).max.x < -12,'the shoreline walkway clears the platform foundation');
 for(const model of [spring,intake])assert.ok(new Box3().setFromObject(model).max.y<-.6,'the scenery stays below the board');
});

test('each non-orbital biome shares continuous modeled ground between the piers and the surrounding landscape',async()=>{
 const worlds=CAMPAIGN_WORLDS.filter(world=>world.legacyId!=='orbital');
 const loader=new GLTFLoader(),sources=new Map();
 const ray=new Raycaster();
 const vertical=new Vector3(0,-1,0),up=new Vector3(0,1,0);
 assert.equal(worlds.length,6);
 for(const {id,models} of worlds){
  const ground=[];
  for(const [name,anchor,scale,yaw,role] of models){
   if(role!=='ground')continue;
   if(!sources.has(name)){
    const file=readFileSync(new URL('../assets/models/scenery/'+name+'.glb',import.meta.url));
    const bytes=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
    sources.set(name,(await loader.parseAsync(bytes,'')).scene);
   }
   const model=sources.get(name).clone(true);
   model.traverse(node=>{
    if(!node.isMesh)return;
    assert.equal(node.material.vertexColors,true,id+' uses authored terrain pigment');
    assert.ok(node.geometry.index.count/3<=3100,id+' stays within the terrain budget');
   });
   model.position.fromArray(anchor);model.scale.fromArray(scale);model.rotation.y=yaw;
   model.updateMatrixWorld(true);
   assert.ok(new Box3().setFromObject(model).max.y<-.6,id+' keeps the deck clear');
   ground.push(model);
  }
  assert.ok(ground.length,id+' has terrain beneath the platform');
  for(let side=0;side<4;side++)for(const x of [-7.24,0,7.24]){
   // The centers of the load-bearing feet in the Blender arcade and truss.
   ray.set(new Vector3(x,40,-7.89).applyAxisAngle(up,side*Math.PI/2),vertical);
   const contact=ray.intersectObjects(ground,true)[0];
   assert.ok(contact&&contact.point.y>=CAMPAIGN_FOOTING_Y,`${id}, pier ${side}/${x} reaches ground`);
  }
  for(let angle=0;angle<8;angle++)for(const distance of [17,32,64]){
   const direction=angle*Math.PI/4;
   ray.set(new Vector3(distance*Math.cos(direction),40,distance*Math.sin(direction)),vertical);
   assert.ok(ray.intersectObjects(ground,true).length,`${id}, no break in the terrain at ${angle}/${distance}`);
  }
  const fixtures={
   heliostat:['heliostat-optical-collector','heliostat-waterworks','heliostat-garden-spring'],
   grotto:['grotto-pump-causeway','grotto-survey'],
   frost:['frost-optical-lab','frost-radiometer'],
   forge:['forge-furnace-bank','forge-casting-line','forge-service-rail'],
   abyss:['abyss-observatory','abyss-vent-reef','abyss-rov-berth'],
   sanctuary:['sanctuary-meridian','sanctuary-collimator','sanctuary-broken-span','sanctuary-calibration','sanctuary-terrace']
  };
  for(const [name,[x,y,z]] of models){
   if(!fixtures[id].includes(name))continue;
   ray.set(new Vector3(x,40,z),vertical);
   const contact=ray.intersectObjects(ground,true)[0];
   assert.ok(contact?.point.y>=y,`${id}, ${name} rests on its terrain (${contact?.point.y.toFixed(2)} vs ${y})`);
  }
 }
});

// Exercise the real GLBs with their parent transform and material hooks.
test('campaign mechanisms articulate around their seats and park reproducibly',async()=>{
 const limits={heliostat:2400,sanctuary:4500,grotto:3300,frost:2400,
  forge:2900,abyss:3900,shipyard:2800,observatory:3600};
 const orbital={
  observatory:['../benchmark/station/transit-gate',[-10.1,-4.75,-12.6],1.02,.06],
  shipyard:['shipyard-transfer-dock',[-5.8,-7.55,-19.5],1.22,0]
 };
 for(const {id,models=[]} of CAMPAIGN_WORLDS){
  const spec=exhibits[id],actor=await loadScenery([spec.model]);
  let triangles=0;
  actor.traverse(node=>{
   if(!node.isMesh)return;
   assert.ok(node.geometry.getAttribute('color')&&node.geometry.getAttribute('uv'),id);
   triangles+=node.geometry.index.count/3;
  });
  assert.ok(triangles>0&&triangles<=limits[id],spec.model);
  const host=id==='abyss'?new THREE.Group():await loadScenery(orbital[id]??models.find(m=>m[0]===spec.host));
  const nearby=id==='forge'?[{id:'forge-furnace-bank',mesh:await loadScenery(models.find(m=>m[0]==='forge-furnace-bank'))}]:[];
  const pose=mountExhibit(THREE,id,actor,host,nearby);
  const rotor=actor.getObjectByName('Rotor'),flipper=actor.getObjectByName('Flipper_L');
  const moving=rotor??flipper??actor;
  const shader={uniforms:{},fragmentShader:'#include <opaque_fragment>'};
  let receiver;
  host.traverse(node=>{if(node.isMesh&&!receiver)receiver=node.material});
  receiver.onBeforeCompile(shader);
  if(id!=='abyss')assert.ok(shader.uniforms.stationFocus,id+' misses local lighting');
  const bounds=new Box3(),centre=new Vector3();
  pose(0);
  moving.updateWorldMatrix(true,false);
  const initial=moving.matrixWorld.clone();
  const pivot=rotor?.getWorldPosition(new Vector3());
  let moved=false;
  for(let i=1;i<=48;i++){
   pose(i*.83);
   actor.updateWorldMatrix(true,true);
   moved||=!moving.matrixWorld.equals(initial);
   if(rotor)assert.ok(rotor.getWorldPosition(centre).distanceTo(pivot)<1e-5,id+' slipped from its bearing');
   bounds.setFromObject(actor,true);
   assert.ok(bounds.max.x<-9.75||bounds.min.x>9.75||bounds.max.z<-9.75||bounds.min.z>9.75,id+' enters deck');
   if(id==='abyss')assert.ok(bounds.max.y<0&&bounds.min.y>-5,'turtle leaves the water above the reef');
  }
  assert.ok(moved,id+' static');
  pose(0);
  actor.updateWorldMatrix(true,true);
  assert.deepEqual(moving.matrixWorld.elements,initial.elements,id+' must reset on reduced motion');
 }
});

test('six campaign settings keep the new field stations clear of the board and moving hardware',async()=>{
 const earth=CAMPAIGN_WORLDS.flatMap(w=>w.models??[]);
 const point=new Vector3();
 for(const [id,budget,slots,origin] of [
  ['grotto-resonance',13500,12],['frost-radome',14000,11],
  ['forge-recuperator',13500,9],['abyss-diving-lock',16600,12],
  ['shipyard-outfitting',14000,9,-3.70952],
  ['observatory-downlink',11500,9,2.77],['observatory-interlock',8500,7,.12]
 ]){
  const asset=origin===undefined?earth.find(([name])=>name===id):[id,[0,origin,0]];
  const scene=await loadScenery(asset);
  let triangles=0,materials=0;
  scene.traverse(node=>{
   if(!node.isMesh)return;
   materials++;
   const {position,color,uv}=node.geometry.attributes;
   assert.equal(position.count,color.count,id+' keeps the cavity bake');
   assert.equal(position.count,uv.count,id+' keeps surface coordinates');
   triangles+=node.geometry.index.count/3;
   for(let i=0;i<position.count;i++){
    const {x,y,z}=point.fromBufferAttribute(position,i).applyMatrix4(node.matrixWorld);
    if(id==='observatory-downlink'){
     // Radius and height stay invariant as the habitat rotates below the tracker.
     assert.ok(Math.hypot(x,z)>5.78||y<4.64,'clear the tracking wings');
    }else if(id==='observatory-interlock'){
     assert.ok(Math.hypot(x,y-2.06)>3.63,'clear the travelling carriage');
    }else{
     // Only the return pipes may pass under the outer lip of the platform.
     const underDeck=id==='forge-recuperator'&&y<-3.8;
     assert.ok(Math.max(Math.abs(x),Math.abs(z))>(underDeck?8.5:9.75),id+' enters the board');
     assert.ok(y<0,id+' rises above the deck');
     if(id==='shipyard-outfitting'&&Math.abs(z)<3.15&&y>-2.19)
      assert.ok(Math.abs(x+14.90)>2.7,'clear both scan rails');
    }
   }
  });
  assert.ok(triangles>0&&triangles<=budget&&materials<=slots,id+' exceeds its budget');
 }
});

test('the radome legs enter the ice and smoke rises from the two modelled ducts',async()=>{
 const models=CAMPAIGN_WORLDS.flatMap(w=>w.models??[]);
 const [lab,terrain,annex,flue]=await Promise.all(
  ['frost-optical-lab','frost-terrain','frost-radome','forge-recuperator'].map(
   id=>loadScenery(models.find(([name])=>name===id))));
 const down=new Vector3(0,-1,0),ray=new Raycaster(new Vector3(),down);
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3;
  ray.ray.origin.copy(lab.localToWorld(new Vector3(-1.49+1.53*Math.cos(a),12,-5.25-1.53*Math.sin(a))));
  const ground=ray.intersectObject(terrain,true)[0].point.y;
  // Probe from below the ground, so the first front face is the buried foot.
  const foot=new Raycaster(new Vector3(ray.ray.origin.x,-36,ray.ray.origin.z),new Vector3(0,1,0))
   .intersectObject(annex,true)[0];
  assert.ok(foot&&foot.point.y<ground,'radome leg '+i+' misses the ice');
 }
 const currents=CAMPAIGN_WORLDS.find(w=>w.id==='forge').currents;
 for(const [x,z,radius] of [[-14.92,-16.30,.69*1.31],[12.74,14.43,.67*1.23]]){
  const plume=currents.find(({origin:p})=>Math.hypot(p[0]-x,p[2]-z)<.1);
  ray.ray.origin.set(x,1,z);
  const throat=ray.intersectObject(flue,true)[0];
  for(const side of [-1,1]){
   ray.ray.origin.set(x+side*radius*.91,1,z);
   const rim=ray.intersectObject(flue,true)[0];
   assert.ok(plume&&rim&&Math.abs(rim.point.y-plume.origin[1])<.05,'smoke source meets the rim');
   assert.ok(throat&&throat.point.y<rim.point.y-.15,'smoke rises from a recessed throat');
  }
 }
});

test('millrace and meridian architecture remain outside the playing field',async()=>{
 for(const [world,name,limit,slots] of [
  ['heliostat','heliostat-millrace',17000,10],
  ['sanctuary','sanctuary-zenith',19500,8]
 ]){
  const {models}=CAMPAIGN_WORLDS.find(w=>w.id===world);
  const scene=await loadScenery(models.find(([id])=>id===name));
  let triangles=0,draws=0;
  const v=new Vector3();
  scene.traverse(mesh=>{
   if(!mesh.isMesh)return;
   draws++;
   triangles+=mesh.geometry.index.count/3;
   const {position,color}=mesh.geometry.attributes;
   assert.equal(position.count,color.count,'keep the baked contact shading');
   for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
    assert.ok(v.y<-.6&&Math.max(Math.abs(v.x),Math.abs(v.z))>8,name+' enters the board');
   }
  });
  assert.ok(triangles>0&&triangles<=limit&&draws<=slots,name+' exceeds its scenery budget');
 }
});

test('the heliostat stair meets the hillside and the spill reaches the millpond',async()=>{
 const {models}=CAMPAIGN_WORLDS.find(w=>w.id==='heliostat');
 const [trim,terrain,dish,mill]=await Promise.all(
  ['heliostat-millrace','heliostat-terrain','heliostat-optical-collector','heliostat-waterworks']
   .map(name=>loadScenery(models.find(([id])=>id===name))));
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
 let last=Infinity;
 for(let i=0;i<6;i++){
  ray.ray.origin.copy(dish.localToWorld(new Vector3(0,5,2.94+1.05*i/5)));
  const step=ray.intersectObject(trim,true)[0].point.y;
  assert.ok(step<last,'each tread descends toward the path');
  last=step;
 }
 const landing=last-ray.intersectObject(terrain,true)[0].point.y;
 assert.ok(landing>0&&landing<.10,'the final step rests on the slope');
 const spill=new Box3();
 trim.traverse(mesh=>{if(mesh.material?.name==='Millrace whitewater')spill.expandByObject(mesh)});
 for(const p of [[1.38,5.16,.37],[-3.19,.86,.37]])
  assert.ok(spill.containsPoint(mill.localToWorld(new Vector3(...p))),'overfall reaches both water surfaces');
});

test('the garden waterwheel joins an open headrace and a grounded stone basin',async()=>{
 const loader=new GLTFLoader(),{models}=campaignWorld('demo',1);
 const placed=async id=>{
  const [,anchor,scale,yaw]=models.find(([name])=>name===id);
  const data=readFileSync(new URL('../assets/models/scenery/'+id+'.glb',import.meta.url));
  const {scene}=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  scene.position.fromArray(anchor);
  if(Array.isArray(scale))scene.scale.fromArray(scale);
  else scene.scale.setScalar(scale);
  scene.rotation.y=yaw;scene.updateMatrixWorld(true);
  return scene;
 };
 const [ground,works]=await Promise.all(['heliostat-terrain','heliostat-waterworks'].map(placed));
 const rotor=works.getObjectByName('Sluice_Wheel');
 assert.equal(rotor?.parent.name,'heliostat-waterworks');
 assert.ok(readFileSync(new URL('../assets/models/scenery/heliostat-waterworks.blend',import.meta.url)).length>0);
 const house=works.getObjectByName('Mill_Pump_House');
 assert.equal(house?.parent,rotor.parent,'pump room stays fixed to the bank when the wheel turns');
 let triangles=0,houseTriangles=0;
 works.traverse(node=>{
  if(!node.isMesh)return;
  assert.ok(node.geometry.attributes.color,'the assembled model keeps baked shading');
  triangles+=node.geometry.index.count/3;
 });
 house.traverse(node=>{if(node.isMesh)houseTriangles+=node.geometry.index.count/3});
 assert.ok(triangles-houseTriangles<=3600&&triangles<=6800,'race, rotor and pump house fit the landmark budget');
 const model=rotor.parent,down=new Vector3(0,-1,0);
 const bearingOrigin=model.localToWorld(new Vector3(-.79,2.99,1.34));
 const bearingDirection=new Vector3(0,0,1).transformDirection(model.matrixWorld);
 const gland=new Raycaster(bearingOrigin,bearingDirection,0,.5).intersectObject(house,true)[0];
 assert.equal(gland?.object.material.name,'Waterworks patinated bronze','rotating axle enters the stationary gland');
 for(const [x,z] of [[-6.60,3.92],[-7.68,1.85],[-7.62,-.39],[-6.14,-3.31]]){
  const ray=new Raycaster(model.localToWorld(new Vector3(x,9,z)),down);
  const tread=ray.intersectObject(house,true)[0],bed=ray.intersectObject(ground,true)[0];
  assert.ok(tread&&bed&&tread.point.y>=bed.point.y&&tread.point.y-bed.point.y<.24,'bank walk follows the soil around the basin');
 }
 for(const x of [-5.9,5.9])for(const z of [-1.9,1.9]){
  const foot=model.localToWorld(new Vector3(x,0,z));
  const hit=new Raycaster(foot.clone().setY(20),down).intersectObject(ground,true)[0];
  assert.ok(hit?.point.y>=foot.y,'both ends of the base meet the ground');
 }
 for(const x of [1.4,2.3,3.85,5.82]){
  const headrace=model.localToWorld(new Vector3(x,8,0));
  const surface=new Raycaster(headrace,down).intersectObject(works,true)[0];
  assert.equal(surface?.object.material.name,'Garden running water','water stays above the headrace masonry');
 }
 const axle=rotor.getWorldPosition(new Vector3());
 for(const angle of [0,Math.PI/3,Math.PI/2]){
  rotor.rotation.z=angle;works.updateMatrixWorld(true);
  assert.ok(new Box3().setFromObject(works).max.y<-.6,'the gallery remains below the tiles');
  assert.deepEqual(rotor.getWorldPosition(new Vector3()).toArray(),axle.toArray());
 }
});

test('the olive grove roots enter their modeled terrace and the crowns clear the board',async()=>{
 const id='heliostat-garden-spring';
 const file=readFileSync(new URL('../assets/models/scenery/'+id+'.glb',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
 scene.updateMatrixWorld(true);
 const bark=[],planting=[],finishes=new Set();
 scene.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const finish=mesh.material.name;
  finishes.add(finish);
  if(finish==='Twisted olive bark'){
   const positions=mesh.geometry.attributes.position;
   for(let index=0;index<positions.count;index++)bark.push(mesh.localToWorld(new Vector3().fromBufferAttribute(positions,index)));
  }
  if(finish==='Moss over earth'||finish==='Olive grove loam')planting.push(mesh);
 });
 for(const finish of ['Olive crown shade','Olive mid canopy','Olive crown sunward','Olive grove loam']){
  assert.ok(finishes.has(finish),finish+' keeps its modeled surface');
 }
 for(const [x,z] of [[-4.48,-1.35],[-2.46,-1.66],[.63,-1.49],[3.31,-.80]]){
  const ground=new Raycaster(new Vector3(x,9,z),new Vector3(0,-1,0)).intersectObjects(planting,false)[0]?.point.y;
  const trunk=bark.filter(point=>Math.hypot(point.x-x,point.z-z)<.37).map(point=>point.y);
  assert.ok(trunk.some(y=>y<ground-.04&&y>ground-.40),`the root enters its bed at ${x}, ${z}`);
  assert.ok(trunk.some(y=>y>ground+.65),`the stem rises out of its bed at ${x}, ${z}`);
 }
 const [,anchor,scale,yaw]=campaignWorld('demo',1).models.find(([name])=>name===id);
 scene.position.fromArray(anchor);scene.scale.setScalar(scale);scene.rotation.y=yaw;scene.updateMatrixWorld(true);
 assert.ok(new Box3().setFromObject(scene).max.y<-.6,'the crowns stay below the playing surface');
});

test('sanctuary water clock, prism and gardens share a walkable hillside',async()=>{
 const {models}=campaignWorld('demo',6);
 const [clock,prism,walk,hill,beds]=await Promise.all(
  ['clepsydra','calibration','service-link','terrain','terraced-beds'].map(
   id=>loadScenery(models.find(([name])=>name==='sanctuary-'+id))));
 const above=(x,z)=>new Raycaster(new Vector3(x,10,z),new Vector3(0,-1,0));
 const pivot=prism.getObjectByName('Calibration_Pivot');
 pivot.rotation.reorder('YXZ');
 const axis=pivot.getWorldPosition(new Vector3());
 const target=clock.position.clone().sub(axis).setY(0).normalize();
 for(const tilt of [-.53,0,.53]){
  pivot.rotation.x=tilt;
  const bearing=pivot.getWorldDirection(new Vector3()).setY(0).normalize();
  assert.ok(bearing.dot(target)>.999,'prism tilts on the bearing facing the dial');
 }
 const [cx,,cz]=clock.position.toArray();
 const arm=clock.getObjectByName('Clepsydra_pointer');
 assert.ok(arm);
 // Rotation about the upright spindle preserves distance from the centre
 // of the meridian. A cylindrical bound would treat the tip like the taller hub.
 const hoop=await loadScenery(models.find(([name])=>name==='sanctuary-zenith'));
 const centre=arm.getWorldPosition(new Vector3()).setY(-11.18);
 const point=new Vector3();
 let reach=0,clearance=Infinity;
 for(const part of [arm,hoop])part.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const {position}=mesh.geometry.attributes;
  for(let i=0;i<position.count;i++){
   const distance=point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld).distanceTo(centre);
   if(part===arm)reach=Math.max(reach,distance);
   else clearance=Math.min(clearance,distance);
  }
 });
 assert.ok(reach>2.6&&clearance-reach>.08,'the arch clears the pointer throughout the rotation');
 const water=[],streams=[];
 clock.traverse(node=>{
  if(node.material?.name==='Clepsydra pool')water.push(node);
  if(node.material?.name==='Clepsydra streams')streams.push(node);
 });
 for(const x of [-1,1])for(const z of [-1,1]){
  const ray=above(cx+1.42836*x,cz+1.42836*z);
  const pool=ray.intersectObjects(water)[0],jet=ray.intersectObjects(streams)[0];
  assert.ok(pool&&jet&&Math.abs(jet.point.y-pool.point.y)<.22,'stream meets its ripple centre');
 }
 let previous=-12.01;
 for(let i=0;i<12;i++){
  const stair=above(cx+3.94+.30*i,cz).intersectObject(clock)[0];
  assert.equal(stair.object.material.name,'Clepsydra sunlit edges');
  const drop=previous-stair.point.y;
  assert.ok(drop>0&&drop<.25,'step '+i);
  previous=stair.point.y;
 }
 const landing=above(cx+7.40,cz).intersectObject(walk)[0];
 assert.ok(landing&&Math.abs(landing.point.y-previous)<.22);
 // Check both lanes of the existing flagstone path where the border splits.
 for(let i=0;i<=16;i++){
  const z=-7-i*.25;
  const x=15+Math.min(0,z+8.8)*2/3.6;
  for(const side of [-.58,0,.58]){
   assert.equal(above(x+side,z).intersectObject(beds).length,0,'path to the orrery at '+[x+side,z]);
  }
 }
 const plants=await Promise.all(models.filter(([id])=>id==='sanctuary-plum').map(loadScenery));
 assert.equal(plants.length,3);
 for(const tree of plants){
  const {x,y,z}=tree.position;
  const rock=above(x,z).intersectObject(hill)[0].point.y;
  assert.ok(rock>y&&rock<y+1.54*tree.scale.y);
 }
 for(const [mesh,budget] of [[clock,6200],[beds,7500],...plants.map(tree=>[tree,4200])]){
  let triangles=0;
  mesh.traverse(child=>{if(child.isMesh)triangles+=child.geometry.index.count/3});
  assert.ok(triangles>0&&triangles<=budget);
  assert.ok(new Box3().setFromObject(mesh).max.y<-.6);
 }
});

test('the sanctuary calibration pivot and meridian stairs stay above grounded footings',async()=>{
 const {models}=campaignWorld('demo',6),loader=new GLTFLoader();
 async function placed(id){
  const [,anchor,scale,yaw]=models.find(([name])=>name===id);
  const file=readFileSync(new URL('../assets/models/scenery/'+id+'.glb',import.meta.url));
  const {scene}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
  scene.position.fromArray(anchor);
  if(Array.isArray(scale))scene.scale.fromArray(scale);
  else scene.scale.setScalar(scale);
  scene.rotation.y=yaw;scene.updateMatrixWorld(true);
  return scene;
 }
 const [terrain,terrace,approach]=await Promise.all(['sanctuary-terrain','sanctuary-calibration','sanctuary-terrace'].map(placed));
 const courtId='sanctuary-leaf-court';
 const court=await placed(courtId);
 const beds=models.filter(([id])=>id===courtId);
 assert.equal(beds.length,2,'there is a planting on each side of the valley');
 for(const [,anchor,scale,yaw] of beds){
  court.position.fromArray(anchor);court.scale.setScalar(scale);court.rotation.y=yaw;court.updateMatrixWorld(true);
  assert.ok(new Box3().setFromObject(court).max.y<-.6,'the highest foliage stays below the puzzle');
  for(const [x,z] of [[-1.18,-.37],[1.69,-.13]]){
   const base=court.localToWorld(new Vector3(x,0,z));
   const ray=new Raycaster(base.clone().setY(15),new Vector3(0,-1,0));
   const ground=ray.intersectObject(terrain,true)[0]?.point.y;
   const bedTop=ray.intersectObject(court,true).find(hit=>hit.object.material.name==='Court thyme and earth')?.point.y;
   assert.ok(ground>=base.y&&ground<bedTop,'both trees grow from an exposed bed seated in the terrain');
  }
 }
 const pivot=terrace.getObjectByName('Calibration_Pivot');
 assert.equal(pivot?.parent.name,'sanctuary-calibration');
 let triangles=0;
 terrace.traverse(mesh=>{if(mesh.isMesh)triangles+=mesh.geometry.index.count/3});
 assert.ok(triangles>=950&&triangles<=2300,'calibration assembly fits its polygon budget');
 assert.ok(readFileSync(new URL('../assets/models/scenery/sanctuary-calibration.blend',import.meta.url)).length>0);
 for(const x of [-3.5,3.5])for(const z of [-1.7,1.7]){
  const foot=terrace.localToWorld(new Vector3(x,0,z));
  const rock=new Raycaster(foot.clone().setY(20),new Vector3(0,-1,0)).intersectObject(terrain,true)[0];
  assert.ok(rock?.point.y>=foot.y,'calibration terrace rests on the slope');
 }
 const bearing=pivot.getWorldPosition(new Vector3());
 for(const angle of [-.53,0,.53]){
  pivot.rotation.x=angle;terrace.updateMatrixWorld(true);
  assert.ok(new Box3().setFromObject(terrace).max.y<-.6,'the prism remains safely below the active tiles');
  assert.deepEqual(pivot.getWorldPosition(new Vector3()).toArray(),bearing.toArray(),'the axle stays in its bearing');
 }
 const approachBounds=new Box3().setFromObject(approach);
 let approachTriangles=0;
 approach.traverse(mesh=>{if(mesh.isMesh)approachTriangles+=mesh.geometry.index.count/3});
 assert.ok(approachTriangles>0&&approachTriangles<=2600,'the stair assembly fits its polygon budget');
 assert.ok(approachBounds.max.y<-.6,'the stair assembly stays below the active tiles');
 assert.ok(readFileSync(new URL('../assets/models/scenery/sanctuary-terrace.blend',import.meta.url)).length>0);
 for(const x of [-1.53,.61,1.53]){
  let lastElevation=-Infinity;
  for(const z of [5.78,...Array.from({length:8},(_,i)=>5.10-(i+.5)*.57),-.31,-1.76]){
   const sample=approach.localToWorld(new Vector3(x,0,z));
   const ray=new Raycaster(sample.setY(12),new Vector3(0,-1,0));
   const tread=ray.intersectObject(approach,true)[0]?.point.y;
   const ground=ray.intersectObject(terrain,true)[0]?.point.y;
   assert.ok(ground>=approachBounds.min.y,'the footing reaches the stone bed');
   assert.ok(tread-ground>.10,`the stone surface stays above grade at ${x}, ${z.toFixed(2)}`);
   assert.ok(tread>=lastElevation-.01,'the pathway rises continuously toward the meridian');
   lastElevation=tread;
  }
 }
});

test('the terrace heliostat and meridian ruins retain their authored finishes in campaign scenery',async()=>{
 const loader=new GLTFLoader();
 const landmarks=[
  [1,'heliostat-optical-collector',4600,['Heliostat coated glass','Pale limestone footing','Heliostat machined axles']],
  [1,'heliostat-ravine',4600,['Garden running water','Ravine cypress foliage']],
  [6,'sanctuary-meridian',4300,['Meridian fractured filter','Meridian cut stone','Oxidized meridian copper']],
  [6,'sanctuary-leaf-court',4400,['Old violet limestone','Ginkgo sage lamina','Twisted olive bark']]
 ];
 for(const [level,id,budget,expectedFinishes] of landmarks){
  const file=readFileSync(new URL('../assets/models/scenery/'+id+'.glb',import.meta.url));
  const bytes=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
  const {scene}=await loader.parseAsync(bytes,'');
  let triangles=0;
  const materials=new Set();
  scene.traverse(node=>{
   if(!node.isMesh)return;
   assert.ok(node.geometry.attributes.color,id+' includes baked shadows');
   triangles+=node.geometry.index.count/3;
   materials.add(node.material.name);
  });
  assert.ok(triangles>0&&triangles<=budget,id);
  for(const finish of expectedFinishes)assert.ok(materials.has(finish),id+' retains '+finish);
  assert.ok(readFileSync(new URL('../assets/models/scenery/'+id+'.blend',import.meta.url)).length>0);
  const placement=campaignWorld('demo',level).models.find(([name])=>name===id);
  assert.ok(placement,id+' is used in campaign scenery');
  const [,anchor,scale,,role]=placement;
  const {min,max}=new Box3().setFromObject(scene);
  assert.ok(Math.abs(min.y)<1e-5,id+' has the glTF ground origin');
  const height=Array.isArray(scale)?scale[1]:scale;
  assert.ok(anchor[1]+max.y*height<(role==='left'?2:0),id+' fits the side scenery envelope');
 }
});

test('the deepwater landmarks use authored meshes below the playing surface',async()=>{
 const {models}=campaignWorld('demo',5);
 const landmarks={
  'abyss-observatory':{budget:6200,material:'Bathyal coated glass'},
  'abyss-vent-reef':{budget:3300,material:'Sulfide chimney rim'},
  'abyss-fan-slope':{budget:3000,material:'Gorgonian perforated tissue'},
  'abyss-sponge-ledge':{budget:3000,material:'Glass sponge lattice'},
  'abyss-survey-rov':{budget:1200,material:'Inspection camera glass'},
  'abyss-rov-berth':{budget:2350,material:'Dock approach markers'}
 };
 const footing={
  'abyss-rov-berth':[[-2.78,-1.63],[-2.78,1.63],[2.78,-1.63],[2.78,1.63]],
  'abyss-fan-slope':[[-2.61,-1.02],[-2.20,1.12],[1.55,-.87],[2.38,.81]],
  'abyss-sponge-ledge':[[-3.04,-1.01],[-2.84,1.05],[.82,-1.22],[2.12,.69]]
 };
 const loader=new GLTFLoader();
 const terrainFile=readFileSync(new URL('../assets/models/scenery/abyss-terrain.glb',import.meta.url));
 const terrain=(await loader.parseAsync(terrainFile.buffer.slice(terrainFile.byteOffset,terrainFile.byteOffset+terrainFile.byteLength),'')).scene;
 terrain.position.fromArray(models.find(([id])=>id==='abyss-terrain')[1]);terrain.updateMatrixWorld(true);
 for(const [id,{budget,material}] of Object.entries(landmarks)){
  const file=readFileSync(new URL('../assets/models/scenery/'+id+'.glb',import.meta.url));
  const bytes=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
  const {scene}=await loader.parseAsync(bytes,'');
  let triangles=0,finished=false;
  scene.traverse(node=>{
   if(!node.isMesh)return;
   assert.ok(node.geometry.attributes.color,id+' retains Blender cavity shading');
   triangles+=node.geometry.index.count/3;
   finished||=node.material.name===material;
  });
  assert.ok(triangles>0&&triangles<=budget,id);
  assert.ok(finished,id+' retains its named finish');
  assert.ok(readFileSync(new URL('../assets/models/scenery/'+id+'.blend',import.meta.url)).length>0);
  const bounds=new Box3().setFromObject(scene);
  assert.ok(Math.abs(bounds.min.y)<1e-5,id+' has a Y-up base');
  if(id==='abyss-fan-slope'){
   const shelf=[],coral=[];
   scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    if(mesh.material.name.startsWith('Garden '))shelf.push(mesh);
    if(mesh.material.name.startsWith('Gorgonian '))coral.push(mesh);
   });
   scene.updateMatrixWorld(true);
   assert.ok(coral.some(mesh=>mesh.material.name==='Gorgonian honeycomb tissue'));
   assert.ok(coral.some(mesh=>mesh.material.name==='Gorgonian polyp fringe'));
   const down=new Vector3(0,-1,0),forward=new Vector3(0,0,-1);
   for(const [x,y,z] of [[-2.42,1.01,.86],[-.95,1.32,-.43],[1.97,1.39,-.70]]){
    const root=new Raycaster(new Vector3(x,10,z),down).intersectObjects(shelf)[0];
    assert.ok(root&&root.point.y>=y&&root.point.y<y+.4,'each colony is rooted in the shelf');
   }
   for(const height of [4.85,4.95]){
    const opening=new Raycaster(new Vector3(-1.54,height,10),forward).intersectObjects(coral);
    const rib=new Raycaster(new Vector3(-1.82,height,10),forward).intersectObjects(coral);
    assert.equal(opening.length,0,'the opening shows through both faces of the fan');
    assert.ok(rib.length>0,'the opening borders modeled tissue');
   }
  }
  const placements=models.filter(([name])=>name===id);
  assert.ok(placements.length>0,id+' is placed in the Abyss');
  for(const [,anchor,scale,,role] of placements){
   const motionMargin=role==='survey'?.70:0;
   assert.ok(anchor[1]+bounds.max.y*(Array.isArray(scale)?scale[1]:scale)+motionMargin<0,
    id+' remains below the play surface');
  }
  if(footing[id]){
   const [,anchor,scale,yaw]=placements[0];
   scene.position.fromArray(anchor);scene.scale.setScalar(scale);scene.rotation.y=yaw;scene.updateMatrixWorld(true);
   for(const [x,z] of footing[id]){
    const foot=scene.localToWorld(new Vector3(x,0,z));
    const ground=new Raycaster(foot.clone().setY(20),new Vector3(0,-1,0)).intersectObject(terrain,true)[0];
    assert.ok(ground?.point.y>=foot.y,id+' reaches the seafloor');
   }
  }
  if(id==='abyss-survey-rov'){
   const [,anchor,scale]=placements[0];
   const lights=createSurveyLights(THREE);
   assert.equal(lights.children.length,2);
   for(const light of lights.children)assert.equal(light.material.depthWrite,false);
   assert.ok(anchor[1]+new Box3().setFromObject(lights).max.y*scale+.70<-.6,'searchlights stay below the deck');
  }
 }
});

test('the polar instruments and core bridge sit on the ice below a clear glider route',async()=>{
 const {models,traffic}=campaignWorld('demo',3);
 const loader=new GLTFLoader();
 const landmarks={
  'frost-optical-lab':[5200,'Heated polar glazing'],
  'frost-radiometer':[2400,'Radiometer optical panels'],
  'frost-core-bridge':[2600,'Frosted sampling core'],
  'frost-icefall':[2400,'Glacier clear fracture'],
  'frost-calved-shelf':[1750,'Calved ice shear faces'],
  'frost-ridge':[480,'Distant snow line']
 };
 const originals=new Map();
 const terrain=models.find(fixture=>fixture[4]==='ground');
 const terrainFile=readFileSync(new URL('../assets/models/scenery/'+terrain[0]+'.glb',import.meta.url));
 originals.set(terrain[0],(await loader.parseAsync(terrainFile.buffer.slice(terrainFile.byteOffset,terrainFile.byteOffset+terrainFile.byteLength),'')).scene);
 for(const [id,[budget,finish]] of Object.entries(landmarks)){
  const file=readFileSync(new URL('../assets/models/scenery/'+id+'.glb',import.meta.url));
  const bytes=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
  const {scene}=await loader.parseAsync(bytes,'');
  let triangles=0,finished=false;
  scene.traverse(node=>{
   if(!node.isMesh)return;
   triangles+=node.geometry.index.count/3;
   finished||=node.material.name===finish;
  });
  assert.ok(triangles>0&&triangles<=budget,id);
  assert.ok(finished,id+' retains its modeled material');
  if(id==='frost-optical-lab')assert.ok(
   scene.getObjectsByProperty('isMesh',true).some(mesh=>mesh.material.name==='Polar survey objective'));
  assert.ok(readFileSync(new URL('../assets/models/scenery/'+id+'.blend',import.meta.url)).length>0);
  assert.ok(Math.abs(new Box3().setFromObject(scene).min.y)<1e-5,id+' has a Y-up base');
  originals.set(id,scene);
 }
 const placed=([id,anchor,scale,yaw])=>{
  const model=originals.get(id).clone(true);
  model.position.fromArray(anchor);model.rotation.y=yaw;
  if(Array.isArray(scale))model.scale.fromArray(scale);
  else model.scale.setScalar(scale);
  model.updateMatrixWorld(true);
  return model;
 };
 const mounts={
  'frost-optical-lab':[[-3.51,-1.83],[-3.51,1.83],[3.51,-1.83],[3.51,1.83]],
  'frost-radiometer':[[-2.12,-1.34],[-2.12,1.28],[2.12,-1.34],[2.12,1.28],[-.48,2.30]],
  'frost-core-bridge':[[-4.16,-1.16],[-4.16,1.16],[4.16,-1.16],[4.16,1.16]],
  'frost-calved-shelf':[[-4.12,-.71],[-.47,-.98],[3.31,-.52]]
 };
 assert.equal(models.filter(([id])=>id==='frost-icefall').length,1,'the two ice formations are distinct');
 const down=new Vector3(0,-1,0);
 const ice=placed(terrain);
 for(const [id,points] of Object.entries(mounts)){
  const fixture=models.find(([name])=>name===id);
  const prop=placed(fixture);
  assert.ok(new Box3().setFromObject(prop).max.y<0,id+' remains below the playable deck');
  for(const [x,z] of points){
   const foot=prop.localToWorld(new Vector3(x,0,z));
   const ray=new Raycaster(foot.clone().setY(20),down);
   const contact=ray.intersectObject(ice,true)[0];
   assert.ok(contact&&contact.point.y>foot.y,id+' foot reaches the glacial face');
  }
 }
 const station=placed(models.find(([name])=>name==='frost-radiometer'));
 const scanner=station.getObjectByName('Radiometer_Pivot');
 assert.equal(scanner?.parent.name,'frost-radiometer','the head is mounted in the fixed stand');
 const pivot=scanner.getWorldPosition(new Vector3());
 for(const angle of [-.31,0,.31]){
  scanner.rotation.x=angle;station.updateMatrixWorld(true);
  assert.ok(new Box3().setFromObject(scanner,true).max.y<-.6,'the moving panels clear the playable deck');
  assert.deepEqual(scanner.getWorldPosition(new Vector3()).toArray(),pivot.toArray(),'the bearing stays in place');
 }
 const [,bridge]=models.find(([name])=>name==='frost-core-bridge');
 const fracture=new Raycaster(new Vector3(bridge[0],20,bridge[2]),down).intersectObject(ice,true)[0];
 assert.ok(fracture?.point.y<bridge[1]-2.5,'the bridge spans a recessed ice face');
 const departure=new Vector3(...traffic.from),arrival=new Vector3(...traffic.to);
 for(let i=0;i<=12;i++){
  const point=departure.clone().lerp(arrival,i/12);
  const terrainBelow=new Raycaster(point.clone().setY(20),down).intersectObject(ice,true)[0];
  assert.ok(terrainBelow?.point.y<point.y-1.6,'the survey glider clears the glacier along its route');
 }
});

test('the playable Blender models have matching, distinct transparent equipment portraits',()=>{
 const portraits=new Set();
 for(const kind of CLASSIC_TYPE_NAMES.slice(1)){
  const data=readFileSync(new URL('../public/portraits/'+kind+'.png',import.meta.url));
  assert.equal(data.readUInt32BE(16),128);
  assert.equal(data.readUInt32BE(20),128);
  assert.equal(data[25],6,'RGBA');
  portraits.add(data.toString('base64'));
 }
 assert.equal(portraits.size,22);
 const mirror=gltf('optics/mirror'),splitter=gltf('optics/splitter');
 assert.ok(mirror.materials.some(m=>m.name==='silvered glass'));
 assert.ok(splitter.materials.some(m=>m.name==='Copper fork chamfers'));
 assert.notDeepEqual(mirror.meshes,splitter.meshes);
});

test('all 22 new instruments meet the geometry contract and dynamic lenses remain tintable',()=>{
 const tintable=new Set(['laser','filter','target','teleporter','mobileTeleporter','conduit','doppler','tangler']);
 for(const kind of CLASSIC_TYPE_NAMES.slice(1)){
  const doc=gltf('optics/'+kind);
  const parts=doc.meshes.flatMap(mesh=>mesh.primitives);
  const triangles=parts.reduce((sum,p)=>sum+doc.accessors[p.indices].count/3,0);
  const budget=kind==='wall'||kind==='occupiedSquare'?180:600;
  assert.ok(triangles>0&&triangles<=budget,kind);
  assert.equal(doc.images,undefined,kind+' uses solid materials');
  const bounds=parts.map(p=>doc.accessors[p.attributes.POSITION]);
  assert.equal(Math.min(...bounds.map(b=>b.min[1])),0,kind+' has a Y-up base');
  for(const b of bounds)for(const axis of [0,2]){
   assert.ok(b.min[axis]>-.65&&b.max[axis]<.65,kind+' fits its cell');
  }
  if(tintable.has(kind))assert.ok(doc.materials.some(m=>m.name==='glow'),kind);
 }
});

test('near-rim models fit the board clearance and the deck uses one UV-mapped cell',()=>{
 for(const theme of ['verdant','orbital','polar','nebula']){
  const model=gltf('terraces/'+theme);
  const landmark={verdant:'windwheel',orbital:'tracking-dish',polar:'observatory-dome',nebula:'orrery'}[theme];
  assert.ok(model.nodes.some(n=>n.name===landmark&&n.translation));
  const flora=gltf('terraces/'+theme+'-flora');
  assert.deepEqual(flora.nodes.map(n=>n.name).sort(),['feature','growth','stone']);
  assert.ok(flora.meshes.every(m=>m.primitives.length===1&&Number.isInteger(m.primitives[0].attributes.COLOR_0)));
  const terrain=model.meshes.find(m=>m.name==='terrace-'+theme);
  for(const prim of terrain.primitives){
   const bounds=model.accessors[prim.attributes.POSITION];
   assert.ok(12.5-1.4*Math.max(Math.abs(bounds.min[2]),bounds.max[2])>10.5);
  }
 }
 const tile=gltf('board-cell').meshes[0].primitives;
 assert.equal(tile.length,1);
 assert.ok(Number.isInteger(tile[0].attributes.TEXCOORD_0));
});

test('the pilot GLBs preserve palette emission, base origin and category budgets',()=>{
 const budgets={'board-chassis':1500,'board-chassis-undercarriage':1500,
  'absorber-armor':180,'service-shuttle':600};
 for(const [name,budget] of Object.entries(budgets)){
  const file=readFileSync(new URL('../assets/models/'+name+'.glb',import.meta.url));
  const doc=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  const parts=doc.meshes.flatMap(mesh=>mesh.primitives);
  const triangles=parts.reduce((sum,part)=>sum+doc.accessors[part.indices].count/3,0);
  const bounds=parts.map(part=>doc.accessors[part.attributes.POSITION]);
  assert.ok(triangles<=budget,name);
  assert.equal(Math.min(...bounds.map(b=>b.min[1])),0,name+' has a Y-up base');
  assert.equal(doc.images,undefined,name+' uses palette materials');
  assert.ok(doc.materials.some(material=>material.emissiveFactor?.some(c=>c>0)),name);
  if(name.startsWith('board-chassis')){
   const height=Math.max(...bounds.map(b=>b.max[1]));
   const width=Math.max(...bounds.map(b=>b.max[0]))-Math.min(...bounds.map(b=>b.min[0]));
   assert.equal(height,3.75,name+' must preserve the supported play surface');
   assert.ok(height/width>=.15&&height/width<=.20);
  }
  for(const suffix of ['','-game']){
   const preview=readFileSync(new URL('../assets/previews/'+name+suffix+'.png',import.meta.url));
   assert.deepEqual([preview.readUInt32BE(16),preview.readUInt32BE(20)],[512,512],name);
  }
 }
});

test('overhaul samples load as untextured, Y-up models within the design budgets',async()=>{
 const loader=new GLTFLoader();
 const budgets={
  'overhaul-platform-deck':1500,
  'overhaul-platform-shipyard':1500,
  'overhaul-platform-sanctuary':4200,
  'overhaul-beam-splitter':600,
  'overhaul-service-skiff':600
 };
 for(const [name,budget] of Object.entries(budgets)){
  const file=readFileSync(new URL('../assets/models/'+name+'.glb',import.meta.url));
  assert.equal(file.toString('ascii',0,4),'glTF');
  assert.equal(file.readUInt32LE(4),2);
  const doc=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  assert.equal(doc.images,undefined);
  assert.ok(doc.materials.some(material=>material.emissiveFactor?.some(c=>c>0)),name);
  const parts=doc.meshes.flatMap(mesh=>mesh.primitives);
  const triangles=parts.reduce((sum,p)=>sum+doc.accessors[p.indices].count/3,0);
  assert.ok(triangles>0&&triangles<=budget,name);
  const bounds=parts.map(p=>doc.accessors[p.attributes.POSITION]);
  const minimum=[0,1,2].map(axis=>Math.min(...bounds.map(b=>b.min[axis])));
  const maximum=[0,1,2].map(axis=>Math.max(...bounds.map(b=>b.max[axis])));
  assert.ok(Math.abs(minimum[1])<1e-6,name+' has a Y-up base');
  const bytes=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
  const {scene}=await loader.parseAsync(bytes,'');
  assert.ok(Math.abs(new Box3().setFromObject(scene).min.y)<1e-6,name+' loads without rotation');
  if(name.startsWith('overhaul-platform-')){
   const aspect=maximum[1]/(maximum[0]-minimum[0]);
   assert.ok(aspect>=.15&&aspect<=.20,'depth-to-width ratio');
   const tileMaterial=doc.materials.findIndex(m=>m.name==='Uniform playing surface');
   const tileFaces=parts.filter(p=>p.material===tileMaterial)
    .reduce((sum,p)=>sum+doc.accessors[p.indices].count/3,0);
   assert.equal(tileFaces,15*15*2+16,'225 inlays and a continuous frame');
   if(name.endsWith('shipyard')){
    const struts=doc.materials.findIndex(m=>m.name==='Undercarriage strut');
    assert.ok(struts>=0);
    assert.ok(parts.some(p=>p.material===struts&&doc.accessors[p.attributes.POSITION].min[1]<.1),
     'exposed struts reach the lower deck');
   }
  }
  if(name.endsWith('beam-splitter')){
   const cornerRadius=Math.hypot(Math.max(-minimum[0],maximum[0]),Math.max(-minimum[2],maximum[2]));
   assert.ok(cornerRadius<.72,'rotation stays clear of the next instrument');
   assert.ok(maximum[1]<1,'fits the visual instrument envelope');
  }
 }
});

test('the garden meshes from Blender fit their scenery budgets and stand on a Y-up base',async()=>{
 const loader=new GLTFLoader();
 const budgets={'garden-heliostat-authored':1500,'garden-terrace-shrub':600};
 for(const [name,budget] of Object.entries(budgets)){
  const file=readFileSync(new URL('../assets/models/scenery/'+name+'.glb',import.meta.url));
  const doc=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  const parts=doc.meshes.flatMap(mesh=>mesh.primitives);
  const triangles=parts.reduce((sum,part)=>sum+doc.accessors[part.indices].count/3,0);
  assert.ok(triangles>0&&triangles<=budget,name);
  assert.equal(doc.images,undefined,name+' uses solid materials');
  assert.ok(new Set(parts.map(part=>part.material)).size>=3,name+' uses at least three finishes');
  const bytes=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
  const {scene}=await loader.parseAsync(bytes,'');
  assert.ok(Math.abs(new Box3().setFromObject(scene).min.y)<1e-6,name+' stands on Y=0');
 }
});

test('grotto galleries stand on the cavern floor and the two colours of indirect light follow the seams',async()=>{
 const {models}=campaignWorld('demo',2);
 const [columns,terrain]=await Promise.all(['grotto-colonnade','grotto-terrain']
  .map(name=>loadScenery(models.find(([id])=>id===name))));
 let triangles=0,passes=0;
 columns.traverse(node=>{
  if(!node.isMesh)return;
  passes++;
  triangles+=node.geometry.index.count/3;
 });
 assert.ok(triangles>0&&triangles<=16500&&passes<=5);
 assert.ok(new Box3().setFromObject(columns).max.y<-.6,'the gallery stays below the playable plane');
 for(const [x,z] of [[-31,-34],[22,-47],[48,14],[-25,38]]){
  const ray=new Raycaster(new Vector3(x,10,z),new Vector3(0,-1,0));
  const floor=ray.intersectObject(terrain,true)[0].point.y;
  const cap=ray.intersectObject(columns,true)[0].point.y;
  assert.ok(cap>floor+3,'the basalt rises above the bank');
  const up=new Raycaster(new Vector3(x,-40,z),new Vector3(0,1,0));
  assert.ok(up.intersectObject(columns,true)[0].point.y<floor,'the base penetrates the bank');
 }
 const sheet=PNG.sync.read(readFileSync(new URL('../assets/materials/grotto-light.png',import.meta.url)));
 assert.deepEqual([sheet.width,sheet.height],[1024,1024]);
 const at=(x,z)=>{
  const px=v=>Math.round(511.5+v*1024/96);
  const i=4*(px(x)+1024*px(z));
  return sheet.data.subarray(i,i+4);
 };
 for(const [, [x,,z]] of models.filter(([id])=>id.startsWith('grotto-crystal-'))){
  const [,violet,cyan]=at(x,z);
  assert.ok(violet>cyan+100,'violet at the amethyst seam');
 }
 for(const x of [-11.8,12.3]){
  const [,violet,cyan]=at(x,x<0?3:2);
  assert.ok(cyan>violet+100,'blue at the waterline quartz');
 }
 const [archX,,archZ]=mounts.grotto.position;
 const [,amethyst,water]=at(archX,archZ);
 assert.ok(amethyst>160&&water>amethyst+18,'mixed reflection under the hanging crystals');
 const [depth,violet,cyan,sky]=at(0,0);
 assert.ok(depth>180&&sky<110&&violet+cyan<15,'the deck shelters the floor beneath it');
});

test('grotto cliffs and distinct amethyst formations preserve their materials and triangle budgets',async()=>{
 const loader=new GLTFLoader();
 const models=campaignWorld('demo',2).models.filter(([id])=>/(buttress|shelf|seam|fan|escarpment|terrain)$/.test(id));
 const load=async id=>{
  const file=readFileSync(new URL('../assets/models/scenery/'+id+'.glb',import.meta.url));
  const bytes=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
  return (await loader.parseAsync(bytes,'')).scene;
 };
 const terrain=await load('grotto-terrain');
 terrain.position.fromArray(models.find(([id])=>id==='grotto-terrain')[1]);
 terrain.updateMatrixWorld(true);
 const [,ledgeAnchor,ledgeScale,ledgeYaw]=models.find(([id])=>id==='grotto-buttress');
 const ledge=await load('grotto-buttress');
 ledge.position.fromArray(ledgeAnchor);ledge.scale.setScalar(ledgeScale);ledge.rotation.y=ledgeYaw;ledge.updateMatrixWorld(true);
 assert.deepEqual(models.map(([id])=>id).filter(id=>id.startsWith('grotto-crystal-')),['grotto-crystal-seam','grotto-crystal-fan']);
 for(const [id,anchor,scale,yaw] of models.filter(([name])=>name!=='grotto-terrain')){
  const scene=await load(id),crystals=id.startsWith('grotto-crystal-');
  const bounds=new Box3().setFromObject(scene);
  assert.ok(Math.abs(bounds.min.y)<1e-5,id+' starts at its base');
  let triangles=0,passes=0;
  const finishes=new Map();
  scene.traverse(node=>{
   if(!node.isMesh)return;
   passes++;
   finishes.set(node.material.name,node.material);
   const {color,position}=node.geometry.attributes;
   assert.equal(color?.count,position.count,id+' has pigment on every vertex');
   const tones=new Set();
   for(let i=0;i<color.count;i++)tones.add(Math.round(1000*color.getZ(i)));
   assert.ok(tones.size>3,id+' retains the variation between rock faces');
   assert.equal(node.material.vertexColors,true);
   assert.equal(node.material.transparent,false);
   assert.equal(node.material.map,null);
   triangles+=node.geometry.index.count/3;
  });
  assert.ok(triangles>0&&triangles<=(crystals?4100:1500),id+' exceeds its geometry budget');
  const materialBudget=crystals?6:3;
  assert.ok(passes<=materialBudget,id+' exceeds its material budget');
  if(crystals){
   assert.ok(finishes.has('Smoky amethyst roots')&&finishes.has('Amethyst growth faces'),id+' retains its growth layers');
   assert.ok(finishes.get('Amethyst fracture highlights')?.emissive.getHex()>0,id+' has softly lit tips');
   const heights=new Set(),tips=new Set();
   scene.traverse(node=>{
    if(!node.isMesh||!/^(Smoky amethyst|Amethyst growth|Amethyst fracture)/.test(node.material.name))return;
    const {position,uv}=node.geometry.attributes;
    assert.equal(uv.count,position.count);
    for(let i=0;i<uv.count;i++){
     const h=Math.round(100*(1-uv.getY(i)));
     heights.add(h);
     if(h===100)assert.equal(uv.getX(i),.5,'edge highlights converge on the apex');
     if(h===100)tips.add(new Vector3().fromBufferAttribute(position,i).toArray().join());
    }
   });
   assert.ok(heights.has(0)&&heights.has(100)&&heights.size>=6,'continuous facet coordinates from root to tip');
   assert.ok(tips.size>=40,'large crystals, twins and smaller growths share the existing material batches');
   assert.ok(readFileSync(new URL('../assets/models/scenery/'+id+'.blend',import.meta.url)).length>0);
   scene.position.fromArray(anchor);scene.scale.setScalar(scale);scene.rotation.y=yaw;scene.updateMatrixWorld(true);
   assert.ok(new Box3().setFromObject(scene).max.y<-.6,id+' stays below the active tiles');
   for(const x of [-1.65,0,2.4]){
    const foot=scene.localToWorld(new Vector3(x,0,0));
    const ray=new Raycaster(foot.clone().setY(15),new Vector3(0,-1,0));
    const rock=ray.intersectObjects([terrain,ledge],true)[0];
    assert.ok(rock?.point.y>=foot.y-.10,id+' meets the surrounding stone');
   }
  }
 }
});

test('the grotto vault frames a clear passage supported by two rock shoulders',async()=>{
 const loader=new GLTFLoader(),{models}=campaignWorld('demo',2);
 const load=async id=>{
  const [,position,scale,yaw]=models.find(([name])=>name===id);
  const file=readFileSync(new URL('../assets/models/scenery/'+id+'.glb',import.meta.url));
  const {scene}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
  scene.position.fromArray(position);
  if(Array.isArray(scale))scene.scale.fromArray(scale);
  else scene.scale.setScalar(scale);
  scene.rotation.y=yaw;scene.updateMatrixWorld(true);
  return scene;
 };
 const [ground,vault]=await Promise.all(['grotto-terrain','grotto-vault'].map(load));
 const shape=vault.getObjectByName('grotto-vault');
 assert.ok(readFileSync(new URL('../assets/models/scenery/grotto-vault.blend',import.meta.url)).length>0);
 let triangles=0,passes=0;
 vault.traverse(mesh=>{
  if(!mesh.isMesh)return;
  passes++;
  triangles+=mesh.geometry.index.count/3;
  assert.ok(mesh.geometry.attributes.color,'strata and cavities retain their vertex pigment');
  assert.equal(mesh.material.transparent,false);
 });
 assert.equal(passes,2,'stone and crystal use separate materials');
 assert.ok(triangles>=1200&&triangles<=2300,'vault fits the triangle budget');
 assert.ok(new Box3().setFromObject(vault).max.y<-.6,'the roof remains below the active tiles');
 const down=new Vector3(0,-1,0);
 for(const x of [-13.9,12.8]){
  const foot=shape.localToWorld(new Vector3(x,0,-2));
  const rock=new Raycaster(foot.clone().setY(20),down).intersectObject(ground,true)[0];
  assert.ok(rock?.point.y>=foot.y,'each pillar meets the terrain');
 }
 const through=shape.localToWorld(new Vector3(0,5,15));
 const across=shape.localToWorld(new Vector3(0,5,-15)).sub(through).normalize();
 assert.equal(new Raycaster(through,across,0,32).intersectObject(vault,true).length,0,'the middle is open through the rock');
 const top=shape.localToWorld(new Vector3(0,20,-2));
 assert.ok(new Raycaster(top,down).intersectObject(vault,true).length,'the opening runs under solid roof geometry');
});

test('the three survey anchors penetrate the cavern floor beneath the gallery',async()=>{
 const fixtures=campaignWorld('demo',2).models;
 const [,station,stationScale,stationYaw]=fixtures.find(([id])=>id==='grotto-survey');
 const [terrain,floor]=fixtures.find(([, , , ,role])=>role==='ground');
 const loader=new GLTFLoader();
 const load=async id=>{
  const file=readFileSync(new URL('../assets/models/scenery/'+id+'.glb',import.meta.url));
  return (await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')).scene;
 };
 const [cliff,rig]=await Promise.all([terrain,'grotto-survey'].map(load));
 cliff.position.fromArray(floor);
 cliff.updateMatrixWorld(true);rig.updateMatrixWorld(true);
 const anchors=[];
 rig.traverse(node=>{
  if(!node.isMesh)return;
  const pos=node.geometry.attributes.position;
  const pt=new Vector3();
  for(let i=0;i<pos.count;i++){
   pt.fromBufferAttribute(pos,i).applyMatrix4(node.matrixWorld);
   if(Math.abs(pt.y)>1e-5)continue;
   const group=anchors.find(g=>Math.hypot(pt.x-g.x,pt.z-g.z)<.96);
   if(!group)anchors.push(pt.clone());
  }
 });
 assert.equal(anchors.length,3);
 for(const anchor of anchors){
  const foot=anchor.multiplyScalar(stationScale).applyAxisAngle(new Vector3(0,1,0),stationYaw).add(new Vector3(...station));
  const ray=new Raycaster(new Vector3(foot.x,40,foot.z),new Vector3(0,-1,0));
  const contact=ray.intersectObject(cliff,true)[0];
  assert.ok(contact&&contact.point.y>=foot.y,`survey anchor at ${foot.x.toFixed(2)}, ${foot.z.toFixed(2)} reaches bedrock (${contact?.point.y.toFixed(2)} vs ${foot.y})`);
 }
});
