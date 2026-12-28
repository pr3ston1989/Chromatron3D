import {useTool} from './hud-tools.js';
import {expect,test} from '@playwright/test';

test('score hands over on the audio clock and moving sources follow the scene',async({page})=>{
 await page.route('**/motion-test.html',route=>route.fulfill({
  contentType:'text/html',body:'<button>Start</button>'
 }));
 await page.goto('/motion-test.html');
 await page.evaluate(async()=>{
  const {createScore,createSoundscape}=await import('/src/soundscape.js');
  const {trace}=await import('/src/optics.js');
  const probe=window.probe={files:[],effects:[],panners:[]};
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   if(!this.loop)probe.effects.push([Math.round(this.buffer.duration),args[1]]);
   if(Math.round(this.buffer.duration)===60)this.addEventListener('ended',()=>{probe.parked=true});
   start.apply(this,args);
  };
  const panner=AudioContext.prototype.createPanner;
  AudioContext.prototype.createPanner=function(){
   const node=panner.call(this);
   probe.panners.push(node);return node;
  };
  document.querySelector('button').onclick=async()=>{
   const ctx=new AudioContext();
   await ctx.resume();
   const score=createScore(ctx,ctx.destination,file=>{
    probe.files.push(file);
    return ctx.createBuffer(1,ctx.sampleRate*4.5,ctx.sampleRate);
   },(id,progress)=>'score/'+id+'-'+(progress>.7?'3':'1')+'.mp3');
   score.change('forge');score.progress(.85);
   const scene=createSoundscape();
   scene.setMix('music',0);
   scene.setBiome('forge');
   await scene.setEnabled(true);
   const camera={position:{distanceTo:()=>30},matrixWorld:{elements:new DOMMatrix().toFloat32Array()}};
   const target={x:0,y:0,z:0},press={position:{x:-7,y:1,z:1}};
   const env={seconds:1,extra:press};
   window.frame=(time,x,still=false)=>{
    env.seconds=time;press.position.x=x;
    scene.frame(camera,target,env,null,still);
   };
   window.frame(1,-7);
   const laser={x:1,y:7,rot:2,color:7,type:'laser'};
   const parts=[laser,{type:'splitter',rot:1,x:4,y:7}];
   const vec=(x,y)=>({x:x-7,y:0,z:y-7});
   scene.updateBoard(parts,trace([laser]),trace(parts),vec);
   scene.setMix('lasers',0);
   scene.effect('previewLaser');
   probe.ready=true;
   window.stopMix=()=>{score.change(null);return Promise.all([ctx.close(),scene.setEnabled(false)])};
  };
 });
 await page.locator('button').click();
 await page.waitForFunction(()=>window.probe.ready);
 await page.waitForFunction(()=>window.probe.files.length>=2);
 expect(await page.evaluate(()=>window.probe.files.slice(0,2))).toEqual(['score/forge-1.mp3','score/forge-3.mp3']);
 // Render frames as the game does. A single call can fall between audio ticks.
 await page.waitForFunction(()=>{
  window.frame(1.4,-7);
  return window.probe.panners[1]?.positionX.value< -5;
 });
 await page.waitForFunction(()=>{
  window.frame(1.7,7);
  return window.probe.panners[1].positionX.value>5;
 });
 await page.evaluate(()=>{
  // The final parked frame can arrive within the same audio tick.
  window.frame(1.8,7);
  window.frame(1.9,7,true);
 });
 await page.waitForFunction(()=>window.probe.parked,null,{timeout:1500});
 const samples=await page.evaluate(()=>window.probe.effects.filter(([duration])=>duration>=16));
 expect(samples).toEqual([[16,2],[60,48]]);
 await page.evaluate(()=>window.stopMix());
});

