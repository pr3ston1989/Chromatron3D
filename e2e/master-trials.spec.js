import {test,expect} from '@playwright/test';
import {MASTER_LEVELS} from '../src/master-trials.js';

test('expert atlas opens from the menu, separates progress and resumes a draft',async({page})=>{
 test.setTimeout(150000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
  if(!localStorage.getItem('chromatron-start-campaign'))
   localStorage.setItem('chromatron-start-campaign','demo');
 });
 await page.goto('/');
 await page.locator('#menu-campaign').click();
 await page.locator('#campaign-master').click();
 const cards=page.locator('#level-grid button');
 await expect(cards).toHaveCount(MASTER_LEVELS.length);
 await expect(cards.locator('strong')).toHaveText(MASTER_LEVELS.map(level=>level.title.pl));
 const backgrounds=await cards.evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).backgroundImage));
 backgrounds.forEach((art,i)=>expect(art).toContain('master-'+(i+1)+'.webp'));
 await expect(cards.nth(1)).toBeDisabled();
 for(const lang of ['en','pl']){
  await page.evaluate(lang=>window.chromatron.setLanguage(lang),lang);
  await expect(cards.last().locator('strong')).toHaveText(MASTER_LEVELS.at(-1).title[lang]);
  for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1093,614]]){
   await page.setViewportSize({width,height});
   await expect(page.locator('#campaign-master')).toBeInViewport({ratio:.98});
   await page.evaluate(()=>document.fonts.ready);
   const clipped=await cards.evaluateAll(nodes=>{
    const grid=nodes[0].parentElement.getBoundingClientRect();
    return nodes.filter(node=>{
     const r=node.getBoundingClientRect(),t=node.querySelector('strong');
     return !r.width||!r.height||r.top<Math.max(0,grid.top)-1||r.bottom>Math.min(innerHeight,grid.bottom)+1||
      r.left<Math.max(0,grid.left)-1||r.right>Math.min(innerWidth,grid.right)+1||
      t.scrollHeight>t.clientHeight+1||t.scrollWidth>t.clientWidth+1;
    }).map(node=>node.querySelector('strong').textContent);
   });
   expect(clipped,lang+' expert atlas at '+width+' × '+height).toEqual([]);
  }
 }
 await cards.first().click();
 await expect(page.locator('#level-title')).toHaveText(MASTER_LEVELS[0].title.pl);
 await page.waitForFunction(()=>window.chromatron.getVisualStats().environment.visible);
 for(const [width,height] of [[1366,768],[1280,720],[1093,614]]){
  await page.setViewportSize({width,height});
  for(const id of ['#camera-preset','#hint','#reset','#levels-button'])
   await expect(page.locator(id)).toBeInViewport({ratio:.98});
  await expect.poll(()=>page.evaluate(()=>{
   const table=document.querySelector('#scene canvas').getBoundingClientRect();
   return [[0,0],[14,0],[14,14],[0,14]].every(([x,y])=>{
    const p=window.chromatron.projectCell(x,y);
    return p.x>=table.left&&p.x<table.right&&p.y>=table.top&&p.y<table.bottom;
   });
  })).toBe(true);
 }
 await expect.poll(()=>page.evaluate(()=>window.chromatron.getVisualStats().courtModels)).toBeGreaterThan(0);
 await expect.poll(()=>page.locator('#equipment-slots img').evaluateAll(imgs=>
  imgs.length>0&&imgs.every(img=>img.naturalWidth===160&&img.src.includes('japan-')))).toBe(true);
 expect(await page.evaluate(()=>window.chromatron.getVisualStats().environment.biome)).toBe('japan');
 await expect(page.locator('#level-pack-label')).toHaveText('KAMPANIA EKSPERCKA');
 await page.locator('#hint').click();
 await page.locator('#reveal-hint').click();
 await expect(page.locator('#hint-steps .hint-step p').first()).toHaveText(MASTER_LEVELS[0].hints[0].pl);
 await page.locator('#skip-level').click();
 await expect(page.locator('#level-title')).toHaveText(MASTER_LEVELS[1].title.pl);
 await page.locator('#levels-button').click();
 await expect(cards.first()).toHaveAttribute('data-status','skipped');
 await page.locator('#campaign-demo').click();
 await expect(cards.nth(1)).toBeDisabled();
 await page.locator('#levels-close').click();
 await page.locator('#inventory button[data-optic-type=mirror]').click();
 const cell=await page.evaluate(()=>window.chromatron.projectCell(7,7));
 await page.mouse.click(cell.x,cell.y);
 const placed=()=>page.evaluate(()=>window.chromatron.getState().pieces.some(
  p=>p.type==='mirror'&&!p.inTray&&p.x===7&&p.y===7));
 await expect.poll(placed).toBe(true);
 await page.keyboard.press('Shift+ArrowLeft');
 await expect.poll(placed).toBe(false);
 await page.keyboard.press('Control+z');
 await expect.poll(placed).toBe(true);
 // Debug sessions use an in-memory store. Exercise normal persistence.
 await page.goto('/?play=1');
 await expect(page.locator('#level-title')).toHaveText(MASTER_LEVELS[1].title.pl);
 expect(await page.evaluate(()=>window.chromatron.getCampaign())).toBe('master');
 await expect.poll(placed).toBe(true);
 await page.evaluate(()=>window.chromatron.setLanguage('en'));
 await expect(page.locator('#level-title')).toHaveText(MASTER_LEVELS[1].title.en);
});

