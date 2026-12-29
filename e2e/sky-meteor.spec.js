import {selectQuality} from './hud-tools.js';
import {test,expect} from '@playwright/test';

// The scene clock advances by at most 250 ms per frame. A wall clock wait
// can finish before ignition on SwiftShader, even after several minutes.
// Step the real renderer through one complete first-flight window instead.
for(const [name,width,height,outdoors] of [
 ['shipyard',1366,768,true],['observatory',1280,720,true],['grotto',1093,614,false]
])test(`shooting stars in ${name} respect enclosure and reduced motion`,async({page})=>{
 test.setTimeout(process.env.CI?150000:90000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
 if(process.env.CI)await page.addInitScript(()=>{
  // Keep the same viewport and real sky shader while giving SwiftShader
  // enough frame time to observe the meteor's timed flight.
  Object.defineProperty(window,'devicePixelRatio',{configurable:true,get:()=>.7});
 });
 await page.setViewportSize({width,height});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug);
 await selectQuality(page,'performance');
 expect(await page.evaluate(name=>{
  window.__debug.freezeAnimations(true,{onDemand:true});
  return window.__debug.setTheme(name);
 },name)).toBe(true);
 await page.waitForFunction(()=>window.__debug.getLevelState().pilotStatus==='ready');
 const samples=await page.evaluate(()=>{
  const api=window.__debug;
  api.renderStill();
  return Array.from({length:27},(_,frame)=>{
   api.renderPreviewAt(frame/4);
   return api.getAmbientMotion().meteor;
  });
 });
 if(outdoors){
  expect(samples.slice(0,24).every(head=>head===null)).toBe(true);
  const [first,head]=samples.slice(-2);
  for(const sample of [first,head]){
   expect(sample?.intensity).toBeGreaterThan(.4);
   expect(sample.x).toBeGreaterThan(0);
   expect(sample.x).toBeLessThan(width);
   expect(sample.y).toBeGreaterThan(0);
   expect(sample.y).toBeLessThan(height*.35);
  }
  expect(head.x).toBeGreaterThan(first.x);
  expect(head.y).toBeGreaterThan(first.y);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect.poll(()=>page.evaluate(()=>{
   window.__debug.renderPreviewAt(6.75);
   return window.__debug.getAmbientMotion().meteor;
  })).toBeNull();
 }else{
  expect(samples.every(head=>head===null)).toBe(true);
 }
 expect(errors).toEqual([]);
});
