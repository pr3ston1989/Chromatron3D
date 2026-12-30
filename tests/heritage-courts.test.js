import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {COURTS} from '../src/heritage-courts.js';
import {getCampaignWorld,campaignWorld,CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {lightBench} from '../src/bench-light.js';
import {stagePresentation} from '../src/stage-presentation.js';
import {workshopPaint} from '../src/optical-workshops.js';

const regions=['japan','greece','rome','nordic'];
const ids=COURTS.map(c=>c.id);

test('all three original challenges visit four regions in daylight and at dusk',()=>{
 assert.equal(ids.length,8);
 for(const campaign of ['master','paradox','coupling']){
  const route=Array.from({length:50},(_,i)=>campaignWorld(campaign,i));
  assert.deepEqual(new Set(route.map(w=>w.id)),new Set(ids));
  for(const name of regions){
   const count=route.filter(w=>w.region===name).length;
   assert.ok(count>=12&&count<=13);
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
 for(const material of ['Water','Gold','Light','Masonry','Foliage'])assert.ok(materials.has(material));
 assert.ok(triangles<=96000);
 for(const x of [-9,0,9])for(const z of [-9,0,9]){
  const ray=new THREE.Raycaster(new THREE.Vector3(x,8,z),new THREE.Vector3(0,-1,0));
  const y=ray.intersectObject(scene,true)[0].point.y;
  assert.ok(y< -3.64&&y> -3.77,'solid plinth under the deck at '+x+', '+z);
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
