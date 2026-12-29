import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {loadWorkshop,mountVerge,workshopPaint} from '../src/optical-workshops.js';
import {createOpticModelLoader} from '../src/optic-model-loader.js';
import {createOpticIllumination} from '../src/optic-illumination.js';
import {CLASSIC_TYPE_NAMES} from '../src/classic-pieces.js';

const decks=CAMPAIGN_WORLDS.map(w=>w.deck).filter(deck=>deck!=='drydock');
const fittings={laser:'Lamp',target:'Collet',filter:'Wheel',splitter:'Fork',mirror:'Pivot',occupiedSquare:'Shoe'};
const budget={Verge:2500,Lamp:900,Collet:1100,Pivot:500,Shoe:300,Wheel:420,Fork:420};
const read=async url=>{
 const bytes=await readFile(new URL(url));
 return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
};

test('all fifteen fitted housings have a clear axis and a single shaded surface with valid finish slots',async()=>{
 const {scene}=await read(new URL('../assets/models/workshops/drive-housings.glb',import.meta.url));
 const names=CLASSIC_TYPE_NAMES.filter(t=>!(t in fittings)&&t!=='wall'&&t!=='empty');
 assert.equal(names.length,15);
 assert.equal(scene.children.length,names.length);
 const coats=new Set();
 for(const name of names){
  const part=scene.getObjectByName('Drive_'+name);
  assert.ok(part.isMesh&&!Array.isArray(part.material));
  const {position,uv1,color}=part.geometry.attributes;
  assert.equal(uv1.count,position.count);
  assert.equal(color.count,position.count);
  const faces=part.geometry.index.count/3;
  assert.ok(faces>0&&faces<=620);
  for(let i=0;i<position.count;i++){
   const slot=uv1.getX(i);
   assert.ok(Number.isInteger(slot)&&slot>=0&&slot<5);
   coats.add(slot);
   assert.ok(Math.hypot(position.getX(i),position.getZ(i))*1.05<.645);
   assert.ok(position.getY(i)>.04&&position.getY(i)<.60);
  }
 }
 assert.deepEqual(coats,new Set([0,1,2,3,4]));
});

test('each table has a distinct workshop and a four-sided instanced rim outside the glass',async()=>{
 assert.deepEqual(decks.toSorted(),Object.keys(workshopPaint).sort());
 for(const deck of decks){
  const {scene}=await read(new URL('../assets/models/workshops/'+deck+'.glb',import.meta.url));
  for(const [name,max] of Object.entries(budget)){
   const part=scene.getObjectByName(name);
   let count=0;
   part.traverse(n=>{
    if(!n.isMesh)return;
    const pos=n.geometry.attributes.position;
    count+=(n.geometry.index?.count??pos.count)/3;
    assert.ok(n.geometry.attributes.color,'baked contact shading');
    for(let i=0;i<pos.count;i++){
     const x=pos.getX(i),z=pos.getZ(i);
     if(name==='Verge'){
      assert.ok(Math.max(Math.abs(x),Math.abs(z))>9.75,deck+' corner');
      assert.ok(pos.getY(i)<.21,deck+' clearance');
     }else{
      assert.ok(1.05*Math.hypot(x,z)<.645,deck+' '+name+' turning radius');
     }
    }
   });
   assert.ok(count>0&&count<=max,deck+' '+name+' '+count);
  }
  const group=new THREE.Group();
  mountVerge(THREE,group,scene);
  assert.equal(group.children.length,4);
  assert.ok(group.children.every(n=>n.isInstancedMesh&&n.count===4));
  const box=new THREE.Box3().setFromObject(group);
  assert.ok(box.min.x<-9.9&&box.min.z<-9.9&&box.max.x>9.9&&box.max.z>9.9);
 }
});

