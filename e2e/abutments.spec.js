import {test,expect} from '@playwright/test';

// These two worlds already declare their own lip and drift in the
// landscape shader. Only a WebGL link can check the composed program.
for(const id of ['sanctuary','frost']){
 test(`terrain and gallery shaders link together in ${id}`,async({page})=>{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
  await page.setViewportSize({width:1093,height:614});
  await page.goto('/?debug=1');
  await page.waitForFunction(()=>window.__debug&&document.querySelector('#startup-screen').hidden);
  await page.locator('#menu-quality').selectOption('ultra',{force:true});
  await page.evaluate(id=>{
   window.__debug.freezeAnimations(true,{onDemand:true});
   window.__debug.setTheme(id);
  },id);
  await page.waitForFunction(id=>{
   const stats=window.chromatron.getVisualStats();
   return stats.environment.visible&&stats.environment.biome===id&&stats.abutments==='bank_'+id&&
    stats.pierDetail==='ultra'&&stats.vista==='vista-'+id;
  },id);
  const scene=await page.evaluate(()=>{
   window.__debug.renderPreviewAt(1);
   return window.chromatron.getVisualStats();
  });
  expect(scene.effectiveQuality).toBe('ultra');
  expect(scene.reliefSamples).toBe(28);
  if(id==='frost'){
   await page.locator('#menu-quality').selectOption('balanced',{force:true});
   await page.waitForFunction(()=>window.chromatron.getVisualStats().pierDetail==='standard');
   await page.locator('#menu-quality').selectOption('ultra',{force:true});
   await page.waitForFunction(()=>window.chromatron.getVisualStats().pierDetail==='ultra');
   await page.evaluate(()=>window.__debug.renderPreviewAt(2));
  }
  expect(errors).toEqual([]);
 });
}
