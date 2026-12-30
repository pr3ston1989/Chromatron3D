import {test,expect} from '@playwright/test';

test.beforeEach(async({page})=>{
 await page.addInitScript(()=>{
  if(!localStorage.getItem('chromatron-start-campaign'))localStorage.setItem('chromatron-start-campaign','demo');
  if(!localStorage.getItem('chromatron-graphics-quality'))localStorage.setItem('chromatron-graphics-quality','performance');
 });
});

test('sound mixer loads local audio on demand, remembers silence and resumes a single score',async({page},testInfo)=>{
 test.setTimeout(120000);
 await page.addInitScript(()=>{
  const start=AudioBufferSourceNode.prototype.start;
  window.sounds=[];
  AudioBufferSourceNode.prototype.start=function(...args){
   window.sounds.push({loop:this.loop,seconds:this.buffer.duration,ctx:this.context});
   return start.apply(this,args);
  };
 });
 const audio=[];
 page.on('response',r=>{if(r.url().includes('/audio/'))audio.push(r.status())});
 await page.goto('/');
 await page.locator('#menu-settings').click();
 const toggle=page.locator('#menu-audio'),music=page.locator('#mix-music');
 const loops=()=>page.evaluate(()=>window.sounds.filter(s=>s.loop&&s.seconds>95).length);
 const state=()=>page.evaluate(()=>window.sounds[0]?.ctx.state);
 await expect(music).toBeHidden();
 expect(audio).toEqual([]);
 await toggle.click();
 await expect.poll(loops).toBe(1);
 await expect.poll(state).toBe('running');
 await expect.poll(()=>page.evaluate(()=>window.sounds.some(s=>!s.loop&&s.seconds===3))).toBe(true);
 await expect.poll(()=>audio.length).toBe(5);
 expect(audio.every(status=>status===200)).toBe(true);
 for(const [width,height] of [[1093,614],[1280,720],[1366,768]]){
  await page.setViewportSize({width,height});
  for(const name of ['music','air','lasers','effects','instruments']){
   await expect(page.locator('#mix-'+name)).toBeInViewport({ratio:1});
  }
 }
 await toggle.press('Tab');
 await expect(music).toBeFocused();
 await music.press('Home');
 await expect(music).toHaveValue('0');
 await page.locator('#mix-air').press('Home');
 await page.locator('#mix-lasers').press('ArrowRight');
 await page.locator('#mix-instruments').press('End');
 await page.locator('#mix-effects').press('Home');
 await toggle.click();
 await expect.poll(state).toBe('suspended');
 await toggle.click();
 await expect.poll(state).toBe('running');
 expect(await loops()).toBe(1);
 audio.length=0;
 await page.reload();
 await page.locator('#menu-settings').click();
 await expect(music).toHaveValue('0');
 await expect(page.locator('#mix-air')).toHaveValue('0');
 await expect(page.locator('#mix-instruments')).toHaveValue('100');
 await expect(page.locator('#mix-effects')).toHaveValue('0');
 await expect(page.locator('#mix-lasers')).toHaveValue('37');
 await expect.poll(()=>audio.length).toBe(3);
 // Both backgrounds are muted. Only an instrument preview should play.
 await page.locator('#mix-instruments').press('ArrowLeft');
 await expect.poll(state).toBe('running');
 expect(await loops()).toBe(0);
 await music.press('End');
 await expect.poll(loops).toBe(1);
 await page.screenshot({path:testInfo.outputPath('audio-mixer.png')});
});

