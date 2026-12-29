import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {firstInBeam} from '../src/board-symbols.js';
import {COLORS,DX,DY,trace} from '../src/optics.js';
import {lightBench} from '../src/bench-light.js';
import {createOpticModelLoader} from '../src/optic-model-loader.js';
import {loadWorkshop} from '../src/optical-workshops.js';
import {createCollectorField} from '../src/collector-field.js';

test('laser readout follows the first occupied cell, including transmitting targets',()=>{
 for(let rot=0;rot<8;rot++){
  const at=d=>({x:7+DX[rot]*d,y:7+DY[rot]*d});
  const source={...at(0),type:'laser',color:1,rot};
  const near={...at(2),type:'target',color:1,id:2};
  const far={...at(6),type:'wall',id:3};
  const pieces=[far,source,{...at(1),type:'mirror',inTray:true},near,{...at(-1),type:'wall'}];
  assert.equal(firstInBeam(source,pieces,15),near);
  assert.equal(trace(pieces).received.get(2),1);
  near.inTray=true;
  assert.equal(firstInBeam(source,pieces,15),far);
  far.inTray=true;
  assert.equal(firstInBeam(source,pieces,15),null);
  assert.equal(firstInBeam({...source,...at(7)},pieces,15),null);
 }
});

const read=async url=>{
 const bytes=await readFile(new URL(url));
 return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
};

test('eight jackets with readable sights share metal per colour and leave the emission axis clear',async()=>{
 const base=await read(new URL('../assets/models/optical-bench/laser.glb',import.meta.url));
 const yard=await read(new URL('../assets/models/scenery/shipyard-tooling.glb',import.meta.url));
 const loader={load:(url,ok)=>ok(url==='laser'?base:yard),loadAsync:read};
 const optics=createOpticModelLoader(THREE,{loader,modelUrls:{laser:'laser'}});
 optics.load('laser');
 const profiles=new Set();
 for(const {deck} of CAMPAIGN_WORLDS){
  const make=color=>optics.cloneOptic('laser',new THREE.Color(COLORS[color]),{deck});
  make(1);
  if(deck!=='drydock')await loadWorkshop(deck,loader);
  const lamp=color=>make(color).getObjectByName(deck==='drydock'?'Yard_laser':'Lamp');
  const red=lamp(1),blue=lamp(4);
  const sight=part=>part.children.find(n=>n.material.name==='Emitter sight');
  const metal=part=>part.children.find(n=>n.material.userData.sightColor).material;
  assert.equal(sight(red).material.emissive.getHexString(),COLORS[1].slice(1));
  assert.equal(sight(blue).material.emissive.getHexString(),COLORS[4].slice(1));
  assert.equal(sight(red).geometry,sight(blue).geometry);
  assert.equal(metal(red),metal(lamp(1)));
  assert.notEqual(metal(red),metal(blue));
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  metal(red).onBeforeCompile(shader);
  assert.equal(shader.uniforms.sightColor.value.getHexString(),COLORS[1].slice(1));
  red.updateWorldMatrix(true,true);
  const ray=new THREE.Raycaster(new THREE.Vector3(0,.78,0),new THREE.Vector3(0,0,-1));
  assert.equal(ray.intersectObject(red).length,0,deck);
  for(const x of [-.135,0,.135]){
   ray.set(new THREE.Vector3(x,2,-.106+Math.abs(x)*1.18),new THREE.Vector3(0,-1,0));
   assert.equal(ray.intersectObject(red)[0]?.object.material.name,'Emitter sight',deck);
  }
  profiles.add(new THREE.Box3().setFromObject(red).getSize(new THREE.Vector3()).toArray().join(','));
 }
 assert.equal(profiles.size,8);
});

test('lighting follows the authored shadows and resets even when switching from a furnace to orbit',()=>{
 const field=createCollectorField(THREE,new THREE.Group(),{cells:15,tileSize:1.3,palette:COLORS});
 const key=new THREE.DirectionalLight(),fill=new THREE.PointLight(),hemi=new THREE.HemisphereLight(),ambient=new THREE.AmbientLight();
 const support=new THREE.MeshStandardMaterial(), shader={...THREE.ShaderLib.standard,uniforms:{}};
 field.lightSupport(support);
 support.onBeforeCompile(shader);
 const glass=field.group.getObjectByName('collector-membrane').material.uniforms.glassTint;
 const apply=art=>{
  field.setBiome(art.id);
  const fog=lightBench(art,key,fill,hemi,ambient);
  assert.ok(fog>0&&fog<.02);
  const slope=art.traffic?.shadow?.sun;
  if(slope){
   assert.ok(Math.abs(key.position.x/key.position.y-slope[0])<.00001);
   assert.ok(Math.abs(key.position.z/key.position.y-slope[1])<.00001);
  }
  return [fog,glass.value.getHex(),shader.uniforms.bayTint.value.getHex(),hemi.color.getHex(),
   hemi.groundColor.getHex(),key.color.getHex(),...key.position.toArray(),key.intensity,ambient.intensity,
   ...fill.position.toArray(),fill.color.getHex(),fill.intensity];
 };
 const values=CAMPAIGN_WORLDS.map(apply);
 for(const i of [1,2,4])assert.equal(new Set(values.map(v=>v[i])).size,8);
 for(const [i,art] of CAMPAIGN_WORLDS.entries())assert.deepEqual(apply(art),values[i]);
});
