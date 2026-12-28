import {test,expect} from '@playwright/test';
import {MASTER_LEVELS} from '../src/master-trials.js';
import {movable} from '../src/optics.js';

test('placed optics cycle in grid order and follow nudges at laptop zoom',async({page})=>{
 test.setTimeout(process.env.CI?150000:120000);
 await page.setViewportSize({width:1093,height:614});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(cpu=>{
  localStorage.setItem('chromatron-graphics-quality','performance');
  if(cpu)Object.defineProperty(window,'devicePixelRatio',{configurable:true,get:()=>.8});
 },Boolean(process.env.CI));
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug);
 await page.evaluate(moves=>{
  const d=window.__debug;
  d.freezeAnimations(true,{onDemand:true});
  d.switchCampaign('master',0);
  d.loadLevel(27);
  for(const move of moves)if(!d.applyMove(move))throw Error('Rejected campaign move');
 },MASTER_LEVELS[26].solution.slice(0,-2));
 await page.waitForFunction(()=>window.__debug.getLevelState().pilotStatus==='ready');
 await page.waitForLoadState('networkidle');
 await page.locator('#cancel-selection').click();
 const state=()=>page.evaluate(()=>window.chromatron.getState());
 const builds=()=>page.evaluate(()=>window.chromatron.getVisualStats().componentRebuilds);
 const cell=page.locator('#board-cell-status'),canvas=page.locator('#scene canvas');
 const before=await state(),count=await builds();
 const placed=before.pieces.filter(p=>!p.inTray&&movable.has(p.type)).sort((a,b)=>a.y-b.y||a.x-b.x);
 expect(placed.length).toBeGreaterThan(5);
 expect(before.selectedId).toBeNull();
 await expect(canvas).toHaveAttribute('aria-keyshortcuts','G [ ]');
 const check=async part=>{
  expect((await state()).selectedId).toBe(part.id);
  await expect(canvas).toBeFocused();
  await expect(cell).toContainText('('+part.x+', '+part.y+')');
  const pos=await page.evaluate(p=>window.chromatron.projectCell(p.x,p.y,.9),part);
  const {width,height}=page.viewportSize();
  expect(pos.x).toBeGreaterThan(0);
  expect(pos.x).toBeLessThan(width);
  expect(pos.y).toBeGreaterThan(42);
  expect(pos.y).toBeLessThan(height-56);
 };
 for(let i=0;i<4;i++)await page.keyboard.press('Equal');
 for(const [width,height] of [[1093,614],[1280,720],[1366,768]]){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>window.__debug.renderStill());
  await page.keyboard.press('BracketRight');
  await check(placed[0]);
  await page.keyboard.press('BracketLeft');
  await check(placed.at(-1));
 }
 await page.keyboard.press('Control+BracketRight');
 await check(placed.at(-1));
 expect((await state()).pieces).toEqual(before.pieces);
 expect(await builds()).toBe(count);
 const original=placed.at(-1);
 await expect(cell).toContainText(original.rot*45+'°');
 await page.keyboard.press('e');
 await expect(cell).toContainText((original.rot+1)%8*45+'°');
 await page.keyboard.press('q');
 await expect(cell).toContainText(original.rot*45+'°');
 const selected=async()=> (await state()).pieces.find(p=>p.id===original.id);
 for(const key of ['ArrowRight','ArrowLeft','ArrowUp','ArrowDown']){
  await page.keyboard.press('Shift+'+key);
  const p=await selected();
  if(p.x!==original.x||p.y!==original.y)break;
 }
 const moved=await selected();
 expect([moved.x,moved.y]).not.toEqual([original.x,original.y]);
 await check(moved);
 await page.keyboard.press('Control+z');
 await check(original);
 await page.keyboard.press('Control+y');
 await check(moved);
 await page.keyboard.press('Space');
 await page.keyboard.press('BracketRight');
 await check(moved);
 await page.keyboard.press('Escape');
 // Shortcuts stay bound to the same part type after other slots empty.
 const slot=page.locator('#equipment-slots [aria-keyshortcuts]:visible').first();
 await page.keyboard.press(await slot.getAttribute('aria-keyshortcuts'));
 const tray=await state();
 expect(tray.placementMode).toBe(true);
 await page.keyboard.press('BracketLeft');
 expect((await state()).selectedId).toBe(tray.selectedId);
});
