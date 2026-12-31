import {test,expect} from '@playwright/test';
import {MASTER_LEVELS} from '../src/master-trials.js';
import {movable} from '../src/optics.js';

async function frameAt(page,width,height){
 await page.setViewportSize({width,height});
 // A software renderer may deliver resize on the next animation frame.
 // Wait for the drawing buffer before sampling projected cell positions.
 await page.waitForFunction(([w,h])=>{
  const buffer=document.querySelector('#scene canvas');
  const {pixelRatio}=window.chromatron.getVisualStats();
  return buffer.width===Math.floor(w*pixelRatio)&&buffer.height===Math.floor(h*pixelRatio);
 },[width,height]);
 await page.evaluate(()=>window.__debug.renderStill());
}

test('tray selection keeps the original tooltip and stock at desktop scales',async({page})=>{
 test.setTimeout(150000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>localStorage.setItem('chromatron-graphics-quality','performance'));
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug&&document.querySelector('#startup-screen').hidden);
 await page.evaluate(()=>{
  window.__debug.freezeAnimations(true,{onDemand:true});
  window.chromatron.loadLevels([{title:'Selection',startMovablesInTray:true,
   pieces:[['laser',2,3,2,1],['target',12,10,0,1],['mirror',7,7,0,0],['prism',8,8,0,0]]}]);
 });
 await page.waitForFunction(()=>window.__debug.getLevelState().pilotStatus==='ready');
 await page.waitForLoadState('networkidle');
 const slot=type=>page.locator('#equipment-slots button[data-optic-type="'+type+'"]');
 const tip=page.locator('#optic-tooltip');
 for(const [w,h] of [[1093,614],[1280,720],[1366,768]]){
  await frameAt(page,w,h);
  await slot('mirror').hover();
  await expect(tip).toBeVisible();
  const prior=await tip.evaluateHandle(n=>n.firstChild);
  const portrait=await slot('mirror').evaluateHandle(n=>n.querySelector('img'));
  await slot('mirror').click();
  await expect(slot('mirror')).toHaveAttribute('aria-pressed','true');
  expect(await tip.evaluate((n,node)=>n.firstChild===node,prior)).toBe(true);
  await page.mouse.move(10,110);
  await slot('prism').focus();
  await expect(tip).toHaveAttribute('data-optic','prism');
  await page.keyboard.press('Enter');
  await expect(slot('prism')).toHaveAttribute('aria-pressed','true');
  await expect(slot('mirror')).toHaveAttribute('aria-pressed','false');
  expect(await slot('mirror').evaluate((n,img)=>n.querySelector('img')===img,portrait)).toBe(true);
  await prior.dispose();
  await portrait.dispose();
 }
});

test('temporary inspection keeps the pointer, drop and original framing on desktop',async({page})=>{
 test.setTimeout(150000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
 });
 await page.setViewportSize({width:1093,height:614});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug);
 await page.evaluate(()=>{
  window.__debug.freezeAnimations(true,{onDemand:true});
  window.chromatron.loadLevels([{title:'Inspection',startMovablesInTray:false,
   pieces:[['laser',2,3,2,1],['target',12,10,0,1],['mirror',7,7,0,0]]}]);
 });
 await page.waitForFunction(()=>window.__debug.getLevelState().pilotStatus==='ready');
 await page.waitForLoadState('networkidle');
 const point=(x,y)=>page.evaluate(([x,y])=>window.chromatron.projectCell(x,y),[x,y]);
 const mirror=()=>page.evaluate(()=>window.chromatron.getState().pieces.find(p=>p.type==='mirror'));
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const original=await mirror();
 for(const [width,height] of [[1093,614],[1280,720],[1366,768]]){
  await frameAt(page,width,height);
  const anchor=await point(6,7),next=await point(9,7);
  await page.mouse.move(anchor.x,anchor.y);
  await page.keyboard.down('z');
  expect(distance(anchor,await point(6,7))).toBeLessThan(2);
  expect(distance(await point(6,7),await point(9,7))/distance(anchor,next)).toBeCloseTo(1.85,3);
  await page.keyboard.up('z');
  expect(distance(next,await point(9,7))).toBeLessThan(.01);
 }
 expect(await mirror()).toEqual(original);
 await page.keyboard.press('c');
 await page.keyboard.press('Equal');
 const a=await point(7,7),b=await point(9,7);
 await page.mouse.move(a.x,a.y);
 await page.keyboard.down('z');
 const start=await point(7,7),end=await point(9,7);
 await page.mouse.move(start.x,start.y);
 await page.mouse.down();
 await page.mouse.move(end.x,end.y,{steps:3});
 await page.keyboard.up('z');
 expect(distance(end,await point(9,7))).toBeLessThan(.01);
 await page.mouse.up();
 expect(await mirror()).toMatchObject({x:9,y:7});
 expect(distance(b,await point(9,7))).toBeLessThan(.01);
 await page.keyboard.press('Control+z');
 expect(await mirror()).toEqual(original);
 await page.keyboard.down('z');
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 expect(distance(b,await point(9,7))).toBeLessThan(.01);
 await page.keyboard.up('z');
});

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
 await expect(canvas).toHaveAttribute('aria-keyshortcuts','G [ ] Z');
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
  await frameAt(page,width,height);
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
 expect(await builds()).toBe(count);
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
