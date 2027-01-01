import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {COURTS} from '../src/heritage-courts.js';
import {createVistas} from '../src/vistas.js';

async function load(id){
 const bytes=await readFile(new URL('../assets/models/scenery/'+id+'.glb',import.meta.url));
 return (await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'')).scene;
}

for(const {id} of CAMPAIGN_WORLDS)test(id+' landmark sits outside the puzzle in one opaque draw',async()=>{
 const group=await load('vistas/vista-'+id);
 const mesh=group.getObjectByName('vista-'+id);
 assert.ok(mesh.isMesh&&!Array.isArray(mesh.material));
 assert.equal(group.children.length,1);
 const {position,uv,uv1,color}=mesh.geometry.attributes;
 for(const a of [uv,uv1,color,position]){
  assert.equal(a.count,position.count);
  assert.ok(a.array.every(Number.isFinite));
 }
 const tri=mesh.geometry.index;
 const surfaces=new Set();
 for(let i=0;i<position.count;i++){
  assert.ok(uv.getY(i)>=0&&uv.getY(i)<=1);
  surfaces.add(uv.getX(i));
 }
 assert.ok(surfaces.size>=2);
 for(let i=0;i<tri.count;i+=3){
  const vertices=[tri.getX(i),tri.getX(i+1),tri.getX(i+2)];
  assert.ok([0,2].some(axis=>[-1,1].some(sign=>vertices.every(j=>sign*position.getComponent(j,axis)>10.15))));
 }
});

test('switches during loading only reveal the requested landmark, including return from dusk',async()=>{
 const pending=new Map(),scene=new THREE.Scene();
 let redraws=0;
 const vistas=createVistas(THREE,scene,id=>{
  assert.ok(!pending.has(id));
  return new Promise(resolve=>pending.set(id,resolve));
 },()=>redraws++);
 const station=CAMPAIGN_WORLDS.find(w=>w.scene==='kepler');
 const ice=CAMPAIGN_WORLDS.find(w=>w.id==='frost');
 vistas.setWorld(station);
 vistas.setWorld(ice);
 pending.get('observatory')(await load('vistas/vista-observatory'));
 await Promise.resolve();
 assert.equal(scene.children.length,0);
 pending.get('frost')(await load('vistas/vista-frost'));
 await Promise.resolve();
 assert.equal(vistas.name(),'vista-frost');
 assert.equal(scene.children.length,1);
 const material=scene.children[0].material;
 const shader={...THREE.ShaderLib.standard,uniforms:{}};
 material.onBeforeCompile(shader);
 vistas.update(.12,false);
 assert.equal(shader.uniforms.vistaTime.value,.12);
 vistas.update(.51,true);
 assert.equal(shader.uniforms.vistaTime.value,0);
 for(const region of COURTS){
  vistas.setWorld(region);
  assert.equal(scene.children.length,0);
  assert.equal(vistas.name(),null);
 }
 vistas.setWorld(station);
 assert.equal(vistas.name(),'vista-observatory');
 assert.equal(scene.children[0].material,material);
 assert.equal(redraws,2);
});

for(const [id,ceiling] of [['nordic',9.6],['steam',11.8],['ink',10.6]]){
 test(id+' has a clear four-metre sightline above the approach',async()=>{
  // The main mesh and the skyline are separate exports. Eaves from a
  // removed building can otherwise survive in a different material batch.
  let high=0;
  for(const kind of ['court','district','hall','canopy']){
   const group=await load(kind+'-'+id);
   group.updateMatrixWorld(true);
   const point=new THREE.Vector3();
   group.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
     point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
     const [across,radius]=id==='nordic'?[point.z,-point.x]:[point.x,point.z];
     if(Math.abs(across)<2.1&&radius>14.83&&radius<20.88)high=Math.max(point.y,high);
    }
   });
  }
  assert.ok(high>9.2&&high<ceiling,id+' apron height '+high);
 });
}
