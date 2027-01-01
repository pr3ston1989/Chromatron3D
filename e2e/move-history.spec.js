import {test,expect} from '@playwright/test';

test('move history finds an earlier hit and jumps without replaying or losing intermediate layouts',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug&&document.querySelector('#startup-screen').hidden);
 await page.evaluate(()=>{
  window.__debug.freezeAnimations(true,{onDemand:true});
  window.chromatron.loadLevels([{title:'History test',startMovablesInTray:true,pieces:[
   ['laser',0,7,2,7],['filter',7,8,0,1],['target',8,7,0,1],['target',10,10,0,2]
  ]}]);
  document.activeElement?.blur();
 });
 const key=k=>page.keyboard.press(k);
 const modal=page.locator('#history-overlay'),track=page.locator('#history-track');
 const apply=page.locator('#history-apply');
 const state=()=>page.evaluate(()=>{
  const {pieces,result}=window.chromatron.getState();
  return {pieces,active:result.active,credits:window.chromatron.getPuzzleTools().credits};
 });
 const move=(x,y)=>page.evaluate(m=>window.__debug.applyMove(m),{index:1,x,y,rot:0});
 await key('u');
 await expect(apply).toBeDisabled();
 await key('Escape');
 const start=await state();
 expect(await move(3,7)).toBe(true);
 const lit=await state();
 expect(lit.active).toBe(1);
 expect(await move(4,8)).toBe(true);
 const middle=await state();
 expect(await move(6,8)).toBe(true);
 const last=await state();
 await key('k');
 await page.locator('#variant-history').click();
 await expect(track).toBeFocused();
 await expect(track).toHaveAttribute('aria-valuenow','1');
 await expect(page.locator('#history-live')).toHaveText('Biały');
 await expect(page.locator('#history-then')).toHaveText('Czerwony');
 await expect(page.locator('#history-preview [data-diff=gain]')).toHaveCount(1);
 for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1093,614]]){
  await page.setViewportSize({width,height});
  expect(await modal.evaluate(root=>['.move-review','#history-apply','#history-hit','#history-track','.history-body'].every(selector=>{
   const el=root.querySelector(selector),r=el.getBoundingClientRect();
   return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
    el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1;
  })),width+'x'+height).toBe(true);
 }
 await page.locator('#history-preview button').nth(1).click();
 await expect(page.locator('#history-hit')).toBeDisabled();
 await key('ArrowUp');
 await key('End');
 await expect(apply).toBeDisabled();
 await page.locator('#history-hit').click();
 await expect(apply).toHaveText('Cofnij · 2');
 expect(await state()).toEqual(last);
 await key('Escape');
 await expect(page.locator('#variant-history')).toBeFocused();
 await key('Escape');
 expect(await state()).toEqual(last);
 await key('u');
 await key('Enter');
 await expect(modal).toBeHidden();
 expect(await state()).toEqual(lit);
 await key('Control+y');
 expect(await state()).toEqual(middle);
 await key('Control+z');
 await key('Control+z');
 expect(await state()).toEqual(start);
 await key('u');
 await expect(page.locator('#history-hit')).toContainText('ponowieniu');
 const r=await track.boundingBox();
 await page.mouse.click(r.x+.93*r.width,r.y+r.height*.5);
 await expect(apply).toHaveText('Ponów · 3');
 await apply.click();
 expect(await state()).toEqual(last);
 await key('Control+z');
 expect(await state()).toEqual(middle);
 expect(await move(7,7)).toBe(true);
 await expect(page.locator('#redo')).toBeDisabled();
 await page.locator('#reset').click();
 await page.evaluate(()=>window.chromatron.setLanguage('en'));
 await key('u');
 await expect(page.locator('#history-title')).toHaveText('Move history');
 await expect(track).toHaveAttribute('aria-valuemax','4');
 await expect(track).toHaveAttribute('aria-valuenow','3');
 await apply.click();
 expect((await state()).active).toBe(1);
 expect(errors).toEqual([]);
});
