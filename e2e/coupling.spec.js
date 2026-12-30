import {test,expect} from '@playwright/test';
import {COUPLED_LEVELS} from '../src/coupling.js';

test('Coupling atlas, mirrored turns, mounts and saved dials',async({page})=>{
 test.setTimeout(180000);
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('console',m=>{if(/WebGLProgram|WebGLShader/.test(m.text()))errors.push(m.text())});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
 });
 await page.goto('/');
 await page.locator('#menu-campaign').click();
 await page.locator('#campaign-coupling').click();
 const cards=page.locator('#level-grid button');
 await expect(cards).toHaveCount(50);
 await expect(cards.nth(1)).toBeDisabled();
 for(const lang of ['en','pl']){
  await page.evaluate(lang=>window.chromatron.setLanguage(lang),lang);
  await expect(cards.locator('strong')).toHaveText(COUPLED_LEVELS.map(l=>l.title[lang]));
  for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1093,614]]){
   await page.setViewportSize({width,height});
   await expect(page.locator('#campaign-coupling')).toBeInViewport({ratio:.98});
   await page.evaluate(()=>document.fonts.ready);
   const clipped=await cards.evaluateAll(nodes=>nodes.filter(n=>{
    const t=n.querySelector('strong'),r=n.getBoundingClientRect(),g=n.parentElement.getBoundingClientRect();
    return r.top<Math.max(0,g.top)-1||r.bottom>Math.min(innerHeight,g.bottom)+1||
     t.scrollHeight>t.clientHeight+1||t.scrollWidth>t.clientWidth+1;
   }).map(n=>n.querySelector('strong').textContent));
   expect(clipped,lang+' '+width).toEqual([]);
  }
 }
 await cards.first().click();
 await expect(page.locator('#level-title')).toHaveText(COUPLED_LEVELS[0].title.pl);
 await page.locator('#hint').click();
 await page.locator('#reveal-hint').click();
 await expect(page.locator('#hint-steps .hint-step p').first()).toHaveText(COUPLED_LEVELS[0].hints[0].pl);
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>!document.querySelector('#scene[data-pending]'));
 const pair=COUPLED_LEVELS[0].couplings[0];
 const live=()=>page.evaluate(({a,b})=>{
  const parts=window.chromatron.getState().pieces;
  return [parts[a].rot,parts[b].rot];
 },pair);
 const before=await live();
 await expect(page.locator('#pair-markers span:visible')).toHaveCount(4);
 const after=[(before[0]+1)%8,(before[1]+7)%8];
 const point=await page.evaluate(()=>window.chromatron.projectCell(5,3,.42));
 await page.mouse.click(point.x,point.y,{button:'right'});
 await expect.poll(live).toEqual(after);
 await expect(page.locator('#pair-markers .paired')).toHaveCount(2);
 await expect(page.locator('#return-tray')).toBeDisabled();
 await expect(page.locator('#relocate')).toBeHidden();
 await page.keyboard.press('Delete');
 await expect.poll(live).toEqual(after);
 await page.locator('#undo').click();
 await expect.poll(live).toEqual(before);
 await page.locator('#redo').click();
 await expect.poll(live).toEqual(after);
 await page.locator('#levels-button').click();
 await page.locator('#campaign-master').click();
 await cards.first().click();
 await expect(page.locator('#pair-markers span:visible')).toHaveCount(0);
 await page.locator('#levels-button').click();
 await page.locator('#campaign-coupling').click();
 await cards.first().click();
 await expect.poll(live).toEqual(after);
 await expect(page.locator('#pair-markers span:visible')).toHaveCount(4);
 expect(errors).toEqual([]);
});
