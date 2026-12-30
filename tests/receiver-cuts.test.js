import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createOpticModelLoader} from '../src/optic-model-loader.js';
import {COLORS} from '../src/optics.js';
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
  assert.ok(Array.from(geometry.attributes.position.array).some((v,i)=>i%3===1&&Math.abs(v-.852)<1e-5));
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
   const mount=item.getObjectByName(deck==='drydock'?'Yard_target':'Collet');
   const jaw=mount.children.find(n=>n.material.userData.seatReturn);
   const lock=mount.children.find(n=>n.material.name==='Receiver lock');
   const idle=jaw.material;
   const box=new THREE.Box3().setFromObject(lock);
   assert.ok(box.min.y<.34&&box.max.y>.49,deck+' wraparound signal');
   assert.ok(new THREE.Box3().setFromObject(mount).max.y<.73,deck+' beam clearance');
   optics.tint(item,hue,true,'target');
   const shader={...THREE.ShaderLib.standard,uniforms:{}};
   jaw.material.onBeforeCompile(shader);
   assert.ok(shader.uniforms.seatReturn.value.g>idle.userData.seatReturn.g*3);
   const second=optics.cloneOptic('target',hue,{deck,energized:true}).getObjectByName(mount.name);
   assert.equal(jaw.material,second.children.find(n=>n.material.userData.seatReturn).material);
   assert.ok(jewel.material.userData.powered);
   assert.ok(jewel.material.color.equals(hue));
   assert.equal(crystal.material,off);
   optics.tint(item,hue,false,'target');
   assert.equal(jewel.material,off);
   assert.equal(jaw.material,idle);
  }
 }
 assert.equal(cuts.size,8);
});

test('incident windows report all eight masks independently of the required crystal and lock',async()=>{
 for(const root of ['optical-bench','precision']){
  const asset=await read(new URL('../assets/models/'+root+'/target.glb',import.meta.url));
  const loader=createOpticModelLoader(THREE,{modelUrls:{target:'target'},loader:{load:(_,ok)=>ok(asset)}});
  loader.load('target');
  const required=new THREE.Color(COLORS[1]),item=loader.cloneOptic('target',required);
  const meshes=[];
  item.traverse(n=>{if(n.isMesh)meshes.push(n)});
  const lens=meshes.find(n=>n.material.name==='Incident meter');
  const lock=meshes.find(n=>n.material.name==='Receiver lock');
  const shaders=new Set();
  for(let n=0;n<16;n++){
   const mask=n%8;
   loader.tint(item,required,mask===1,'target',mask);
   assert.equal(lens.material.color.getHex(),mask?Number('0x'+COLORS[mask].slice(1)):0x0b1622);
   assert.ok(gem(item).material.color.equals(required));
   assert.equal(lock.material.emissiveIntensity>0,mask===1);
   shaders.add(lens.material);
  }
  assert.equal(shaders.size,8);
  item.scale.set(1.05,1,1.05);
  item.updateMatrixWorld(true);
  const size=new THREE.Box3().setFromObject(item).getSize(new THREE.Vector3());
  assert.ok(size.x<1.30&&size.z<1.30);
  for(const a of [-1,1])for(const b of [-1,1]){
   const ray=new THREE.Raycaster(new THREE.Vector3(a*.52,2,b*.44),new THREE.Vector3(0,-1,0));
   assert.equal(ray.intersectObject(item,true)[0]?.object.material.name,'Incident meter');
  }
 }
});
