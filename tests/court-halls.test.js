import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {COURTS} from '../src/heritage-courts.js';
import {mountCourt} from '../src/court-materials.js';
import {primeShore,foregroundRamp} from '../src/court-depth.js';

const three={...THREE,TextureLoader:class{
 load(url,ok){ok(new THREE.Texture())}
 async loadAsync(){return new THREE.Texture()}
}};

for(const day of COURTS.filter(d=>!d.dusk))test(day.region+' skyline fits both light rigs in one opaque draw',async()=>{
 const name='hall-'+day.region;
 const data=await readFile(new URL('../assets/models/scenery/'+name+'.glb',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(data).buffer,'');
 assert.equal(scene.children.length,1);
 const mesh=scene.getObjectByName(name);
 assert.equal(mesh.material.name,'Landmark');
 const {attributes:{position:p,color,uv,uv1},index}=mesh.geometry;
 assert.ok(index.count>9000);
 for(const a of [color,uv,uv1])assert.equal(a.count,p.count);
 const finishes=new Set();
 for(let i=0;i<p.count;i++){
  assert.ok(uv.getX(i)>.1&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1);
  assert.ok(uv1.getX(i)>=0&&uv1.getX(i)<2&&uv1.getY(i)>=0&&uv1.getY(i)<=1);
  finishes.add(uv.getX(i));
 }
 assert.ok(finishes.size>=2);
 // A full triangle must stay in at least one of the four outer half planes.
 for(let i=0;i<index.count;i+=3){
  const tri=[index.getX(i),index.getX(i+1),index.getX(i+2)];
  assert.ok([0,2].some(k=>[-1,1].some(s=>tri.every(j=>s*p.getComponent(j,k)>10.15))));
  assert.ok(tri.every(j=>uv1.getX(j)===uv1.getX(tri[0])));
 }
 for(const definition of COURTS.filter(d=>d.region===day.region)){
  const record={definition,root:new THREE.Group(),scenicTime:{value:0}};
  mountCourt(three,record,new THREE.Group(),null,null,null,null,null,null,scene);
  const placed=record.root.getObjectByName(name);
  assert.equal(placed.geometry,mesh.geometry);
  assert.notEqual(placed.material,mesh.material);
  assert.ok(placed.receiveShadow&&placed.castShadow&&!placed.material.transparent);
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  placed.material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/hallFinish=uv1/);
  assert.match(shader.vertexShader,/dot\(shore.xz,towards\)/);
  assert.match(shader.fragmentShader,/hallFinish.x/);
  assert.match(shader.fragmentShader,/onTable/);
  assert.match(shader.fragmentShader,/float saddle=/);
  assert.equal(shader.uniforms.tide,record.scenicTime);
  assert.equal(shader.uniforms.mechanismTime,record.scenicTime);
  assert.ok(shader.vertexShader.indexOf('transformed=drivenPoint;')<shader.vertexShader.indexOf('shore=(modelMatrix'));
  const shadow={...THREE.ShaderLib.depth};
  placed.customDepthMaterial.onBeforeCompile(shadow);
  assert.match(shadow.vertexShader,/if\(uv2.x!=0.\)transformed=_hinge/);
  for(const copy of placed.children.filter(c=>c.userData.shoreDepth)){
   const early={...THREE.ShaderLib.basic};
   copy.material.onBeforeCompile(early);
   assert.match(early.vertexShader,/if\(uv2.x!=0.\)transformed=_hinge/);
  }
 }
});

test('low orbit clears the outer boiler without stretching cherry trees across the channel',()=>{
 const {start,end,drop}=foregroundRamp;
 const offset=z=>drop*THREE.MathUtils.smoothstep(z,start,end);
 // Deck corners and inner slipway are inside the stationary zone at every yaw.
 assert.ok(start>Math.SQRT2*10.15);
 assert.equal(offset(17),0);
 assert.ok(offset(25.31)>8.5);
 // The steepest slope of smoothstep is 1.5 times the average slope.
 assert.ok(1.5*drop/(end-start)<1.5);
 assert.ok(offset(20.8)-offset(18.9)<2.4);
});

test('early shore depth shares opaque geometry, face orientation and the field cut',()=>{
 const group=new THREE.Group();
 const mesh=(props={})=>new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({name:'Basalt',...props}));
 const a=mesh(),b=mesh(),c=mesh({side:THREE.DoubleSide});
 const skip=[mesh({name:'Water'}),mesh({transparent:true}),mesh({alphaTest:.5}),mesh({depthWrite:false}),
  mesh({depthTest:false}),mesh({displacementMap:new THREE.Texture()}),mesh({polygonOffset:true}),
  mesh({depthFunc:THREE.GreaterDepth}),new THREE.InstancedMesh(a.geometry,a.material,2),
  new THREE.SkinnedMesh(b.geometry,b.material)];
 group.add(a,b,c,...skip);
 primeShore(THREE,group,'if(shore.x<4.)discard;');
 for(const n of skip)assert.equal(n.children.length,0);
 for(const n of [a,b,c]){
  assert.equal(n.children.length,1);
  const cover=n.children[0];
  assert.equal(cover.geometry,n.geometry);
  assert.equal(cover.material.side,n.material.side);
  assert.equal(cover.material.colorWrite,false);
  assert.ok(!cover.castShadow&&cover.renderOrder<n.renderOrder);
  const shader={...THREE.ShaderLib.basic};
  cover.material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/modelMatrix\*vec4\(transformed/);
  assert.match(shader.vertexShader,/dot\(shore.xz,towards\)/);
  assert.match(shader.fragmentShader,/if\(shore.x<4.\)discard;/);
 }
 assert.equal(a.children[0].material,b.children[0].material);
 assert.notEqual(a.children[0].material,c.children[0].material);
});
