import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {batchFixedOptics} from '../src/fixed-optics.js';
import {createInstrumentPicker} from '../src/instrument-picker.js';
import {disposeGroupChildren} from '../src/dispose.js';
import {movable} from '../src/optics.js';

function setup(){
 const group=new THREE.Group(),geometry=new THREE.BoxGeometry();
 const metal=new THREE.MeshStandardMaterial(),gem=new THREE.MeshStandardMaterial({name:'Resonance crystal'});
 group.position.set(-5,1,1);
 function place(type,x){
  const piece={id:x,type};
  const socket=new THREE.Group();
  socket.userData.piece=piece;
  socket.position.x=x;
  group.add(socket);
  const fit=material=>{
   const mesh=new THREE.Mesh(geometry,material);
   mesh.castShadow=mesh.receiveShadow=mesh.userData.catalogMesh=true;
   mesh.userData.piece=piece;
   socket.add(mesh);
   return mesh;
  };
  return {piece,socket,shell:fit(metal),cut:fit(gem)};
 }
 const targets=[place('target',5),place('target',7),place('target',9)];
 const mirror=place('mirror',2);
 group.updateMatrixWorld(true);
 const all=()=>group.getObjectByName('Stationary optical fittings').children;
 return {group,metal,targets,mirror,all};
}

test('sharing opaque fixtures preserves world poses, exact picking, shadows and independent cut glass',()=>{
 const {group,targets,mirror,all}=setup();
 const batch=batchFixedOptics(THREE,group,movable,true);
 const [draw]=all();
 assert.equal(all().length,1);
 assert.equal(draw.count,3);
 assert.ok(draw.castShadow&&draw.receiveShadow&&mirror.shell.visible);
 assert.ok(targets.every(t=>!t.shell.visible&&t.cut.visible));
 assert.deepEqual(draw.userData.instances,targets.map(t=>t.piece));
 const picker=createInstrumentPicker(THREE);
 const ray=new THREE.Raycaster(new THREE.Vector3(2,1,7),new THREE.Vector3(0,0,-1));
 assert.equal(picker.pick(ray,targets.map(t=>t.shell)),targets[1].piece);
 const pose=new THREE.Matrix4();
 targets[1].socket.position.y=1.5;
 batch.settle(true);
 draw.getMatrixAt(1,pose);
 assert.ok(pose.premultiply(draw.matrixWorld).equals(targets[1].shell.matrixWorld));
 targets[1].socket.position.y=2;
 batch.settle(false);
 draw.getMatrixAt(1,pose);
 assert.ok(pose.premultiply(draw.matrixWorld).equals(targets[1].shell.matrixWorld));
 const v=draw.instanceMatrix.version;
 batch.settle(true);
 assert.equal(draw.instanceMatrix.version,v);
});

test('a changing meter regroups by material without drawing the old signal or disposing shared geometry',()=>{
 const {group,metal,targets,all}=setup();
 const batch=batchFixedOptics(THREE,group,movable);
 const active=new THREE.MeshBasicMaterial({color:0x00ff00});
 const first=all()[0];
 for(const index of [0,1]){
  targets[index].shell.material=active;
  batch.arrange();
  const shown=all().filter(m=>m.visible);
  assert.equal(shown.length,1);
  assert.equal(shown[0].count,2);
  assert.equal(shown[0].material,index?active:metal);
  assert.equal(targets.filter(t=>t.shell.visible).length,1);
 }
 for(const target of targets)target.shell.material=metal;
 batch.arrange();
 assert.equal(all().length,2);
 assert.equal(first.count,3);
 assert.ok(first.visible&&!all()[1].visible);
 let released=0;
 for(const draw of all())draw.addEventListener('dispose',()=>released++);
 assert.deepEqual(disposeGroupChildren(group),{geometries:0,materials:0});
 assert.equal(released,2);
});
