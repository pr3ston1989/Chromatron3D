import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as THREE from 'three';
import {PNG} from 'pngjs';
import {COURTS} from '../src/heritage-courts.js';
import {groundField,courses} from '../src/court-ground.js';
import {mountCourt} from '../src/court-materials.js';

function read(path){
 return readFile(new URL('../assets/'+path,import.meta.url));
}
let loaded=0;
const traffic=(await new GLTFLoader().parseAsync(new Uint8Array(
 await read('models/scenery/court-life.glb')).buffer,'')).scene;
const three={...THREE,TextureLoader:class{
 load(url,ok){loaded++;ok(new THREE.Texture())}
 async loadAsync(){return new THREE.Texture()}
}};

for(const day of COURTS.filter(d=>!d.dusk))test(day.id+' links buildings to all four shores in both light rigs',async()=>{
 const dusk=COURTS.find(d=>d.id===day.id+'-dusk');
 const [[,anchor],[id,origin]]=day.models;
 assert.deepEqual(day.models,dusk.models);
 assert.deepEqual(origin,anchor);
 assert.equal(id,'district-'+day.id);
 const bytes=await read('models/scenery/'+id+'.glb');
 const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'');
 const islands=day.region==='springs'&&(await new GLTFLoader().parseAsync(new Uint8Array(
  await read('models/scenery/court-springs.glb')).buffer,'')).scene;
 scene.updateMatrixWorld(true);
 let triangles=0;
 const edges=()=>[0,0,0,0];
 const approaches=edges(),backdrop=edges(),p=new THREE.Vector3();
 scene.traverse(n=>{
  if(!n.isMesh)return;
  const {attributes,index}=n.geometry;
  triangles+=index.count/3;
  assert.ok(attributes.color);
  for(let i=0;i<attributes.position.count;i++){
   p.fromBufferAttribute(attributes.position,i).applyMatrix4(n.matrixWorld);
   const radius=Math.max(Math.abs(p.x),Math.abs(p.z));
   const bank=Math.abs(p.x)>Math.abs(p.z)?Number(p.x>0):2+Number(p.z>0);
   assert.ok(p.y>=-.001 && radius>9.75,'clear optical field');
   if(radius<20&&p.y>7.5)approaches[bank]++;
   if(radius>23&&p.y>10)backdrop[bank]++;
  }
 });
 assert.ok(triangles>=6000&&triangles<=32000);
 assert.ok(approaches.every(n=>n>20),JSON.stringify(approaches));
 assert.ok(backdrop.every(n=>n>20),JSON.stringify(backdrop));
 const field=PNG.sync.read(await read('materials/'+day.region+'-terrain.png'));
 assert.deepEqual([field.width,field.height],[512,512]);
 let shelter=0,partial=0,water=0,shaded=0,open=0,high=0;
 for(let i=0;i<field.data.length;i+=4){
  if(field.data[i+1]>45)shelter++;
  const land=field.data[i+2];
  if(land>20&&land<220)partial++;
  if(land===0)water++;
  if(field.data[i+3]<204)shaded++;
  if(field.data[i+3]===255)open++;
  // The new height range includes buildings taller than the old 4.875 m ceiling.
  if(field.data[i]>119)high++;
 }
 assert.ok(shelter>1000&&partial>100&&water>100);
 assert.ok(shaded>500&&open>500&&high>20,JSON.stringify({shaded,open,high}));
 const count=loaded;
 const shared=groundField(three,day.region);
 assert.equal(shared,groundField(three,dusk.region));
 assert.equal(loaded,count+1);
 assert.equal(shared.survey.value.flipY,false);
 const volume=PNG.sync.read(await read('materials/'+day.region+'-radiance.png'));
 assert.deepEqual([volume.width,volume.height],[128*6,128*4]);
 let lit=0,roofed=0,exposed=0;
 for(let i=0;i<volume.data.length;i+=4){
  if(Math.max(volume.data[i],volume.data[i+1],volume.data[i+2])>64)lit++;
  if(volume.data[i+3]<165)roofed++;
  if(volume.data[i+3]>245)exposed++;
 }
 assert.ok(lit>500&&roofed>40000&&exposed>200000,day.id+' indirect lighting');
 let atlas;
 assert.equal(shared.surveyReady.value,1);
 for(const definition of [day,dusk]){
  const root=new THREE.Group(),record={root,definition,scenicTime:{value:0}};
  const coast=new THREE.Group(),sea=new THREE.MeshStandardMaterial();
  sea.name='Water';
  coast.add(new THREE.Mesh(new THREE.BufferGeometry(),sea));
  mountCourt(three,record,islands||coast,traffic,null,scene);
  const harbour=root.getObjectByName(definition.en+' · court');
  const addition=harbour.children.find(child=>child.name===scene.name&&child.isGroup);
  assert.notEqual(addition,scene);
  assert.deepEqual(addedOrigin(addition),anchor);
  const finish=[];
  harbour.traverse(n=>{
   if(n.isMesh&&['Terrace','Masonry','Basalt','Water'].includes(n.material.name)){
    const shader={...THREE.ShaderLib.standard,uniforms:{}};
    n.material.onBeforeCompile(shader);
    assert.equal(shader.uniforms.survey,shared.survey);
    atlas??=shader.uniforms.lightFloors;
    assert.ok(atlas.value?.isTexture);
    assert.equal(shader.uniforms.lightFloors,atlas);
    assert.equal(shader.uniforms.eveningWash.value,definition.dusk?1:.48);
    assert.equal(shader.uniforms.floorsReady.value,1);
    assert.ok(shader.fragmentShader.includes('courtIrradiance(shore'));
    assert.equal(shader.uniforms.course.value,courses(day.region,n.material.name));
    if(n.material.name==='Water'){
     assert.ok(n.renderOrder>0&&n.renderOrder<100);
     assert.equal(n.material.depthFunc,THREE.LessDepth);
     assert.ok(n.material.depthWrite&&n.material.depthTest&&!n.material.transparent);
    }else{
     assert.equal(n.renderOrder,0);
     assert.equal(n.material.depthFunc,THREE.LessEqualDepth);
     assert.ok(shader.fragmentShader.includes('land.r*31.875-10.-shore.y'));
     assert.ok(shader.fragmentShader.includes('1.-land.a'));
     assert.equal(shader.uniforms.tide,record.scenicTime);
    }
    finish.push(n.material.name);
   }
  });
  assert.ok(finish.includes('Water')&&finish.length>1);
  const local=root.getObjectByName('Local traffic');
  let enamel=0;
  local.traverse(n=>{
   if(n.material?.name!=='Enamel')return;
   const shader={...THREE.ShaderLib.standard,uniforms:{}};
   n.material.onBeforeCompile(shader);
   assert.ok(shader.vertexShader.includes('response=uv;'));
   assert.ok(shader.fragmentShader.includes('float roughnessFactor=response.x;'));
   assert.ok(shader.fragmentShader.includes('float metalnessFactor=response.y;'));
   enamel++;
  });
  assert.ok(enamel>0);
  const joints=[],moving=[];
  harbour.traverse(n=>{
   if(n.name.startsWith('Joint '))joints.push(n);
   if(n.material?.name?.startsWith('Moving '))moving.push(n);
  });
  assert.ok(joints.length && moving.length>=joints.length);
  assert.ok(moving.every(n=>!n.castShadow&&n.parent.name.startsWith('Joint ')));
  assert.equal(root.getObjectByName('Quay glow').material.uniforms.clock,record.scenicTime);
  if(islands){
   for(const name of ['Keeper','Bud'])assert.ok(harbour.getObjectByName('Joint '+name));
   for(const name of ['Lift','Cloud']){
    const parts=joints.filter(j=>j.name.startsWith('Joint '+name));
    assert.equal(parts.length,6);
    for(const joint of parts){
     record.exhibit(1);
     const pose=joint.position.clone();
     record.exhibit(2);
     assert.ok(!pose.equals(joint.position));
    }
   }
   const stars=moving.filter(n=>n.material.name.endsWith(' Prism'));
   assert.equal(stars.length,5);
   for(const star of stars){
    const color=star.geometry.attributes.color;
    for(const axis of ['getX','getY','getZ']){
     const channel=Array.from({length:color.count},(_,i)=>color[axis](i));
     assert.ok(Math.max(...channel)>.7&&Math.min(...channel)<.08);
    }
   }
  }
  const flock=root.getObjectByName('Thermal');
  if(flock)assert.equal(flock.children.length,3);
  const bounds=new THREE.Box3();
  function pose(t){
   record.exhibit(t);
   root.updateMatrixWorld(true);
   for(const node of moving){
    bounds.copy(node.geometry.boundingBox).applyMatrix4(node.matrixWorld);
    assert.ok(bounds.min.x>9.75||bounds.max.x< -9.75||bounds.max.z< -9.75||bounds.min.z>9.75,
     node.material.name+' crosses the board at '+t);
   }
   if(flock)for(const n of flock.children){
    for(let i=0;i<n.count;i++){
     const mat=new THREE.Matrix4();
     n.getMatrixAt(i,mat);
     bounds.copy(n.geometry.boundingBox).applyMatrix4(mat);
     assert.ok(bounds.min.x>9.75||bounds.max.x< -9.75||bounds.max.z< -9.75||bounds.min.z>9.75);
    }
   }
   if(day.region==='springs'){
    const cabins=joints.filter(j=>j.name.startsWith('Joint Pod'));
    assert.equal(cabins.length,10);
    for(const cabin of cabins)assert.equal(cabin.rotation.z,0);
   }
   return [...moving.flatMap(n=>n.matrixWorld.toArray()),...(flock?.children[0].instanceMatrix.array??[])];
  }
  const rest=pose(0);
  for(let i=1;i<=53;i++)assert.notDeepEqual(pose(i*.779),rest);
  assert.deepEqual(pose(0),rest);
 }
});

function addedOrigin(group){
 return group.getWorldPosition(new THREE.Vector3()).toArray();
}
