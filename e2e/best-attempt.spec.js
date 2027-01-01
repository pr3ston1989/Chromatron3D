import {test,expect} from '@playwright/test';

test('best attempt survives branching, a restart and switching puzzles, with an independent beam preview',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug&&document.querySelector('#startup-screen').hidden);
 await page.evaluate(()=>{
  window.__debug.freezeAnimations(true,{onDemand:true});
  const level={title:'Automatic',startMovablesInTray:true,pieces:[
   ['laser',0,7,2,7],['filter',7,8,0,1],['target',6,7,0,1],['target',8,7,0,1],['target',10,10,0,2]
  ]};
  window.chromatron.loadLevels([level,{...level,title:'Second'}]);
  document.activeElement?.blur();
 });
 const key=k=>page.keyboard.press(k);
 const best=page.locator('#variant-best'),load=page.locator('#best-load');
 const state=()=>page.evaluate(()=>{
  const {pieces,result}=window.chromatron.getState();
  return {x:pieces[1].x,y:pieces[1].y,tray:pieces[1].inTray,active:result.active,
   credits:window.chromatron.getPuzzleTools().credits};
 });
 const move=(x,y)=>page.evaluate(m=>window.__debug.applyMove(m),{index:1,x,y,rot:0});
 await key('k');
 await expect(best).toBeHidden();
 await key('Escape');
 expect(await move(7,7)).toBe(true);
 const first=await state();
 expect(first.active).toBe(1);
 await key('k');
 await expect(load).toBeDisabled();
 await page.locator('[data-slot=A] .layout-save').click();
 await key('Escape');
 expect(await move(4,7)).toBe(true);
 const peak=await state();
 expect(peak.active).toBe(2);
 await key('Control+z');
 expect(await state()).toEqual(first);
 expect(await move(3,7)).toBe(true);
 expect(await move(3,8)).toBe(true);
 const branch=await state();
 expect(branch.active).toBe(0);
 await key('k');
 await expect(page.locator('#best-score')).toHaveText('Świeci 2 z 3');
 await expect(page.locator('#best-diff')).toHaveText('Odzyskane +2');
 await expect(page.locator('[data-slot=B] .layout-save')).toBeEnabled();
 for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1093,614]]){
  await page.setViewportSize({width,height});
  expect(await page.locator('.layout-library').evaluate(root=>
   [root,...root.querySelectorAll('button,#variant-best')].every(el=>{
    const r=el.getBoundingClientRect();
    return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
     el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1;
   })),width+'x'+height).toBe(true);
 }
 await page.locator('#best-map').click();
 await expect(page.locator('#light-best')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#light-tip')).toContainText('Najlepsza próba');
 await expect(page.locator('#light-score')).toHaveText('Świeci 2 z 3');
 await page.locator('#light-layouts button').first().click();
 await expect(page.locator('#light-score')).toHaveText('Świeci 0 z 3');
 await key('Escape');
 await expect(page.locator('#best-map')).toBeFocused();
 expect(await state()).toEqual(branch);
 await load.click();
 expect(await state()).toEqual(peak);
 await key('Control+z');
 expect(await state()).toEqual(branch);
 await key('Control+y');
 expect(await state()).toEqual(peak);
 await page.locator('#reset').click();
 await page.evaluate(()=>window.__debug.loadLevel(2));
 await key('k');
 await expect(best).toBeHidden();
 await key('Escape');
 await page.evaluate(()=>{window.__debug.loadLevel(1);window.chromatron.setLanguage('en')});
 await key('k');
 await expect(best).toContainText('Best attempt');
 await expect(page.locator('[data-slot=A] .layout-load')).toBeEnabled();
 await load.click();
 expect(await state()).toEqual(peak);
 await key('k');
 await page.locator('[data-slot=A] .layout-load').click();
 expect(await state()).toEqual(first);
 expect(errors).toEqual([]);
});
