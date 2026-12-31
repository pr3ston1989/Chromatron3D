import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createVisitors,flightClearance} from '../src/visitors.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {COURTS} from '../src/heritage-courts.js';
import {fitOrbit} from '../src/display-options.js';

const worlds=[...CAMPAIGN_WORLDS,...COURTS];
const bytes=readFileSync(new URL('../assets/models/scenery/visitors.glb',import.meta.url));
const {scene:source}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
const half=9.75;

test('sixteen separate flight models have intact articulation, paint and vertex budgets',()=>{
 const keys=new Set(worlds.map(w=>w.region??w.id));
 assert.equal(keys.size,16);
 assert.equal(source.children.length,keys.size);
 for(const id of keys){
  const node=source.getObjectByName('visitor_'+id);
  assert.ok(node?.isMesh,id);
  const g=node.geometry,{position,color,uv1}=g.attributes;
  assert.ok(g.index.count<=1950*3,id);
  assert.equal(uv1.count,position.count);
  assert.equal(color.count,position.count);
  const parts=new Set(),lamps=new Set();
  for(let i=0;i<uv1.count;i++){
   const part=uv1.getX(i);
   assert.ok(Number.isInteger(part)&&part>=0&&part<=6);
   parts.add(part);
   lamps.add(uv1.getY(i));
  }
  assert.ok(parts.has(0)&&parts.size>1,id);
  assert.deepEqual(lamps,new Set([0,1]),id);
 }
});

test('one re-used draw, staggered passages, no movement while paused and no intrusion over the optics',()=>{
 const scene=new THREE.Scene(),flight=createVisitors(THREE,scene,half);
 const eye=new THREE.Vector3(),pose=new THREE.Matrix4(),center=new THREE.Vector3();
 flight.setWorld(worlds[0]);
 flight.update(.12,eye,false);
 assert.equal(flight.stats().ready,false);
 flight.setSource(source);
 const [flock]=scene.children;
 const render=flock.material,matrices=flock.instanceMatrix,fade=flock.geometry.attributes.veil;
 for(const art of worlds){
  flight.setWorld(art);
  const name=art.region??art.id;
  const g=flock.geometry;
  const original=source.getObjectByName('visitor_'+name).geometry;
  assert.equal(g.attributes.position,original.attributes.position);
  assert.equal(g.index,original.index);
  assert.ok(!original.hasAttribute('veil'));
  assert.equal(flock.material,render);
  assert.equal(flock.instanceMatrix,matrices);
  assert.equal(g.attributes.veil,fade);
  const firstYaw=-.8+(art.landscapeOrbit?.yawOffset??0)+(art.scene==='kepler'?.24:0);
  let visible=0,quiet=0;
  for(let i=0;i<760;i++){
   const yaw=firstYaw+(i<260?0:i*.051);
   const pitch=i<260?.59:i%5===0?Math.PI/2:.27+.76*(i%13)/13;
   eye.setFromSphericalCoords(36,Math.PI/2-pitch,yaw);
   flight.update(.125,eye,false);
   if(!flock.visible){quiet++;continue}
   visible++;
   for(let j=0;j<flock.count;j++){
    if(fade.getX(j)===0)continue;
    flock.getMatrixAt(j,pose);
    center.setFromMatrixPosition(pose);
    const radius=pose.getMaxScaleOnAxis()*(g.boundingSphere.radius+g.boundingSphere.center.length());
    const dx=Math.max(0,Math.abs(center.x)-half),dz=Math.max(0,Math.abs(center.z)-half);
    assert.ok(Math.hypot(dx,dz)>radius,name+' enters board perimeter');
    assert.ok(flightClearance(eye,center,half)>radius,name);
   }
  }
  assert.ok(visible>5&&quiet>35,art.id);
  const time=flight.stats().time,version=matrices.version;
  flight.update(.2,eye,true);
  assert.equal(flock.visible,false);
  assert.equal(flight.stats().time,time);
  assert.equal(matrices.version,version);
 }
 assert.equal(scene.children.length,1);
});

test('an object along a view ray to any playable corner stays hidden, even when panning or zooming',()=>{
 const p=new THREE.Vector3(),point=new THREE.Vector3();
 for(const eye of [new THREE.Vector3(0,35,0),new THREE.Vector3(-3,24,7),new THREE.Vector3(18,9,-15),new THREE.Vector3(-12,5,4)]){
  for(const x of [-half,0,half])for(const z of [-half,0,half])for(const y of [0,1.65]){
   point.set(x,y,z);
   for(const t of [.21,.51,.81,1]){
    p.lerpVectors(eye,point,t);
    assert.ok(flightClearance(eye,p,half)<=1e-6);
   }
  }
 }
});

test('both docking lanes spend at least two seconds inside the fitted desktop view, clear of the HUD',()=>{
 const scene=new THREE.Scene(),flight=createVisitors(THREE,scene,half);
 flight.setSource(source);
 const point=new THREE.Vector3(),pose=new THREE.Matrix4();
 for(const [w,h] of [[1093,614],[1280,720],[1366,768],[1600,900]]){
  for(const art of CAMPAIGN_WORLDS.filter(w=>w.scene==='kepler'||w.id==='shipyard')){
   flight.setWorld(art);
   const [flock]=scene.children;
   const camera=new THREE.PerspectiveCamera(40,w/h,.1,200);
   const ship=art.id==='shipyard',orbit=art.landscapeOrbit;
   const target=new THREE.Vector3(...(orbit?.focus??[0,0,0]));
   const pitch=.86-.08-(ship?.32:.25)+(orbit?.pitchOffset??0);
   camera.position.setFromSphericalCoords(33*(orbit?.distanceScale??.94),Math.PI/2-pitch,
    -.8+(orbit?.yawOffset??.24)).add(target);
   target.y-=.65;
   camera.lookAt(target);
   camera.updateMatrixWorld();
   const fit=fitOrbit(camera,point,half,w,h,Math.max(h*.064,52)+6,
    h-Math.max(h*.09,78)-Math.max(18,h*.025),0);
   camera.zoom=fit.zoom;
   camera.setViewOffset(w,h,0,fit.offset,w,h);
   let streak=0,longest=0;
   for(let f=0;f<90;f++){
    flight.update(.1,camera.position,false);
    flock.getMatrixAt(0,pose);
    point.setFromMatrixPosition(pose).project(camera);
    const clear=flock.visible&&flock.geometry.attributes.veil.getX(0)>.95&&
     Math.abs(point.x)<.92&&point.y>-.6&&point.y<(ship?.69:.36);
    streak=clear?streak+1:0;
    longest=Math.max(longest,streak);
   }
   assert.ok(longest>=20,art.id+' at '+w+'px visible for '+longest/10+'s');
  }
 }
});
