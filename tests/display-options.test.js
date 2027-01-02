import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import windowZoom from '../desktop/scale.cjs';
import {autoTuner,displayOptions,fitOrbit,renderSize,videoProfile,videoUndo} from '../src/display-options.js';
import {readAdapter,adapterCaption} from '../src/video-adapter.js';

test('auto-detect preserves a single restart-safe preset, including Auto with overrides',()=>{
 for(const mode of ['ultra','auto']){
  const saved={mode,options:displayOptions({resolution:'1080',fps:'60',bloom:'off',antialias:'smaa'})};
  const snapshot=videoUndo('auto',displayOptions(),saved);
  assert.deepEqual(videoUndo('auto',displayOptions(),JSON.parse(JSON.stringify(snapshot))),saved);
  assert.equal(videoUndo('auto',displayOptions({fps:'30'}),snapshot),null);
  assert.equal(videoUndo('balanced',displayOptions(),snapshot),null);
 }
});

test('video undo rejects stale, invalid and no-op snapshots',()=>{
 const defaults=displayOptions();
 for(const saved of [null,{}, {mode:'bad',options:defaults},{mode:'auto',options:defaults}]){
  assert.equal(videoUndo('auto',defaults,saved),null);
 }
 assert.deepEqual(videoUndo('auto',defaults,{mode:'ultra',options:{fps:'bad'}}),{mode:'ultra',options:defaults});
});

test('the video settings identify the active driver and distinguish a software renderer from an unknown one',()=>{
 const report=name=>readAdapter({
  getExtension:()=>({UNMASKED_RENDERER_WEBGL:1}),
  getParameter:key=>key===1?name:'WebKit WebGL'
 });
 const discrete=report('ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 (0x00002786) Direct3D11 vs_5_0 ps_5_0, D3D11)');
 assert.equal(adapterCaption(discrete,true),'GPU · NVIDIA GeForce RTX 4070');
 assert.equal(adapterCaption(report('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device), SwiftShader driver)'),true),'CPU · SwiftShader');
 assert.match(adapterCaption(report('llvmpipe (LLVM 17)'),false),/^CPU/);
 assert.match(adapterCaption(report('ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11, D3D11)'),true),/^CPU/);
 assert.equal(adapterCaption(readAdapter({getExtension:()=>null,getParameter:()=> 'WebKit WebGL'}),true),'WebGL · brak nazwy układu');
 assert.equal(adapterCaption(readAdapter({getExtension(){throw Error()}}),false),'WebGL · adapter name unavailable');
});

test('desktop layout fits the client area and changes continuously on resize',()=>{
 for(const [w,h] of [[964,521],[1080,575],[1093,614],[1280,720],[1366,768],[2560,1440],[3840,2160]]){
  const z=windowZoom(w,h);
  assert.ok(w/z>=1092.99&&h/z>=613.99);
  assert.ok(Math.abs(windowZoom(w+1,h+1)-z)<.002);
  for(const percent of [90,100,110,120,125]){
   const scaled=windowZoom(w,h,percent);
   assert.ok(w/scaled>=1092.99&&h/scaled>=613.99);
  }
 }
});

test('Windows UI size preferences stay relative to automatic scaling',()=>{
 assert.equal(windowZoom(1920,1080,110),1.1);
 assert.equal(windowZoom(1920,1080,90),.9);
 assert.equal(windowZoom(1093,614,125),1);
});

test('default orbit keeps the entire grid and optical heads between the header and the tray',()=>{
 const camera=new PerspectiveCamera(40,1,.1,200);
 for(const [w,h] of [[1093,614],[1280,720],[1366,768],[1093,975],[2560,1080]]){
  for(const angle of [0,.5,-.87,Math.PI,2.4]){
   camera.position.set(Math.sin(angle)*24,17,Math.cos(angle)*24);
   camera.lookAt(.4,-.8,0);camera.updateMatrixWorld();
   const fit=fitOrbit(camera,new Vector3(),9.75,w,h,62,h-90,0);
   camera.zoom=fit.zoom;
   camera.setViewOffset(w,h,0,fit.offset,w,h);
   for(const [r,y] of [[9.75,0],[9.1,1.5]]){
    for(const x of [-r,r])for(const z of [-r,r]){
     const p=new Vector3(x,y,z).project(camera);
     const py=(1-p.y)*h/2;
     assert.ok(Math.abs(p.x)<.931&&py>=61.99&&py<=h-89.99);
    }
   }
  }
 }
});

test('saved video choices validate each override without changing a preset',()=>{
 const options=displayOptions({resolution:'8k',fps:-1,shadows:false,post:'off',bloom:'off',precision:'off',reflections:'off',antialias:'fxaa'});
 assert.equal(options.resolution,'profile');
 assert.equal(options.fps,'off');
 const profile=videoProfile('ultra','balanced',options);
 assert.ok(!profile.post&&!profile.bloom&&!profile.models&&profile.shadows);
 assert.equal(profile.reflectorCount,0);
 assert.equal(profile.antialias,'fxaa');
 const base=videoProfile('ultra','balanced',displayOptions());
 assert.ok(base.models&&base.post&&base.bloom&&base.reflectorCount===3);
});

test('resolution follows aspect ratio within GPU limits, independent of desktop zoom',()=>{
 const profile=videoProfile('ultra','balanced',displayOptions());
 assert.deepEqual(renderSize(profile,'native',1.5,1280,720),{output:1.5,width:1920,height:1080});
 assert.deepEqual(renderSize(profile,'720',1.5,1280,720),{output:1,width:1280,height:720});
 assert.deepEqual(renderSize(profile,'1440',1,1280,720),{output:1,width:2560,height:1440});
 const wide=renderSize(profile,'2160',1,3440,1440,4096);
 assert.ok(wide.width===4096&&wide.width*wide.height<=3840*2160);
});

test('auto mode respects the limiter, rejects isolated stutters and avoids tier loops',()=>{
 const sample=autoTuner();
 let tier='balanced';
 for(const fps of [9,20,30,30,30,30,30,30,30])tier=sample(tier,fps,'30');
 assert.equal(tier,'balanced');
 tier=sample(tier,30,'30');
 assert.equal(tier,'cinematic');
 for(let i=0;i<3;i++)tier=sample(tier,24,'off');
 assert.equal(tier,'balanced');
 for(let i=0;i<30;i++)tier=sample(tier,60,'off');
 assert.equal(tier,'balanced');
 for(let i=0;i<3;i++)tier=sample(tier,32,'60');
 assert.equal(tier,'performance');
});
