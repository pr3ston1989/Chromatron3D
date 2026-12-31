import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {opticShadowWindow} from '../src/optic-shadow-window.js';
import {enqueueOpticTween} from '../src/optic-tween-clock.js';

function rig(size){
 const scene=new THREE.Group(),group=new THREE.Group();
 const light=new THREE.DirectionalLight();
 light.position.set(-8,16,12);
 scene.add(group,light,light.target);
 scene.updateMatrixWorld(true);
 const shadow=light.shadow;
 Object.assign(shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:.5,far:68});
 shadow.camera.updateProjectionMatrix();
 shadow.updateMatrices(light);
 const map=shadow.map=new THREE.WebGLRenderTarget(size,size);
 const shadowMap={enabled:true,needsUpdate:true,autoUpdate:false};
 const range=opticShadowWindow({shadowMap},light,group);
 function bodyAt(x,z){
  const body=new THREE.Group();
  body.userData.piece={};
  const head=new THREE.Mesh(new THREE.BoxGeometry(1.7,1,.32));
  body.add(head);
  head.position.y=.73;
  body.position.set(x,.22,z);
  group.add(body);
  return body;
 }
 function draw(tweens=[]){
  const clipped=range.prepare(tweens);
  if(!shadowMap.needsUpdate)return 'skipped';
  shadowMap.needsUpdate=false;
  if(!clipped)return 'full';
  const {x,y,z,w}=clipped.scissor;
  clipped.scissorTest=false;
  return {x,y,w:z,h:w};
 }
 function bounds(body){
  return new THREE.Box3().setFromObject(body).applyMatrix4(shadow.matrix);
 }
 function covers(rect,...boxes){
  for(const {min,max} of boxes){
   assert.ok(rect.x<=min.x*size && rect.y<=min.y*size);
   assert.ok(rect.x+rect.w>=max.x*size && rect.y+rect.h>=max.y*size);
  }
 }
 return {group,range,bodyAt,draw,bounds,covers,shadowMap};
}

for(const size of [1536,3072]){
 test('PCF '+size+': place, displace, rotate and return leave no stale silhouettes',()=>{
  const {group,range,bodyAt,draw,bounds,covers}=rig(size);
  assert.equal(draw(),'full');
  assert.equal(draw(),'skipped');
  const body=bodyAt(-8,3),head=body.children[0];
  range.touch(body);
  range.request();
  const first=bounds(body);
  const added=draw();
  covers(added,first);
  assert.ok(added.w*added.h<size*size*.01);
  body.position.x=8.5;
  range.settle({kind:'move',object:body});
  const moved=bounds(body);
  covers(draw(),first,moved);
  head.rotation.y=Math.PI/4;
  range.settle({kind:'rotate',object:head});
  const turned=bounds(body);
  covers(draw(),moved,turned);
  group.remove(body);
  range.touch(body);
  range.request();
  covers(draw(),turned);
  assert.equal(draw(),'skipped');
 });
}

test('simultaneous turns, a pending slide, and a delayed final frame share consistent bounds',()=>{
 const {range,bodyAt,draw,bounds,covers,shadowMap}=rig(3072);
 const a=bodyAt(-7,-3),b=bodyAt(6,4),c=bodyAt(0,8);
 assert.equal(draw(),'full');
 const old=[a,b,c].map(bounds);
 const turns=[a,b].map(body=>({object:body.children[0],kind:'rotate',from:0,to:-Math.PI/2,duration:150}));
 let finish;
 const queue=[];
 for(const turn of turns)enqueueOpticTween(queue,turn,f=>{finish=f},range.settle);
 finish();
 assert.equal(queue.length,1);
 c.position.set(-6,.22,6);
 queue.push({kind:'move',object:c});
 covers(draw(queue),...old,...[a,b,c].map(bounds));
 range.settle(queue.shift());
 shadowMap.needsUpdate=true;
 assert.equal(draw(queue),'full');
 shadowMap.enabled=false;
 range.request();
 assert.equal(draw(),'skipped');
 shadowMap.enabled=true;
 shadowMap.needsUpdate=true;
 assert.equal(draw(),'full');
 assert.equal(draw(),'skipped');
});
