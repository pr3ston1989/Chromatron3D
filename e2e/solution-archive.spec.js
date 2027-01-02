import {test,expect} from '@playwright/test';
import {PARADOX_LEVELS} from '../src/paradox.js';

test('personal solutions replay from victory and the shelf without switching the live puzzle',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug&&document.querySelector('#startup-screen').hidden);
 await page.evaluate(()=>{
  window.__debug.freezeAnimations(true,{onDemand:true});
  window.__debug.switchCampaign('paradox',0);
 });
 const get=id=>page.locator('#'+id),key=k=>page.keyboard.press(k);
 const snapshot=()=>page.evaluate(()=>{
  const {pieces,level}=window.chromatron.getState();
  return {pieces:pieces.map(p=>[p.x,p.y,p.rot,p.inTray]),level,credits:window.chromatron.getPuzzleTools().credits};
 });
 for(const move of PARADOX_LEVELS[0].solution)expect(await page.evaluate(m=>window.__debug.applyMove(m),move)).toBe(true);
 await expect(get('win-replay')).toBeVisible();
 await expect(get('win-run')).toContainText('Bez podpowiedzi');
 const won=await snapshot();
 const sizes=[[1920,1080],[1366,768],[1280,720],[1093,614]];
 async function fits(selector){
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});
   expect(await page.locator(selector).evaluate(el=>{
    const r=el.getBoundingClientRect();
    return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
     el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1;
   }),selector+' '+width).toBe(true);
  }
 }
 await fits('.victory-modal');
 await get('win-replay').click();
 await expect(get('replay-toggle')).toBeFocused();
 await expect(get('light-inspect')).toBeHidden();
 await expect(get('light-title')).toHaveText('Moje rozwiązania');
 await fits('.light-console');
 const final=await get('light-score').textContent();
 await get('replay-time').focus();
 await key('Home');
 // The dark receiver is already correct before the first beam arrives.
 const targets=PARADOX_LEVELS[0].pieces.filter(([kind])=>kind==='target');
 await expect(get('light-score')).toHaveText('Świeci '+targets.filter(p=>!p[4]).length+' z '+targets.length);
 await key('ArrowRight');
 await expect(get('replay-time')).toHaveValue('1');
 await get('replay-toggle').click();
 await expect(get('replay-toggle')).toHaveText('Pauza');
 await get('replay-toggle').click();
 await get('replay-finish').click();
 await expect(get('light-score')).toHaveText(final);
 await key('Escape');
 await expect(get('win-replay')).toBeFocused();
 expect(await snapshot()).toEqual(won);
 await get('continue').click();
 await page.evaluate(()=>document.activeElement?.blur());
 const live=await snapshot();
 expect(live.level).not.toEqual(won.level);
 await key('p');
 await page.locator('[data-filter=solutions]').click();
 await fits('#shelf-filters');
 await expect(get('shelf-kind')).toHaveText('Moje rozwiązania');
 await get('records-open').click();
 await expect(get('records-personal')).toContainText('Najmniej ruchów');
 await expect(get('records-badges').locator('.earned')).toHaveCount(1);
 await fits('.record-book');
 await key('Escape');
 await expect(get('records-open')).toBeFocused();
 await get('shelf-search').focus();
 await key('Enter');
 await expect(get('light-score')).toHaveText(final);
 await key('r');
 await key('k');
 await expect(get('light-overlay')).toBeVisible();
 await key('Escape');
 await expect(get('shelf-search')).toBeFocused();
 await key('Escape');
 expect(await snapshot()).toEqual(live);
 await key('t');
 await expect(get('light-title')).toHaveText('Mapa wiązek');
 await expect(get('replay-tools')).toBeHidden();
 expect(errors).toEqual([]);
});
