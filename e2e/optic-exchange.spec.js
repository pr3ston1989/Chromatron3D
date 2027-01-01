import {test,expect} from '@playwright/test';

test('Shift swaps two loose optics in one step and exchanges a tray tool without a rebuild',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/Shader Error|INVALID_OPERATION/.test(m.text()))errors.push(m.text())});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug&&document.querySelector('#startup-screen').hidden);
 await page.evaluate(()=>{
  window.__debug.freezeAnimations(true,{onDemand:true});
  window.chromatron.loadLevels([{title:'Swap',startMovablesInTray:true,pieces:[
   ['laser',1,7,2,7],['laser',1,9,2,7],['target',12,7,0,1],['target',12,9,0,4],['target',13,12,0,2],
   ['filter',7,7,0,4],['filter',7,9,0,1],['mirror',10,10,3,0]
  ]}]);
  for(const [index,y] of [[5,7],[6,9]])window.__debug.applyMove({index,x:7,y,rot:0});
  document.activeElement?.blur();
  window.__debug.renderStill();
 });
 const key=k=>page.keyboard.press(k),mouse=page.mouse;
 const point=(x,y)=>page.evaluate(([x,y])=>window.chromatron.projectCell(x,y),[x,y]);
 const hover=async(x,y)=>{const p=await point(x,y);await mouse.move(p.x,p.y)};
 const render=()=>page.evaluate(()=>window.__debug.renderStill());
 const state=()=>page.evaluate(()=>{
  const {pieces,result}=window.chromatron.getState();
  return {pieces,lit:result.active,credits:window.chromatron.getPuzzleTools().credits};
 });
 const rebuilds=()=>page.evaluate(()=>window.chromatron.getVisualStats().componentRebuilds);
 // A late GLB arrival replaces the temporary portraits independently of edits.
 await page.waitForLoadState('networkidle');
 await render();
 const before=await state();
 expect(before.lit).toBe(0);
 const caption=page.locator('#transform-caption'),prompt=page.locator('#placement-prompt');
 for(const [width,height] of [[1366,768],[1280,720],[1093,614]]){
  await page.setViewportSize({width,height});
  await page.waitForFunction(([w,h])=>{
   const {canvasWidth,canvasHeight}=window.chromatron.getVisualStats();
   return canvasWidth===w&&canvasHeight===h;
  },[width,height]);
  await render();
  await hover(7,7);await mouse.down();await hover(7,9);await render();
  await expect(caption).toHaveAttribute('data-destination','blocked');
  await expect(prompt).toContainText('Shift');
  await page.keyboard.down('Shift');await render();
  await expect(caption).toHaveAttribute('data-destination','swap');
  await expect(prompt).toContainText('Po ruchu 2/3');
  await expect(prompt).toBeInViewport({ratio:1});
  expect(await state()).toEqual(before);
  await page.keyboard.up('Shift');await render();
  await expect(caption).toHaveAttribute('data-destination','blocked');
  await mouse.up();await render();
  expect(await state()).toEqual(before);
 }
 const built=await rebuilds();
 await hover(7,7);await mouse.down();await hover(7,9);
 await page.keyboard.down('Shift');await mouse.up();await page.keyboard.up('Shift');await render();
 const swapped=await state();
 expect(swapped.lit).toBe(2);
 expect(await rebuilds()).toBe(built);
 expect(swapped.credits).toBe(before.credits);
 expect(swapped.pieces[5].y).toBe(9);
 expect(swapped.pieces[6].y).toBe(7);
 await key('Control+z');expect(await state()).toEqual(before);
 await key('Control+y');expect(await state()).toEqual(swapped);
 await key('u');await key('End');
 await expect(page.locator('#history-action')).toContainText('⇄');
 await key('Escape');
 const tray=page.locator('#inventory button[data-optic-type=mirror]');
 await tray.click();await hover(12,7);await page.keyboard.down('Shift');await render();
 await expect(caption).toHaveAttribute('data-destination','blocked');
 await mouse.click(...Object.values(await point(12,7)));
 await page.keyboard.up('Shift');
 expect(await state()).toEqual(swapped);
 await hover(7,7);await page.keyboard.down('Shift');await render();
 await expect(prompt).toContainText('Zasobnik');
 await mouse.click(...Object.values(await point(7,7)));
 await page.keyboard.up('Shift');await render();
 const replaced=await state();
 expect(replaced.pieces[6].inTray).toBe(true);
 expect(replaced.pieces[7]).toMatchObject({inTray:false,x:7,y:7,rot:before.pieces[7].rot});
 expect(await rebuilds()).toBe(built);
 await key('Control+z');expect(await state()).toEqual(swapped);
 await key('g');
 await page.keyboard.down('Shift');
 await expect(page.locator('#board-cell-status')).toContainText('Wymień przyrząd');
 await key('Enter');await page.keyboard.up('Shift');await render();
 expect(await state()).toEqual(replaced);
 await key('Control+z');
 expect(await state()).toEqual(swapped);
 expect(errors).toEqual([]);
});
