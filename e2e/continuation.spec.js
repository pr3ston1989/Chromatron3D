import {test,expect} from '@playwright/test';

test.beforeEach(async({page})=>{
 await page.addInitScript(()=>{
  window.hintSearches=[];
  window.Worker=class extends Worker{
   constructor(url,...params){
    if(String(url).includes('solver-worker'))window.hintSearches.push(String(url));
    super(url,...params);
   }
  };
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-start-campaign','demo');
  localStorage.setItem('chromatron-reborn-credit-wallet',JSON.stringify({balance:5}));
 });
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.setViewportSize({width:1280,height:720});
 await page.goto('/?play=1');
 await page.waitForFunction(()=>window.chromatron&&document.querySelector('#startup-screen').hidden);
});

test.afterEach(async({page})=>{
 expect(await page.evaluate(()=>window.hintSearches)).toEqual([]);
});

test('an import without a prepared solution cannot charge for a guessed move',async({page})=>{
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Unscripted',
  pieces:[['laser',0,3,2,1],['target',13,9,0,1],['mirror',8,3,7,0],['mirror',8,9,0,0]]
 }]));
 await page.locator('#hint').click();
 for(let i=0;i<2;i++)await page.locator('#reveal-hint').click();
 await expect(page.locator('#reveal-hint')).toBeDisabled();
 expect(await page.evaluate(()=>window.chromatron.getPuzzleTools())).toMatchObject({
  solverStatus:'offline',checkingLayout:false,verifiedSolution:false,unlocked:2,credits:3
 });
});

test('an imported solution survives pinning without a worker and is forgotten on a pack change',async({page})=>{
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Relay',
  pieces:[['laser',0,3,2,1],['target',13,9,0,1],['laser',0,12,2,2],['target',12,10,0,2],
   ['mirror',8,3,7,0],['mirror',8,9,3,0],['mirror',12,12,0,0]],
  solution:[{index:4,x:8,y:3,rot:7},{index:5,x:8,y:9,rot:3},{index:6,x:12,y:12,rot:1}]
 }]));
 const state=()=>page.evaluate(()=>window.chromatron.getPuzzleTools());
 await page.locator('#hint').click();
 await expect.poll(state).toMatchObject({checkingLayout:false,alternative:false,solverStatus:'offline',credits:5});
 for(let i=0;i<3;i++)await page.locator('#reveal-hint').click();
 await expect(page.locator('#hint-analysis-status')).toContainText('sprawdzoną trasę');
 await expect(page.locator('.hint-step').last()).not.toContainText('TWÓJ WARIANT');
 await page.locator('#hint-show-move').click();
 await expect(page.locator('#hint-guide-copy')).toContainText(/Obróć.*12, 12.*45°/);
 await page.evaluate(()=>window.chromatron.setLanguage('en'));
 await expect(page.locator('#hint-guide-copy')).toContainText(/Rotate.*12, 12.*45°/);
 await expect(page.locator('#hint-guide-title')).not.toHaveText('YOUR ROUTE');
 await expect.poll(state).toMatchObject({credits:0,unlocked:3});
 await page.evaluate(()=>window.chromatron.switchCampaign('demo'));
 await expect.poll(state).toMatchObject({checkingLayout:false,alternative:false});
 await expect(page.locator('#hint-guide')).toBeHidden();
});

test('receiver isolation follows the incoming direction, preserves play and releases on close',async({page})=>{
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Counterflow',
  pieces:[['laser',1,7,2,1],['laser',13,7,6,4],['target',7,7,0,7],['mirror',4,4,0,0]]
 }]));
 const board=()=>page.evaluate(()=>window.chromatron.getState().pieces);
 const colors=()=>page.evaluate(()=>window.chromatron.getVisualStats().incidentColors);
 const original=await board();
 for(const [width,height] of [[1093,614],[1280,720],[1366,768]]){
  await page.setViewportSize({width,height});
  await page.keyboard.press('i');
  await expect.poll(colors).toEqual(Array(6).fill(1));
  await page.keyboard.press('ArrowDown');
  await expect.poll(colors).toEqual(Array(6).fill(4));
  await expect(page.locator('#receiver-locate')).toBeInViewport({ratio:.98});
  await page.keyboard.press('ArrowUp');
  await expect.poll(colors).toEqual(Array(6).fill(1));
  await page.keyboard.press('i');
  await expect.poll(colors).toEqual([]);
 }
 expect(await board()).toEqual(original);
 await expect(page.locator('#undo')).toBeDisabled();
});