test('main menu owns focus, settings apply and Continue restores a partial puzzle',async({page})=>{
 test.setTimeout(process.env.CI?300000:120000);
 await page.emulateMedia({reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:1366,height:768});
 await page.goto('/');
 const menu=page.locator('#main-menu'),play=page.locator('#menu-play');
 await expect(play).toBeEnabled();
 await expect(play).toContainText('GRAJ');
 await expect(play).toBeFocused();
 const marks=page.locator('img.startup-mark, #main-menu-toggle img, #game-title img');
 await expect(marks).toHaveCount(4);
 await marks.evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
 expect(await marks.evaluateAll(images=>images.every(img=>
  img.src===document.querySelector('link[rel=icon]').href&&img.naturalWidth===256))).toBe(true);
 for(const [width,height] of [[1280,720],[1093,614],[1366,768]]){
  await page.setViewportSize({width,height});
  await expect(page.locator('#game-title img')).toBeInViewport({ratio:.99});
  for(const button of await menu.getByRole('navigation').getByRole('button').all())await expect(button).toBeInViewport({ratio:.99});
 }
 await menu.screenshot({path:'test-results/main-menu-desktop.png'});
 await expect(page.locator('#play-surface')).toHaveAttribute('inert','');
 await page.keyboard.press('Shift+Tab');
 await expect(page.locator('#menu-guide')).toBeFocused();
 await page.keyboard.press('Enter');
 const keyboardGuide=page.locator('#help-keyboard');
 for(const [width,height] of [[1280,720],[1093,614],[1366,768]]){
  await page.setViewportSize({width,height});
  await expect(page.locator('#close-help')).toBeInViewport({ratio:.99});
  await expect(keyboardGuide).toHaveAttribute('open','');
  await expect(keyboardGuide.getByText(/Ctrl\+Z cofa/)).toBeVisible();
 }
 await page.keyboard.press('Tab');
 await expect(keyboardGuide.locator('summary')).toBeFocused();
 await page.keyboard.press('Escape');
 await expect(page.locator('#menu-guide')).toBeFocused();
 await page.locator('#menu-settings').click();
 const settings=page.locator('#settings-overlay');
 await expect(settings).toBeVisible();
 await expect(menu).toHaveAttribute('inert','');
 for(const [width,height] of [[1280,720],[1093,614],[1366,768]]){
  await page.setViewportSize({width,height});
  for(const control of await settings.locator('button,select').all())await expect(control).toBeInViewport({ratio:.99});
 }
 await page.locator('#menu-language').selectOption('en');
 await page.locator('#menu-quality').selectOption('balanced');
 await page.locator('#menu-audio').click();
 await expect(page.locator('#menu-audio')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#settings-title')).toHaveText('SETTINGS');
 await page.keyboard.press('Escape');
 await expect(page.locator('#menu-settings')).toBeFocused();
 await page.locator('#menu-campaign').click();
 await expect(page.locator('#level-menu')).toBeVisible();
 await page.locator('#levels-close').click();
 await expect(page.locator('#menu-campaign')).toBeFocused();
 await page.locator('#menu-campaign').click();
 await page.locator('#level-grid [data-level-index="0"]').click();
 await expect(menu).toBeHidden();
 await expect(page.locator('#graphics-quality')).toHaveValue('balanced');
 await page.locator('#inventory button[data-optic-type="mirror"]').click();
 const tile=await page.evaluate(()=>window.chromatron.projectCell(6,8));
 await page.mouse.click(tile.x,tile.y);
 await page.locator('#levels-button').click();
 await page.locator('#level-grid [aria-current="step"]').click();
 await expect(page.locator('#undo')).toBeEnabled();
 await page.locator('#undo').click();
 expect(await page.evaluate(()=>window.chromatron.getState().pieces.find(p=>p.type==='mirror').inTray)).toBe(true);
 await page.locator('#redo').click();
 await page.locator('#main-menu-toggle').click();
 await expect(play).toContainText('CONTINUE');
 await page.reload();
 await expect(play).toContainText('CONTINUE');
 await page.locator('#menu-settings').click();
 await expect(page.locator('#menu-audio')).toHaveAttribute('aria-pressed','true');
 await page.locator('#close-settings').click();
 await play.click();
 const mirror=await page.evaluate(()=>window.chromatron.getState().pieces.find(p=>p.type==='mirror'));
 expect(mirror).toMatchObject({inTray:false,x:6,y:8});
 await expect(page.locator('#play-surface')).not.toHaveAttribute('inert','');
 expect(errors).toEqual([]);
});

test('finishing the final puzzle opens the atlas and keeps the completed puzzle visible',async({page})=>{
 await page.goto('/');
 await page.locator('#menu-play').click();
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Finał',startMovablesInTray:true,pieces:[
  ['laser',1,7,2,1],['target',6,2,0,1],['mirror',6,7,1,0]
 ]}]));
 await page.locator('#inventory button[data-optic-type="mirror"]').click();
 const point=await page.evaluate(()=>window.chromatron.projectCell(6,7));
 await page.mouse.click(point.x,point.y);
 const finish=page.locator('#continue');
 await expect(finish).toHaveText('ZOBACZ KAMPANIĘ →');
 await expect(page.locator('#win-next')).toBeEmpty();
 await expect(page.locator('#win-progress')).toHaveText('1 / 1');
 await expect(finish).toBeFocused();
 await finish.click();
 await expect(page.locator('#level-grid [data-level-index="0"]')).toHaveAttribute('data-status','solved');
 await page.locator('#levels-close').click();
 await expect(finish).toBeFocused();
 await page.locator('#menu-from-win').click();
 const play=page.locator('#menu-play');
 await expect(play).toBeFocused();
 await expect(play).toContainText('ZOBACZ KAMPANIĘ');
 await play.click();
 await expect(page.locator('#level-grid [data-level-index="0"]')).toHaveAttribute('data-status','solved');
 await page.locator('#levels-close').click();
 await expect(play).toBeFocused();
});

