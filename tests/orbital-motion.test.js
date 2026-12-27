import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createDockPatrol,createRelayMotion,placeBeltFragment} from '../src/kepler-traffic.js';
import {finishObservatory} from '../src/kepler-lighting.js';
import {createSkyMeteor} from '../src/sky-meteor.js';

test('the Kepler belt has separated depth layers outside the patrol and play surface',async()=>{
 const bytes=await readFile(new URL('../assets/models/benchmark/station/belt-fragment.glb',import.meta.url));
 const {scene:rock}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
 const boxes=[],distances=[];
 for(let i=0;i<37;i++){
  placeBeltFragment(rock,i,37);
  rock.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(rock,true);
  assert.ok(bounds.max.y<-.45,'can drift vertically without crossing the board');
  assert.ok(bounds.distanceToPoint(new THREE.Vector3())>26,'clear of outbound tender');
  assert.ok(!boxes.some(box=>box.intersectsBox(bounds)),'fragments do not overlap');
  boxes.push(bounds);
  distances.push(rock.position.length());
 }
 assert.ok(Math.max(...distances)-Math.min(...distances)>30);
});

test('both steerable dishes carry reflective petals and the freighter has four pairs of clamp lamps',async()=>{
 for(const [id,part,finish,budget] of [
  ['benchmark/kepler-service-dock','Tracking_reflector','Dish rhodium',26000],
  ['scenery/observatory-feed-dish','Dish_azimuth','Reflector enamel',5400],
  ['scenery/shipyard-refit','Freighter','Docking bay floodlights',30000]
 ]){
  const bytes=await readFile(new URL('../assets/models/'+id+'.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  let triangles=0;
  scene.traverse(n=>{if(n.isMesh)triangles+=n.geometry.index.count/3});
  assert.ok(triangles>0&&triangles<=budget,id);
  const mesh=scene.getObjectByName(part).children.find(item=>item.material?.name===finish);
  assert.ok(mesh,finish);
  if(part!=='Freighter'){
   assert.ok(mesh.material.metalness>.25&&mesh.material.roughness<.4);
   continue;
  }
  assert.ok(mesh.material.emissive.getHex()>0);
  const points=mesh.geometry.attributes.position;
  for(const x of [-5.5,-1.87,1.87,5.5])for(const z of [-2.41,2.41]){
   let lit=false;
   for(let i=0;i<points.count;i++){
    const p=new THREE.Vector3().fromBufferAttribute(points,i);
    if(Math.abs(p.x-x)<.5&&Math.abs(p.y-1.84)<.1&&Math.abs(p.z-z)<.1)lit=true;
   }
   assert.ok(lit,'lit clamp at '+[x,z]);
  }
 }
});

test('the Blender tender leaves its real berth, clears the board and lands on the same apron',async()=>{
 const bytes=await readFile(new URL('../assets/models/benchmark/kepler-service-dock.glb',import.meta.url));
 const {scene:dock}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
 dock.position.y=-6.8;
 const belt=new THREE.Group(),update=createDockPatrol(THREE,dock,belt);
 const tender=dock.getObjectByName('Survey_tender'),berth=tender.position.clone();
 const empty=new THREE.Group();
 finishObservatory({deck:empty,dock,gate:empty,station:empty,beltGroup:belt,dish:empty});
 const apron=dock.getObjectByName('kepler-service-dock').children
  .find(node=>node.material?.name==='Dock | Blue grey alloy');
 const shader={uniforms:{},fragmentShader:'#include <opaque_fragment>'};
 apron.material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.tender.value,tender.position,'apron shadow follows the actual Blender pivot');
 const dish=dock.getObjectByName('Tracking_reflector'), bearing=dish.position.clone();
 let furthest=0;
 const bounds=new THREE.Box3();
 for(let t=0;t<=57;t+=.25){
  update(t);
  dock.updateMatrixWorld(true);
  bounds.setFromObject(tender,true);
  assert.ok(bounds.max.y<0,'the entire spacecraft stays below the board surface');
  assert.ok(bounds.min.x>9.75||bounds.max.x< -9.75||bounds.min.z>9.75||bounds.max.z< -9.75);
  furthest=Math.max(furthest,berth.distanceTo(tender.position));
  assert.ok(dish.position.equals(bearing));
 }
 assert.ok(furthest>30);
 assert.ok(shader.uniforms.tender.value.distanceTo(berth)<1e-6);
 assert.ok(tender.position.distanceTo(berth)<1e-6);
 update(6);
 assert.ok(dish.quaternion.angleTo(new THREE.Quaternion())>.25);
 assert.ok(belt.position.length()>.3);
 update(0);
 assert.ok(tender.position.distanceTo(berth)<1e-6&&tender.rotation.y===0);
 assert.equal(dish.quaternion.w,1);
});

test('relay bearings turn independently on the exported mast and park in the same pose',async()=>{
 const bytes=await readFile(new URL('../assets/models/benchmark/station/relay-crown.glb',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
 const hub=scene.getObjectByName('Relay_core'),rotor=scene.getObjectByName('Habitat_rotor');
 const tracker=scene.getObjectByName('Sun_tracker');
 scene.position.set(25,-7,-5);scene.scale.setScalar(1.12);scene.rotation.y=.10;
 scene.updateMatrixWorld(true);
 const mast=hub.matrixWorld.clone();
 const hinge=tracker.getWorldPosition(new THREE.Vector3());
 const resources=new Set();
 scene.traverse(node=>{if(node.isMesh)resources.add(node.geometry)});
 const update=createRelayMotion(scene);
 update(0);
 const parkedAngle=tracker.rotation.x;
 for(let t=0;t<=72;t+=2){
  update(t);scene.updateMatrixWorld(true);
  assert.ok(hub.matrixWorld.equals(mast));
  assert.ok(tracker.getWorldPosition(new THREE.Vector3()).distanceTo(hinge)<1e-6);
  assert.ok(tracker.rotation.x>=.09&&tracker.rotation.x<=.71);
  assert.ok(new THREE.Box3().setFromObject(scene).min.x>9.75);
 }
 assert.equal(rotor.rotation.y,0);
 update(12);
 assert.ok(Math.abs(rotor.rotation.y-Math.PI/3)<1e-6);
 assert.ok(tracker.rotation.x>parkedAngle+.25);
 update(0);
 assert.equal(tracker.rotation.x,parkedAngle);
 assert.equal(rotor.rotation.y,0);
 scene.traverse(node=>{if(node.isMesh)assert.ok(resources.has(node.geometry))});
});

for(const [width,height] of [[1366,768],[1280,720],[1093,614],[390,844]]){
 test(`meteors have a world-fixed path and quiet intervals at ${width}x${height}`,()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,width/height,.1,200);
  camera.position.set(-13,26,24);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const {mesh,update}=createSkyMeteor(THREE,scene,48129);
  const geo=mesh.geometry,mat=mesh.material;
  const head=()=>mat.uniforms.head.value.clone().multiplyScalar(100).add(camera.position).project(camera);
  let active=0,start,last,end,gap;
  for(let frame=0;frame<60*52;frame++){
   update(1/60,true,camera);
   if(mesh.visible){
    const p=head();
    assert.ok(p.x>-.95&&p.x<.95&&p.y>.46&&p.y<.89);
    if(!last){active++;if(active===1)start=p;else{gap=frame/60-end;break}}
    if(active===1&&last){assert.ok(p.x>last.x&&p.y<last.y)}
    last=p;
   }else if(last){end=frame/60;last=null}
  }
  assert.ok(start&&active===2&&gap>=20&&gap<40.1);
  const before=head();
  camera.lookAt(10,0,0);camera.updateMatrixWorld();
  assert.ok(before.distanceTo(head())>.1,'orbiting must not drag the meteor with the camera');
  update(1/60,false,camera);
  assert.equal(mesh.visible,false);
  for(let frame=0;frame<300;frame++)update(1/60,true,camera);
  assert.equal(mesh.visible,false,'no burst on resume');
  assert.equal(mesh.geometry,geo);assert.equal(mesh.material,mat);
  assert.equal(mesh.material.depthWrite,false);
  assert.equal(scene.children.length,1);
 });
}
