import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {createAbutments,bearingSeat} from '../src/abutments.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {COURTS} from '../src/heritage-courts.js';
import {createCinematicPass} from '../src/cinematic-pass.js';
import {createGroundContact,groundSurvey} from '../src/scree.js';
import {PNG} from 'pngjs';

const worlds=[...CAMPAIGN_WORLDS,...COURTS];
const data=readFileSync(new URL('../assets/models/scenery/abutments.glb',import.meta.url));
const {scene:source}=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');

test('all sixteen foundations fit below the optics and leave each central path unobstructed',()=>{
 const scene=new THREE.Scene(),feet=createAbutments(THREE,scene);
 feet.setWorld(worlds[0]);
 assert.equal(feet.name(),null);
 feet.setSource(source,null);
 const [batch]=scene.children;
 const {instanceMatrix,material}=batch;
 assert.equal(source.children.length,16);
 const profiles=new Set(),poses=new THREE.Matrix4(),v=new THREE.Vector3();
 for(const art of worlds){
  const key=art.region??art.id;
  feet.setWorld(art);
  assert.equal(feet.name(),'bank_'+key);
  assert.equal(batch.count,8);
  assert.equal(batch.material,material);
  assert.equal(batch.instanceMatrix,instanceMatrix);
  assert.ok(batch.receiveShadow&&!batch.castShadow);
  const g=batch.geometry;
  profiles.add(g);
  assert.equal(g,source.getObjectByName(feet.name()).geometry);
  assert.ok(g.index.count<=2650*3);
  const {color,position,uv,uv1}=g.attributes;
  for(const a of [color,uv,uv1])assert.equal(a.count,position.count);
  const [offset,,y]=bearingSeat(key);
  assert.ok(g.boundingBox.min.y<y&&g.boundingBox.max.y>y,key);
  const axes=new Set();
  for(let i=0;i<8;i++){
   batch.getMatrixAt(i,poses);
   v.set(0,0,11).applyMatrix4(poses);
   axes.add([v.x.toFixed(2),v.z.toFixed(2)].join('/'));
   assert.ok(Math.abs(Math.min(Math.abs(v.x),Math.abs(v.z))-offset)<.001);
   for(let j=0;j<position.count;j++){
    v.fromBufferAttribute(position,j).applyMatrix4(poses);
    assert.ok(v.y< -1.2,key);
    assert.ok(Math.min(Math.abs(v.x),Math.abs(v.z))>2,key);
    assert.ok(Math.max(Math.abs(v.x),Math.abs(v.z))>9.75||v.y< -2,key);
   }
  }
  assert.equal(axes.size,8);
  assert.ok(g.attributes.uv1.array.every(Number.isFinite));
 }
 assert.equal(scene.children.length,1);
 assert.equal(profiles.size,16);
 feet.setWorld({id:'missing'});
 assert.equal(feet.name(),null);
});

test('each district has day and evening air while its instruments keep the original colour grade',()=>{
 const cine=createCinematicPass(THREE,ShaderPass),u=cine.pass.uniforms;
 const air=new Set();
 for(const {id,region,finish,dusk,rig} of worlds){
  cine.setBiome(finish??id,rig?.sun);
  const colour=u.uTint.value.clone();
  cine.setBiome(finish??id,rig?.sun,region,dusk);
  assert.ok(u.uTint.value.equals(colour));
  assert.deepEqual(u.uFoot.value.toArray(),bearingSeat(region??id));
  air.add(u.uAir.value.toArray().join(','));
 }
 assert.equal(air.size,24);
 cine.setBiome('kepler');
 assert.deepEqual(u.uFoot.value.toArray(),bearingSeat('observatory'));
});

test('rock roots reach the actual height survey on all four sides, with the coping fixed',()=>{
 const group=new THREE.Group(),feet=createAbutments(THREE,group);
 feet.setSource(source,null);
 const point=new THREE.Vector3(),pose=new THREE.Matrix4();
 for(const art of CAMPAIGN_WORLDS.filter(w=>w.models?.some(m=>m[4]==='ground'))){
  feet.setWorld(art);
  const {width:n,data}=PNG.sync.read(readFileSync(new URL('../assets/materials/'+art.id+'-contact.png',import.meta.url)));
  const [bank]=group.children,vertices=bank.geometry.attributes.position;
  const base=bearingSeat(art.id)[2];
  for(let i=0;i<8;i++){
   bank.getMatrixAt(i,pose);
   let roots=0,cap=0;
   for(let j=0;j<vertices.count;j++){
    point.fromBufferAttribute(vertices,j).applyMatrix4(pose);
    const soil=data[4*(Math.floor((.5+point.x/96)*n)+n*Math.floor((.5+point.z/96)*n))]/8-27;
    const weight=1-THREE.MathUtils.smoothstep(point.y-base,0,3.1);
    const drop=Math.max(0,base-soil+.24)*weight;
    if(point.y>=-4.1){assert.equal(drop,0);cap++}
    if(point.y<=base){
     assert.ok(point.y-drop<=soil-.23,art.id);
     assert.ok(drop<8,art.id);
     roots++;
    }
   }
   assert.ok(roots>6&&cap>6,art.id);
  }
 }
});

test('late terrain loads share the soil map without contaminating a different level',()=>{
 const pending=[];
 const api={...THREE,TextureLoader:class{load(url,resolve){pending.push(resolve)}}};
 const scene=new THREE.Scene(),feet=createAbutments(api,scene,groundSurvey);
 feet.setSource(source,{});
 feet.setWorld({id:'frost'});
 createGroundContact(api,'frost');
 assert.equal(pending.length,1);
 const mat=scene.children[0].material;
 const shader={...THREE.ShaderLib.standard,uniforms:{}};
 mat.onBeforeCompile(shader);
 const {bankHeight,seatLevel}=shader.uniforms;
 feet.setWorld({id:'forge'});
 pending[0]({});
 mat.onBeforeRender();
 assert.equal(bankHeight.value,null);
 assert.equal(seatLevel.value,0);
 const map={};
 pending[1](map);
 mat.onBeforeRender();
 assert.equal(bankHeight.value,map);
 assert.equal(seatLevel.value,-10.14);
 feet.setWorld({id:'ink-dusk',region:'ink'});
 mat.onBeforeRender();
 assert.equal(bankHeight.value,null);
 assert.equal(seatLevel.value,0);
});
