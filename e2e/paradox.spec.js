import {test,expect} from '@playwright/test';
import {PARADOX_LEVELS} from '../src/paradox.js';

test('Paradox atlas, bilingual control, placement and saved switch rotation',async({page})=>{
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
 await page.locator('#campaign-paradox').click();
 const cards=page.locator('#level-grid button');
 await expect(cards).toHaveCount(50);
 await expect(cards.nth(1)).toBeDisabled();
 for(const lang of ['en','pl']){
  await page.evaluate(lang=>window.chromatron.setLanguage(lang),lang);
  await expect(cards.locator('strong')).toHaveText(PARADOX_LEVELS.map(l=>l.title[lang]));
  for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1093,614]]){
   await page.setViewportSize({width,height});
   await expect(page.locator('#campaign-paradox')).toBeInViewport({ratio:.98});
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
 await expect(page.locator('#level-title')).toHaveText(PARADOX_LEVELS[0].title.pl);
 await page.locator('#hint').click();
 await page.locator('#reveal-hint').click();
 await expect(page.locator('#hint-steps .hint-step p').first()).toHaveText(PARADOX_LEVELS[0].hints[0].pl);
 await page.keyboard.press('Escape');
 const button=page.locator('#inventory button[data-optic-type=spectralSwitch]');
 await expect(button).toContainText('ZWROTNICA');
 await button.click();
 const cell=await page.evaluate(()=>window.chromatron.projectCell(9,6));
 await page.mouse.click(cell.x,cell.y);
 const live=()=>page.evaluate(()=>window.chromatron.getState().pieces.find(p=>p.type==='spectralSwitch'));
 await expect.poll(live).toMatchObject({inTray:false,x:9,y:6});
 const initial=await live();
 await page.keyboard.press('KeyE');
 await expect.poll(async()=>(await live()).rot).not.toBe(initial.rot);
 const placed=await live();
 await page.locator('#levels-button').click();
 await page.locator('#campaign-master').click();
 await expect(cards.nth(1)).toBeDisabled();
 await cards.first().click();
 await page.locator('#levels-button').click();
 await page.locator('#campaign-paradox').click();
 await cards.first().click();
 await expect.poll(live).toMatchObject({rot:placed.rot,x:9,y:6,inTray:false});
 expect(errors).toEqual([]);
});
