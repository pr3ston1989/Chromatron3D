import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mountCourt} from '../src/court-materials.js';
import {COURTS} from '../src/heritage-courts.js';
import {createScenicDrift} from '../src/scenic-drift.js';
import {getCampaignWorld,campaignWorld,CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {lightBench} from '../src/bench-light.js';
import {stagePresentation} from '../src/stage-presentation.js';
import {workshopPaint} from '../src/optical-workshops.js';

const regions=["japan","greece","rome","nordic","cyber","steam","springs","ink"];
const ids=COURTS.map(c=>c.id);

test('the eight shores share the scene clock and keep animated particles clear of the board',()=>{
 const time={value:0},shaders=new Set();
 for(const {region,currents} of COURTS){
  assert.equal(currents.length,2);
  for(const current of currents){
   assert.equal(current.region,region);
   const {material,geometry}=createScenicDrift(THREE,time,current);
   assert.equal(material.uniforms.seconds,time);
   assert.equal(geometry.instanceCount,current.count);
   assert.match(material.fragmentShader,/abs\(deck\.x\).*discard/);
   assert.doesNotMatch(material.fragmentShader,/undefined/);
   shaders.add(material.fragmentShader);
  }
 }
 assert.equal(shaders.size,8);
});

test('all three original challenges visit eight regions in daylight and at dusk',()=>{
 assert.equal(ids.length,16);
 assert.equal(new Set([...CAMPAIGN_WORLDS.map(w=>w.id),...COURTS.map(w=>w.region)]).size,16);
 for(const campaign of ['master','paradox','coupling']){
  const route=Array.from({length:50},(_,i)=>campaignWorld(campaign,i));
  assert.deepEqual(new Set(route.map(w=>w.id)),new Set(ids));
  for(const name of regions){
   const count=route.filter(w=>w.region===name).length;
   assert.ok(count>=6&&count<=7);
  }
  for(const [i,w] of route.entries()){
   assert.equal(getCampaignWorld(w.id),w);
   if(i)assert.notEqual(w.region,route[i-1].region);
  }
  assert.equal(campaignWorld(campaign,50),null);
 }
 for(const pack of ['demo','archive','classic1','classic2','classic3','classic4','imported']){
  for(let i=0;i<50;i++)assert.ok(!campaignWorld(pack,i)?.region);
 }
});

test('all eight bearing walls meet the quay, stay under the board and use three instanced finishes',async()=>{
 const file=new URL('../assets/models/scenery/court-foundations.glb',import.meta.url);
 const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(readFileSync(file)).buffer,'');
 const fake={...THREE,TextureLoader:class{
  load(url,ok){ok(new THREE.Texture())}
  async loadAsync(){return new THREE.Texture()}
 }};
 const bounds=new THREE.Box3(),pose=new THREE.Matrix4();
 for(const region of regions){
  const record={definition:getCampaignWorld(region),scenicTime:{value:0},root:new THREE.Group()};
  mountCourt(fake,record,new THREE.Group(),null,null,null,scene);
  const walls=record.root.children.filter(n=>n.name.startsWith('Sill_'+region+' · '));
  const feet=[Infinity,Infinity,Infinity,Infinity];
  assert.equal(walls.length,3);
  assert.deepEqual(new Set(walls.map(n=>n.material.name)),new Set(['Inlay','Housing','Radiant']));
  let triangles=0;
  for(const band of walls){
   assert.equal(band.count,4);
   assert.ok(band.geometry.attributes.color);
   triangles+=band.geometry.index.count/3;
   const shader={...THREE.ShaderLib.standard,uniforms:{}};
   band.material.onBeforeCompile(shader);
   assert.equal(shader.uniforms.tide,record.scenicTime);
   assert.equal(shader.fragmentShader.includes('float breath='),band.material.name==='Radiant');
   // Two central bays now lead to the steps. All remaining dials turn.
   const mobile={greece:{Inlay:4},rome:{Radiant:6,Inlay:6},springs:{Housing:4},steam:{Radiant:4}};
   const count=mobile[region]?.[band.material.name]??0;
   assert.equal(shader.vertexShader.includes('mat2 axle='),count>0);
   const {position,uv1}=band.geometry.attributes;
   const joints=new Set();
   for(let j=0;j<(uv1?.count??0);j++){
    const x=uv1.getX(j),y=uv1.getY(j);
    if(y===0){assert.equal(x,0);continue}
    assert.ok(y>.98&&y<1.78);
    assert.ok(Math.hypot(position.getX(j)-x,position.getY(j)-y)<.91);
    joints.add(x);
   }
   assert.equal(joints.size,count);
   band.geometry.computeBoundingBox();
   for(let i=0;i<4;i++){
    band.getMatrixAt(i,pose);
    bounds.copy(band.geometry.boundingBox).applyMatrix4(pose);
    assert.ok(bounds.max.y< -1.2&&bounds.min.y>=-3.701);
    feet[i]=Math.min(feet[i],bounds.min.y);
    const axis=i%2?'x':'z';
    // The corner pier turns inward to overlap the next side. Only the
    // outer trim can reach beyond the radius of the mechanical frame.
    const near=i<2?-bounds.max[axis]:bounds.min[axis];
    const far=i<2?-bounds.min[axis]:bounds.max[axis];
    assert.ok(near>9.1&&far<11&&far>10.42);
   }
  }
  assert.ok(feet.every(h=>Math.abs(h+3.7)<.001));
  assert.ok(triangles>=1000&&triangles<4800);
 }
});

