import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {COURTS} from '../src/heritage-courts.js';
import {mountBeacons} from '../src/court-beacons.js';
import {mountCourt} from '../src/court-materials.js';
import {mountCorners} from '../src/court-corners.js';

const bytes=await readFile(new URL('../assets/models/scenery/court-beacons.glb',import.meta.url));
const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'');

test('the eight fixtures share three finishes with baked colour and independent pivots',()=>{
 assert.equal(scene.children.length,16);
 const finishes=new Set();
 const surfacePairs=new Set();
 let triangles=0;
 scene.traverse(n=>{
  if(!n.isMesh)return;
  assert.ok(n.geometry.attributes.color);
  const {uv}=n.geometry.attributes;
  assert.equal(uv.count,n.geometry.attributes.position.count);
  for(let i=0;i<uv.count;i++){
   const r=uv.getX(i),m=uv.getY(i);
   assert.ok(r>.1&&r<1&&m>=0&&m<=1);
   surfacePairs.add(r.toFixed(2)+'/'+m.toFixed(2));
  }
  triangles+=n.geometry.index.count/3;
  finishes.add(n.material.name);
  if(n.material.name==='Radiant')assert.ok(n.material.emissive.r>0);
 });
 assert.deepEqual(finishes,new Set(['Housing','Inlay','Radiant']));
 assert.ok(triangles<12000);
 assert.ok(surfacePairs.size>=8);
});

for(const definition of COURTS)test(definition.id+' attaches four lights outside the grid and rewinds them with the scenery',()=>{
 const root=new THREE.Group(),clocks=[];
 const record={definition,root,exhibit:t=>clocks.push(t)};
 const lights=mountBeacons(THREE,record,scene,()=>{},'');
 const [stand,head,halo,beams]=root.getObjectByName('Shore lights').children;
 assert.equal(Boolean(beams),definition.region==='ink');
 assert.equal(halo.material.uniforms.lampSite,lights.lampSite);
 assert.equal(halo.material.depthWrite,false);
 assert.equal(halo.count,52);
 assert.equal(halo.material.uniforms.lampFrame.value.length,4);
 assert.ok(!halo.material.vertexShader.includes('undefined'));
 assert.ok(stand.children.some(m=>m.castShadow));
 assert.ok(head.children.every(m=>!m.castShadow));
 assert.ok(stand.children.length+head.children.length<=6);
 const points=lights.lampSite.value;
 const mat=new THREE.Matrix4(),bounds=new THREE.Box3();
 function snapshot(){
  assert.equal(points.length,4);
  for(const p of points)assert.ok(p.w>0 && Math.max(Math.abs(p.x),Math.abs(p.z))>9.75);
  const poses=[];
  if(beams)for(let i=0;i<4;i++){
   beams.getMatrixAt(i,mat);
   const lens=new THREE.Vector3(0,0,.94).applyMatrix4(mat);
   const end=new THREE.Vector3(0,0,9.52).applyMatrix4(mat);
   assert.ok(lens.distanceTo(points[i])<.001);
   assert.ok(end.y>lens.y && Math.abs(end.x)>Math.abs(lens.x) && Math.abs(end.z)>Math.abs(lens.z));
  }
  for(const m of [...stand.children,...head.children]){
   assert.ok(m.isInstancedMesh);
   assert.equal(m.count,4);
   for(let i=0;i<4;i++){
    m.getMatrixAt(i,mat);
    bounds.copy(m.geometry.boundingBox).applyMatrix4(mat);
    assert.ok(!bounds.isEmpty());
    assert.ok(bounds.max.y<0||bounds.min.x>9.75||bounds.max.x< -9.75||bounds.min.z>9.75||bounds.max.z< -9.75,m.name);
    poses.push(...mat.elements);
   }
  }
  return {poses,lights:points.flatMap(p=>p.toArray())};
 }
 const first=snapshot();
 for(const t of [.5,1.9,3.8,7.3,12,23.2]){
  record.exhibit(t);
  const frame=snapshot();
  assert.equal(halo.material.uniforms.clock.value,t);
  assert.notDeepEqual(frame.poses,first.poses);
  assert.notDeepEqual(frame.lights,first.lights);
  assert.equal(clocks.at(-1),t);
 }
 record.exhibit(0);
 assert.equal(halo.material.uniforms.clock.value,0);
 assert.deepEqual(snapshot(),first);
 const version=head.children[0].instanceMatrix.version;
 record.exhibit(0);
 assert.equal(head.children[0].instanceMatrix.version,version);
});