test('all biome loops decode, repeated levels keep phase and muted cues stay independent',async({page})=>{
 // Use the real Vite module and Web Audio without building eight WebGL scenes.
 await page.route('**/mixer-test.html',route=>route.fulfill({
  contentType:'text/html',body:'<button>Start</button>'
 }));
 await page.goto('/mixer-test.html');
 await page.evaluate(async()=>{
  const {createSoundscape}=await import('/src/soundscape.js');
  const start=AudioBufferSourceNode.prototype.start;
  const probe=window.probe={started:[],live:0,samples:[]};
  AudioBufferSourceNode.prototype.start=function(...args){
   start.apply(this,args);
   if(this.loop){
    probe.started.push(this.buffer.duration);
    probe.live++;
    this.addEventListener('ended',()=>probe.live--);
   }else probe.samples.push([Math.round(this.buffer.duration),args[1]]);
  };
  window.scene=createSoundscape();
  document.querySelector('button').onclick=async()=>{
   await window.scene.setEnabled(true);
   probe.ready=true;
  };
 });
 await page.locator('button').click();
 await page.waitForFunction(()=>window.probe.ready);
 const worlds=['observatory','shipyard','heliostat','grotto','forge','abyss','sanctuary','frost'];
 for(const [index,id] of worlds.entries()){
  await page.evaluate(id=>{window.scene.setBiome(id);window.scene.setBiome(id)},id);
  await page.waitForFunction(n=>window.probe.started.length>=n,2*(index+1));
 }
 await expect.poll(()=>page.evaluate(()=>window.probe.live)).toBe(2);
 const durations=await page.evaluate(()=>window.probe.started);
 expect(durations.filter(d=>d>=120&&d<=240)).toHaveLength(8);
 expect(durations.filter(d=>d>9&&d<20)).toHaveLength(8);
 const samples=await page.evaluate(()=>{
  const {scene,probe}=window;
  probe.samples.length=0;
  scene.setMix('effects',0);
  scene.effect('place','mirror');
  scene.effect('place','splitter');
  scene.effect('undo');
  scene.setMix('instruments',0);
  scene.effect('lit');
  scene.effect('turn','filter');
  scene.setMix('effects',60);
  scene.effect('select','prism');
  scene.effect('lit');
  return probe.samples;
 });
 expect(samples).toEqual([[7,0],[7,2.5],[3,0]]);
});

test('sound starts on a gesture, loops the score and resumes without layering it',async({page})=>{
 await page.addInitScript(()=>{
  const AudioContext=window.AudioContext;
  window.__soundProbe={context:null,music:0,air:0,beam:0,effects:0};
  window.AudioContext=class extends AudioContext{
   constructor(...args){
    super(...args);
    window.__soundProbe.context=this;
   }
   createBufferSource(){
    const source=super.createBufferSource();
    const start=source.start.bind(source);
    source.start=(...args)=>{
     start(...args);
     if(source.buffer?.duration>0)window.__soundProbe[source.loop?(source.buffer.duration>30?'music':Math.round(source.buffer.duration)===16?'beam':'air'):'effects']++;
    };
    return source;
   }
  };
 });
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 const audio=page.locator('#audio');
 const readProbe=()=>page.evaluate(()=>({
  state:window.__soundProbe.context?.state,music:window.__soundProbe.music,beam:window.__soundProbe.beam,air:window.__soundProbe.air,effects:window.__soundProbe.effects
 }));
 expect(await readProbe()).toMatchObject({music:0,effects:0});
 await useTool(page,'audio');
 await expect(audio).toHaveAttribute('aria-pressed','true');
 await expect.poll(async()=>(await readProbe()).state).toBe('running');
 await expect.poll(async()=>(await readProbe()).music).toBe(1);
 await expect.poll(async()=>(await readProbe()).air).toBe(1);
 await expect.poll(async()=>(await readProbe()).effects).toBeGreaterThan(0);
 await useTool(page,'audio');
 await expect(audio).toHaveAttribute('aria-pressed','false');
 await expect.poll(async()=>(await readProbe()).state).toBe('suspended');
 const paused=await readProbe();
 await useTool(page,'audio');
 await expect.poll(async()=>(await readProbe()).state).toBe('running');
 await expect.poll(async()=>(await readProbe()).effects).toBeGreaterThan(paused.effects);
 expect((await readProbe()).music).toBe(1);
 expect((await readProbe()).air).toBe(1);
 expect((await readProbe()).beam).toBe(1);
});
