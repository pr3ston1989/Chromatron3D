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

test('one reusable glint draw preserves edge masks, light pools and particles across moves',()=>{
 const group=new THREE.Group(),cache=createBeamBuffers();
 const make=n=>{
  const beams=rows(n);
  const targets=Array.from({length:n},(_,y)=>({type:'target',id:y,x:14,y,color:7}));
  const received=new Map(targets.map(({id})=>[id,7]));
  const hits=targets.map(({y})=>({x:14,y,nx:14.5,ny:y,color:7}));
  return renderLaserFX(THREE,group,beams,targets,received,COLORS,point,{},hits,null,cache);
 };
 let fx=make(5);
 const glints=group.getObjectByName('laser-glints');
 assert.equal(glints.geometry.instanceCount,10);
 assert.equal(cache.effects.size,4);
 const snapshot=Array.from(cache.effects.values(),m=>[m,m.geometry,m.material]);
 const signal=glints.geometry.attributes.signal;
 fx.update(.8);
 fx.preview({dim:new Set([edgeId(14,0,14.5,0)])});
 assert.equal(signal.getW(0),0);
 assert.ok(signal.getW(1)>0&&signal.getW(5)>0);
 fx.dispose();
 disposeGroupChildren(group);
 assert.ok(snapshot.every(([m])=>!m.parent));
 fx=make(1);
 assert.equal(glints.geometry.instanceCount,2);
 assert.ok(signal.getW(0)>0);
 assert.equal(glints.material.uniforms.pulse.value,0);
 assert.equal(group.getObjectByName('receiver-caustics').geometry.drawRange.count,6);
 // Two photons on either side of the crystal, including the half-cell to the rim.
 assert.equal(group.getObjectByName('laser-photons').geometry.drawRange.count,4);
 assert.equal(group.getObjectByName('laser-sparks').geometry.drawRange.count,20);
 let destroyed=0;
 for(const [m,g,mat] of snapshot){
  assert.ok(m.visible&&m.parent===group&&m.geometry===g&&m.material===mat);
  g.addEventListener('dispose',()=>destroyed++);
  mat.addEventListener('dispose',()=>destroyed++);
 }
 cache.dispose();
 cache.dispose();
 assert.equal(destroyed,8);
 assert.equal(cache.effects.size,0);
});

test('a dark board parks its lamp cameras and a new wavelength restores their full power',()=>{
 const group=new THREE.Group(),cache=createBeamBuffers();
 const sample=(mask,limit)=>renderLaserFX(THREE,group,rows(1).map(s=>({...s,color:mask})),
  [],new Map(),COLORS,point,{maxBeamLights:limit},[],null,cache);
 const first=sample(1,4);
 const [lamp]=cache.lights;
 assert.equal(cache.lights.length,4);
 const camera=lamp.shadow.camera;
 const power=lamp.intensity;
 first.dispose();
 assert.ok(cache.lights.every(l=>l.parent===null));
 const low=sample(2,0);
 assert.equal(low.dynamicLightCount,0);
 low.dispose();
 const second=sample(4,1);
 assert.equal(second.dynamicLightCount,1);
 assert.equal(group.children.find(c=>c.isPointLight),lamp);
 assert.equal(lamp.shadow.camera,camera);
 assert.equal(lamp.color.getHexString(),COLORS[4].slice(1));
 assert.equal(lamp.intensity,power);
 assert.equal(lamp.distance,4.3);
 assert.equal(lamp.decay,2);
 cache.dispose();
 assert.equal(cache.lights.length,0);
});
