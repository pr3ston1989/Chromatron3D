import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {COURTS} from '../src/heritage-courts.js';
import {mountCourtLife} from '../src/court-life.js';

const bytes=await readFile(new URL('../assets/models/scenery/court-life.glb',import.meta.url));
const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'');
test('the moving parts have independent origins and share only two finishes',()=>{
 assert.equal(scene.children.length,13);
 const materials=new Set();
 let triangles=0;
 scene.traverse(o=>{
  if(!o.isMesh)return;
  materials.add(o.material.name);
  triangles+=o.geometry.index.count/3;
  assert.ok(o.geometry.attributes.color);
 });
 assert.deepEqual(materials,new Set(['Enamel','Guidance']));
 assert.ok(triangles<25000);
});

for(const definition of COURTS)test(definition.id+' actors keep clear of the board and rewind with reduced motion',()=>{
 const root=new THREE.Group(),clocks=[];
 const record={definition,root,exhibit:t=>clocks.push(t)};
 mountCourtLife(THREE,record,scene,()=>{});
 const actors=root.getObjectByName('Local traffic');
 assert.ok(actors.children.length);
 const pose=()=>{
  root.updateMatrixWorld(true);
  const transforms=[];
  actors.traverse(n=>{if(n.isMesh)transforms.push(...n.matrixWorld.elements)});
  return transforms;
 };
 const first=pose();
 const box=new THREE.Box3();
 let moved=false;
 for(let i=1;i<110;i++){
  const t=i*.412;
  record.exhibit(t);
  const current=pose();
  assert.equal(clocks.at(-1),t);
  if(current.some((n,k)=>Math.abs(n-first[k])>.01))moved=true;
  for(const item of actors.children){
   box.setFromObject(item);
   if(box.max.y<-.01)continue;
   assert.ok(box.min.x>9.75||box.max.x< -9.75||box.min.z>9.75||box.max.z< -9.75,
    item.name+' crosses the play volume at '+t);
  }
 }
 assert.ok(moved);
 record.exhibit(0);
 assert.deepEqual(pose(),first);
});
