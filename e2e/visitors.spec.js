import {test,expect} from '@playwright/test';

test('a flyby continues across laptop resizes and parks on reduced motion and performance',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.setViewportSize({width:1366,height:768});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug&&document.querySelector('#startup-screen').hidden);
 const quality=value=>page.locator('#menu-quality').selectOption(value,{force:true});
 await quality('balanced');
 await page.evaluate(()=>{
  window.__debug.freezeAnimations(true,{onDemand:true});
  window.__debug.setTheme('japan');
 });
 await page.waitForFunction(()=>window.__debug.getLevelState().pilotStatus==='ready'&&
  window.chromatron.getVisualStats().visitors.ready&&window.chromatron.getVisualStats().abutments==='bank_japan');
 let tick=0;
 const step=()=>page.evaluate(t=>{
  window.__debug.renderPreviewAt(t);
  return window.chromatron.getVisualStats().visitors;
 },tick+=.25);
 const before=await step();
 expect(before.id).toBe('japan');
 for(let i=0;i<11;i++)await step();
 for(const [width,height] of [[1366,768],[1280,720],[1093,614]]){
  await page.setViewportSize({width,height});
  const pass=await step();
  expect(await page.evaluate(()=>window.chromatron.getVisualStats().abutments)).toBe('bank_japan');
  expect(pass.visible).toBeGreaterThan(0);
  expect(pass.time).toBeGreaterThan(before.time);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
 }
 await page.emulateMedia({reducedMotion:'reduce'});
 const paused=await step();
 expect(paused.visible).toBe(0);
 expect((await step()).time).toBe(paused.time);
 await page.emulateMedia({reducedMotion:'no-preference'});
 expect((await step()).visible).toBeGreaterThan(0);
 await quality('performance');
 expect((await step()).visible).toBe(0);
 expect(errors).toEqual([]);
});