test('prepared import stays pinned across two turns and follows the entire bent ray',async({page})=>{
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Relay II',
  pieces:[['laser',0,3,2,1],['target',13,9,0,1],['laser',0,12,2,2],['target',12,10,0,2],
   ['mirror',8,3,7,0],['mirror',8,9,3,0],['mirror',12,12,0,0],
   ['laser',1,1,2,4],['target',3,2,0,4],['mirror',3,1,0,0]],
  solution:[{index:4,x:8,y:3,rot:7},{index:5,x:8,y:9,rot:3},{index:6,x:12,y:12,rot:1},{index:9,x:3,y:1,rot:7}]
 }]));
 const state=()=>page.evaluate(()=>window.chromatron.getPuzzleTools());
 const legs=()=>page.evaluate(()=>window.chromatron.getVisualStats().incidentLegs);
 // I prioritises the dark receivers. Pick the already working one explicitly.
 const target=await page.evaluate(()=>window.chromatron.projectCell(13,9,.86));
 await page.mouse.click(target.x,target.y);
 await expect.poll(legs).toEqual(3);
 const board=()=>page.evaluate(()=>window.chromatron.getState().pieces);
 const before=await board(),nav=page.locator('#receiver-legs'),part=page.locator('#receiver-locate span');
 const isolate=page.locator('#leg-isolate');
 await page.keyboard.press('y');
 await expect(isolate).toHaveAttribute('aria-pressed','true');
 await isolate.click();
 await expect(isolate).toHaveAttribute('aria-pressed','false');
 expect(await board()).toEqual(before);
 for(const [width,height] of [[1093,614],[1366,768],[1280,720]]){
  await page.setViewportSize({width,height});
  await expect(nav).toBeInViewport({ratio:1});
  await expect(part).toContainText('8, 9');
  const project=([x,y])=>page.evaluate(([x,y])=>window.chromatron.projectCell(x,y,.78),[x,y]);
  const checkFrame=async(...points)=>{
   const card=await page.locator('#receiver-card').boundingBox();
   const title=await page.locator('#level-title').boundingBox();
   const dock=await page.locator('.game-dock').boundingBox();
   for(const xy of points){
    const p=await project(xy);
    const left=card.x+card.width/2<width/2;
    expect(p.x).toBeGreaterThan(left?card.x+card.width:0);
    expect(p.x).toBeLessThan(left?width:card.x);
    expect(p.y).toBeGreaterThan(title.y+title.height);
    expect(p.y).toBeLessThan(dock.y);
   }
  };
  const initial=await project([0,3]);
  await page.keyboard.down('z');
  await checkFrame([8,9],[13,9]);
  await page.keyboard.press('PageUp');
  await checkFrame([8,3],[8,9]);
  await page.keyboard.press('PageUp');
  await checkFrame([0,3],[8,3]);
  await page.keyboard.press('PageDown');
  await checkFrame([8,3],[8,9]);
  await page.keyboard.up('z');
  const restored=await project([0,3]);
  expect(restored.x).toBeCloseTo(initial.x,3);
  expect(restored.y).toBeCloseTo(initial.y,3);
  await expect(part).toContainText('8, 3');
  await page.locator('#leg-upstream').click();
  await expect(nav).toContainText('Odcinek 3 / 3');
  await expect(part).toContainText('0, 3');
  await page.keyboard.press('PageUp');
  await expect(part).toContainText('0, 3');
  await page.keyboard.press('PageDown');
  await expect(part).toContainText('8, 3');
  await page.locator('#receiver-locate').click();
  await expect(nav).toContainText('Odcinek 1 / 3');
  const box=await page.locator('#receiver-card').boundingBox();
  expect(box.y+box.height).toBeLessThan((await page.locator('.game-dock').boundingBox()).y);
 }
 expect(await board()).toEqual(before);
 await page.keyboard.press('i');
 await expect.poll(legs).toEqual(0);
 await page.locator('#hint').click();
 await expect.poll(state).toMatchObject({checkingLayout:false,alternative:false,solverStatus:'offline',credits:5});
 for(let i=0;i<3;i++)await page.locator('#reveal-hint').click();
 await page.locator('#hint-show-move').click();
 const guide=page.locator('#hint-guide-copy');
 await expect(guide).toContainText(/Obróć/);
 const first=(await guide.textContent()).includes('12, 12');
 for(const green of [first,!first]){
  await expect(guide).toContainText(green?'12, 12':'3, 1');
  await expect.poll(state).toMatchObject({checkingLayout:false,alternative:false,solverStatus:'offline',credits:0});
  const xy=await page.evaluate(([x,y])=>window.chromatron.projectCell(x,y,.78),green?[12,12]:[3,1]);
  await page.mouse.click(xy.x,xy.y);
  await page.keyboard.press(green?'e':'q');
 }
 await expect.poll(()=>page.evaluate(()=>window.chromatron.getState().result.won)).toBe(true);
});

