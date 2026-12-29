import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {mountFitting,seats} from '../src/landmark-fittings.js';
import {createCampaignTraffic} from '../src/campaign-traffic.js';

async function asset(id){
 const file=await readFile(new URL('../assets/models/'+(id.includes('/')?'':'scenery/')+id+'.glb',import.meta.url));
 return (await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')).scene;
}

const limits={observatory:4000,heliostat:4000,grotto:5200,shipyard:3400,frost:2200,forge:3400,abyss:4600,sanctuary:5100};
const orbital={
 observatory:['benchmark/kepler-service-dock',[0,-6.8,0],1,0],
 shipyard:['shipyard-cargo-berth',[3.45,-4.95,18.45],1.04,0]
};

for(const {id,models} of CAMPAIGN_WORLDS){
 test(id+' scenery fitting sits on the host and shares its clock',async()=>{
  const seat=seats[id];
  const [name,position,scale,yaw]=orbital[id]??models.find(v=>v[0]===seat.host);
  const host=await asset(name);
  host.position.fromArray(position);
  host.rotation.y=yaw;
  host.scale.setScalar(scale);
  host.updateMatrixWorld(true);
  const model=await asset(id+'-fitting'),time={value:0};
  const anchor=seat.pivot?host.getObjectByName(seat.pivot):host;
  const before=new THREE.Box3().setFromObject(anchor,true);
  mountFitting(THREE,id,model,host,time);
  host.updateMatrixWorld(true);
  const after=new THREE.Box3().setFromObject(model,true);
  assert.equal(model.parent,anchor);
  assert.ok(after.intersectsBox(before),name+' mount');
  assert.equal(after.intersectsBox(new THREE.Box3(
   new THREE.Vector3(-10,-50,-10),new THREE.Vector3(10,50,10))),false,'outside the playfield');
  let calls=0,triangles=0;
  model.traverse(n=>{
   if(!n.isMesh)return;
   calls++;
   triangles+=n.geometry.index.count/3;
   assert.equal(n.castShadow,false);
   assert.equal(n.receiveShadow,true);
   const attrs=n.geometry.attributes;
   assert.equal(attrs.uv.count,attrs.position.count);
   assert.equal(attrs.color.count,attrs.position.count);
   const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,
    fragmentShader:THREE.ShaderLib.standard.fragmentShader};
   n.material.onBeforeCompile(shader);
   assert.equal(shader.uniforms.detailTime,time);
   assert.match(shader.vertexShader,/fittingPoint=transformed/);
   assert.match(shader.fragmentShader,/float t=detailTime/);
   if(['frost','forge','sanctuary'].includes(id)){
    assert.match(shader.vertexShader,/objectNormal\.[xyz]/);
    assert.match(shader.vertexShader,/transformed\.[xyz]/);
   }
  });
  assert.equal(calls,5);
  assert.ok(triangles>=1200&&triangles<=limits[id],String(triangles));
  if(seat.pivot){
   const relative=model.matrix.clone();
   const original=model.matrixWorld.clone();
   anchor.rotateZ(.42);
   host.updateMatrixWorld(true);
   assert.ok(!model.matrixWorld.equals(original));
   assert.ok(model.matrix.equals(relative));
  }
 });
}

test('garden glider clears both banks and the orchard during flybys',async()=>{
 const world=CAMPAIGN_WORLDS.find(w=>w.id==='heliostat');
 const kit=await asset(world.traffic.model);
 const flight=createCampaignTraffic(THREE,kit,world.traffic);
 const surfaces=[];
 for(const [id,position,scale,yaw] of world.models){
  if(!['heliostat-terrain','heliostat-orchard','heliostat-pine-banks','heliostat-citron','heliostat-plantings'].includes(id))continue;
  const model=await asset(id);
  model.position.fromArray(position);
  model.rotation.y=yaw;
  if(Array.isArray(scale))model.scale.fromArray(scale);
  else model.scale.setScalar(scale);
  model.updateMatrixWorld(true);
  surfaces.push(model);
 }
 const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
 const pose=new THREE.Matrix4(),v=new THREE.Vector3();
 const {period,duration,offset}=world.traffic;
 let samples=0;
 // The sway period does not divide the loop duration.
 for(const cycle of [1,2,3]){
  for(let i=1;i<20;i++){
   flight.update(period*cycle-offset+i*duration/20,false);
   flight.root.children[0].getMatrixAt(0,pose);
   for(const p of [[0,0,0],[-3.24,1.015,-.59],[3.24,1.015,-.59]]){
    v.fromArray(p).applyMatrix4(pose);
    ray.ray.origin.set(v.x,40,v.z);
    const hit=ray.intersectObjects(surfaces,true)[0];
    assert.ok(hit&&v.y>hit.point.y+.45,'clearance at '+i+' over '+hit?.object.material.name);
    samples++;
   }
  }
 }
 assert.equal(samples,171);
});