test('the title screen offers the next puzzle after a solve and survives a reload',async({page},testInfo)=>{
 await page.setViewportSize({width:390,height:844});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/');
 const play=page.locator('#menu-play');
 await play.click();
 await page.locator('#camera-preset').click();
 await page.locator('#inventory button[data-optic-type="mirror"]').click();
 const cell=await page.evaluate(()=>window.chromatron.projectCell(7,7));
 await page.mouse.click(cell.x,cell.y);
 await page.locator('#turn-right').click();
 await expect(page.locator('#win')).toBeVisible();
 await expect(page.locator('#win-level')).toHaveText('PIERWSZE ŚWIATŁO');
 await expect(page.locator('#win-resonators')).toHaveText('1 / 1');
 await expect(page.locator('#win-progress')).toHaveText('1 / 8');
 await expect(page.locator('#win-next')).toHaveText('PODWÓJNY ZAKRĘT');
 for(const [width,height] of [[1366,768],[1280,720],[1093,614],[640,360],[390,844]]){
  await page.setViewportSize({width,height});
  await expect.poll(()=>page.evaluate(()=>[...document.querySelectorAll('.victory-actions button,#win-close')].every(button=>{
   const b=button.getBoundingClientRect();
   return b.top>=0&&b.bottom<=innerHeight&&document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('button')===button;
  })),`${width} × ${height} victory actions`).toBe(true);
  if(width===390||width===640)await page.screenshot({path:testInfo.outputPath(`victory-${width}x${height}.png`)});
 }
 await page.locator('#menu-from-win').click();
 const resume=page.locator('#menu-destination');
 await expect(play).toContainText('NASTĘPNA ZAGADKA');
 await expect(resume).toHaveText('Plansza 002 · PODWÓJNY ZAKRĘT');
 await page.reload();
 await expect(resume).toHaveText('Plansza 002 · PODWÓJNY ZAKRĘT');
 await play.click();
 await expect(page.locator('#main-menu')).toBeHidden();
 await expect(page.locator('#level-index')).toHaveText('002');
});

