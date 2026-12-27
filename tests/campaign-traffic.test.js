import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {createCampaignTraffic,trafficProgress,stationFlights} from '../src/campaign-traffic.js';
import {createGroundContact} from '../src/scree.js';

test('background flybys leave a quiet interval and rail traffic parks in reduced motion',()=>{
 const flight={period:30,duration:10,offset:2};
 const rail={period:18,shuttle:true};
 assert.equal(trafficProgress(3,flight,false),.5);
 assert.equal(trafficProgress(10,flight,false),null);
 assert.equal(trafficProgress(31,flight,false),.3);
 assert.equal(trafficProgress(3,flight,true),null);
 assert.equal(trafficProgress(9,rail,false),1);
 assert.equal(trafficProgress(18,rail,false),0);
 assert.equal(trafficProgress(9,rail,true),0);
});

test('all campaign traffic models load and remain below the active puzzle during their entire route',async()=>{
 const loader=new GLTFLoader();
 const expected=['heliostat','grotto','frost','forge','abyss','sanctuary','observatory','shipyard'];
 const definitions=CAMPAIGN_WORLDS.filter(world=>world.traffic).concat(
  Object.entries(stationFlights).map(([id,traffic])=>({id,traffic})));
 assert.deepEqual(definitions.map(world=>world.id),expected);
 assert.equal(new Set(definitions.map(world=>world.traffic.model)).size,expected.length);
 for(const {id,traffic} of definitions){
  const source=await readFile(new URL('../assets/models/scenery/'+traffic.model+'.glb',import.meta.url));
  const asset=await loader.parseAsync(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength),'');
  const animated=createCampaignTraffic(THREE,asset.scene,traffic);
  const rotors=animated.root.children.filter(part=>part.name.startsWith('Rotor_'));
  const powered=id==='frost'||id==='sanctuary';
  assert.equal(rotors.length,powered?2:0,id+' engine count');
  if(powered){
   // Remove the changing fuselage pose so a rigid propeller cannot pass.
   const fuselage=animated.root.children.find(part=>!part.name.startsWith('Rotor_'));
   const localPoses=time=>{
    animated.update(time,false);
    const body=new THREE.Matrix4();
    fuselage.getMatrixAt(0,body);
    body.invert();
    return rotors.map(rotor=>{
     const pose=new THREE.Matrix4();
     rotor.getMatrixAt(0,pose);
     return pose.premultiply(body);
    });
   };
   const a=localPoses(0),b=localPoses(.1);
   for(let i=0;i<2;i++){
    const hub=m=>new THREE.Vector3().setFromMatrixPosition(m);
    assert.ok(hub(a[i]).distanceTo(hub(b[i]))<1e-4);
    assert.ok(Math.abs(b[i].elements[1])>.5);
   }
   assert.ok(b[0].elements[1]*b[1].elements[1]<0,'counter-rotating pair');
  }
  const casts=['heliostat','frost','sanctuary'].includes(id);
  assert.equal(Boolean(animated.shadow),casts);
  if(casts){
   const terrain=new THREE.MeshStandardMaterial();
   const api={...THREE,TextureLoader:class{load(){}}};
   createGroundContact(api,id,animated.shadow)(terrain,id+'-terrain','ground');
   const shader={uniforms:{}};
   terrain.onBeforeCompile(shader);
   assert.equal(terrain.defines.FLIGHT_SHADOW,1);
   assert.equal(shader.uniforms.flightCentre,animated.shadow.flightCentre);
  }
  assert.ok(animated.root.children.length>0,id+' has a modeled actor');
  const child=animated.root.children[0],first=new THREE.Matrix4(),next=new THREE.Matrix4();
  const shaders=animated.root.children.map(mesh=>{
   const shader={uniforms:{},vertexShader:'#include <beginnormal_vertex>\n#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'};
   mesh.material.onBeforeCompile(shader);
   if(traffic.motion)assert.match(shader.vertexShader,/objectNormal\./);
   assert.match(shader.fragmentShader,/inverseTransformDirection/);
   assert.equal(shader.uniforms.skylight.value.getHex(),traffic.glint);
   return shader;
  });
  animated.update(1,false);child.getMatrixAt(0,first);
  animated.update(3,false);child.getMatrixAt(0,next);
  if(casts)assert.ok(animated.shadow.flightCentre.value.w>0);
  assert.notDeepEqual(first.toArray(),next.toArray(),id+' moves');
  for(const shader of shaders)assert.equal(shader.uniforms.poseTime.value,3);
  const sampled=new THREE.Box3();
  for(let t=0;t<traffic.period;t+=.5){
   animated.update(t,false);
   if(!animated.root.visible)continue;
   for(const part of animated.root.children){
    part.geometry.computeBoundingBox();
    for(let i=0;i<part.count;i++){
     part.getMatrixAt(i,next);
     sampled.copy(part.geometry.boundingBox).applyMatrix4(next);
     assert.ok(sampled.max.y<-.6,id+' keeps its moving scenery below the tiles');
    }
   }
  }
  animated.update(9,true);
  if(casts)assert.equal(animated.shadow.flightCentre.value.w,0);
  for(const shader of shaders)assert.equal(shader.uniforms.poseTime.value,0);
  assert.equal(animated.root.visible,Boolean(traffic.shuttle));
  if(traffic.shuttle){
   child.getMatrixAt(0,first);
   animated.update(14,true);child.getMatrixAt(0,next);
   assert.deepEqual(first.toArray(),next.toArray(),id+' rail traffic stays at its berth');
  }
 }
});
