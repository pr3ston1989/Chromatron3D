import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CLASSIC_TYPE_NAMES} from '../src/classic-pieces.js';
import {createOpticModelLoader} from '../src/optic-model-loader.js';

const read=async url=>{
 const bytes=await readFile(new URL(url));
 return new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'');
};
const names=[...CLASSIC_TYPE_NAMES.slice(1),'spectralSwitch'];
const full=['wall','target','laser','mirror'];
function part(root,name){
 let found;
 root.traverse(n=>{if(n.material?.name===name)found=n});
 assert.ok(found,name);
 return found;
}

for(const deck of ["japan","greece","rome","nordic","cyber","steam","springs","ink"]){
 test(deck+' has 23 interchangeable models, with clearance at every bearing',async()=>{
  const {scene}=await read(new URL('../assets/models/workshops/court-'+deck+'.glb',import.meta.url));
  assert.equal(scene.children.length,names.length);
  for(const name of names){
   const item=scene.getObjectByName('Court_'+name);
   assert.ok(item,name);
   const metal=part(item,'Court metal');
   assert.ok(metal.geometry.attributes.color);
   const {uv,position}=metal.geometry.attributes;
   assert.equal(uv.count,position.count);
   const finishes=new Set();
   for(let j=0;j<uv.count;j++){
    const r=uv.getX(j),m=uv.getY(j);
    assert.ok(r>.15&&r<.8&&m>=0&&m<.9,name+' invalid metal finish');
    finishes.add(r.toFixed(3)+'/'+m.toFixed(3));
   }
   assert.ok(finishes.size>=3&&finishes.size<=5,name+' lacks a trim or cavity');
   let count=0,radius=0;
   item.traverse(o=>{
    if(!o.isMesh)return;
    const points=o.geometry.attributes.position;
    count+=o.geometry.index.count/3;
    for(let i=0;i<points.count;i++){
     radius=Math.max(radius,Math.hypot(points.getX(i),points.getZ(i)));
    }
   });
   assert.ok(count>0&&count<=(full.includes(name)&&name!=='wall'?4600:2400));
   const bounds=new THREE.Box3().setFromObject(item);
   assert.ok(Math.abs(bounds.min.y)<1e-5);
   if(name!=='wall')assert.ok(radius*1.05<.65,name+' '+radius);
   else assert.ok(bounds.max.x<.65&&bounds.min.x>-.65&&bounds.max.z<.65&&bounds.min.z>-.65);
  }
  const front=part(scene,'Silvered aperture').geometry.attributes.normal;
  assert.ok(front.getX(0)<-.95&&front.getY(0)>.27);
  const lens=new THREE.Box3().setFromObject(part(scene,'glow'));
  assert.ok(lens.min.z<-.4&&lens.min.y<.78&&lens.max.y>.78);
  const jewel=new THREE.Box3().setFromObject(part(scene,'Resonance crystal'));
  assert.ok(jewel.min.y<.78&&jewel.max.y>.78);
 });
}

test('one shared kit per court, independent lights and preserved optical cores',async()=>{
 const parts={};
 for(const name of names)parts[name]=await read(new URL('../assets/models/optical-bench/'+name+'.glb',import.meta.url));
 const loads=[],pending=[];
 const loader={
  load:(name,ready)=>ready(parts[name]),
  loadAsync:url=>{
   loads.push(url);
   const job=read(url);
   pending.push(job);
   return job;
  }
 };
 const catalog=createOpticModelLoader(THREE,{loader,modelUrls:Object.fromEntries(names.map(k=>[k,k]))});
 const color=new THREE.Color(0xff0000);
 for(const deck of ["japan","greece","rome","nordic","cyber","steam","springs","ink","japan"]){
  for(const type of names)catalog.load(type,deck);
  await Promise.all(pending);
  for(const type of names){
   if(type==='wall'){
    const walls=catalog.instanceWalls([{},{}],()=>new THREE.Vector3(),deck);
    assert.equal(part(walls,'Court metal').count,2);
    continue;
   }
   const create=()=>catalog.cloneOptic(type,color,{deck,incident:4});
   const model=create();
   assert.equal(model.userData.court,deck);
   const metal=part(model,'Court metal');
   assert.equal(metal.geometry,part(create(),'Court metal').geometry);
   const paint={...THREE.ShaderLib.standard,uniforms:{}};
   metal.material.onBeforeCompile(paint);
   assert.match(paint.vertexShader,/casingFinish=uv/);
   assert.match(paint.fragmentShader,/float roughnessFactor=casingFinish.x/);
   assert.match(paint.fragmentShader,/float metalnessFactor=casingFinish.y/);
   if(!full.includes(type)){
    assert.equal(model.children.length,parts[type].scene.children.length+1);
    assert.ok(model.getObjectByName('Court_'+type));
   }
   if(type==='target'){
    const powered=catalog.cloneOptic(type,color,{deck,energized:true,incident:1});
    for(const obj of [model,powered]){
     assert.equal(part(obj,'Resonance crystal').material.color.getHex(),color.getHex());
    }
    assert.equal(part(model,'Receiver lock').material.emissiveIntensity,0);
    assert.ok(part(powered,'Receiver lock').material.emissiveIntensity>1);
    assert.notEqual(part(model,'Incident meter').material.color.getHex(),
     part(powered,'Incident meter').material.color.getHex());
   }
  }
 }
 assert.equal(loads.length,8);
 assert.ok(loads.every(url=>url.includes('/workshops/court-')));
});

test('missing regional file falls back to the standard bench without a retry loop',async()=>{
 const stock=await read(new URL('../assets/models/optical-bench/laser.glb',import.meta.url));
 let attempts=0;
 const catalog=createOpticModelLoader(THREE,{loader:{
  loadAsync:async()=>{attempts++;throw new Error('offline')},
  load:(_,done)=>done(stock)
 }});
 catalog.load('laser','japan');
 await new Promise(resolve=>setImmediate(resolve));
 catalog.load('laser','japan');
 assert.ok(catalog.cloneOptic('laser',new THREE.Color(),{deck:'japan'}));
 assert.equal(attempts,1);
});

test('tray portraits follow the region, keep the filter mask and retain a default outside challenges',async()=>{
 const urls={mirror:'default', 'filter-2':'stock-green'};
 const catalog=createOpticModelLoader(THREE,{portraitUrls:urls});
 const icons=new Set();
 for(const deck of ["japan","greece","rome","nordic","cyber","steam","springs","ink"]){
  for(const key of ['mirror','splitter','bender','filter-1','filter-2','filter-4','multiFilter','doppler',
   'mobileTeleporter','primaryLogicGate','logicGate','complementor','dualReflector','tangler','quadBender','prism','spectralSwitch']){
   const image=deck+'-'+key;
   const data=await readFile(new URL('../assets/models/workshops/portraits/'+image+'.webp',import.meta.url));
   assert.equal(data.toString('ascii',8,12),'WEBP');
   assert.ok(data.length>900);
   icons.add(data.toString('base64'));
   const [type,mask]=key.split('-');
   urls[image]=image;
   assert.equal(catalog.portraitPath(type,Number(mask),deck),image);
  }
 }
 assert.equal(icons.size,136);
 assert.equal(catalog.portraitPath('mirror',0),'default');
 assert.equal(catalog.portraitPath('filter',2,'polar'),'stock-green');
});
