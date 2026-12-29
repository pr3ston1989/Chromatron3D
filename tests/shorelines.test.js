import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {mountShore} from '../src/shorelines.js';
import {volumeSwitch} from '../src/scenic-light.js';
import {mountSlipway} from '../src/shipyard-slipway.js';
import {createDockPatrol} from '../src/kepler-traffic.js';

const supports={
 observatory:['benchmark/kepler-service-dock',[[-1.315,.264],[1.315,-.264]]],
 shipyard:['shipyard-slipway',[[-1.39,0],[1.39,0]]],
 heliostat:['heliostat-belvedere',[-2.18,-1.45,-.76,0,.8,1.45,2.1].map(x=>[x,0])],
 sanctuary:['sanctuary-plantings',[[-.94,0],[-.59,0],[.06,0],[.48,0],[.78,0]]],
 grotto:['grotto-terrain',[[-1.1,.12],[-.8,-.24],[-.45,-.04],[.14,.28],[.71,-.03],[1.14,.31],[1.35,-.31]]],
 frost:['frost-pressure-ridge',[[-1.28,.04],[-.74,-.22],[-.12,.02],[.49,-.26],[1.04,.05],[1.43,-.23]]],
 forge:['forge-terrain',[[-.19,-1.2],[.28,-.99],[-.29,-.54],[.11,-.13],[-.31,.23],[.21,.51],[-.18,.93],[.32,1.23],[-.13,1.59],[.18,1.88]]],
 abyss:['abyss-terrain',[[.72,-.94],[.52,-.48],[.69,.07],[.88,.55],[-.88,-.62],[-1.39,-.18]]]
};
const dock={
 observatory:['benchmark/kepler-service-dock',[0,-6.8,0],1,0],
 shipyard:['shipyard-slipway',[-14.9,-3.27,0],.8,0]
};
const budgets={observatory:1800,shipyard:2100,heliostat:3100,sanctuary:3100,
 grotto:5700,frost:1600,forge:1600,abyss:2500};

async function load(id){
 const file=await readFile(new URL('../assets/models/'+(id.includes('/')?'':'scenery/')+id+'.glb',import.meta.url));
 return (await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')).scene;
}

for(const world of CAMPAIGN_WORLDS)test(world.id+' foreground meets its support and leaves the board clear',async()=>{
 const id=world.id,[file,points]=supports[id];
 const [,translation,scale,yaw]=dock[id]??world.models.find(v=>v[0]===file);
 const [base,model]=await Promise.all([load(file),load(id+'-shore')]);
 base.position.fromArray(translation);
 base.rotation.y=yaw;
 if(Array.isArray(scale))base.scale.fromArray(scale);
 else base.scale.setScalar(scale);
 base.updateMatrixWorld(true);
 const root=new THREE.Group(),time={value:0};
 root.add(base);
 const material=new THREE.MeshStandardMaterial({name:'Satin deck'});
 root.add(new THREE.Mesh(new THREE.BoxGeometry(),material));
 const deckKey=material.customProgramCacheKey();
 mountShore(THREE,id,root,model,time);
 assert.equal(material.customProgramCacheKey(),deckKey,'The playing field keeps its own light');
 root.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(model,true);
 assert.ok(!box.intersectsBox(new THREE.Box3(
  new THREE.Vector3(-10,-50,-10),new THREE.Vector3(10,50,10))));
 let calls=0,triangles=0;
 model.traverse(part=>{
  if(!part.isMesh)return;
  calls++;
  triangles+=part.geometry.index.count/3;
  const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,
   fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  part.material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.shoreTime,time);
  assert.equal(shader.uniforms.movingShore,volumeSwitch(THREE));
  assert.equal(shader.vertexShader.includes('if(movingShore)'),['abyss','heliostat','sanctuary'].includes(id));
  assert.equal(part.castShadow,false);
  // Examine the underside too. Both the tip and the part embedded in the
  // supporting model must be present on this vertical line.
  part.material.side=THREE.DoubleSide;
 });
 assert.equal(calls,5);
 assert.ok(triangles>=500&&triangles<=budgets[id]);
 for(const [x,z] of points){
  const origin=new THREE.Vector3(x,10,z).add(model.position);
  const ray=new THREE.Raycaster(origin,new THREE.Vector3(0,-1,0));
  const contact=ray.intersectObject(base,true).find(hit=>!/^Survey_|^Inspection/.test(hit.object.parent.name));
  const hits=ray.intersectObject(model,true);
  assert.ok(contact&&hits.length,rootLabel(x,z));
  const receiver=contact.object.material;
  assert.ok(receiver.customProgramCacheKey().endsWith('-shore-receiver-'+id),rootLabel(x,z));
  const shader={uniforms:{},fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  receiver.onBeforeCompile(shader);
  assert.equal(shader.uniforms.nearSite.value,model.position);
  assert.equal(shader.uniforms.nearLight,volumeSwitch(THREE));
  assert.equal(shader.uniforms.nearTime,time);
  assert.ok(shader.fragmentShader.includes('if(nearLight)'));
  assert.equal(shader.fragmentShader.match(/#include <opaque_fragment>/g).length,1);
  assert.ok(hits.at(-1).point.y<contact.point.y&&hits[0].point.y>contact.point.y,rootLabel(x,z));
 }
 function rootLabel(x,z){return id+' root at '+x+', '+z}
 if(id==='observatory')verifyApproach(base,model);
 if(id==='shipyard'){
  const move=mountSlipway(base);
  move(7);
  base.updateMatrixWorld(true);
  const arch=new THREE.Box3().setFromObject(base.getObjectByName('Inspection_arch'),true);
  assert.ok(arch.max.z+.04<box.min.z,'clearance at forward limit');
 }
});

function verifyApproach(dock,model){
 const move=createDockPatrol(THREE,dock,new THREE.Group());
 const tender=dock.getObjectByName('Survey_tender');
 // Test the two sides separately. A box around both lights contains
 // the entire centre line of the landing pad.
 const fixtures=[new THREE.Box3(),new THREE.Box3()];
 const vertex=new THREE.Vector3();
 model.traverse(o=>{
  if(!o.isMesh)return;
  const p=o.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   vertex.fromBufferAttribute(p,i);
   const side=vertex.x>0?1:0;
   fixtures[side].expandByPoint(vertex.applyMatrix4(o.matrixWorld));
  }
 });
 for(const b of fixtures)b.expandByScalar(.04);
 const hull=new THREE.Box3(),tri=new THREE.Triangle();
 for(let i=0;i<=570;i++){
  move(i/10);
  dock.updateMatrixWorld(true);
  hull.setFromObject(tender,true);
  if(!fixtures.some(b=>b.intersectsBox(hull)))continue;
  for(const mesh of tender.children){
   const {attributes,index}=mesh.geometry;
   for(let j=0;j<index.count;j+=3){
    tri.setFromAttributeAndIndices(attributes.position,index.getX(j),index.getX(j+1),index.getX(j+2));
    tri.a.applyMatrix4(mesh.matrixWorld);
    tri.b.applyMatrix4(mesh.matrixWorld);
    tri.c.applyMatrix4(mesh.matrixWorld);
    if(fixtures.some(b=>b.intersectsTriangle(tri)))assert.fail('Tender clips approach at '+i/10);
   }
  }
 }
}