test('atlas arrows track responsive rows and Tab leaves the board list in one step',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('chromatron-reborn-level','5'));
 await page.goto('/?play=1');
 await page.locator('#levels-button').click();
 const grid=page.locator('#level-grid');
 const card=index=>grid.locator(`[data-level-index="${index}"]`);
 await expect(card(5)).toBeFocused();
 for(const [width,height,columns] of [[1366,768,4],[1280,720,4],[1093,614,4],[390,844,2]]){
  await page.setViewportSize({width,height});
  await page.keyboard.press('Home');
  await expect(card(0)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(card(columns)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(card(columns+1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(card(1)).toBeFocused();
  await expect(grid.locator('[tabindex="0"]')).toHaveCount(1);
 }
 await page.keyboard.press('End');
 await expect(card(5)).toBeFocused();
 await page.keyboard.press('Tab');
 await expect(page.locator('#levels-close')).toBeFocused();
 await page.keyboard.press('Shift+Tab');
 await expect(card(5)).toBeFocused();
 await page.keyboard.press('Home');
 await page.keyboard.press('Enter');
 await expect(page.locator('#level-menu')).toBeHidden();
 await expect(page.locator('#level-index')).toHaveText('001');
 await expect(page.locator('#levels-button')).toBeFocused();
});

test('keyboard navigation selects tray and board optics and places and moves them',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.setViewportSize({width:1093,height:614});
 await page.goto('/');
 await expect(page.locator('#menu-play')).toBeFocused();
 await page.keyboard.press('Enter');
 await page.keyboard.press('c');
 await expect(page.locator('#camera-preset')).toHaveAttribute('aria-pressed','true');
 const tray=page.locator('#inventory button[data-optic-type="mirror"]');
 for(let n=0;n<24;n++){
  await page.keyboard.press('Tab');
  if(await tray.evaluate(el=>document.activeElement===el))break;
 }
 await expect(tray).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(tray).toHaveAttribute('aria-pressed','true');
 await page.keyboard.press('g');
 const board=page.getByRole('application',{name:'Plansza optyczna'});
 const cell=page.locator('#board-cell-status');
 await expect(board).toBeFocused();
 await expect(cell).toContainText('Pole (7, 7)');
 await page.keyboard.press('ArrowDown');
 await expect(cell).toContainText('Pole (7, 8)');
 const target=()=>page.evaluate(()=>window.chromatron.getVisualStats().placementCell);
 await expect.poll(target).toMatchObject({x:7,y:8,occupied:false,modelVisible:true});
 for(let i=0;i<5;i++)await page.keyboard.press('ArrowUp');
 expect(await target()).toEqual({x:7,y:3,occupied:true,modelVisible:false});
 for(let i=0;i<5;i++)await page.keyboard.press('ArrowDown');
 expect(await target()).toEqual({x:7,y:8,occupied:false,modelVisible:true});
 await page.keyboard.press('Enter');
 expect(await target()).toBeNull();
 await expect(cell).toContainText('LUSTRO');
 await page.keyboard.press('e');
 await expect(page.locator('#rotation-angle')).toHaveText('045°');
 await page.keyboard.press('Space');
 await expect(page.locator('#relocate')).toHaveAttribute('aria-pressed','true');
 expect(await target()).toMatchObject({x:7,y:8,modelVisible:false});
 await page.keyboard.press('ArrowRight');
 expect(await target()).toMatchObject({x:8,y:8,modelVisible:true});
 await page.keyboard.press('Enter');
 const mirror=()=>page.evaluate(()=>window.chromatron.getState().pieces.find(p=>p.type==='mirror'));
 expect(await mirror()).toMatchObject({x:8,y:8,rot:1,inTray:false});
 await page.keyboard.press('Escape');
 await page.keyboard.press('Enter');
 expect(await page.evaluate(()=>window.chromatron.getState().selectedId)).toBe((await mirror()).id);
 expect(await page.evaluate(()=>[[0,0],[14,0],[14,14],[0,14]].every(([x,y])=>{
  const point=window.chromatron.projectCell(x,y);
  return Boolean(document.elementFromPoint(point.x,point.y)?.closest('#scene'));
 }))).toBe(true);
 await page.screenshot({path:'test-results/keyboard-board.png'});
 await page.keyboard.press('Control+z');
 expect(await mirror()).toMatchObject({x:7,y:8,rot:1,inTray:false});
});

test('transit hub shows possible exits only while pointing at or placing a portal',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.setViewportSize({width:1093,height:614});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug);
 await page.evaluate(()=>{
  window.__debug.switchCampaign('master');
  window.__debug.loadLevel(7);
 });
 await page.waitForFunction(()=>window.__debug.getLevelState().pilotStatus==='ready');
 const links=()=>page.evaluate(()=>window.chromatron.getVisualStats().portalLinks);
 const pieces=()=>page.evaluate(()=>window.chromatron.getState().pieces);
 const before=await pieces();
 const key=await page.locator('#equipment-slots button[data-slot=mobileTeleporter]').getAttribute('aria-keyshortcuts');
 await page.keyboard.press('c');
 await page.keyboard.press(key);
 await page.keyboard.press('ArrowRight');
 await expect(page.locator('#board-cell-status')).toContainText('Możliwe wyjścia');
 await expect(page.locator('#board-cell-status')).toContainText('Światło z (3, 7)');
 await expect(page.locator('#board-keyboard-help')).not.toContainText('Q i E');
 await expect.poll(links).toBe(4);
 await expect(page.locator('#choose-angle')).toBeHidden();
 await expect(page.locator('#turn-left')).toBeHidden();
 await page.keyboard.press('e');
 await expect(page.locator('#undo')).toBeDisabled();
 await page.keyboard.press('Escape');
 await expect.poll(links).toBe(0);
 const hover=async(x,y)=>{
  const p=await page.evaluate(([x,y])=>window.chromatron.projectCell(x,y),[x,y]);
  await page.mouse.move(p.x,p.y);
 };
 // The fixed portal on (3,7) aligns with (8,2) across the partition.
 await hover(3,7);
 await expect.poll(links).toBe(1);
 await expect(page.locator('#optic-tooltip')).toContainText('(8, 2)');
 await hover(6,7);
 await expect.poll(links).toBe(0);
 await page.keyboard.press(key);
 await hover(8,7);
 await expect(page.locator('#placement-prompt')).toContainText('(8, 13)');
 await expect(page.locator('#placement-prompt')).toContainText('Światło z (3, 7)');
 const span=()=>page.evaluate(()=>{
  const a=window.chromatron.projectCell(2,7),b=window.chromatron.projectCell(12,7);
  return Math.hypot(a.x-b.x,a.y-b.y);
 });
 const original=await span();
 await page.mouse.wheel(0,-510);
 await expect.poll(span).toBeGreaterThan(original*1.1);
 await expect(page.locator('#undo')).toBeDisabled();
 await page.keyboard.press('Escape');
 expect(await pieces()).toEqual(before);
});

