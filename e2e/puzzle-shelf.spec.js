import {test,expect} from '@playwright/test';
import {PARADOX_LEVELS} from '../src/paradox.js';

test('puzzle shelf searches across campaigns and preserves attempts, layouts and undo',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug&&document.querySelector('#startup-screen').hidden);
 await page.evaluate(()=>{
  window.__debug.freezeAnimations(true,{onDemand:true});
  window.__debug.switchCampaign('paradox',0);
 });
 const key=k=>page.keyboard.press(k);
 const shelf=page.locator('#shelf-overlay'),query=page.locator('#shelf-search');
 const name=page.locator('#shelf-name'),tab=k=>page.locator('#shelf-filters [data-filter="'+k+'"]');
 const state=()=>page.evaluate(()=>{
  const {pieces,level}=window.chromatron.getState();
  return {pieces:pieces.map(({type,x,y,rot,inTray})=>[type,x,y,rot,inTray]),level,
   campaign:window.chromatron.getCampaign(),credits:window.chromatron.getPuzzleTools().credits};
 });
 const initial=await state();
 expect(await page.evaluate(m=>window.__debug.applyMove(m),PARADOX_LEVELS[0].solution[0])).toBe(true);
 const moved=await state();
 expect(moved).not.toEqual(initial);
 await key('k');
 await page.locator('[data-slot="A"] .layout-save').click();
 await key('Escape');
 await page.evaluate(()=>document.activeElement?.blur());
 await key('Shift+p');
 await key('p');
 await expect(query).toBeFocused();
 for(const filter of ['pinned','draft','variants'])await expect(tab(filter).locator('b')).toHaveText('1');
 await expect(page.locator('#shelf-map canvas')).toBeVisible();
 for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1093,614]]){
  await page.setViewportSize({width,height});
  expect(await shelf.evaluate(root=>['.puzzle-shelf','#shelf-list','#shelf-filters','#shelf-play','#shelf-next']
   .every(selector=>{
    const el=root.querySelector(selector),r=el.getBoundingClientRect();
    return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
     el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1;
   })),width+'×'+height).toBe(true);
 }
 await key('ArrowDown');
 await expect(query).toHaveAttribute('aria-activedescendant','puzzle-option-1');
 await query.fill('paradoks 20');
 await expect(page.locator('#shelf-empty')).toBeVisible();
 await page.locator('#shelf-reset').click();
 await query.fill('sprzezenie 1');
 await expect(name).toHaveText('W kontrze');
 await key('Escape');
 await expect(query).toHaveValue('');
 await key('Escape');
 await expect(shelf).toBeHidden();
 expect(await state()).toEqual(moved);
 await key('Control+z');
 expect(await state()).toEqual(initial);
 await key('Control+y');
 expect(await state()).toEqual(moved);
 await key('m');
 const opener=page.locator('#shelf-open');
 await opener.click();
 await expect(query).toBeFocused();
 await key('Escape');
 await expect(opener).toBeFocused();
 await key('Escape');
 await key('p');
 await query.fill('sprzezenie 1');
 await key('Enter');
 await expect(shelf).toBeHidden();
 expect((await state()).campaign).toBe('coupling');
 await key('p');
 await tab('pinned').click();
 await expect(page.locator('#shelf-list [role=option]')).toHaveCount(1);
 await expect(page.locator('#shelf-kind')).toHaveText('Zapisana próba');
 await page.locator('#shelf-variants').click();
 await expect(page.locator('#variant-overlay')).toBeVisible();
 await expect(page.locator('[data-slot="A"] .layout-load')).toBeDisabled();
 expect(await state()).toEqual(moved);
 await key('Escape');
 await page.evaluate(()=>window.chromatron.setLanguage('en'));
 await key('p');
 await expect(page.locator('#shelf-title')).toHaveText('My puzzles');
 await tab('pinned').click();
 await page.locator('#shelf-pin').click();
 await expect(page.locator('#shelf-empty')).toBeVisible();
 await expect(query).toBeFocused();
 await key('Escape');
 expect(errors).toEqual([]);
});
