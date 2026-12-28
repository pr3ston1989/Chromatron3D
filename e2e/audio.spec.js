import {useTool} from './hud-tools.js';
import {expect,test} from '@playwright/test';

test('sound starts on a gesture, loops the score and resumes without layering it',async({page})=>{
 await page.addInitScript(()=>{
  const AudioContext=window.AudioContext;
  window.__soundProbe={context:null,music:0,effects:0};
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
     if(source.buffer?.duration>0)window.__soundProbe[source.loop?'music':'effects']++;
    };
    return source;
   }
  };
 });
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 const audio=page.locator('#audio');
 const readProbe=()=>page.evaluate(()=>({
  state:window.__soundProbe.context?.state,music:window.__soundProbe.music,effects:window.__soundProbe.effects
 }));
 expect(await readProbe()).toMatchObject({music:0,effects:0});
 await useTool(page,'audio');
 await expect(audio).toHaveAttribute('aria-pressed','true');
 await expect.poll(async()=>(await readProbe()).state).toBe('running');
 await expect.poll(async()=>(await readProbe()).music).toBe(1);
 await expect.poll(async()=>(await readProbe()).effects).toBeGreaterThan(0);
 await useTool(page,'audio');
 await expect(audio).toHaveAttribute('aria-pressed','false');
 await expect.poll(async()=>(await readProbe()).state).toBe('suspended');
 const paused=await readProbe();
 await useTool(page,'audio');
 await expect.poll(async()=>(await readProbe()).state).toBe('running');
 await expect.poll(async()=>(await readProbe()).effects).toBeGreaterThan(paused.effects);
 expect((await readProbe()).music).toBe(1);
});