test.describe('mobile menu and movement',()=>{
 test.use({hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce'});

 test('the first puzzle teaches touch placement and rotation on a small phone',async({page},testInfo)=>{
  test.setTimeout(100000);
  await page.setViewportSize({width:320,height:568});
  await page.goto('/');
  await expect(page.locator('#game-title img')).toBeInViewport({ratio:.99});
  await page.screenshot({path:testInfo.outputPath('mobile-logo.png')});
  await page.locator('#menu-play').tap();
  await expect(page.locator('#main-menu-toggle img')).toBeInViewport({ratio:.99});
  await expect(page.locator('#main-menu-toggle')).toHaveCSS('min-height','44px');
  const coach=page.locator('#coach'),tray=page.locator('#inventory [data-slot=mirror]');
  await expect(tray).toHaveClass(/coach-focus/);
  await page.screenshot({path:testInfo.outputPath('tutorial-320x568.png')});
  await expect(coach).toBeInViewport({ratio:.99});
  await expect(coach).toContainText('Dotknij podświetlonego lustra');
  await expect(page.locator('#phone-instruction')).toBeHidden();
  const hide=coach.getByRole('button',{name:'Ukryj samouczek'});
  const hideBox=await hide.boundingBox();
  expect(hideBox.width).toBeGreaterThanOrEqual(44);
  expect(hideBox.height).toBeGreaterThanOrEqual(44);
  await tray.tap();
  await expect(coach).toContainText('2. Ustaw lustro');
  const tapTile=async(x,y)=>{
   const tile=await page.evaluate(([cx,cy])=>window.chromatron.projectCell(cx,cy),[x,y]);
   await page.touchscreen.tap(tile.x,tile.y);
  };
  await tapTile(6,8);
  await expect(coach).toContainText('2. Przenieś lustro');
  await page.reload();
  await page.locator('#menu-play').tap();
  await expect(coach).toContainText('Zaznacz lustro');
  await tapTile(6,8);
  await expect(coach).toContainText('2. Przenieś lustro');
  await page.locator('#relocate').tap();
  await expect(coach).toContainText('2. Ustaw lustro');
  await tapTile(7,7);
  await expect(coach).toContainText('3. Obróć lustro');
  const visibleBoard=()=>page.evaluate(()=>[[0,0],[0,14],[14,0],[14,14]].every(([x,y])=>{
   const p=window.chromatron.projectCell(x,y);
   return document.elementFromPoint(p.x,p.y)?.matches('#scene canvas');
  }));
  await expect.poll(visibleBoard).toBe(true);
  await page.screenshot({path:testInfo.outputPath('tutorial-rotation-320x568.png')});
  await page.setViewportSize({width:568,height:320});
  const goal=page.locator('#phone-goal summary'),turn=page.locator('#turn-right');
  for(const control of [goal,turn,hide]){
   await expect(control).toBeInViewport({ratio:.99});
   expect(await control.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   })).toBe(true);
  }
  await expect(coach).toContainText('3. Obróć lustro');
  await expect.poll(visibleBoard).toBe(true);
  await page.screenshot({path:testInfo.outputPath('tutorial-rotation-568x320.png')});
  const zoom=page.locator('#phone-magnify'),overview=page.locator('#phone-overview');
  await zoom.tap();
  await expect(overview).toBeInViewport({ratio:.99});
  await expect(hide).toBeInViewport({ratio:.99});
  await overview.tap({position:{x:4,y:4}});
  await zoom.tap();
  await expect.poll(visibleBoard).toBe(true);
  await turn.tap();
  await expect(page.locator('#win')).toBeVisible();
  await expect(coach).toBeHidden();
  await page.locator('#continue').tap();
  await expect(page.locator('#level-index')).toHaveText('002');
  await expect(coach).toBeHidden();
 });

 test('touch settings fit a short screen and keep the current puzzle intact',async({page},testInfo)=>{
  test.setTimeout(110000);
  await page.setViewportSize({width:320,height:480});
  await page.addInitScript(()=>localStorage.setItem('chromatron-coach-dismissed','yes'));
  await page.goto('/');
  const settings=page.locator('#settings-overlay'),menuSettings=page.locator('#menu-settings');
  const close=settings.locator('#close-settings'),language=settings.locator('#menu-language');
  const touchControls=async()=>{
   for(const control of await settings.locator('button,select').all()){
    await expect(control).toBeInViewport({ratio:.99});
    const box=await control.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(await control.evaluate(el=>{
     const r=el.getBoundingClientRect();
     return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    })).toBe(true);
   }
  };
  await menuSettings.tap();
  await expect(settings).toBeVisible();
  await page.screenshot({path:testInfo.outputPath('settings-320x480.png')});
  await touchControls();
  await language.selectOption('en');
  await settings.locator('#menu-quality').selectOption('balanced');
  await settings.locator('#menu-symbols').tap();
  await settings.locator('#menu-audio').tap();
  await expect(settings.locator('#menu-audio')).toHaveAttribute('aria-pressed','true');
  await touchControls();
  for(const slider of await settings.locator('input[type=range]').all())await expect(slider).toBeInViewport({ratio:.99});
  await close.tap();
  await expect(menuSettings).toBeFocused();
  await page.locator('#menu-play').tap();
  await page.locator('#inventory [data-slot=mirror]').tap();
  const tile=await page.evaluate(()=>window.chromatron.projectCell(6,8));
  await page.touchscreen.tap(tile.x,tile.y);
  await page.setViewportSize({width:568,height:320});
  const tools=page.locator('#phone-tools summary');
  await tools.tap();
  await page.locator('#orbital-settings').tap();
  await expect(settings.locator('#settings-title')).toHaveText('SETTINGS');
  await expect(settings.locator('#menu-quality')).toHaveValue('balanced');
  await expect(settings.locator('#menu-symbols')).toHaveAttribute('aria-pressed','false');
  await expect(settings.locator('#menu-audio')).toHaveAttribute('aria-pressed','true');
  await touchControls();
  for(const slider of await settings.locator('input[type=range]').all())await expect(slider).toBeInViewport({ratio:.99});
  await page.screenshot({path:testInfo.outputPath('settings-568x320.png')});
  await close.tap();
  await expect(tools).toBeFocused();
  expect(await page.evaluate(()=>window.chromatron.getState().pieces.find(piece=>piece.type==='mirror')))
   .toMatchObject({x:6,y:8,inTray:false});
 });

 test('the touch guide starts with playable actions and keeps its close button in reach',async({page},testInfo)=>{
  test.setTimeout(100000);
  await page.setViewportSize({width:320,height:480});
  await page.goto('/');
  const help=page.locator('#help-overlay'),menuHelp=page.locator('#menu-guide'),close=help.locator('#close-help');
  await menuHelp.tap();
  await expect(help).toBeVisible();
  await page.screenshot({path:testInfo.outputPath('help-320x480.png')});
  await expect(help.getByText('Ustaw i przenieś',{exact:true})).toBeInViewport({ratio:.99});
  await expect(close).toBeFocused();
  const box=await close.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
  const keyboard=help.locator('#help-keyboard'),shortcuts=keyboard.locator('summary');
  await expect(keyboard).not.toHaveAttribute('open','');
  await expect(help.getByText(/Ctrl\+Z cofa/)).toBeHidden();
  await shortcuts.tap();
  await expect(help.getByText(/Ctrl\+Z cofa/)).toBeVisible();
  await help.locator('#import-classic').scrollIntoViewIfNeeded();
  await expect(close).toBeInViewport({ratio:.99});
  const file=page.waitForEvent('filechooser');
  await help.locator('#import-classic').tap();
  await (await file).setFiles([]);
  await close.tap();
  await expect(menuHelp).toBeFocused();

  await page.evaluate(()=>window.chromatron.setLanguage('en'));
  await page.setViewportSize({width:568,height:320});
  await page.locator('#menu-play').tap();
  const boardHelp=page.getByRole('button',{name:'How to play',exact:true});
  await boardHelp.tap();
  await expect(help.getByText('Place and move',{exact:true})).toBeInViewport({ratio:.99});
  await expect(keyboard).not.toHaveAttribute('open','');
  await page.screenshot({path:testInfo.outputPath('help-568x320.png')});
  await page.keyboard.press('Escape');
  await expect(help).toBeHidden();
  await expect(boardHelp).toBeFocused();
 });

 test('the touch title screen fits short viewports and resumes a saved draft',async({page},testInfo)=>{
  test.setTimeout(100000);
  await page.addInitScript(()=>localStorage.setItem('chromatron-coach-dismissed','yes'));
  await page.setViewportSize({width:320,height:480});
  await page.goto('/');
  const play=page.locator('#menu-play'),menu=page.locator('#main-menu'),campaign=page.locator('#menu-campaign');
  await expect(play).toBeEnabled();
  for(const [width,height] of [[320,480],[568,320],[320,568],[390,844]]){
   await page.setViewportSize({width,height});
   for(const button of await menu.getByRole('navigation').getByRole('button').all()){
    await expect(button).toBeInViewport({ratio:.99});
    const box=await button.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
   }
   expect(await menu.evaluate(el=>({x:el.scrollWidth-el.clientWidth,y:el.scrollHeight-el.clientHeight})))
    .toEqual({x:0,y:0});
   await page.screenshot({path:testInfo.outputPath(`title-${width}x${height}.png`)});
  }
  await campaign.tap();
  await expect(page.locator('#level-menu')).toBeVisible();
  await page.locator('#levels-close').tap();
  await expect(campaign).toBeFocused();
  await page.locator('#menu-settings').tap();
  await page.locator('#menu-language').selectOption('en');
  await page.locator('#close-settings').tap();
  await expect(play).toContainText('PLAY');
  await play.tap();
  await page.locator('#inventory [data-slot=mirror]').tap();
  const cell=await page.evaluate(()=>window.chromatron.projectCell(6,8));
  await page.touchscreen.tap(cell.x,cell.y);
  await page.locator('#main-menu-toggle').tap();
  await expect(play).toContainText('CONTINUE');
  await page.reload();
  await expect(play).toContainText('CONTINUE');
  await expect(play.locator('#menu-destination')).toContainText('Puzzle 001');
  await play.tap();
  await expect(menu).toBeHidden();
  expect(await page.evaluate(()=>window.chromatron.getState().pieces.find(piece=>piece.type==='mirror')))
   .toMatchObject({x:6,y:8,inTray:false});
 });

 test('touch can inspect the solved board and reopen its result without another reward',async({page})=>{
  await page.goto('/');
  await page.locator('#menu-play').tap();
  await page.locator('#phone-camera-orbit').tap();
  const tray=page.locator('#inventory button[data-optic-type="mirror"]');
  await tray.tap();
  await expect(tray).toHaveAttribute('aria-pressed','true');
  const cell=await page.evaluate(()=>window.chromatron.projectCell(7,7));
  await page.touchscreen.tap(cell.x,cell.y);
  await expect.poll(()=>page.evaluate(()=>window.chromatron.getState().pieces.find(p=>p.type==='mirror')))
   .toMatchObject({x:7,y:7,inTray:false});
  await expect.poll(()=>page.evaluate(()=>{
   const coach=document.querySelector('#coach').getBoundingClientRect();
   return coach.bottom<document.querySelector('#turn-right').getBoundingClientRect().top;
  })).toBe(true);
  await page.locator('#turn-right').tap();
  const result=page.locator('#win'),review=page.locator('#review-result');
  const credits=()=>page.evaluate(()=>window.chromatron.getPuzzleTools().credits);
  await expect(result).toBeVisible();
  const reward=await credits();
  await page.locator('#win-close').tap();
  await expect(result).toBeHidden();
  await expect(review).toBeVisible();
  await expect(review).toBeFocused();
  expect(await page.evaluate(()=>window.chromatron.getState().result.won)).toBe(true);
  await review.tap();
  await expect(result).toBeVisible();
  await expect(page.locator('#win-reward')).toContainText('+5');
  expect(await credits()).toBe(reward);
  await page.locator('#win-close').tap();
  await page.locator('#undo').tap();
  await expect(review).toBeHidden();
  await expect(page.locator('#hint')).toBeVisible();
  expect(await page.evaluate(()=>window.chromatron.getState().result.won)).toBe(false);
 });

 test('touch play and move use reachable controls and reject occupied cells',async({page})=>{
  await page.goto('/');
  const menu=page.locator('#main-menu');
  await expect(page.locator('#menu-guide')).toBeInViewport({ratio:1});
  await menu.screenshot({path:'test-results/main-menu-mobile.png'});
  await page.locator('#menu-play').tap();
  await page.locator('#inventory button[data-optic-type="mirror"]').tap();
  const project=(x,y)=>page.evaluate(([x,y])=>window.chromatron.projectCell(x,y),[x,y]);
  const tap=async(x,y)=>{const tile=await project(x,y);await page.touchscreen.tap(tile.x,tile.y)};
  const board=()=>page.evaluate(()=>window.chromatron.getState());
  await tap(6,8);
  await expect(page.locator('#relocate')).toBeInViewport({ratio:1});
  await page.locator('#relocate').tap();
  await expect(page.locator('#relocate')).toHaveAttribute('aria-pressed','true');
  const emitter=(await board()).pieces.find(p=>p.type==='laser');
  await tap(emitter.x,emitter.y);
  expect((await board()).pieces.find(p=>p.type==='mirror')).toMatchObject({x:6,y:8});
  await expect(page.locator('#toast')).toHaveClass(/show/);
  await expect(page.locator('#relocate')).toHaveAttribute('aria-pressed','true');
  await tap(8,8);
  expect((await board()).pieces.find(p=>p.type==='mirror')).toMatchObject({x:8,y:8});
  await expect(page.locator('#relocate')).toHaveAttribute('aria-pressed','false');
  await page.locator('#undo').tap();
  expect((await board()).pieces.find(p=>p.type==='mirror')).toMatchObject({x:6,y:8});
 });
});