test('step into both parents of a gate without touching the board or the tray',async({page})=>{
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Junction',
  pieces:[['laser',3,3,3,3],['laser',3,11,1,5],['laser',0,7,2,7],['logicGate',7,7,2,0],
   ['target',13,7,0,4],['target',1,12,0,1],['mirror',10,1,0,0]]
 }]));
 const board=()=>page.evaluate(()=>window.chromatron.getState().pieces);
 const before=await board(),nav=page.locator('#receiver-legs'),part=page.locator('#receiver-locate span');
 const next=page.locator('#receiver-path-next');
 for(const [width,height] of [[1093,614],[1280,720],[1366,768]]){
  await page.setViewportSize({width,height});
  await page.keyboard.press('i');
  await expect(nav).toContainText('Odcinek 1 / 2');
  await expect(page.locator('#leg-upstream')).toHaveAttribute('data-via','×2');
  await expect(next).toBeHidden();
  await page.keyboard.press('PageUp');
  await expect(part).toContainText('3, 3');
  await expect(next).toHaveText('1/2 ›');
  await expect(next.locator('i.current')).toHaveCount(1);
  await next.click();
  await expect(part).toContainText('3, 11');
  await expect(page.locator('#receiver-locate strong')).toHaveText('Wiązka R + B');
  await next.press('ArrowUp');
  await expect(part).toContainText('3, 3');
  await next.press('ArrowDown');
  await page.keyboard.press('PageDown');
  await expect(next).toBeHidden();
  await page.keyboard.press('PageUp');
  await expect(part).toContainText('3, 11');
  const box=await page.locator('#receiver-card').boundingBox();
  expect(box.y+box.height).toBeLessThan((await page.locator('.game-dock').boundingBox()).y);
  await page.keyboard.press('i');
 }
 expect(await board()).toEqual(before);
 await expect(page.locator('#undo')).toBeDisabled();
});

