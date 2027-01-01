import {test,expect} from '@playwright/test';

test('beam map compares the same crystal without spending or loading a layout',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug&&document.querySelector('#startup-screen').hidden);
 const puzzle={title:'Light map',startMovablesInTray:true,pieces:[
  ['laser',0,7,2,7],['filter',7,8,0,1],['target',8,7,0,1],
  ['laser',8,0,4,4],['target',10,10,0,2],['target',8,12,0,4]
 ]};
 await page.evaluate(a=>{
  window.__debug.freezeAnimations(true,{onDemand:true});
  window.chromatron.loadLevels([a]);
 },puzzle);
 const key=k=>page.keyboard.press(k);
 const card=page.locator('#light-overlay'),layout=slot=>card.locator('#light-layouts button').nth(slot);
 const snap=()=>page.evaluate(()=>{
  const {pieces,level}=window.chromatron.getState();
  return {pieces,level,credits:window.chromatron.getPuzzleTools().credits};
 });
 const apply=x=>page.evaluate(x=>window.__debug.applyMove({index:1,x,y:7,rot:0}),x);
 const before=await snap();
 await key('t');
 await expect(card).toBeVisible();
 await expect(layout(1)).toBeDisabled();
 await expect(page.locator('#light-address')).toContainText('8, 7');
 await expect(page.locator('#light-feed')).toBeEnabled();
 await expect(page.locator('#light-feed')).toContainText('8, 0');
 await page.locator('#light-feed').click();
 await expect(page.locator('#light-feed')).toContainText('0, 7');
 await key('r');
 await expect(page.locator('#light-extra')).toBeDisabled();
 await expect(page.locator('#light-pins [aria-pressed=true]')).toHaveAttribute('data-status','partial');
 await key('g');
 await expect(page.locator('#light-extra b')).toHaveText('1');
 await page.locator('#light-missing').click();
 await expect(page.locator('#light-address')).toContainText('10, 10');
 await expect(page.locator('#light-source')).toBeHidden();
 await key('ArrowLeft');
 await expect(page.locator('#light-address')).toContainText('8, 7');
 await key('b');
 await expect(page.locator('#light-feed')).toContainText('8, 0');
 await key('0');
 await expect(page.locator('#light-feed')).toBeEnabled();
 await key('t');
 await expect(card).toBeHidden();
 expect(await snap()).toEqual(before);
 expect(await apply(3)).toBe(true);
 await key('k');
 const thumb=page.locator('[data-slot="A"] .layout-position');
 await page.locator('[data-slot="A"] .layout-save').click();
 await key('Escape');
 expect(await apply(12)).toBe(true);
 const live=await snap();
 await key('k');
 await thumb.click();
 await expect(layout(1)).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#light-received')).toContainText('RB');
 for(const [width,height] of [[1093,614],[1280,720],[1366,768],[1920,1080]]){
  await page.setViewportSize({width,height});
  await expect(page.locator('#light-inspect')).toBeInViewport({ratio:1});
  expect(await page.locator('.light-console').evaluate(el=>
   el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1&&
   [...el.querySelectorAll('button')].every(b=>b.getBoundingClientRect().right<=innerWidth))).toBe(true);
 }
 await layout(0).click();
 await expect(page.locator('#light-received')).toContainText('RGB');
 await page.locator('#light-pins button').nth(1).click();
 await layout(1).click();
 await expect(page.locator('#light-address')).toContainText('10, 10');
 await key('Escape');
 await expect(thumb).toBeFocused();
 await thumb.click();
 await page.locator('#light-inspect').click();
 await expect(card).toBeHidden();
 await expect(page.locator('#variant-overlay')).toBeHidden();
 await expect(page.locator('#receiver-name')).toContainText('8, 7');
 expect(await snap()).toEqual(live);
 await page.locator('#receiver-map').click();
 await expect(page.locator('#light-address')).toContainText('8, 7');
 await key('Escape');
 await expect(page.locator('#receiver-map')).toBeFocused();
 await page.evaluate(()=>window.chromatron.setLanguage('en'));
 await key('t');
 await expect(page.locator('#light-title')).toHaveText('Beam map');
 await key('k');
 await expect(page.locator('#variant-overlay')).toBeVisible();
 await key('Escape');
 await key('Control+z');
 expect((await snap()).pieces[1].x).toBe(3);
 expect(errors).toEqual([]);
});