for(const [passed,end] of [[37,42],[42,MASTER_LEVELS.length]])
test('expert atlas offers the next trials in order after '+passed,async({page},testInfo)=>{
 // Cold-loading up to nine different scenes on the CI software renderer.
 test.setTimeout(process.env.CI?360000:210000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(count=>{
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-start-campaign','master');
  localStorage.setItem('chromatron-reborn-solved-zpwa0t',JSON.stringify(Array.from({length:count},(_,i)=>i)));
  localStorage.setItem('chromatron-reborn-level-zpwa0t',String(count-1));
 },passed);
 await page.setViewportSize({width:1093,height:614});
 await page.goto('/?play=1');
 await expect(page.locator('#level-title')).toHaveText(MASTER_LEVELS[passed-1].title.pl);
 await page.locator('#levels-button').click();
 const cards=page.locator('#level-grid button');
 await expect(page.locator('#level-grid button[data-status="solved"]')).toHaveCount(passed);
 await expect(cards.nth(passed)).toBeEnabled();
 for(let i=passed+1;i<MASTER_LEVELS.length;i++)await expect(cards.nth(i)).toBeDisabled();
 // Checking the CSS alone misses broken images and can capture a grid of
 // blank cards on a cold start. Decode the actual campaign thumbnails.
 await cards.evaluateAll(nodes=>Promise.all(nodes.map(node=>{
  const image=new Image();
  const art=node.style.getPropertyValue('--atlas-art');
  image.src=art.match(/url\(["']?([^"')]+)["']?\)/)[1];
  return image.decode();
 })));
 await page.screenshot({path:testInfo.outputPath('expert-atlas.png')});
 await cards.nth(passed).click();
 for(let i=passed;i<end;i++){
  await expect(page.locator('#level-title')).toHaveText(MASTER_LEVELS[i].title.pl);
  expect(await page.evaluate(()=>window.chromatron.getPuzzleTools())).toMatchObject({
   levelKey:'zpwa0t:'+i,verifiedSolution:true
  });
  if(i<end-1){
   await page.locator('#hint').click();
   await page.locator('#skip-level').click();
  }
 }
});

test('expert atlas honours a five-trial save and opens the new chapter',async({page})=>{
 test.setTimeout(120000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-start-campaign','master');
  localStorage.setItem('chromatron-reborn-solved-zpwa0t','[0,1,2,3,4]');
  localStorage.setItem('chromatron-reborn-level-zpwa0t','4');
  localStorage.setItem('chromatron-reborn-credit-wallet',JSON.stringify({
   balance:26,unlocked:{'zpwa0t:4':2},rewarded:[0,1,2,3,4].map(i=>'zpwa0t:'+i)
  }));
 });
 await page.goto('/?play=1');
 await expect(page.locator('#level-title')).toHaveText(MASTER_LEVELS[4].title.pl);
 expect(await page.evaluate(()=>window.chromatron.getPuzzleTools())).toMatchObject({
  levelKey:'zpwa0t:4',credits:26,unlocked:2
 });
 await page.locator('#levels-button').click();
 const cards=page.locator('#level-grid button');
 await expect(page.locator('#level-grid button[data-status="solved"]')).toHaveCount(5);
 await expect(cards.nth(5)).toBeEnabled();
 await expect(cards.nth(6)).toBeDisabled();
 await cards.nth(5).click();
 await expect(page.locator('#level-title')).toHaveText(MASTER_LEVELS[5].title.pl);
 expect(await page.evaluate(()=>window.chromatron.getPuzzleTools())).toMatchObject({
  levelKey:'zpwa0t:5',credits:26,unlocked:0,verifiedSolution:true
 });
});
