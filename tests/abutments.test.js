import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {createAbutments,bearingSeat} from '../src/abutments.js';
import {skylineTint} from '../src/watershed.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {COURTS} from '../src/heritage-courts.js';
import {createCinematicPass} from '../src/cinematic-pass.js';
import {createGroundContact,groundSurvey} from '../src/scree.js';
import {PNG} from 'pngjs';

const worlds=[...CAMPAIGN_WORLDS,...COURTS];
const data=readFileSync(new URL('../assets/models/scenery/abutments.glb',import.meta.url));
const {scene:source}=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
async function detailedPier(id){
 const bytes=readFileSync(new URL('../assets/models/scenery/piers/'+id+'.glb',import.meta.url));
 return (await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
}

test('Ultra adds a single fitted casting per world with identical pins and no extra materials',async()=>{
 for(const base of source.children){
  const {children}=await detailedPier(base.name.slice(5));
  assert.equal(children.length,1);
  const [detail]=children;
  assert.equal(detail.name,base.name);
  assert.deepEqual(detail.userData.spindle,base.userData.spindle);
  assert.equal(detail.userData.lamp,base.userData.lamp);
  const g=detail.geometry;
  assert.ok(g.index.count>base.geometry.index.count,base.name);
  assert.ok(!Array.isArray(detail.material));
  const {position,uv2}=g.attributes;
  assert.equal(uv2.count,position.count);
  assert.ok(uv2.array.every(Number.isFinite));
  assert.ok(g.boundingBox.max.y< -1.2,base.name);
  const offset=bearingSeat(base.name.slice(5))[0];
  for(let i=0;i<position.count;i++){
   assert.ok(offset-Math.abs(position.getX(i))>2,base.name);
   assert.ok(position.getZ(i)>9.75||position.getY(i)< -2,base.name);
  }
 }
});

test('late Ultra swaps preserve the running joint clock and respect subsequent profile changes',async()=>{
 const pending=new Map(),scene=new THREE.Scene();
 let redraws=0;
 const api=createAbutments(THREE,scene,undefined,
  id=>new Promise(resolve=>pending.set(id,resolve)),()=>redraws++);
 api.setSource(source,null);
 api.setWorld({id:'steam',region:'steam'});
 assert.equal(pending.size,0);
 const [bank]=scene.children;
 const shader={...THREE.ShaderLib.standard,uniforms:{}};
 bank.material.onBeforeCompile(shader);
 api.setPrecision(true);
 api.setWorld({id:'frost'});
 const plain=bank.geometry;
 pending.get('steam')(await detailedPier('steam'));
 await Promise.resolve();
 assert.equal(bank.geometry,plain);
 api.setPrecision(false);
 const frost=await detailedPier('frost');
 pending.get('frost')(frost);
 await Promise.resolve();
 assert.equal(api.detail(),'standard');
 assert.equal(redraws,0);
 api.update(.12,false,1,2);
 api.setPrecision(true);
 assert.equal(bank.geometry,frost.children[0].geometry);
 assert.equal(shader.uniforms.quayCycle.value.x,.12);
 api.setWorld({id:'abyss'});
 assert.equal(api.detail(),'standard');
 const reef=await detailedPier('abyss');
 pending.get('abyss')(reef);
 await Promise.resolve();
 assert.equal(api.detail(),'ultra');
 assert.equal(bank.geometry,reef.children[0].geometry);
 assert.equal(redraws,1);
 assert.equal(scene.children.length,1);
});

test('the exported pier joints and pivots stay outside the play volume through a full revolution',()=>{
 const used=new Set();
 for(const model of source.children){
  const {uv2,position}=model.geometry.attributes;
  assert.equal(uv2.count,position.count);
  assert.ok(model.userData.lamp>0);
  const moving=new Set();
  for(let i=0;i<position.count;i++){
   const joint=uv2.getX(i),pin=uv2.getY(i);
   assert.ok(Number.isFinite(pin));
   if(!joint)continue;
   moving.add(joint);
   used.add(joint);
   if(joint!==7&&joint!==9)continue;
   const [height,depth,up,speed]=joint===7?model.userData.spindle:[-2.21-.25*Math.abs(pin),11.61,0,.62];
   assert.ok(Math.abs(speed)>0&&Math.abs(up)<=1);
   const axis=new THREE.Vector3(0,up,Math.sqrt(1-up*up));
   const v=new THREE.Vector3().fromBufferAttribute(position,i).sub(new THREE.Vector3(pin,height,depth));
   const along=axis.dot(v);
   const radius=v.addScaledVector(axis,-along).length();
   assert.ok(height+along*up+radius*axis.z< -1.2,model.name);
   assert.ok(depth+along*axis.z-radius*up>9.75,model.name);
  }
  assert.ok(moving.size>0,model.name);
 }
 assert.deepEqual([...used].sort(),[1,3,4,5,6,7,9]);
});

test('pier response eases into a solved board without new draws or per-frame geometry uploads',()=>{
 const root=new THREE.Group(),api=createAbutments(THREE,root);
 api.setSource(source,null);
 api.setWorld({id:'shipyard'});
 const [bank]=root.children;
 const shader={...THREE.ShaderLib.standard,uniforms:{}};
 bank.material.onBeforeCompile(shader);
 const {spindle,quayCycle,pierTint}=shader.uniforms;
 assert.ok(spindle.value.w>0);
 const {version}=bank.instanceMatrix;
 api.update(.1,false,0,4);
 const slow=quayCycle.value.z;
 api.update(.1,false,4,4);
 assert.ok(quayCycle.value.y>0&&quayCycle.value.y<1);
 assert.ok(quayCycle.value.z>2*slow);
 for(let i=0;i<240;i++)api.update(1/60,false,4,4);
 assert.ok(quayCycle.value.y>.99);
 assert.equal(bank.instanceMatrix.version,version);
 api.update(.1,true,2,4);
 assert.deepEqual(quayCycle.value.toArray(),[0,.5,0]);
 api.setWorld({id:'greece-dusk',region:'greece'});
 assert.equal(spindle.value.w,0);
 assert.equal(pierTint.value.getHex(),source.getObjectByName('bank_greece').userData.lamp);
 assert.deepEqual(quayCycle.value.toArray(),[0,0,0]);
 assert.equal(root.children.length,1);
 assert.equal(root.children[0],bank);
});

test('the bank of mist is confined to the six mountain or reef skylines',()=>{
 const active=worlds.filter(art=>skylineTint(art.id)).map(art=>art.id);
 assert.deepEqual(active.sort(),['abyss','forge','frost','grotto','heliostat','sanctuary']);
});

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
