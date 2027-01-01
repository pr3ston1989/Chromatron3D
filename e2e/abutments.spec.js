import {test,expect} from '@playwright/test';

// These two worlds already declare their own lip and drift in the
// landscape shader. Only a WebGL link can check the composed program.
// Steam includes the extra shore depth draw. The print district uses
// the same bearing attributes with the halftone material and no early draw.
for(const [id,width,height,shore] of [
 ['sanctuary',1093,614,false],['frost',1093,614,false],
 ['steam',1280,720,true],['ink',1366,768,true]
]){
 test(`terrain and gallery shaders link together in ${id}`,async({page})=>{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
  await page.setViewportSize({width,height});
  await page.goto('/?debug=1');
  await page.waitForFunction(()=>window.__debug&&document.querySelector('#startup-screen').hidden);
  await page.locator('#menu-quality').selectOption('ultra',{force:true});
  await page.evaluate(id=>{
   window.__debug.freezeAnimations(true,{onDemand:true});
   window.__debug.setTheme(id);
  },id);
  await page.waitForFunction(([id,shore])=>{
   const stats=window.chromatron.getVisualStats();
   return stats.environment.visible&&stats.environment.biome===id&&stats.abutments==='bank_'+id&&
    stats.pierDetail==='ultra'&&stats.absorberStructure.detail==='ultra'&&stats.vista===(shore?null:'vista-'+id);
  },[id,shore]);
  const scene=await page.evaluate(()=>{
   window.__debug.renderPreviewAt(1);
   return window.chromatron.getVisualStats();
  });
  expect(scene.effectiveQuality).toBe('ultra');
  expect(scene.absorberStructure.bays).toBe(8);
  expect(scene.reliefSamples).toBe(28);
  if(id==='frost'){
   await page.locator('#menu-quality').selectOption('balanced',{force:true});
   await page.waitForFunction(()=>{
    const stats=window.chromatron.getVisualStats();
    return stats.pierDetail==='standard'&&stats.absorberStructure.detail==='standard';
   });
   await page.locator('#menu-quality').selectOption('ultra',{force:true});
   await page.waitForFunction(()=>{
    const stats=window.chromatron.getVisualStats();
    return stats.pierDetail==='ultra'&&stats.absorberStructure.detail==='ultra';
   });
   await page.evaluate(()=>window.__debug.renderPreviewAt(2));
  }
  expect(errors).toEqual([]);
 });
}
