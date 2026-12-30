import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createOpticContactShadows} from '../src/optic-contact-shadows.js';
import {CLASSIC_TYPE_NAMES} from '../src/classic-pieces.js';
import atlas from '../assets/models/optical-bench/floor-visibility.json' with {type:'json'};

test('a single instanced contact layer anchors all optical pieces',()=>{
 const world=new THREE.Group();
 const shadows=createOpticContactShadows(THREE,world,{tileSize:1.3,half:7});
 assert.equal(world.children.length,1);
 assert.equal(shadows.mesh.isInstancedMesh,true);
 assert.equal(shadows.mesh.count,0);
 const count=shadows.update([
  {type:'mirror',x:4,y:5,inTray:false},
  {type:'laser',x:2,y:7,inTray:false},
  {type:'wall',x:9,y:9,inTray:false},
  {type:'filter',x:7,y:7,inTray:true}
 ]);
 assert.equal(count,3);
 assert.equal(shadows.mesh.count,3);
 const m=new THREE.Matrix4();
 shadows.mesh.getMatrixAt(0,m);
 const position=new THREE.Vector3().setFromMatrixPosition(m);
 assert.ok(Math.abs(position.x+3.9)<.0001);
 assert.ok(Math.abs(position.z+2.6)<.0001);
 assert.ok(Math.abs(position.y-.018)<.0001);
 assert.equal(shadows.mesh.material.transparent,true);
 assert.equal(shadows.mesh.material.depthWrite,false);
 assert.equal(shadows.texture.format,THREE.RedFormat);
 assert.ok(shadows.texture.image.data.length<=64*1024);
 shadows.dispose();
 assert.equal(world.children.length,0);
});

test('all Blender footprints have a dark core, a transparent gutter and a stable row through rotation',()=>{
 const types=[...CLASSIC_TYPE_NAMES.slice(1),'spectralSwitch'];
 const rows=Object.keys(atlas.tiles);
 assert.deepEqual(rows.toSorted(),types.toSorted());
 const shadows=createOpticContactShadows(THREE,new THREE.Group());
 const {texture,mesh}=shadows;
 const {width:w,height,data}=texture.image;
 assert.equal(height,w*types.length);
 const pieces=types.map(type=>({type,x:7,y:7,rot:0}));
 shadows.update(pieces);
 const attr=mesh.geometry.getAttribute('contactRow');
 for(const [i,type] of types.entries()){
  const index=attr.getX(i);
  assert.equal(rows[index],type);
  const tile=data.subarray(index*w*w,(index+1)*w*w);
  assert.ok(tile[(w+1)*w/2]>180,type);
  for(let n=0;n<w;n++){
   assert.equal(tile[n]+tile[w*w-1-n]+tile[n*w]+tile[n*w+w-1],0,type);
  }
 }
 shadows.update(pieces.map(p=>({...p,rot:2})).reverse());
 assert.equal(texture,shadows.texture);
 const matrix=new THREE.Matrix4();
 for(const [i,type] of types.reverse().entries()){
  assert.equal(rows[attr.getX(i)],type);
  mesh.getMatrixAt(i,matrix);
  const x=new THREE.Vector3(1,0,0).transformDirection(matrix);
  assert.ok((type==='wall'?x.x:x.z)>.999,type);
 }
 shadows.dispose();
});
test('shadow count follows level and tray changes without allocating new meshes',()=>{
 const world=new THREE.Group();
 const shadows=createOpticContactShadows(THREE,world,{maxPieces:2});
 const same=shadows.mesh;
 assert.equal(shadows.update([{x:1,y:1},{x:2,y:2},{x:3,y:3}]),2);
 assert.equal(shadows.update([{x:1,y:1,inTray:true},{x:2,y:2,inTray:false}]),1);
 assert.equal(shadows.update([]),0);
 assert.equal(shadows.mesh,same);
 shadows.dispose();
});
