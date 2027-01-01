import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ShaderLib,Vector3} from 'three';
import {createCinematicPass} from '../src/cinematic-pass.js';
import {articulate} from '../src/scenic-joints.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {COURTS} from '../src/heritage-courts.js';

// For every face reserve a separating plane through the whole cycle.
// Bound a rocking arm by its maximum chord, a rotor by its full circle
// and a sliding guide by the two extremes of its track.
const models=[...CAMPAIGN_WORLDS.map(({id})=>'vistas/vista-'+id),
 ...COURTS.filter(c=>!c.dusk).map(c=>'hall-'+c.region)];

test('the scenic clock drives travel and normals and stops at the authored pose',()=>{
 const shader={...ShaderLib.standard,uniforms:{}};
 const time={value:0};
 articulate(shader,time);
 assert.equal(shader.uniforms.mechanismTime,time);
 assert.match(shader.vertexShader,/mechanismTime!=0\./);
 assert.match(shader.vertexShader,/objectNormal=c\*normal/);
 assert.match(shader.vertexShader,/transformed=drivenPoint/);
 assert.match(shader.vertexShader,/attribute highp float _spill/);
 assert.match(shader.vertexShader,/vLocalBounce=bytes\*bytes/);
 assert.match(shader.fragmentShader,/totalEmissiveRadiance\+=vLocalBounce/);
});

test('light shafts follow each location and fade at dusk independently of the optics',()=>{
 const grade=createCinematicPass({Vector3},class{constructor(shader){this.uniforms=shader.uniforms}});
 const {uShaftTint:tint,uShaftShape:profile}=grade.pass.uniforms;
 const colours=new Set();
 for(const {id,region,finish,rig,dusk} of [...CAMPAIGN_WORLDS,...COURTS]){
  grade.setBiome(finish??id,rig?.sun,region,dusk);
  assert.ok(tint.value.toArray().every(n=>n>0&&n<=1));
  colours.add(tint.value.toArray().join(','));
  const {x,y,z}=profile.value;
  assert.ok(x>0&&Math.abs(y)<.3&&z>0&&z<1);
  if(dusk){
   grade.setBiome(finish,rig.sun,region,false);
   assert.ok(profile.value.z>z);
  }
 }
 assert.equal(colours.size,16);
});
for(const name of models)test(name+' has complete rigid joints clear of the board throughout their travel',async()=>{
 const data=await readFile(new URL('../assets/models/scenery/'+name+'.glb',import.meta.url));
 const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(data).buffer,'');
 const {attributes:{_axis:axis,_hinge:pivot,_spill:spill,uv1,uv2:limits,position},index}=scene.children[0].geometry;
 for(const attribute of [axis,pivot,limits,spill]){
  assert.equal(attribute.count,position.count);
  assert.ok(attribute.array.every(Number.isFinite));
 }
 assert.equal(spill.itemSize,1);
 let lit=0;
 for(let i=0;i<position.count;i++){
  const rgb=spill.getX(i);
  assert.ok(Number.isInteger(rgb)&&rgb>=0&&rgb<=0xffffff);
  if(uv1.getX(i)>=.55)assert.equal(rgb,0,'no duplicate emission on luminous faces');
  if(rgb>0)lit++;
 }
 assert.ok(lit>0&&lit<position.count,'local light should reach nearby surfaces only');
 let moving=0;
 const p=new Vector3(),centre=new Vector3(),a=new Vector3();
 for(let i=0;i<index.count;i+=3){
  const first=index.getX(i),speed=limits.getX(first),travel=limits.getY(first);
  let separating=15;
  for(let k=0;k<3;k++){
   const j=index.getX(i+k);
   assert.equal(speed,limits.getX(j));
   if(!speed)continue;
   assert.equal(travel,limits.getY(j));
   for(let c=0;c<3;c++){
    assert.equal(pivot.getComponent(j,c),pivot.getComponent(first,c));
    assert.equal(axis.getComponent(j,c),axis.getComponent(first,c));
   }
   a.fromBufferAttribute(axis,j);
   assert.ok(Math.abs(a.lengthSq()-1)<1e-5);
   centre.fromBufferAttribute(pivot,j);
   p.fromBufferAttribute(position,j);
   let radius;
   if(travel<0)radius=-travel;
   else{
    const arm=p.clone().sub(centre);
    centre.addScaledVector(a,arm.dot(a));
    radius=p.distanceTo(centre);
    if(travel===0)p.copy(centre);
    else radius*=2*Math.sin(Math.min(travel,Math.PI)/2);
   }
   const edge=10.15+radius;
   separating&=(p.x>edge?1:0)|(p.x<-edge?2:0)|(p.z>edge?4:0)|(p.z<-edge?8:0);
  }
  if(speed){
   assert.ok(separating,'joint crosses the optical field at triangle '+i/3);
   moving++;
  }
 }
 assert.ok(moving>0&&moving<index.count/3);
 if(name.startsWith('hall-'))assert.ok(index.count/3-moving<=8500,'static architecture');
});
