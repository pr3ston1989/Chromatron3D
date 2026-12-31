import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createBeamBuffers} from '../src/beam-batching.js';
import {edgeId} from '../src/beam-forecast.js';
import {renderLaserFX} from '../src/laser-vfx.js';
import {disposeGroupChildren} from '../src/dispose.js';
import {COLORS} from '../src/optics.js';

const point=(x,y,h)=>new THREE.Vector3(x,h,y);
const rows=n=>Array.from({length:n},(_,y)=>Array.from({length:14},(_,x)=>({x,y,nx:x+1,ny:y,color:7}))).flat();
function scene(){
 const group=new THREE.Group(),cache=createBeamBuffers();
 let fx;
 const trace=(n,biome='garden')=>{
  fx?.dispose();
  disposeGroupChildren(group);
  fx=renderLaserFX(THREE,group,rows(n),[],new Map(),COLORS,point,{biome},[],null,cache);
  return {fx,core:group.children.find(c=>c.renderOrder===9)};
 };
 return {group,trace,cache};
}

test('reused laser meshes reset coverage and exposure and draw only the live range',()=>{
 const {trace,cache}=scene();
 const {core,fx}=trace(10);
 const {material,geometry}=core;
 const route=geometry.attributes.route;
 fx.preview({dim:new Set([edgeId(0,0,1,0)])});
 assert.equal(route.getY(0),1);
 assert.ok(material.uniforms.uHighlight.value<1);
 assert.equal(trace(0).core,undefined);
 assert.equal(core.parent,null);
 assert.equal(trace(1).core,core);
 assert.equal(core.geometry,geometry);
 assert.equal(core.geometry.attributes.route,route);
 assert.equal(route.getY(0),0);
 assert.equal(core.geometry.drawRange.count,6);
 assert.equal(material.uniforms.uHighlight.value,1);
 assert.equal(material.uniforms.uCrowding.value,0);
 geometry.computeBoundingSphere();
 assert.equal(geometry.boundingSphere.center.z,0);
 const frost=trace(2,'frost').core;
 assert.equal(frost.material.defines.ICE_WHITE,1);
 assert.notEqual(frost.material,material);
 assert.equal(trace(8).core.geometry,geometry);
 assert.equal(cache.meshes.size,6);
});

test('growing the range retires only the small buffers and exiting releases all parked layers once',()=>{
 const {group,trace,cache}=scene();
 const {core}=trace(1);
 const first=core.geometry;
 let buffers=0,materials=0;
 first.addEventListener('dispose',()=>buffers++);
 assert.equal(trace(4).core,core);
 assert.equal(buffers,1);
 assert.notEqual(core.geometry,first);
 assert.equal(core.geometry.drawRange.count,24);
 trace(1,'frost');
 for(const m of cache.meshes.values()){
  m.geometry.addEventListener('dispose',()=>buffers++);
  m.material.addEventListener('dispose',()=>materials++);
 }
 cache.dispose();
 cache.dispose();
 assert.equal(buffers,7);
 assert.equal(materials,6);
 assert.equal(cache.meshes.size,0);
 assert.equal(group.getObjectByName('batched-laser-ribbon'),undefined);
});
