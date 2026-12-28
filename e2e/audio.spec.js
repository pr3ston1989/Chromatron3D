import {useTool} from './hud-tools.js';
import {expect,test} from '@playwright/test';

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
 expect(durations.filter(d=>d>43)).toHaveLength(8);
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
  window.__soundProbe={context:null,music:0,air:0,effects:0};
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
     if(source.buffer?.duration>0)window.__soundProbe[source.loop?(source.buffer.duration>30?'music':'air'):'effects']++;
    };
    return source;
   }
  };
 });
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 const audio=page.locator('#audio');
 const readProbe=()=>page.evaluate(()=>({
  state:window.__soundProbe.context?.state,music:window.__soundProbe.music,air:window.__soundProbe.air,effects:window.__soundProbe.effects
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
});