test('portal jump control follows both mouths with Z and restores the untouched board',async({page})=>{
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 page.on('console',m=>{if(/WebGLProgram|WebGLShader/.test(m.text()))errors.push(m.text())});
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Relay',
  pieces:[['laser',0,7,2,1],['teleporter',2,7,0,0],['wall',6,7,0,0],
   ['teleporter',11,7,0,0],['target',14,7,0,2]]
 }]));
 const jump=page.locator('#receiver-jump'),card=page.locator('#receiver-card');
 const board=()=>page.evaluate(()=>window.chromatron.getState().pieces);
 const before=await board();
 const positions=()=>page.evaluate(()=>[0,2,11,14].map(x=>window.chromatron.projectCell(x,7,.78)));
 for(const [width,height] of [[1093,614],[1280,720],[1366,768]]){
  await page.setViewportSize({width,height});
  await page.keyboard.press('i');
  await expect(jump).toHaveText('Wlot (2, 7) → Wylot (11, 7)');
  await expect(jump).toHaveAttribute('data-at','out');
  expect(await jump.evaluate(b=>b.scrollWidth<=b.clientWidth+1)).toBe(true);
  // A new viewport is reported before the renderer and HUD finish
  // reframing it. Compare the restored view with that settled projection.
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  const base=await positions();
  await page.keyboard.down('z');
  for(const delta of [1,-1]){
   const rect=await card.boundingBox();
   const top=(await page.locator('.header').boundingBox()).height;
   const bottom=(await page.locator('.game-dock').boundingBox()).y;
   expect(rect.y+rect.height).toBeLessThan(bottom);
   const screen=await positions();
   for(const i of delta>0?[1,2,3]:[0,1,2]){
    expect(screen[i].y).toBeGreaterThan(top);
    expect(screen[i].y).toBeLessThan(bottom);
    expect(screen[i].x).toBeGreaterThan(rect.x<width/2?rect.x+rect.width:0);
    expect(screen[i].x).toBeLessThan(rect.x<width/2?width:rect.x);
   }
   await jump.click();
   await expect(jump).toHaveAttribute('data-at',delta>0?'in':'out');
  }
  await page.keyboard.up('z');
  await expect.poll(positions).toEqual(base);
  await page.keyboard.press('Escape');
  await expect(jump).toBeHidden();
 }
 expect(await board()).toEqual(before);
 expect(errors).toEqual([]);
});

test('a remote Doppler labels only the colour change on the selected leg',async({page})=>{
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 page.on('console',m=>{if(/WebGLProgram|WebGLShader/.test(m.text()))errors.push(m.text())});
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Twins',
  pieces:[['laser',7,4,4,4],['target',10,7,0,1],['target',4,7,0,1],
   ['tangler',7,7,2,0],['doppler',6,7,4,0]]
 }]));
 const shift=page.locator('#receiver-shift');
 for(const [w,h] of [[1093,614],[1280,720],[1366,768]]){
  await page.setViewportSize({width:w,height:h});
  await page.keyboard.press('Shift+i');
  await expect(shift).toContainText('Zmiana koloru na (8, 7)');
  await expect(page.locator('#receiver-locate')).toContainText('B → G');
  const box=await page.locator('#receiver-card').boundingBox();
  expect(box.y+box.height).toBeLessThan((await page.locator('.game-dock').boundingBox()).y);
  await expect(shift).toBeEnabled();
  await expect(shift).toContainText('Pokaż powiązany Doppler');
  const before=await page.evaluate(()=>window.chromatron.getState().pieces);
  await page.keyboard.down('z');
  await shift.click();
  await expect(shift).toHaveAttribute('aria-pressed','true');
  await expect(shift).toContainText('Doppler (6, 7)');
  const screen=await page.evaluate(()=>[6,7,10].map(x=>window.chromatron.projectCell(x,7,.78)));
  const dock=await page.locator('.game-dock').boundingBox();
  for(const p of screen){
   expect(p.x).toBeGreaterThan(box.x<w/2?box.x+box.width:0);
   expect(p.x).toBeLessThan(box.x<w/2?w:box.x);
   expect(p.y).toBeGreaterThan((await page.locator('.header').boundingBox()).height);
   expect(p.y).toBeLessThan(dock.y);
  }
  await shift.press('Enter');
  await expect(shift).toHaveAttribute('aria-pressed','false');
  await shift.click();
  await page.keyboard.up('z');
  expect(await page.evaluate(()=>window.chromatron.getState().pieces)).toEqual(before);
  await page.keyboard.press('PageUp');
  await expect(shift).toBeHidden();
  await page.keyboard.press('PageDown');
  await expect(shift).toBeVisible();
  await expect(shift).toHaveAttribute('aria-pressed','false');
  await page.keyboard.press('Escape');
  await expect(shift).toBeHidden();
 }
 expect(errors).toEqual([]);
});
