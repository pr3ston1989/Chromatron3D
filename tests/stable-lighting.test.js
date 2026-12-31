import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createBeamBuffers} from '../src/beam-batching.js';
import {renderLaserFX} from '../src/laser-vfx.js';
import {compactPointLights} from '../src/point-light-loop.js';
import {QUALITY_PROFILES} from '../src/visual-quality.js';
import {COLORS} from '../src/optics.js';
import {disposeGroupChildren} from '../src/dispose.js';

test('ray interruptions never change the light count used in the scene program key',()=>{
 const group=new THREE.Group(),cache=createBeamBuffers({fixedLightSlots:true});
 const source={id:1,type:'laser',x:0,y:0,rot:2,color:4};
 const point=(x,y,h)=>new THREE.Vector3(x,h,y);
 const beam=Array.from({length:12},(_,x)=>({x,y:0,nx:x+1,ny:0,color:4}));
 const hits=[{x:12,y:0,nx:12.5,ny:0,color:4}];
 for(const quality of ['ultra','balanced','performance','cinematic']){
  const profile=QUALITY_PROFILES[quality];
  for(const on of [true,false,true]){
   const args=[on?beam:[],[source],new Map(),COLORS,point,profile,on?hits:[],null];
   const lit=renderLaserFX(THREE,group,...args,cache);
   const stock=new THREE.Group();
   const reference=renderLaserFX(THREE,stock,...args);
   const slots=group.children.filter(o=>o.isPointLight&&o.visible);
   const describe=o=>[o.position.toArray(),o.color.getHex(),o.intensity,o.distance,o.decay];
   assert.equal(slots.length,profile.maxBeamLights+profile.maxOpticLights);
   assert.equal(lit.dynamicLightCount,reference.dynamicLightCount);
   assert.deepEqual(slots.filter(o=>o.intensity>0).map(describe),stock.children.filter(o=>o.isPointLight).map(describe));
   assert.ok(slots.every((o,i)=>o===cache.lights[i]));
   assert.ok(slots.slice(lit.dynamicLightCount).every(o=>o.intensity===0));
   lit.dispose();
   reference.dispose();
   disposeGroupChildren(group);
   disposeGroupChildren(stock);
   assert.ok(cache.lights.every(o=>!o.parent));
  }
 }
 cache.dispose();
 assert.equal(cache.lights.length,0);
});

test('the point-light loop keeps shadow samplers and all other light types intact',()=>{
 const chunk=THREE.ShaderChunk.lights_fragment_begin;
 const compact=compactPointLights(chunk);
 assert.notEqual(compact,chunk);
 assert.ok(compact.includes('if(directLight.visible)'));
 assert.match(compact,/if\(reach>0\.&&dot\(offsetToLamp,offsetToLamp\)>reach\*reach\*1\.00001\)continue;\s*getPointLightInfo/);
 assert.ok(compact.includes('getPointLightInfo(pointLight,geometryPosition,directLight)'));
 const start=chunk.indexOf('#pragma unroll_loop_start'),end=chunk.indexOf('#pragma unroll_loop_end')+'#pragma unroll_loop_end'.length;
 assert.ok(compact.includes(chunk.slice(start,end)));
 assert.ok(compact.endsWith(chunk.slice(end)));
 assert.equal(compactPointLights('no point lights'),'no point lights');
});
