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
  const firstBounds=await page.evaluate(()=>[innerWidth,innerHeight]);
  await page.evaluate(()=>{
   const meter=document.querySelector('#startup-track');
   const record=()=>window.launchSteps.push(Number(meter.getAttribute('aria-valuenow')));
   window.launchSteps=[];
   record();
   new MutationObserver(record).observe(meter,{attributes:true,attributeFilter:['aria-valuenow']});
  });
  await page.locator('#startup-screen').waitFor({state:'hidden',timeout:120000});
  const steps=await page.evaluate(()=>window.launchSteps);
  assert.ok(steps.every((v,i)=>v>=0&&v<=100&&(!i||v>=steps[i-1])));
  assert.equal(steps.at(-1),100);
  console.log('Loading',steps.length,'updates,',steps.filter(v=>v>36&&v<98).length,'lighting steps');
  assert.deepEqual(await page.evaluate(()=>[innerWidth,innerHeight]),firstBounds);
  assert.equal(await page.locator('#startup-track').getAttribute('aria-valuenow'),'100');
  assert.equal(await page.locator('#scene').getAttribute('data-pending'),null);
  assert.equal(await page.locator('.startup-brand').evaluate(img=>img.naturalWidth),948);
  assert.equal(page.url(),'chromatron://game/index.html');
  const marks=await page.locator('img[src$="/chromatron.svg"]').evaluateAll(async images=>{
   await Promise.all(images.map(img=>img.decode()));
   return images.map(img=>img.naturalWidth);
  });
  assert.deepEqual(marks,[256,256,256,256]);
  assert.equal(await page.evaluate(()=>typeof window.require),'undefined');
  assert.equal(await app.evaluate(({app})=>app.getPath('userData')),profile);
  const checkMode=async full=>{
   await page.waitForFunction(mode=>document.querySelector('#settings-fullscreen').getAttribute('aria-pressed')===String(mode),full);
   assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isFullScreen()),full);
   assert.equal(await page.evaluate(()=>document.fullscreenElement),null);
  };
  await checkMode(!i);
  if(!i){
   await page.waitForLoadState('networkidle');
   await page.waitForFunction(()=>window.chromatron.getVisualStats().environment.visible);
   const cdp=await page.context().newCDPSession(page);
   // Keep the entire emulated viewport on the real monitor.
   const screen=await page.evaluate(()=>[innerWidth,innerHeight]);
   for(const [width,height] of [[1093,614],[1280,720],[1366,768]]){
    const scale=Math.min(1,screen[0]/width,screen[1]/height);
    await cdp.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false,scale});
    assert.ok(await page.evaluate(()=>{
     const rect=id=>document.querySelector(id).getBoundingClientRect();
     return rect('#menu-exit').bottom<rect('.desktop-legend').top&&
      getComputedStyle(document.querySelector('#mission-world')).visibility==='hidden';
    }));
    // CDP scales the video surface but not Playwright's mouse coordinates.
    // Exercise keyboard input here, actual pointer input at native scale below.
    await page.locator('#menu-settings').press('Enter');
    assert.ok(await page.locator('#settings-content').evaluate(el=>el.clientHeight>=el.scrollHeight&&el.clientWidth>=el.scrollWidth));
    const panel=page.locator('.settings-modal');
    const bounds=await panel.boundingBox();
    await page.locator('#tab-video').press('Enter');
    assert.deepEqual(await panel.boundingBox(),bounds);
    assert.ok(await page.locator('#video-content').evaluate(el=>{
     const r=el.getBoundingClientRect();
     return r.top>=0&&r.bottom<=innerHeight&&[el,...el.querySelectorAll('button')].every(o=>
      o.scrollHeight<=o.clientHeight&&o.scrollWidth<=o.clientWidth);
    }));
    await page.keyboard.press('Escape');
   }
   await cdp.send('Emulation.clearDeviceMetricsOverride');
   await page.locator('#menu-play').focus();
   await page.keyboard.press('End');
   await page.keyboard.press('Enter');
   await page.locator('#exit-prompt[open]').waitFor();
   await page.keyboard.press('Escape');
   await page.locator('#exit-prompt').waitFor({state:'hidden'});
   assert.equal(await page.evaluate(()=>document.activeElement.id),'menu-exit');
   await page.keyboard.press('Home');
   await page.keyboard.press('ArrowDown');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'menu-campaign');
   await page.keyboard.press('Alt+Enter');
   await checkMode(false);
   assert.equal(await page.locator('#level-menu').isVisible(),false);
   await page.keyboard.press('F11');
   await checkMode(true);
   await page.locator('#menu-settings').click();
   await page.keyboard.press('ArrowRight');
   assert.equal(await page.evaluate(()=>window.chromatron.getLanguage()),'en');
   await page.keyboard.press('ArrowLeft');
   assert.equal(await page.evaluate(()=>window.chromatron.getLanguage()),'pl');
   await page.locator('#tab-video').click();
   await page.locator('#video-mode').click();
   await checkMode(false);
   await page.locator('#video-resolution').press('ArrowRight');
   await page.locator('#video-resolution').press('ArrowRight');
   await page.locator('#video-fps').press('ArrowRight');
   await page.locator('#video-post').press('ArrowLeft');
   await page.locator('#video-bloom').press('ArrowLeft');
   await page.keyboard.press('Escape');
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
   const settings=await page.evaluate(()=>window.chromatron.getVisualStats());
   assert.equal(settings.sceneHeight,720);
   assert.equal(settings.frameLimit,30);
   assert.equal(settings.postEnabled,false);
   assert.equal(settings.bloomEnabled,false);
   assert.ok(await page.evaluate(()=>{
    const top=document.querySelector('.header').getBoundingClientRect().bottom;
    const bottom=document.querySelector('.game-dock').getBoundingClientRect().top;
    for(let i=0;i<15;i++)for(let j=0;j<15;j++)for(const h of [0,1.4]){
     const {x,y}=window.chromatron.projectCell(i,j,h);
     if(x<=0||x>=innerWidth||y<=top||y>=bottom)return false;
    }
    return true;
   }));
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
   await page.locator('#menu-settings').click();
   await page.locator('#tab-video').click();
   assert.equal(await page.locator('#video-resolution b').textContent(),'720p');
   await page.locator('#video-auto').click();
   await page.keyboard.press('Escape');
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
   assert.equal(stats.frameLimit,0);
   assert.ok(stats.postEnabled&&stats.bloomEnabled);
   assert.equal(stats.reliefSamples,28);
   assert.equal(stats.shadowResolution,3072);
   console.log('Ultra optics',stats.precisionModels,'internal width',stats.sceneWidth);
  }
  assert.deepEqual(errors,[]);
  console.log(profile,'launch',i+1,'local fonts and model loaded, hints saved');
 }finally{await app.close()}
}
