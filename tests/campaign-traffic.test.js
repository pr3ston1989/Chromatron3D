import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {createCampaignTraffic,trafficProgress,stationFlights} from '../src/campaign-traffic.js';
import {createGroundContact} from '../src/scree.js';
import {volumeSwitch} from '../src/scenic-light.js';
import {mothHinge} from '../src/traffic-effects.js';

test('moving highlights bind to their own GLB fittings, reuse instance data and disappear when paused',async()=>{
 const enabled=volumeSwitch(THREE),saved=enabled.value;
 const loader=new GLTFLoader(),point=new THREE.Vector3(),v=new THREE.Vector3();
 const specs=CAMPAIGN_WORLDS.filter(w=>w.traffic).map(w=>w.traffic).concat(Object.values(stationFlights));
 try{
  assert.equal(specs.length,8);
  for(const spec of specs){
   const bytes=await readFile(new URL('../assets/models/scenery/'+spec.model+'.glb',import.meta.url));
   const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
   const {root,update}=createCampaignTraffic(THREE,scene,spec);
   const lights=root.getObjectByName('Traffic lights');
   const {geometry,material}=lights;
   const body=root.children.find(p=>p.isInstancedMesh&&!p.name.startsWith('Rotor_'));
   assert.equal(geometry.attributes.transport,body.instanceMatrix);
   assert.equal(geometry.instanceCount,spec.count??1);
   assert.equal(material.depthTest,true);
   assert.equal(material.depthWrite,false);
   assert.ok(geometry.index.count/3*geometry.instanceCount<=64);
   const refs=root.children.filter(n=>n.isInstancedMesh&&/pilot lights|wing eyes|photophore|ore fragments/.test(n.material.name));
   for(let j=0;j<geometry.attributes.source.count;j+=4){
    point.fromBufferAttribute(geometry.attributes.source,j);
    let d=Infinity;
    for(const n of refs){
     const a=n.geometry.attributes.position;
     for(let i=0;i<a.count;i++)d=Math.min(d,point.distanceTo(v.fromBufferAttribute(a,i)));
    }
    assert.ok(d<.17,spec.model+' light is on the physical fitting');
   }
   if(spec.motion==='flutter'){
    const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
    refs[0].material.onBeforeCompile(shader);
    assert.ok(shader.vertexShader.includes(mothHinge)&&material.vertexShader.includes(mothHinge));
   }
   enabled.value=true;
   update(1.2,false);
   assert.ok(root.visible&&lights.visible);
   assert.equal(material.uniforms.seconds.value,1.2);
   update(1.2,true);
   assert.equal(lights.visible,false);
   if(!spec.shuttle){
    update(spec.duration-spec.offset+.1,false);
    assert.equal(lights.visible,false);
   }
   enabled.value=false;
   update(1.2,false);
   assert.ok(root.visible&&!lights.visible);
  }
 }finally{enabled.value=saved}
});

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
 const budgets=[2200,1100,2200,2600,1300,3300,2300,2200];
 const definitions=CAMPAIGN_WORLDS.filter(world=>world.traffic).concat(
  Object.entries(stationFlights).map(([id,traffic])=>({id,traffic})));
 assert.deepEqual(definitions.map(world=>world.id),expected);
 assert.equal(new Set(definitions.map(world=>world.traffic.model)).size,expected.length);
 for(const {id,traffic} of definitions){
  const source=await readFile(new URL('../assets/models/scenery/'+traffic.model+'.glb',import.meta.url));
  const asset=await loader.parseAsync(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength),'');
  const animated=createCampaignTraffic(THREE,asset.scene,traffic);
  const surfaces=animated.root.children.filter(n=>n.isInstancedMesh);
  const triangles=surfaces.reduce((sum,n)=>sum+n.geometry.index.count/3,0);
  assert.ok(triangles<=budgets[expected.indexOf(id)],id+' triangle budget');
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
  const shaders=surfaces.map(mesh=>{
   const shader={uniforms:{},vertexShader:'#include <beginnormal_vertex>\n#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'};
   mesh.material.onBeforeCompile(shader);
   if(traffic.motion)assert.match(shader.vertexShader,/objectNormal\./);
   assert.match(shader.fragmentShader,/inverseTransformDirection/);
   assert.equal(shader.uniforms.skylight.value.getHex(),traffic.glint);
   return shader;
  });
  const response=shaders.reduce((mask,shader)=>mask|shader.uniforms.flightFinish.value.reduce(
   (n,v,i)=>n+(v<<i),0),0);
  const coatings={observatory:2,heliostat:3,shipyard:1,sanctuary:5,frost:1,forge:8};
  assert.equal(response,coatings[id]??0,id+' matching optical response');
  if(traffic.motion){
   // The shoal turns in a travelling wave and the moths veer independently.
   // A rigid group moving sideways would not point along these tangents.
   const matrix=new THREE.Matrix4();
   for(let i=0;i<traffic.count;i++){
    const locate=t=>{
     animated.update(t,false);
     child.getMatrixAt(i,matrix);
     return new THREE.Vector3().setFromMatrixPosition(matrix).setY(0);
    };
    const velocity=locate(1.51).sub(locate(1.49)).normalize();
    locate(1.5);
    const forward=new THREE.Vector3(0,0,1).transformDirection(matrix).setY(0).normalize();
    assert.ok(velocity.dot(forward)>.999,id+' turn '+i);
   }
   for(let t=0;t<traffic.period;t+=.1){
    animated.update(t,false);
    if(!animated.root.visible)continue;
    const centres=[];
    for(let i=0;i<traffic.count;i++){
     child.getMatrixAt(i,matrix);
     const point=new THREE.Vector3().setFromMatrixPosition(matrix);
     for(const other of centres)
      assert.ok(point.distanceTo(other)>(id==='grotto'?2.5:1.75),id+' clearance at '+t);
     centres.push(point);
    }
   }
  }
  if(traffic.shuttle){
   const wheels=shaders.filter(s=>s.uniforms.axleRoll);
   assert.equal(wheels.length,2,'tyres and hubs');
   assert.equal(wheels[0].uniforms.axleRoll,wheels[1].uniforms.axleRoll);
   const angle=t=>{animated.update(t,false);return wheels[0].uniforms.axleRoll.value};
   const start=traffic.period-traffic.offset;
   const distance=new THREE.Vector3(...traffic.to).distanceTo(new THREE.Vector3(...traffic.from));
   assert.equal(Math.abs(angle(start)),0);
   assert.ok(Math.abs(angle(start+traffic.period*.5)*.35*traffic.scale+distance)<1e-6);
   assert.ok(Math.abs(angle(start+1)-angle(start+traffic.period-1))<1e-6);
   animated.update(2,true);
   assert.equal(Math.abs(wheels[0].uniforms.axleRoll.value),0);
  }
  animated.update(1,false);child.getMatrixAt(0,first);
  animated.update(3,false);child.getMatrixAt(0,next);
  if(casts)assert.ok(animated.shadow.flightCentre.value.w>0);
  assert.notDeepEqual(first.toArray(),next.toArray(),id+' moves');
  for(const shader of shaders)assert.equal(shader.uniforms.poseTime.value,3);
  const sampled=new THREE.Box3();
  for(let t=0;t<traffic.period;t+=.5){
   animated.update(t,false);
   if(!animated.root.visible)continue;
   for(const part of surfaces){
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

test('ion trails stay attached to the orbital engines and switch off with motion or quality',async()=>{
 const enabled=volumeSwitch(THREE),saved=enabled.value;
 try{
  for(const spec of Object.values(stationFlights)){
   const bytes=await readFile(new URL('../assets/models/scenery/'+spec.model+'.glb',import.meta.url));
   const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
   const {root,update}=createCampaignTraffic(THREE,scene,spec);
   const trail=root.getObjectByName('Ion exhaust');
   assert.equal(trail.geometry.instanceCount,spec.nozzles.length*16);
   const lights=root.children.find(p=>p.material.name.endsWith('pilot lights'));
   const position=lights.geometry.attributes.position;
   for(const nozzle of spec.nozzles){
    const point=new THREE.Vector3(...nozzle),v=new THREE.Vector3();
    let rim=0;
    for(let i=0;i<position.count;i++){
     v.fromBufferAttribute(position,i);
     if(Math.abs(point.z-v.z)<.001&&point.distanceTo(v)<.26)rim++;
    }
    assert.ok(rim>=8,'engine light surrounds the jet');
   }
   enabled.value=true;
   for(const t of [0,.28,2.4]){
    update(t,false);
    assert.equal(trail.visible,true);
    const matrix=new THREE.Matrix4();
    lights.getMatrixAt(0,matrix);
    assert.ok(matrix.elements.every((v,i)=>Math.abs(v-trail.matrix.elements[i])<1e-5));
   }
   update(3,true);
   assert.equal(trail.visible,false);
   enabled.value=false;
   update(3,false);
   assert.equal(trail.visible,false);
   assert.equal(root.visible,true);
  }
 }finally{enabled.value=saved}
});
