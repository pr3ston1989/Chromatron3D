import {_electron} from 'playwright';
import {mkdtempSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
const executablePath=resolve(process.argv[2]||'release/win-unpacked/Chromatron Reborn.exe');
mkdirSync('release',{recursive:true});
const profile=mkdtempSync(resolve('release/qa-'));
for(let i=0;i<2;i++){
 const app=await _electron.launch({executablePath,args:['--user-data-dir='+profile],timeout:60000});
 try{
  const page=await app.firstWindow({timeout:60000});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-300))});
  await page.waitForFunction(()=>window.chromatron,null,{timeout:60000});
  assert.equal(page.url(),'chromatron://game/index.html');
  const marks=await page.locator('img[src$="/chromatron.svg"]').evaluateAll(async images=>{
   await Promise.all(images.map(img=>img.decode()));
   return images.map(img=>img.naturalWidth);
  });
  assert.deepEqual(marks,[256,256,256,256]);
  assert.equal(await page.evaluate(()=>typeof window.require),'undefined');
  assert.equal(await app.evaluate(({app})=>app.getPath('userData')),profile);
  if(!i){
   await page.waitForLoadState('networkidle');
   await page.screenshot({path:join(profile,'menu.jpg'),quality:95});
   await page.locator('#menu-campaign').click();
   await page.locator('#campaign-master').click();
   const cards=page.locator('#level-grid button');
   const count=await cards.count();
   console.log(count,'expert cards');
   assert.equal(count,42);
   const durations=await page.evaluate(async()=>{
    const ctx=new OfflineAudioContext(2,1,48000);
    return Promise.all(['orrery.mp3','optics.wav','instruments.wav','shipyard.mp3','shipyard-air.ogg','score/shipyard-2.mp3','beam.ogg','events.ogg','photon.ogg'].map(async name=>{
     const audio=await fetch('/audio/'+name);
     if(!audio.ok)throw Error('Missing local audio '+name);
     return Math.round((await ctx.decodeAudioData(await audio.arrayBuffer())).duration);
    }));
   });
   assert.deepEqual(durations,[96,3,7,44,18,132,16,60,16]);
   console.log('Offline music and effects decoded');
   await cards.first().click();
   await page.waitForFunction(()=>window.chromatron.getVisualStats().beamSegments>0);
   await page.waitForFunction(()=>window.chromatron.getVisualStats().environment.visible&&!document.querySelector('#scene[data-pending]'),null,{timeout:90000});
   assert.equal(await page.evaluate(()=>window.chromatron.getVisualStats().environment.biome),'shipyard');
   await page.evaluate(async()=>{await document.fonts.ready});
   await page.waitForLoadState('networkidle');
   await page.screenshot({path:join(profile,'board.jpg'),quality:94});
   await page.locator('#hint').click();
   await page.locator('#reveal-hint').click();
   await page.locator('#hint-steps .hint-step p').first().waitFor();
  }
  assert.equal(await page.evaluate(()=>window.chromatron.getCampaign()),'master');
  assert.equal(await page.evaluate(()=>window.chromatron.getPuzzleTools().unlocked),1);
  const fonts=await page.evaluate(async()=>{
   await document.fonts.ready;
   return [...new Set([...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family))];
  });
  console.log(fonts,errors.slice(0,2));
  assert.ok(fonts.includes('Barlow Condensed')&&fonts.includes('Space Grotesk'));
  if(i){
   await page.locator('#menu-play').click();
   await page.evaluate(()=>{
    const quality=document.getElementById('menu-quality');
    quality.value='ultra';
    quality.dispatchEvent(new Event('change',{bubbles:true}));
   });
   await page.waitForFunction(()=>window.chromatron.getVisualStats().precisionModels>0&&!document.querySelector('#scene[data-pending]'),null,{timeout:90000});
   const stats=await page.evaluate(()=>window.chromatron.getVisualStats());
   assert.deepEqual(stats.environment,{biome:'shipyard',status:'ready',visible:true});
   await page.waitForLoadState('networkidle');
   await page.screenshot({path:join(profile,'ultra.jpg'),quality:95});
   assert.equal(stats.effectiveQuality,'ultra');
   assert.equal(stats.reliefSamples,28);
   assert.equal(stats.shadowResolution,3072);
   console.log('Ultra optics',stats.precisionModels,'internal width',stats.sceneWidth);
  }
  assert.deepEqual(errors,[]);
  console.log(profile,'launch',i+1,'local fonts and model loaded, hints saved');
 }finally{await app.close()}
}
