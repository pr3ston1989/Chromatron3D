import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createOpticModelLoader} from '../src/optic-model-loader.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';

async function read(url){
 const bytes=await readFile(new URL(url));
 return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
}
function gem(group){
 let found;
 group.traverse(part=>{
  if(part.material?.name==='Resonance crystal'){
   assert.equal(found,undefined);
   found=part;
  }
 });
 return found;
}

test('both receiver LODs seat the eight authored cuts, with no change in beam interception',async()=>{
 const stock=await read(new URL('../assets/models/optical-bench/target.glb',import.meta.url));
 const precision=await read(new URL('../assets/models/precision/target.glb',import.meta.url));
 const cuts=new Set();
 const loader={
  loadAsync:read,
  load(url,ok){
   if(url==='normal'||url==='high')ok(url==='normal'?stock:precision);
   else read(url).then(ok);
  }
 };
 let ready;
 const optics=createOpticModelLoader(THREE,{modelUrls:{target:'normal'},detailUrls:{target:'high'},
  loader,onReady:type=>{if(type==='target')ready?.()}});
 const hue=new THREE.Color(0x10ff41);
 optics.load('target');
 optics.setPrecision(true);
 optics.load('target');
 for(const {deck} of CAMPAIGN_WORLDS){
  let loaded=new Promise(resolve=>{ready=resolve});
  const make=()=>optics.cloneOptic('target',hue,{deck});
  const fallback=make();
  assert.equal(gem(fallback).geometry,gem(precision.scene).geometry);
  await loaded;
  const model=make(),crystal=gem(model);
  const {geometry}=crystal;
  assert.notEqual(geometry,gem(fallback).geometry);
  assert.ok(geometry.index.count/3<=240);
  cuts.add(Array.from(geometry.attributes.position.array).join(','));
  for(const high of [false,true]){
   optics.setPrecision(high);
   const item=make(),jewel=gem(item);
   assert.equal(jewel.geometry,geometry);
   item.updateMatrixWorld(true);
   const bounds=new THREE.Box3().setFromObject(jewel);
   assert.ok(bounds.min.y<.4&&bounds.max.y>=1.25&&bounds.max.y<1.53);
   for(let i=0;i<8;i++){
    const dir=new THREE.Vector3(Math.cos(i*Math.PI/4),0,Math.sin(i*Math.PI/4));
    const ray=new THREE.Raycaster(new THREE.Vector3(0,.78,0).add(dir),dir.negate());
    const hit=ray.intersectObject(item,true)[0];
    assert.equal(hit?.object===jewel,true,deck+' at '+i);
    assert.ok(Math.abs((1-hit.distance)-.42)<.005,deck+' radius at '+i);
   }
   const off=jewel.material;
   optics.tint(item,hue,true,'target');
   assert.ok(jewel.material.userData.powered);
   assert.ok(jewel.material.color.equals(hue));
   assert.equal(crystal.material,off);
   optics.tint(item,hue,false,'target');
   assert.equal(jewel.material,off);
  }
 }
 assert.equal(cuts.size,8);
});