test('four lit brackets share one mesh and stay outside the playable grid',async()=>{
 const file=new URL('../assets/models/scenery/court-foundations.glb',import.meta.url);
 const {scene:library}=await new GLTFLoader().parseAsync(new Uint8Array(readFileSync(file)).buffer,'');
 const fake={...THREE,TextureLoader:class{
  load(url,ok){ok(new THREE.Texture())}
  async loadAsync(){return new THREE.Texture()}
 }};
 const pose=new THREE.Matrix4(),point=new THREE.Vector3();
 for(const region of regions){
  const record={definition:getCampaignWorld(region),scenicTime:{value:0},root:new THREE.Group()};
  mountCourt(fake,record,new THREE.Group(),null,null,null,library);
  const fixture=record.root.getObjectByName('Crown_'+region);
  assert.ok(fixture?.isInstancedMesh&&fixture.count===4,region);
  assert.equal(fixture.geometry,library.getObjectByName(fixture.name).geometry);
  assert.ok(fixture.geometry.index.count/3<=1800);
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  fixture.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.tide,record.scenicTime);
  assert.ok(shader.fragmentShader.includes('lantern*lampPulse'));
  const {position,uv,uv1,color}=fixture.geometry.attributes;
  for(const a of [uv,uv1,color])assert.equal(a.count,position.count);
  assert.ok(uv1.array.some((value,j)=>j%2===0&&value===1));
  assert.equal(uv1.array.some((value,j)=>j%2===1&&value>0),region==='rome');
  const corners=new Set();
  for(let i=0;i<4;i++){
   fixture.getMatrixAt(i,pose);
   point.setFromMatrixPosition(pose);
   corners.add([Math.sign(point.x),Math.sign(point.z)].join());
   for(let j=0;j<position.count;j++){
    point.fromBufferAttribute(position,j).applyMatrix4(pose);
    assert.ok(Math.max(Math.abs(point.x),Math.abs(point.z))>(point.y>=0?10.15:9.75),region);
   }
  }
  assert.equal(corners.size,4);
 }
});

test('each court has localized stage labels, a compatible workbench and an independent key light',()=>{
 for(const court of COURTS){
  assert.ok(workshopPaint[court.deck]);
  assert.ok(CAMPAIGN_WORLDS.some(w=>w.id===court.finish));
  for(const lang of ['pl','en'])assert.equal(stagePresentation(court,lang).biomeLabel,court[lang]);
  const key=new THREE.DirectionalLight();
  const mist=lightBench(court,key,new THREE.PointLight(),new THREE.HemisphereLight(),new THREE.AmbientLight());
  assert.deepEqual(key.position.toArray(),court.rig.sun);
  assert.ok(mist>0&&key.intensity>0);
  const buffer=readFileSync(new URL('../assets/materials/'+court.id+'-probe.png',import.meta.url));
  const {width,height,data}=PNG.sync.read(buffer);
  assert.equal(width,512);assert.equal(height,512);
  assert.ok(data[4*(256*512+256)+3]>200);
 }
});

