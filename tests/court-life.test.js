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
  const {uv}=o.geometry.attributes;
  assert.equal(uv.count,o.geometry.attributes.position.count);
  for(let i=0;i<uv.count;i++){
   assert.ok(uv.getX(i)>.12&&uv.getX(i)<.82,o.name+' roughness');
   assert.ok(uv.getY(i)>=0&&uv.getY(i)<.65,o.name+' metallic');
  }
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
 const expected={japan:[2,6],rome:[2,16],ink:[2,6],cyber:[2,4],greece:[1,2],springs:[1,2]}[definition.region];
 if(expected){
  assert.equal(actors.children.length,expected[0]);
  assert.equal(actors.children.reduce((sum,n)=>sum+n.count,0),expected[1]);
 }
 const poseMatrix=new THREE.Matrix4();
 const box=new THREE.Box3();
 const pose=()=>{
  root.updateMatrixWorld(true);
  const transforms=[];
  actors.traverse(n=>{
   if(!n.isMesh)return;
   if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();
   for(let i=0;i<(n.isInstancedMesh?n.count:1);i++){
    if(n.isInstancedMesh){
     n.getMatrixAt(i,poseMatrix);
     assert.ok(poseMatrix.determinant()>0);
     poseMatrix.premultiply(n.matrixWorld);
    }else poseMatrix.copy(n.matrixWorld);
    transforms.push(...poseMatrix.elements);
    // Test every rendered copy, not the combined bounds spanning both banks.
    box.copy(n.geometry.boundingBox).applyMatrix4(poseMatrix);
    if(box.max.y<-.01)continue;
    assert.ok(box.min.x>9.75||box.max.x< -9.75||box.min.z>9.75||box.max.z< -9.75,
     n.name+' crosses the play volume at '+clocks.at(-1));
   }
  });
  return transforms;
 };
 const first=pose();
 let moved=false;
 for(let i=1;i<110;i++){
  const t=i*.412;
  record.exhibit(t);
  const current=pose();
  assert.equal(clocks.at(-1),t);
  if(current.some((n,k)=>Math.abs(n-first[k])>.01))moved=true;
  const versions=actors.children.map(n=>n.instanceMatrix?.version);
  record.exhibit(t);
  assert.deepEqual(actors.children.map(n=>n.instanceMatrix?.version),versions);
  for(const n of actors.children)if(n.isInstancedMesh&&n.castShadow)assert.equal(n.instanceMatrix.version,0);
 }
 assert.ok(moved);
 record.exhibit(0);
 assert.deepEqual(pose(),first);
});
