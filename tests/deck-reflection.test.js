import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createDeckReflection,deckUniforms} from '../src/deck-reflection.js';
import {polishByWorld} from '../src/panel-surface.js';

function setup(){
 const group=new THREE.Group(),camera=new THREE.PerspectiveCamera();
 camera.position.set(6,16,30);
 const background=new THREE.Color(0x102550);
 const renderer={
  shadowMap:{needsUpdate:true},target:null,color:background.clone(),alpha:.7,
  getRenderTarget(){return this.target},
  setRenderTarget(frame){this.target=frame},
  getClearColor(out){return out.copy(this.color)},
  getClearAlpha(){return this.alpha},
  setClearColor(c,a){this.color.set(c);this.alpha=a},
  clear(){assert.equal(this.alpha,0)},
  render(proxy){this.last=proxy;this.shadowMap.needsUpdate=false}
 };
 const reflection=createDeckReflection(THREE,group);
 const render=(revision=1,result=1,moving=false)=>reflection.prepare(renderer,camera,revision,result,moving);
 return {group,camera,renderer,background,reflection,render};
}

test('the deck uses real optics and wall instances, excluding the planar mirror pass',()=>{
 const {group,camera,renderer,background,reflection,render}=setup();
 const material=new THREE.MeshStandardMaterial({color:0x441133,emissive:0x004400});
 const geometry=new THREE.BoxGeometry();
 for(let i=0;i<3;i++){
  const mesh=new THREE.Mesh(geometry,material);
  mesh.userData.piece={type:'mirror'};
  mesh.isReflector=i===2;
  mesh.position.x=i;
  group.add(mesh);
 }
 const walls=new THREE.InstancedMesh(geometry,material,2);
 walls.setMatrixAt(1,new THREE.Matrix4().makeTranslation(3,0,2));
 walls.position.set(2,0,0);
 walls.userData.instances=[{},{}];
 group.add(walls);
 for(const q of ['auto','balanced','performance']){
  reflection.setQuality(q);render();
  assert.equal(reflection.size,0);
  assert.equal(reflection.captures,0);
 }
 reflection.setQuality('ultra');render();render();
 assert.equal(reflection.captures,1);
 assert.equal(reflection.size,768);
 assert.equal(renderer.last.children.length,1);
 const batch=renderer.last.children[0];
 assert.equal(batch.count,4);
 assert.equal(batch.geometry,geometry);
 const m=new THREE.Matrix4();
 batch.getMatrixAt(3,m);
 assert.equal(m.elements[12],5);
 assert.equal(renderer.target,null);
 assert.ok(background.equals(renderer.color));
 assert.equal(renderer.alpha,.7);
 assert.equal(renderer.shadowMap.needsUpdate,true);
 const shared=deckUniforms(THREE),map=shared.reflectedInstruments.value;
 assert.equal(map.generateMipmaps,true);
 camera.position.x+=1;
 render();render();
 assert.equal(reflection.captures,2);
 render(1,2,true);render(1,2,false);render(1,2,false);
 assert.equal(reflection.captures,4);
 let freed=0;
 batch.addEventListener('dispose',()=>freed++);
 group.clear();render(2,3);
 assert.equal(freed,1);
 assert.equal(renderer.last.children.length,0);
 assert.equal(shared.reflectedInstruments.value,map);
 reflection.setQuality('performance');
 assert.equal(shared.reflectionScale.value,0);
 assert.equal(shared.reflectedInstruments.value,null);
 reflection.dispose();
});

test('a failed deck pass restores the original render target, shadows and background',()=>{
 const {renderer,background,reflection,render}=setup();
 const target={};
 renderer.target=target;
 renderer.render=()=>{renderer.shadowMap.needsUpdate=false;throw new Error('test')};
 reflection.setQuality('cinematic');
 assert.equal(reflection.size,512);
 assert.throws(render,/test/);
 assert.equal(renderer.target,target);
 assert.ok(renderer.color.equals(background));
 assert.equal(renderer.shadowMap.needsUpdate,true);
 reflection.dispose();
});

test('ice reflects more sharply than honed stone and every deck has a finish',()=>{
 for(const id of ['kepler','shipyard','frost','forge','abyss','heliostat','grotto','sanctuary']){
  const [gain,radius]=polishByWorld[id];
  assert.ok(gain>0&&gain<.5&&radius>0);
 }
 assert.ok(polishByWorld.frost[1]<polishByWorld.heliostat[1]);
});
