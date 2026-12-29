import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {horizons,mountHorizon} from '../src/horizons.js';
import {volumeSwitch} from '../src/scenic-light.js';

async function load(id){
 const file=await readFile(new URL('../assets/models/'+(id.includes('/')?'':'scenery/')+id+'.glb',import.meta.url));
 return (await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')).scene;
}

const seats={
 observatory:[['benchmark/station/relay-crown',[25,-7,-5],1.12,.1]],
 shipyard:[['shipyard-graving-dock',[33.2,-4.08,-2.4],1.1,0]],
 heliostat:['heliostat-waterworks','heliostat-terrain','heliostat-pine-banks'],
 grotto:['grotto-vault'],
 frost:['frost-cirque','frost-terrain','frost-divide','frost-pressure-ridge'],
 forge:['forge-tapping-furnace','forge-bedding'],
 abyss:['abyss-current-scarp','abyss-range'],
 sanctuary:['sanctuary-terrain']
};

for(const world of CAMPAIGN_WORLDS)test(world.id+' vista reaches its support without crossing the board',async()=>{
 const id=world.id;
 const base=new THREE.Group(),root=new THREE.Group();
 for(const seat of seats[id]){
  const [file,pos,scale,angle]=Array.isArray(seat)?seat:world.models.find(v=>v[0]===seat);
  const object=await load(file);
  object.position.fromArray(pos);
  if(Array.isArray(scale))object.scale.fromArray(scale);
  else object.scale.setScalar(scale);
  object.rotation.y=angle;
  object.traverse(p=>{if(p.isMesh)p.material.side=THREE.DoubleSide});
  base.add(object);
 }
 base.updateMatrixWorld(true);
 const model=await load(id+'-horizon');
 const clock={value:0};
 const move=mountHorizon(THREE,id,root,model,clock);
 root.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(model,true);
 assert.ok(!box.intersectsBox(new THREE.Box3(
  new THREE.Vector3(-10,-50,-10),new THREE.Vector3(10,50,10))));
 let calls=0,tris=0;
 model.traverse(p=>{
  if(!p.isMesh)return;
  p.material.side=THREE.DoubleSide;
  calls++;
  tris+=p.geometry.index.count/3;
  const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  p.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.vistaTime,clock);
  assert.equal(shader.uniforms.movingVista,volumeSwitch(THREE));
  assert.ok(p.geometry.attributes.color);
 });
 assert.equal(calls,id==='frost'?10:5);
 assert.ok(tris>=1500&&tris<=6800);
 const [x,,z,endX,endZ]=horizons[id];
 const distance=Math.hypot(endX-x,endZ-z);
 const roots={
  grotto:[0,5,10,15,20],
  heliostat:[0,.25,.5,.75,1].map(f=>distance*f),
  abyss:[0,1.4,2.23,3.55,5.83],
  observatory:[0],shipyard:[0]
 };
 const vertical=new THREE.Vector3(0,-1,0);
 for(const offset of roots[id]??[0,distance]){
  const ray=new THREE.Raycaster(model.localToWorld(new THREE.Vector3(offset,30,0)),vertical);
  const hits=ray.intersectObject(model,true);
  const h=ray.intersectObject(base,true);
  assert.ok(h.length&&hits.length&&h.some(({point})=>point.y<hits[0].point.y&&point.y>hits.at(-1).point.y),
   id+' seat '+offset+' at '+h[0]?.point.y+' vs '+hits.at(-1)?.point.y+'…'+hits[0]?.point.y);
 }
 if(id!=='frost')return;
 const car=model.getObjectByName('Gondola');
 const probe=new THREE.Vector3();
 for(let i=0;i<=72;i++){
  move(i*Math.PI/(.28*36));
  car.getWorldPosition(probe);
  const rope=new THREE.Raycaster(probe.clone().add(new THREE.Vector3(0,.25,0)),vertical);
  assert.ok(rope.intersectObject(model.children.find(c=>c!==car),true).some(hit=>hit.distance<.36));
  const bounds=new THREE.Box3().setFromObject(car,true);
  for(const x of [bounds.min.x,probe.x,bounds.max.x])for(const z of [bounds.min.z,probe.z,bounds.max.z]){
   const ray=new THREE.Raycaster(new THREE.Vector3(x,10,z),vertical);
   const ice=ray.intersectObject(base,true)[0];
   assert.ok(!ice||ice.point.y<bounds.min.y,'ice at '+ice?.point.y+' under cabin at '+bounds.min.y+' at '+i);
  }
 }
});