test('one download per biome, open apertures and independent receiver lamps through a world switch',async()=>{
 const parts={},requests=[],ready=[];
 for(const type of CLASSIC_TYPE_NAMES.slice(1)){
  parts[type]=await read(new URL('../assets/models/optical-bench/'+type+'.glb',import.meta.url));
 }
 let drives;
 const loader={load:(type,ok)=>ok(parts[type]),loadAsync:url=>{
  requests.push(url);
  if(url.endsWith('/drive-housings.glb'))return drives=read(url);
  return read(url);
 }};
 const illumination=createOpticIllumination(THREE,15,1.3);
 const catalog=createOpticModelLoader(THREE,{loader,illumination,onReady:t=>ready.push(t),
  modelUrls:Object.fromEntries(Object.keys(parts).map(k=>[k,k]))});
 const tint=new THREE.Color(0x144fff);
 for(const type of Object.keys(parts))catalog.load(type);
 const make=(deck,type)=>catalog.cloneOptic(type,tint,{deck});
 for(const deck of decks){
  ready.length=0;
  const early=make(deck,'laser');
  assert.ok(early&&!early.getObjectByName('Lamp'));
  make(deck,'laser');
  await loadWorkshop(deck,loader);
  assert.deepEqual(ready,['laser']);
  if(!drives){
   assert.ok(make(deck,'prism').getObjectByName('Shoe'),'the classic fitting stays visible while downloading');
   make(deck,'prism');
   await drives;
   assert.deepEqual(ready,['laser','prism']);
  }
  for(const type of Object.keys(parts)){
   const model=type==='wall'?catalog.instanceWalls([{x:0}],()=>new THREE.Vector3(),deck):make(deck,type);
   let painted=0;
   model.traverse(n=>{
    const role={'Anodized cobalt':'Naval enamel','Brushed titanium':'Titanium chamfers',
     'Copper ferrule':'Copper fittings','Satin porcelain':'Porcelain','Diamond cut edges':'Diamond cut edges'}[n.material?.name];
    if(role){
     assert.equal(n.material.color.getHex(),workshopPaint[deck][role],deck+' '+type+' '+role);
     if(['Naval enamel','Titanium chamfers','Porcelain'].includes(role)){
      const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,
       fragmentShader:THREE.ShaderLib.standard.fragmentShader};
      n.material.onBeforeCompile(shader);
      assert.equal(shader.uniforms.skyTint.value.getHex(),workshopPaint[deck]['Diamond cut edges']);
     }
     painted++;
    }
   });
   assert.ok(painted>0,deck+' '+type);
   if(type==='wall'){
    assert.ok(model.children.every(n=>n.isInstancedMesh));
    continue;
   }
   const name=fittings[type]??'Drive_'+type,part=model.getObjectByName(name);
   assert.ok(part,deck+' '+name);
   const other=make(deck,type).getObjectByName(name);
   assert.equal((other.isMesh?other:other.children[0]).geometry,(part.isMesh?part:part.children[0]).geometry);
   if(!fittings[type]){
    assert.ok(part.isMesh&&!model.getObjectByName('Shoe'));
    assert.equal(part.material,other.material);
    assert.equal(part.material.userData.coats[0].getHex(),workshopPaint[deck]['Naval enamel']);
   }
   model.updateMatrixWorld(true);
   for(let i=0;i<8;i++){
    if(type==='laser'&&i!==0||type==='splitter'&&i%4===0||type==='filter'&&i%4!==2)continue;
    const a=i*Math.PI/4,d=new THREE.Vector3(Math.sin(a),0,-Math.cos(a));
    const ray=new THREE.Raycaster(new THREE.Vector3(0,.78,0).add(d),d.negate(),0,1);
    assert.equal(ray.intersectObject(part).length,0,deck+' '+type+' port '+i);
   }
   if(type==='target'){
    const lamp=g=>g.children.find(m=>m.material.name==='Receiver lock').material;
    const off=lamp(part);
    catalog.tint(model,tint,true,'target');
    assert.ok(lamp(part).emissiveIntensity>off.emissiveIntensity);
    assert.equal(lamp(other),off);
    catalog.tint(model,tint,false,'target');
    assert.equal(lamp(part),off);
   }
  }
 }
 assert.equal(requests.length,decks.length+1);
 assert.equal(new Set(requests).size,decks.length+1);
 const prism=make('drydock','prism').getObjectByName('Drive_prism');
 const other=make('garden','prism').getObjectByName('Drive_prism');
 assert.equal(prism.geometry,other.geometry);
 assert.notEqual(prism.material,other.material);
 const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,
  fragmentShader:THREE.ShaderLib.standard.fragmentShader};
 prism.material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.opticRays.value,illumination.map);
 assert.equal(shader.uniforms.driveCoats.value.length,5);
 assert.match(shader.fragmentShader,/surfaceContact\(driveSlot\)/);
 illumination.map.dispose();
});