for(const name of regions)test(name+' shares a grounded mesh between two lights and clears the laser field',async()=>{
 const day=getCampaignWorld(name),dusk=getCampaignWorld(name+'-dusk');
 assert.deepEqual(day.models,dusk.models);
 assert.notDeepEqual(day.rig.sun,dusk.rig.sun);
 const [[id,anchor]]=day.models;
 const path=new URL('../assets/models/scenery/'+id+'.glb',import.meta.url);
 const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(readFileSync(path)).buffer,'');
 scene.position.fromArray(anchor);
 scene.updateMatrixWorld(true);
 let triangles=0;
 const materials=new Set(),p=new THREE.Vector3();
 scene.traverse(node=>{
  if(!node.isMesh)return;
  materials.add(node.material.name);
  const {attributes,index}=node.geometry;
  triangles+=(index?.count??attributes.position.count)/3;
  assert.ok(attributes.color);
  for(let i=0;i<attributes.position.count;i++){
   p.fromBufferAttribute(attributes.position,i).applyMatrix4(node.matrixWorld);
   if(Math.max(Math.abs(p.x),Math.abs(p.z))<=9.75)assert.ok(p.y<-.3);
  }
 });
 const special={cyber:['Sign','Train light'],ink:['Ink','Sign'],steam:['Dial','Flywheel 0'],
  springs:['Wing 0','Foliage','Runoff'],rome:['Runoff','Surf','Foliage'],nordic:['Sail trim','Snow','Foliage']};
 for(const material of ['Water','Gold','Light','Masonry','Strata',...(special[name]??['Foliage'])])
  assert.ok(materials.has(material),name+' missing '+material);
 if(name==='greece')assert.ok(materials.has('Plaster'));
 // The broken shoreline belongs to the terrain material. Keep it out of the
 // centre of the playfield and present even after a quarter-turn of the camera.
 const banks=new Set(),horizon=new Set();
 scene.traverse(n=>{
  if(n.material?.name!=='Strata')return;
  const positions=n.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
   p.fromBufferAttribute(positions,i).applyMatrix4(n.matrixWorld);
   const axis=Math.abs(p.x)>Math.abs(p.z)?'x':'z';
   assert.ok(Math.abs(p[axis])>9.75);
   if(p.y>-6.7)banks.add(axis+Math.sign(p[axis]));
   if(Math.hypot(p.x,p.z)>52&&p.y>-4){
    horizon.add(Math.floor(Math.atan2(p.z,p.x)*6/Math.PI));
   }
  }
 });
 assert.equal(banks.size,4);
 assert.ok(horizon.size>=12,name+' needs a distant ridge around the entire scene');
 assert.ok(triangles<=96000);
 for(const x of [-9,0,9])for(const z of [-9,0,9]){
  const ray=new THREE.Raycaster(new THREE.Vector3(x,8,z),new THREE.Vector3(0,-1,0));
  const y=ray.intersectObject(scene,true)[0].point.y;
  assert.ok(y< -3.64&&y> -3.77,'solid plinth under the deck at '+x+', '+z);
 }
 {
  const fake={...THREE,TextureLoader:class{
   load(url,ok){ok(new THREE.Texture())}
   async loadAsync(){return new THREE.Texture()}
  }};
  const record={definition:day,scenicTime:{value:0},root:new THREE.Group()};
  const skyline=new URL('../assets/models/scenery/ridge-'+name+'.glb',import.meta.url);
  const {scene:ridge}=await new GLTFLoader().parseAsync(new Uint8Array(readFileSync(skyline)).buffer,'');
  ridge.updateMatrixWorld(true);
  let draws=0,faces=0;
  const urban=['cyber','steam','ink'].includes(name);
  ridge.traverse(node=>{
   if(!node.isMesh)return;
   draws++;
   const {attributes,index}=node.geometry;
   faces+=(index?.count??attributes.position.count)/3;
   assert.ok(attributes.color);
   for(let i=0;i<attributes.position.count;i++){
    p.fromBufferAttribute(attributes.position,i).applyMatrix4(node.matrixWorld);
    assert.ok(Math.max(Math.abs(p.x),Math.abs(p.z))>10.25);
   }
  });
  assert.equal(draws,2);
  assert.ok(faces>0&&faces<=18000);
  mountCourt(fake,record,scene,null,null,null,null,ridge);
  const pieces=new Map();
  record.root.traverse(n=>{if(n.isMesh)pieces.set(n.material.name,n)});
  function compile(mat){
   const shader={...THREE.ShaderLib.standard,uniforms:{}};
   mat.onBeforeCompile(shader);
   assert.ok(shader.uniforms.hazeSun.value.distanceTo(new THREE.Vector3(...day.rig.sun).normalize())<1e-6);
   assert.equal(shader.uniforms.skyTint.value.getHex(),day.haze);
   assert.ok(shader.fragmentShader.includes('#include <shadowmap_pars_fragment>\n'));
   assert.ok(shader.fragmentShader.includes('#include <lights_fragment_begin>\n#undef getShadow'));
   assert.ok(shader.fragmentShader.includes('textureLod(depths'));
   return shader;
  }
  assert.equal(pieces.get(urban?'Skyline':'Framework').castShadow,!urban);
  const live=compile(pieces.get(urban?'Windows':'Sprays').material);
  assert.equal(live.uniforms.tide,record.scenicTime);
  if(urban)assert.ok(live.fragmentShader.includes('float floorKey'));
  else assert.ok(live.vertexShader.includes('float breeze'));
  const stone=compile(pieces.get('Masonry').material);
  const roof=compile(pieces.get('Roof').material);
  const water=compile(pieces.get('Water').material);
  assert.ok(roof.uniforms.roofPitch.value.toArray().every(n=>Number.isFinite(n)&&n>0));
  assert.ok(roof.fragmentShader.includes('fwidth(tile)'));
  assert.ok(!stone.uniforms.roofPitch);
  assert.ok(water.fragmentShader.includes('float sheen='));
  assert.equal(water.uniforms.tide,record.scenicTime);
  const cliff=compile(pieces.get('Strata').material);
  assert.equal(cliff.uniforms.course.value,7);
  assert.notEqual(stone.uniforms.course.value,7);
  assert.equal(cliff.uniforms.survey,stone.uniforms.survey);
  assert.ok(cliff.fragmentShader.includes('float fissure'));
  assert.equal(stone.fragmentShader.includes('float grout'),['japan','nordic','greece','rome'].includes(name));
  if(name!=='steam'){
   const leaves=pieces.get('Frond').material;
   assert.equal(leaves.side,THREE.DoubleSide);
   const plant=compile(leaves);
   assert.equal(plant.uniforms.tide,record.scenicTime);
   assert.ok(plant.vertexShader.includes('float breeze'));
  }
  if(name==='ink'){
   const part=pieces.get('Ink');
   assert.ok(part.children.some(child=>child.isLineSegments));
   const shader={...THREE.ShaderLib.standard,uniforms:{}};
   part.material.onBeforeCompile(shader);
   assert.ok(shader.fragmentShader.includes('float dots'));
  }else if(['cyber','steam','springs'].includes(name)){
   const actor=pieces.get(({cyber:'Train',steam:'Flywheel 0',springs:'Wing 0'})[name]);
   const pose=t=>{
    record.exhibit(t);
    actor.updateMatrix();
    return actor.matrix.clone();
   };
   const initial=pose(0);
   assert.ok(!initial.equals(pose(3)));
   assert.ok(initial.equals(pose(0)),'returning to reduced motion must restore the starting pose');
   if(name!=='cyber'){
    const axle=name==='steam'?new THREE.Vector3(0,10.89,-15.8):new THREE.Vector3(0,11.56,-15.68);
    assert.ok(axle.clone().applyMatrix4(pose(3)).distanceTo(axle)<.00001);
   }
   if(name==='steam'){
    const pump=pieces.get('Flywheel 2');
    const hub=new THREE.Vector3(0,10.284,19.44);
    pump.geometry.computeBoundingBox();
    assert.ok(pump.geometry.boundingBox.getCenter(new THREE.Vector3()).distanceTo(hub)<.001);
    for(const seconds of [0,1.35,6.8]){
     record.exhibit(seconds);
     pump.updateMatrix();
     assert.ok(hub.clone().applyMatrix4(pump.matrix).distanceTo(hub)<.00001);
    }
    const puffs=record.root.getObjectByName('Boiler steam');
    assert.equal(puffs.material.uniforms.seconds,record.scenicTime);
    assert.equal(puffs.geometry.instanceCount,80);
    assert.equal(puffs.material.defines.CLEAR_TABLE,1);
   }
  }
 }
});

test('every challenge has its own compact WebP cover',()=>{
 const images=new Set();
 for(const pack of ['master','paradox','coupling'])for(let i=1;i<=50;i++){
  const bytes=readFileSync(new URL('../public/art/sectors/'+pack+'-'+i+'.webp',import.meta.url));
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.equal(bytes.toString('ascii',12,16),'VP8 ');
  assert.equal(bytes.readUInt16LE(26)&16383,768);
  assert.equal(bytes.readUInt16LE(28)&16383,432);
  images.add(bytes.toString('base64'));
 }
 assert.equal(images.size,150);
});
