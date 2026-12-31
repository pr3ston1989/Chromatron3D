import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {COURTS} from '../src/heritage-courts.js';
import {mountCourt} from '../src/court-materials.js';
import {groundField} from '../src/court-ground.js';

const three={...THREE,TextureLoader:class{
 load(url,ok){ok(new THREE.Texture())}
 async loadAsync(){return new THREE.Texture()}
}};

for(const day of COURTS.filter(d=>!d.dusk))test(day.region+' keeps the moving shore details outside the board in both light rigs',async()=>{
 const name='canopy-'+day.region;
 const data=await readFile(new URL('../assets/models/scenery/'+name+'.glb',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(data).buffer,'');
 assert.equal(scene.children.length,1);
 const mesh=scene.getObjectByName(name);
 assert.equal(mesh.material.name,'Canopy');
 assert.ok(mesh.geometry.index.count/3<=4800);
 const {position:p,color,uv,uv1}=mesh.geometry.attributes;
 for(const a of [color,uv,uv1])assert.equal(a.count,p.count);
 const p0=new THREE.Vector3(),axle=new THREE.Vector3(17.92,14.23,0);
 let fixed=0,moving=0,lit=0;
 for(let i=0;i<p.count;i++){
  p0.fromBufferAttribute(p,i);
  assert.ok(uv.getX(i)>.1&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1);
  const k=uv1.getY(i);
  if(k===0)fixed++;
  else moving++;
  if(uv1.getX(i)>0)lit++;
  // Fully swept radius for the orbit. The crank keeps X constant.
  // Free cloth may drift by at most 0.198 * (1 + 0.37) per unit.
  const clearance=k===-2?axle.x-p0.distanceTo(axle):
   k===-1?Math.abs(p0.x):Math.max(Math.abs(p0.x),Math.abs(p0.z))-.272*k;
  assert.ok(clearance>10.15,name+' vertex '+i);
  if(k<0)assert.equal(k,{steam:-1,ink:-2}[day.region]);
 }
 assert.ok(fixed>0);
 if(day.region!=='cyber')assert.ok(moving>0);
 else assert.ok(lit>0);
 for(const definition of COURTS.filter(d=>d.region===day.region)){
  const record={definition,root:new THREE.Group(),scenicTime:{value:0}};
  const stone=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial());
  stone.material.name='Strata';
  stone.name='ledge';
  mountCourt(three,record,new THREE.Group().add(stone),null,null,null,null,null,scene);
  const placed=record.root.getObjectByName(name);
  assert.equal(placed.geometry,mesh.geometry);
  assert.notEqual(placed.material,mesh.material);
  assert.ok(placed.receiveShadow&&!placed.castShadow);
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  placed.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.tide,record.scenicTime);
  assert.match(shader.vertexShader,/transformed=local/);
  assert.match(shader.fragmentShader,/lampPower\*diffuseColor/);
  const rock={...THREE.ShaderLib.standard,uniforms:{}};
  record.root.getObjectByName('ledge').material.onBeforeCompile(rock);
  assert.equal(rock.uniforms.course.value,7);
  assert.equal(rock.uniforms.ledgeTint,groundField(three,day.region).ledgeTint);
  assert.ok(rock.uniforms.ledgeTint.value.toArray().every(n=>n>0&&n<=1));
 }
});
