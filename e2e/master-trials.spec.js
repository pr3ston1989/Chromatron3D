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
 for(const [i,level] of MASTER_LEVELS.entries()){
  await expect(cards.nth(i).locator('strong')).toHaveText(level.title.pl);
  await expect(cards.nth(i)).toHaveCSS('background-image',new RegExp('master-'+(i+1)+'\\.webp'));
 }
 await expect(cards.nth(1)).toBeDisabled();
 for(const [width,height] of [[1366,768],[1280,720],[1093,614]]){
  await page.setViewportSize({width,height});
  await expect(page.locator('#campaign-master')).toBeInViewport({ratio:.98});
  for(const card of await cards.all())await expect(card).toBeInViewport({ratio:.98});
  await page.evaluate(()=>document.fonts.ready);
  const clipped=await cards.locator('strong').evaluateAll(titles=>titles.filter(
   t=>t.scrollHeight>t.clientHeight+1||t.scrollWidth>t.clientWidth+1).map(t=>t.textContent));
  expect(clipped,'expert titles at '+width+' × '+height).toEqual([]);
 }
 await cards.first().click();
 await expect(page.locator('#level-title')).toHaveText(MASTER_LEVELS[0].title.pl);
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

test('expert atlas offers the new trials in order after the former finale',async({page},testInfo)=>{
 // Cold-loading six different scenes on the CI software renderer.
 test.setTimeout(process.env.CI?240000:150000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-start-campaign','master');
  localStorage.setItem('chromatron-reborn-solved-zpwa0t',JSON.stringify(Array.from({length:37},(_,i)=>i)));
  localStorage.setItem('chromatron-reborn-level-zpwa0t','36');
 });
 await page.setViewportSize({width:1093,height:614});
 await page.goto('/?play=1');
 await expect(page.locator('#level-title')).toHaveText(MASTER_LEVELS[36].title.pl);
 await page.locator('#levels-button').click();
 const cards=page.locator('#level-grid button');
 await expect(page.locator('#level-grid button[data-status="solved"]')).toHaveCount(37);
 await expect(cards.nth(37)).toBeEnabled();
 for(let i=38;i<MASTER_LEVELS.length;i++)await expect(cards.nth(i)).toBeDisabled();
 // Checking the CSS alone misses broken images and can capture a grid of
 // blank cards on a cold start. Decode the actual campaign thumbnails.
 await cards.evaluateAll(nodes=>Promise.all(nodes.map(node=>{
  const image=new Image();
  const art=node.style.getPropertyValue('--atlas-art');
  image.src=art.match(/url\(["']?([^"')]+)["']?\)/)[1];
  return image.decode();
 })));
 await page.screenshot({path:testInfo.outputPath('expert-atlas.png')});
 await cards.nth(37).click();
 for(let i=37;i<MASTER_LEVELS.length;i++){
  await expect(page.locator('#level-title')).toHaveText(MASTER_LEVELS[i].title.pl);
  expect(await page.evaluate(()=>window.chromatron.getPuzzleTools())).toMatchObject({
   levelKey:'zpwa0t:'+i,verifiedSolution:true
  });
  if(i<MASTER_LEVELS.length-1){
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
