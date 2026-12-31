import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {COURTS} from '../src/heritage-courts.js';
import {mountCourt} from '../src/court-materials.js';
import {primeShore} from '../src/court-depth.js';

const three={...THREE,TextureLoader:class{
 load(url,ok){ok(new THREE.Texture())}
 async loadAsync(){return new THREE.Texture()}
}};

const bytes=await readFile(new URL('../assets/models/scenery/court-foundations.glb',import.meta.url));
const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'');

for(const {region} of COURTS.filter(d=>!d.dusk))test(region+' doorway and four landings share one draw below the deck',()=>{
 const name='Entry_'+region;
 const asset=scene.getObjectByName(name);
 const {attributes:{position,color,uv,uv1},index}=asset.geometry;
 assert.equal(asset.material.name,'Entry');
 assert.ok(index.count>=3000&&index.count<=7500);
 for(const a of [color,uv,uv1])assert.equal(a.count,position.count);
 const roughness=new Set(),lamps=new Set();
 for(let i=0;i<position.count;i++){
  assert.ok(uv.getX(i)>.1&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1);
  assert.ok(uv1.getX(i)>=0&&uv1.getX(i)<2&&uv1.getY(i)>=0&&uv1.getY(i)<=1);
  roughness.add(uv.getX(i));
  lamps.add(uv1.getX(i));
 }
 assert.ok(roughness.size>1&&lamps.has(0)&&Math.max(...lamps)>1);
 asset.geometry.computeBoundingBox();
 for(const definition of COURTS.filter(d=>d.region===region)){
  const record={definition,root:new THREE.Group(),scenicTime:{value:0}};
  mountCourt(three,record,new THREE.Group(),null,null,null,scene);
  const gates=record.root.getObjectByName(name);
  assert.equal(gates.geometry,asset.geometry);
  assert.ok(gates.isInstancedMesh&&gates.count===4&&gates.receiveShadow&&gates.castShadow);
  const sides=new Set();
  for(let i=0;i<4;i++){
   const m=new THREE.Matrix4();
   gates.getMatrixAt(i,m);
   const b=gates.geometry.boundingBox.clone().applyMatrix4(m);
   assert.ok(b.max.y<-.63&&b.min.y>=-4.50);
   const axis=Math.abs(b.min.x)>5?'x':'z';
   const limits=[Math.abs(b.min[axis]),Math.abs(b.max[axis])];
   assert.ok(Math.min(...limits)>10.4&&Math.abs(Math.max(...limits)-11.915)<.01);
   sides.add(axis+Math.sign(b.min[axis]));
  }
  assert.equal(sides.size,4);
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  gates.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.tide,record.scenicTime);
  assert.ok(shader.uniforms.doorTint.value.isColor);
  assert.match(shader.vertexShader,/doorFinish=uv1/);
  assert.match(shader.fragmentShader,/doorFinish.x/);
  assert.match(shader.fragmentShader,/doorTint\*pool/);
 }
});

test('only opaque trim eligible for the extended shore prepass gets a shared depth draw',()=>{
 for(const {region} of COURTS.filter(d=>!d.dusk)){
  const group=new THREE.Group();
  const trim=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({name:'Landmark'}));
  const offset=new THREE.Mesh(trim.geometry,new THREE.MeshStandardMaterial({name:'Gold',polygonOffset:true}));
  group.add(trim,offset);
  primeShore(THREE,group,'',region);
  assert.equal(offset.children.length,0);
  assert.equal(trim.children.length,['ink','springs'].includes(region)?0:1);
  for(const copy of trim.children){
   assert.equal(copy.userData.shoreDepth,true);
   assert.equal(copy.geometry,trim.geometry);
   assert.equal(copy.material.colorWrite,false);
  }
 }
});