test('all 32 fixtures actually meet the exported quay, bridge or waterline',async()=>{
 const lib=await readFile(new URL('../assets/models/scenery/court-foundations.glb',import.meta.url));
 const {scene:bearings}=await new GLTFLoader().parseAsync(new Uint8Array(lib).buffer,'');
 for(const definition of COURTS.filter(d=>!d.dusk)){
  const file=definition.models[0][0];
  const data=await readFile(new URL('../assets/models/scenery/'+file+'.glb',import.meta.url));
  const {scene:coast}=await new GLTFLoader().parseAsync(new Uint8Array(data).buffer,'');
  coast.position.fromArray(definition.models[0][1]);
  coast.updateMatrixWorld(true);
  const root=new THREE.Group(),mat=new THREE.Matrix4();
  mountCorners(THREE,{definition,root},bearings,()=>{});
  const bracket=root.getObjectByName('Crown_'+definition.region);
  mountBeacons(THREE,{definition,root},scene,()=>{},'');
  const base=root.getObjectByName('Shore lights').children[0];
  for(let i=0;i<4;i++){
   let bottom=Infinity;
   for(const node of base.children){
    node.getMatrixAt(i,mat);
    bottom=Math.min(bottom,node.geometry.boundingBox.clone().applyMatrix4(mat).min.y);
   }
   const axis=new THREE.Vector3().setFromMatrixPosition(mat);
   const ray=new THREE.Raycaster(new THREE.Vector3(axis.x,10,axis.z),new THREE.Vector3(0,-1,0));
   const hit=ray.intersectObjects([coast,bracket],true)[0];
   if(definition.region==='greece'||definition.region==='nordic'){
    assert.equal(hit?.object,bracket);
    assert.ok(Math.abs(hit.point.y-axis.y)<.002);
   }
   assert.ok(hit && hit.point.y>=bottom-.01 && hit.point.y<axis.y+1.3,definition.id+' site '+i);
  }
 }
});

test('the terrain, moving head and glow share live lights only inside their own court',()=>{
 const three={...THREE,TextureLoader:class{
  load(url,ok){ok(new THREE.Texture())}
  async loadAsync(){return new THREE.Texture()}
 }};
 const coast=new THREE.Group(),paint=new THREE.MeshStandardMaterial();
 paint.name='Cedar';
 coast.add(new THREE.Mesh(new THREE.BufferGeometry(),paint));
 function inspect(id,kit){
  const definition=COURTS.find(d=>d.id===id);
  const record={definition,root:new THREE.Group(),scenicTime:{value:0}};
  mountCourt(three,record,coast,null,kit);
  const finish=record.root.getObjectByName(definition.en+' · court').children[0].material;
  const compile=mat=>{
   const shader={...THREE.ShaderLib.standard,uniforms:{}};
   mat.onBeforeCompile(shader);
   return shader;
  };
  const shader=compile(finish),sites=shader.uniforms.lampSite;
  if(kit){
   const glow=record.root.getObjectByName('Lamp diffusion');
   assert.equal(sites,glow.material.uniforms.lampSite);
   const trim=record.root.getObjectByName('Shore lights').children[1].children.find(n=>n.material.name==='Inlay');
   assert.equal(compile(trim.material).uniforms.lampSite,sites);
   assert.match(compile(trim.material).fragmentShader,/roughnessFactor=response.x/);
   const scale=sites.value[0].w;
   record.exhibit(1);
   assert.notEqual(sites.value[0].w,scale);
  }else{
   assert.equal(sites,undefined);
   assert.ok(!shader.fragmentShader.includes('lampSite'));
  }
  return {key:finish.customProgramCacheKey(),sites,shader};
 }
 const wood=inspect('japan',scene),metal=inspect('cyber',scene);
 assert.notEqual(wood.sites,metal.sites);
 assert.ok(wood.shader.fragmentShader.includes('float rings='));
 assert.ok(metal.shader.fragmentShader.includes('vec3 reflectedAxis='));
 assert.notEqual(wood.key,metal.key);
 assert.notEqual(wood.key,inspect('japan').key);
});
