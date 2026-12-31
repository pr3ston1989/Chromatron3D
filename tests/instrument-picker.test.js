import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createInstrumentPicker} from '../src/instrument-picker.js';

test('picking agrees with Three for overlapping, tilted and instanced surfaces',()=>{
 const picker=createInstrumentPicker(THREE);
 const geometry=new THREE.BoxGeometry(1,.8,.25);
 const material=new THREE.MeshBasicMaterial();
 const walls=new THREE.InstancedMesh(geometry,material,2);
 walls.userData.instances=[{id:'a'},{id:'b'}];
 walls.setMatrixAt(0,new THREE.Matrix4().makeRotationY(.8).setPosition(-.9,0,0));
 walls.setMatrixAt(1,new THREE.Matrix4().makeRotationY(-.8).setPosition(.9,0,0));
 walls.rotation.z=.12;
 const glass=new THREE.Mesh(geometry,material);
 glass.rotation.set(.7,-.35,.2);
 glass.userData.piece={id:'glass'};
 const twin=glass.clone();
 twin.userData.piece={id:'twin'};
 const surfaces=[walls,glass,twin];
 for(const item of surfaces)item.updateMatrixWorld();
 const ray=new THREE.Raycaster();
 const seen=new Set();
 for(const x of [-3,0,3])for(let i=-16;i<=16;i++)for(let j=-7;j<=7;j++){
  ray.ray.origin.set(x,.85,3);
  ray.ray.direction.set(i/10,j/10,0).sub(ray.ray.origin).normalize();
  const hit=ray.intersectObjects(surfaces,false)[0];
  const expected=hit?.object.userData.instances?.[hit.instanceId]??hit?.object.userData.piece??null;
  assert.equal(picker.pick(ray,surfaces),expected);
  seen.add(expected?.id);
 }
 assert.deepEqual(seen,new Set([undefined,'a','b','glass']));
});

test('picking skips distant geometry and follows live transforms and changes to the tray',()=>{
 const picker=createInstrumentPicker(THREE);
 const ray=new THREE.Raycaster(new THREE.Vector3(0,0,5),new THREE.Vector3(0,0,-1));
 const mesh=new THREE.Mesh(new THREE.BoxGeometry());
 const piece=mesh.userData.piece={id:'mirror'};
 let checks=0;
 mesh.raycast=function(...args){
  checks++;
  THREE.Mesh.prototype.raycast.apply(this,args);
 };
 const move=x=>{mesh.position.x=x;mesh.updateMatrixWorld()};
 move(1);
 assert.equal(picker.pick(ray,[mesh]),null);
 assert.equal(checks,0);
 move(0);
 assert.equal(picker.pick(ray,[mesh],true),piece);
 assert.equal(picker.pick(ray,[mesh]),piece);
 picker.invalidate();
 assert.equal(picker.pick(ray,[]),null);
 picker.invalidate();
 move(2);
 assert.equal(picker.pick(ray,[mesh]),null);
});
