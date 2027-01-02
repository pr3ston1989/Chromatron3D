import test from 'node:test';
import assert from 'node:assert/strict';
import {lightDirection} from '../src/bench-light.js';
import {createCinematicPass} from '../src/cinematic-pass.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {Vector3} from 'three';

test('bank highlight roll-off follows each region and eases off at dusk',()=>{
 const cine=createCinematicPass({Vector3},class{constructor(shader){this.uniforms=shader.uniforms}});
 const seen=new Set(),uniform=cine.pass.uniforms.uShoulder;
 for(const {id} of CAMPAIGN_WORLDS){
  cine.setBiome(id);seen.add(uniform.value);
 }
 for(const region of ['japan','greece','rome','nordic','cyber','steam','springs','ink']){
  cine.setBiome('observatory',null,region);
  const day=uniform.value;
  seen.add(day);
  cine.setBiome('observatory',null,region,true);
  assert(uniform.value<day&&uniform.value>0);
 }
 assert.equal(seen.size,16);
});

test('every campaign environment has its own grade without film grain on optics',()=>{
 const cine=createCinematicPass({Vector3},class{constructor(shader){this.uniforms=shader.uniforms}});
 const tones=new Set(),air=new Set(),fill=new Set(),haze=new Set();
 for(const {id} of CAMPAIGN_WORLDS){
  cine.setBiome(id);
  const {uTint,uGrainAmount}=cine.pass.uniforms;
  assert.equal(uGrainAmount.value,0);
  tones.add(uTint.value.toArray().join(','));
  const {uSun,uHaze}=cine.pass.uniforms;
  assert.ok(uSun.value.equals(new Vector3(...lightDirection(id)).normalize()));
  assert.ok(uSun.value.y>.1);
  assert.ok(uHaze.value.toArray().every(v=>v>0&&v<1));
  haze.add(uHaze.value.toArray().join(','));
  const scatter=cine.pass.uniforms.uAir.value.toArray();
  assert.ok(scatter.every(c=>c>0&&c<.5));
  air.add(scatter.join(','));
  const bounce=cine.pass.uniforms.uBounce.value.toArray();
  assert.ok(bounce.every(c=>c>=.4&&c<=1));
  assert.ok(bounce[2]>bounce[0]);
  fill.add(bounce.join(','));
 }
 assert.equal(tones.size,8);
 assert.equal(air.size,8);
 assert.equal(fill.size,8);
 assert.equal(haze.size,8);
});
import {QUALITY_MODES,normalizeQuality,profileFor,reflectionCandidates,nextAutoProfile,rasterScale} from '../src/visual-quality.js';
import windowZoom from '../desktop/scale.cjs';
import {readFileSync} from 'node:fs';
import {CLASSIC_TYPE_NAMES} from '../src/classic-pieces.js';
test('Ultra retains physical pixels and caps supersampling at UHD',()=>{
 const ultra=profileFor('ultra');
 for(const [w,h,factor] of [[1093,614,1],[1280,720,1],[1366,768,1],[1920,1080,1],[2560,1440,1.25],[3840,2160,2]]){
  assert.equal(windowZoom(w,h),factor);
  const {output,scene}=rasterScale(ultra,factor,w/factor,h/factor);
  assert.equal(output,factor);
  assert.equal(scene,Math.min(factor*1.35,3840*factor/w));
 }
 assert.deepEqual(rasterScale(ultra,1.875,2048,1152),{output:1.875,scene:1.875});
 assert.deepEqual(rasterScale(profileFor('performance'),2,1366,768),{output:1,scene:1});
 assert.ok(!profileFor('auto').precision);
});
test('each precision mesh adds detail within the Blender budget',()=>{
 function triangles(folder,name){
  const b=readFileSync(new URL('../assets/models/'+folder+'/'+name+'.glb',import.meta.url));
  assert.equal(b.toString('ascii',0,4),'glTF');
  const gltf=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
  return gltf.meshes.flatMap(m=>m.primitives).reduce((t,p)=>t+gltf.accessors[p.indices].count/3,0);
 }
 for(const name of CLASSIC_TYPE_NAMES.slice(2)){
  const count=triangles('precision',name);
  assert.ok(count>triangles('optical-bench',name)&&count<=16000,name);
 }
});
test('quality profiles are finite and ordered by GPU cost',()=>{
 assert.deepEqual(QUALITY_MODES,['auto','performance','balanced','cinematic','ultra']);
 assert.equal(normalizeQuality('wrong'),'auto');
 assert.equal(profileFor('auto').reflectorCount,1);
 assert.equal(profileFor('performance').reflectorCount,0);
 assert.ok(profileFor('cinematic').reflectionSize>profileFor('balanced').reflectionSize);
 assert.ok(profileFor('cinematic').pixelRatio>profileFor('balanced').pixelRatio);
 assert.ok(profileFor('performance').maxBeamLights<profileFor('balanced').maxBeamLights);
 assert.ok(profileFor('balanced').maxBeamLights<=profileFor('cinematic').maxBeamLights);
 assert.ok(profileFor('performance').maxOpticLights<profileFor('cinematic').maxOpticLights);
});
test('a selected mirror gets the real reflection before other mirrors',()=>{
 const a={type:'mirror',id:1,inTray:false},b={type:'mirror',id:2,inTray:false},c={type:'mirror',id:3,inTray:true};
 assert.deepEqual(reflectionCandidates([a,b,c],b,1),[b]);
 assert.deepEqual(reflectionCandidates([a,b,c],b,2),[b,a]);
 assert.deepEqual(reflectionCandidates([a,b,c],b,0),[]);
 assert.deepEqual(reflectionCandidates([a,b,c],c,2),[a,b]);
});
test('automatic downgrade and recovery need sustained evidence',()=>{
 assert.equal(nextAutoProfile('balanced',2,0),'balanced');
 assert.equal(nextAutoProfile('balanced',3,0),'performance');
 assert.equal(nextAutoProfile('performance',0,11),'performance');
 assert.equal(nextAutoProfile('performance',0,12),'balanced');
});
