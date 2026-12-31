import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {mountRealMirror} from '../src/mirror-reflections.js';

for(const size of [160,320,512]){
 test('mirror '+size+' keeps every sample and skips only disjoint reflections',()=>{
  const world=new THREE.Scene(),camera=new THREE.PerspectiveCamera(54,16/9,.1,100);
  camera.position.set(.5,.2,9);
  camera.lookAt(0,0,0);
  camera.updateMatrixWorld();
  const insert=new THREE.PlaneGeometry(.86,.43);
  const surface=new THREE.MeshBasicMaterial();
  surface.name='Silvered aperture';
  function mirror(x,z,yaw){
   const head=new THREE.Group();
   head.add(new THREE.Mesh(insert,surface));
   head.rotation.set(.01,yaw,.49);
   head.position.set(x,0,z);
   world.add(head);
   return mountRealMirror(THREE,head,size);
  }
  const main=mirror(0,0,0),inside=mirror(0,1.3,Math.PI),outside=mirror(6,1.3,Math.PI);
  const marker=new THREE.BoxGeometry(.15,.15,.15);
  marker.computeBoundingSphere();
  const off=new THREE.Mesh(marker,surface),child=new THREE.Mesh(marker,surface);
  off.position.set(6,0,2);
  off.layers.enable(5);
  world.add(off);
  child.position.set(-6,0,0);
  off.add(child);
  const depth=child.clone(false);
  depth.userData.shoreDepth=true;
  depth.layers.enable(5);
  off.add(depth);
  const drifting=off.clone(false);
  drifting.frustumCulled=false;
  world.add(drifting);
  world.updateMatrixWorld();
  const original=world.onBeforeRender,passes=[];
  let target=null;
  const renderer={
   xr:{enabled:false},shadowMap:{autoUpdate:true},state:{buffers:{depth:{setMask(){}}}},
   getRenderTarget:()=>target,setRenderTarget:t=>{target=t},
   render(scene,eye){
    scene.onBeforeRender(this,scene,eye,target);
    passes.push(target);
    assert.equal(scene.matrixWorldAutoUpdate,false);
    assert.equal(target.scissorTest,true);
    assert.deepEqual(target.viewport.toArray(),[0,0,size,size]);
    const box=target.scissor.clone();
    assert.ok(box.z<size*.23&&box.w<size*.23);
    const m=eye===main.camera?main:inside;
    const pos=m.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
     const uv=new THREE.Vector3().fromBufferAttribute(pos,i)
      .applyMatrix4(m.material.uniforms.textureMatrix.value).multiplyScalar(size);
     assert.ok(uv.x>=box.x+2&&uv.x<=box.x+box.z-2);
     assert.ok(uv.y>=box.y+2&&uv.y<=box.y+box.w-2);
    }
    if(m===main){
     assert.equal(off.layers.mask,0);
     assert.equal(child.layers.mask,1);
     assert.equal(depth.layers.mask,0);
     assert.equal(drifting.layers.mask,33);
     outside.onBeforeRender(this,scene,eye);
     inside.onBeforeRender(this,scene,eye);
     assert.equal(target,main.getRenderTarget());
     assert.ok(target.scissorTest&&target.scissor.equals(box));
    }
   }
  };
  main.onBeforeRender(renderer,world,camera);
  assert.deepEqual(passes,[main.getRenderTarget(),inside.getRenderTarget()]);
  assert.equal(target,null);
  assert.ok(renderer.shadowMap.autoUpdate);
  outside.onBeforeRender(renderer,world,camera); // Back face, no recursive scene callback.
  assert.equal(passes.length,2);
  assert.equal(world.onBeforeRender,original);
  assert.equal(world.matrixWorldAutoUpdate,true);
  assert.equal(off.layers.mask,33);
  assert.equal(depth.layers.mask,33);
  renderer.render=function(scene,eye){
   scene.onBeforeRender(this,scene,eye,target);
   assert.equal(off.layers.mask,0);
   throw Error('interrupted pass');
  };
  assert.throws(()=>main.onBeforeRender(renderer,world,camera),/interrupted pass/);
  assert.equal(off.layers.mask,33);
  assert.equal(depth.layers.mask,33);
  assert.equal(world.onBeforeRender,original);
  for(const m of [main,inside,outside]){
   assert.equal(m.getRenderTarget().scissorTest,false);
   assert.deepEqual(m.getRenderTarget().scissor.toArray(),[0,0,size,size]);
   m.dispose();m.geometry.dispose();
  }
  marker.dispose();insert.dispose();surface.dispose();
 });
}
