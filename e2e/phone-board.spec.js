import {expect,test} from '@playwright/test';
import {getCampaignWorld} from '../src/campaign-worlds.js';
import {convertClassicPack} from '../src/classic-import.js';
import {packFingerprint} from '../src/hint-economy.js';

test.use({hasTouch:true,isMobile:true,reducedMotion:'reduce'});

test('holding a turn on a phone previews the ray and touch cancellation preserves the angle',async({page},testInfo)=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-start-campaign','demo');
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
 });
 await page.goto('/?play=1');
 await page.locator('#inventory [data-slot=mirror]').tap();
 const point=await page.evaluate(()=>window.chromatron.projectCell(7,7));
 await page.touchscreen.tap(point.x,point.y);
 const touch=await page.context().newCDPSession(page);
 const angle=page.locator('#rotation-angle'),control=page.locator('#control-preview');
 const button=page.locator('#turn-right');
 for(const [width,height] of [[390,844],[568,320]]){
  await page.setViewportSize({width,height});
  await expect(button).toBeInViewport({ratio:.98});
  const b=await button.boundingBox();
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]});
  await expect(control).toContainText('045° · Po ruchu 1/1');
  await expect(angle).toHaveText('000°');
  await expect(control).toBeInViewport({ratio:.99});
  expect(await page.evaluate(()=>window.chromatron.getVisualStats().projectedSpans)).toBe(2);
  await page.screenshot({path:testInfo.outputPath('hold-'+width+'.png')});
  await touch.send('Input.dispatchTouchEvent',{type:width===390?'touchEnd':'touchCancel',touchPoints:[]});
  await expect(control).toBeEmpty();
  await expect(angle).toHaveText('000°');
  expect(await page.evaluate(()=>window.chromatron.getVisualStats().projectedSpans)).toBe(0);
 }
 await button.tap();
 await expect(page.locator('#win')).toBeVisible();
});

test('the landscape phone frames the playable board beside touch tools',async({page},testInfo)=>{
 test.setTimeout(100000);
 await page.setViewportSize({width:568,height:320});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-start-campaign','demo');
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
 });
 await page.goto('/?play=1');
 const map=page.locator('#phone-camera-map'),orbit=page.locator('#phone-camera-orbit'),zoom=page.locator('#phone-magnify');
 const tray=page.locator('#inventory [data-slot=mirror]');
 await expect(tray).toBeVisible();
 await expect(map).toHaveAttribute('aria-pressed','true');
 for(const button of [map,orbit,zoom,tray,page.locator('#hint')]){
  await expect(button).toBeInViewport({ratio:.99});
  const box=await button.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
 }
 expect(await tray.locator('.equipment-name').evaluate(el=>el.offsetHeight))
  .toBeLessThanOrEqual(18);
 await page.screenshot({path:testInfo.outputPath('landscape-568x320.png')});
 const framing=()=>page.evaluate(()=>{
  const {projectCell}=window.chromatron;
  const corners=[[-.5,-.5],[14.5,-.5],[14.5,14.5],[-.5,14.5]].map(([x,y])=>projectCell(x,y));
  const band=corners.map(p=>p.y);
  const visible=corners.every(p=>document.elementFromPoint(p.x,p.y)?.matches('#scene canvas'));
  return {visible,height:Math.max(...band)-Math.min(...band)};
 });
 const project=(x,y)=>page.evaluate(([x,y])=>window.chromatron.projectCell(x,y),[x,y]);
 await expect.poll(framing).toMatchObject({visible:true});
 expect((await framing()).height).toBeGreaterThan(175);
 await tray.tap();
 const cell=await project(7,7);
 await page.touchscreen.tap(cell.x,cell.y);
 await expect(tray).toHaveCount(0);
 await expect.poll(framing).toMatchObject({visible:true});
 expect((await framing()).height).toBeGreaterThan(175);
 await page.screenshot({path:testInfo.outputPath('landscape-568x320-selected.png')});
 await page.setViewportSize({width:844,height:390});
 await orbit.tap();
 await expect(orbit).toHaveAttribute('aria-pressed','true');
 await expect.poll(framing).toMatchObject({visible:true});
 for(const id of ['turn-left','turn-right','relocate','return-tray','cancel-selection']){
  const button=page.locator('#'+id);
  await expect(button).toBeInViewport({ratio:.99});
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 await page.screenshot({path:testInfo.outputPath('landscape-844x390-3d.png')});
 await map.tap();
 await zoom.tap();
 await expect(zoom).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#phone-overview')).toBeVisible();
 const tile=async()=>Math.abs((await project(8,7)).x-(await project(7,7)).x);
 await expect.poll(tile).toBeGreaterThan(45);
 const overview=page.locator('#phone-overview');
 await overview.tap({position:{x:3,y:3}});
 await expect.poll(()=>page.evaluate(()=>{
  const side=parseFloat(document.querySelector('#app').style.getPropertyValue('--phone-map-side'));
  const corner=window.chromatron.projectCell(-.5,-.5);
  return Math.abs(corner.x-side);
 })).toBeLessThan(1.1);
 await zoom.tap();
 await expect.poll(framing).toMatchObject({visible:true});
 await page.setViewportSize({width:390,height:844});
 await expect.poll(framing).toMatchObject({visible:true});
 expect(await page.evaluate(()=>window.chromatron.getState().pieces.find(p=>p.type==='mirror')))
  .toMatchObject({x:7,y:7,inTray:false});
 await page.setViewportSize({width:568,height:320});
 const turn=page.locator('#turn-right');
 await expect(turn).toBeInViewport({ratio:.99});
 expect((await turn.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await turn.tap();
 await expect(page.locator('#win')).toBeVisible();
});

test('the phone atlas keeps the next puzzle visible across a campaign sector boundary',async({page},testInfo)=>{
 test.setTimeout(100000);
 const source={levels:Array.from({length:50},()=>({pieces:[
  {type:2,rotation:2,color:4,x:2,y:7},{type:10,rotation:0,color:1,x:12,y:7}
 ]}))};
 const packs=[1,2,3,4].map(game=>convertClassicPack(source,{game}));
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(({packs,packId})=>{
  for(const [index,pack] of packs.entries())localStorage.setItem('chromatron-classic-'+(index+1),JSON.stringify(pack));
  localStorage.setItem('chromatron-start-campaign','classic1');
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-reborn-level-'+packId,'24');
  localStorage.setItem('chromatron-reborn-solved-'+packId,JSON.stringify(Array.from({length:25},(_,index)=>index)));
 },{packs,packId:packFingerprint(packs[0])});
 await page.goto('/?play=1');
 await expect(page.locator('#level-index')).toHaveText('025');
 const atlas=page.locator('#level-menu'),grid=atlas.locator('#level-grid');
 const current=grid.locator('[data-level-index="24"]'),next=grid.locator('[data-level-index="25"]');
 const close=atlas.getByRole('button',{name:'Zamknij mapę poziomów'});
 await page.locator('#levels-button').tap();
 await expect(current).toHaveAttribute('aria-current','step');
 await expect(current).toBeFocused();
 const fullyVisible=async()=>{
  const tabs=await atlas.getByRole('tab').all();
  const expected=['demo','paradox','coupling','master','classic1','classic2','classic3','classic4'];
  expect((await Promise.all(tabs.map(tab=>tab.getAttribute('data-campaign')))).sort()).toEqual(expected.sort());
  for(const button of [current,next,close,atlas.locator('#atlas-import'),...tabs]){
   await expect(button).toBeInViewport({ratio:.98});
   const box=await button.boundingBox();
   expect(box.width).toBeGreaterThanOrEqual(44);
   expect(box.height).toBeGreaterThanOrEqual(44);
   expect(await button.evaluate(el=>{
    const {x,y,width,height}=el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(x+width/2,y+height/2));
   })).toBe(true);
  }
 };
 await fullyVisible();
 const [firstSector,secondSector]=await grid.locator('.atlas-sector').evaluateAll(sectors=>sectors.map(sector=>sector.getBoundingClientRect().toJSON()));
 expect(secondSector.x).toBeCloseTo(firstSector.x,0);
 expect(secondSector.top).toBeGreaterThanOrEqual(firstSector.bottom);
 await expect(next).toHaveAttribute('data-status','available');
 await page.screenshot({path:testInfo.outputPath('phone-atlas-320x568.png')});
 await atlas.locator('#campaign-demo').tap();
 await expect(grid.locator('button')).toHaveCount(8);
 await atlas.locator('#campaign-master').tap();
 await expect(grid.locator('button')).toHaveCount(50);
 await expect(grid.locator('button').first()).toBeInViewport({ratio:.98});
 await grid.locator('button').last().scrollIntoViewIfNeeded();
 await expect(grid.locator('button').last()).toBeInViewport({ratio:.98});
 await atlas.locator('#campaign-classic1').tap();
 await expect(grid.locator('button')).toHaveCount(50);
 await fullyVisible();
 await expect(page.locator('#level-index')).toHaveText('025');
 await next.tap();
 await expect(atlas).toBeHidden();
 await expect(page.locator('#level-index')).toHaveText('026');
});

test('the phone result keeps touch actions reachable through the campaign finale',async({page},testInfo)=>{
 test.setTimeout(100000);
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-start-campaign','demo');
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
 });
 await page.goto('/?play=1');
 const result=page.locator('#win'),next=result.locator('#continue'),atlas=page.locator('#level-menu');
 const solve=async()=>{
  await page.locator('#inventory [data-slot=mirror]').tap();
  const tile=await page.evaluate(()=>window.chromatron.projectCell(7,7));
  await page.touchscreen.tap(tile.x,tile.y);
  await page.locator('#turn-right').tap();
  await expect(result).toBeVisible();
 };
 const touchTarget=async(button)=>{
  await expect(button).toBeInViewport({ratio:.99});
  const box=await button.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
 };
 await solve();
 const card=await result.locator('.victory-modal').boundingBox();
 expect(card.y+card.height).toBeGreaterThan(550);
 await page.screenshot({path:testInfo.outputPath('phone-result-320x568.png')});
 for(const button of [next,result.locator('#win-close'),result.locator('#levels-from-win'),result.locator('#menu-from-win')])
  await touchTarget(button);
 await expect(result.locator('#win-resonators')).toHaveText('1 / 1');
 await expect(result.locator('#win-reward')).toContainText('+5');
 await expect(next).toHaveAccessibleName(/następna zagadka.*podwójny zakręt/i);
 await result.locator('#levels-from-win').tap();
 await expect(atlas).toBeVisible();
 await atlas.locator('#levels-close').tap();
 await expect(result.locator('#levels-from-win')).toBeFocused();
 await result.getByRole('button',{name:'Wróć do planszy'}).tap();
 const review=page.getByRole('button',{name:'Pokaż wynik',exact:true});
 await touchTarget(review);
 await expect(review).toBeFocused();
 await review.tap();
 await expect(next).toBeFocused();
 await next.tap();
 await expect(page.locator('#level-index')).toHaveText('002');
 await expect(result).toBeHidden();

 await page.setViewportSize({width:390,height:844});
 await page.evaluate(()=>{
  window.chromatron.setLanguage('en');
  window.chromatron.loadLevels([{title:'Final experiment',startMovablesInTray:true,
   pieces:[['laser',2,7,2,4],['target',7,3,0,4],['mirror',7,9,0,0]]}]);
 });
 await solve();
 await expect(next).toHaveAccessibleName(/view campaign/i);
 await expect(result.locator('#levels-from-win')).toBeHidden();
 await touchTarget(next);
 await touchTarget(result.getByRole('button',{name:/^game menu$/i}));
 await page.screenshot({path:testInfo.outputPath('phone-finale-390x844.png')});
 await next.tap();
 await expect(atlas).toBeVisible();
 await expect(atlas.locator('#level-grid [data-level-index="0"]')).toHaveAttribute('data-status','solved');
 await atlas.locator('#levels-close').tap();
 await expect(next).toBeFocused();
});

test('a verified phone hint brings each next tile into the zoomed map',async({page},testInfo)=>{
 test.setTimeout(100000);
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-start-campaign','demo');
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
  localStorage.setItem('chromatron-reborn-level','1');
  localStorage.setItem('chromatron-reborn-credit-wallet',JSON.stringify({balance:5}));
 });
 await page.goto('/?play=1');
 await expect(page.locator('#level-index')).toHaveText('002');
 await page.evaluate(()=>window.chromatron.setLanguage('pl'));
 const zoom=page.locator('#phone-magnify'),overview=page.locator('#phone-overview');
 const show=page.locator('#hint-show-move'),guide=page.locator('#hint-guide-copy');
 const project=(x,y)=>page.evaluate(([x,y])=>window.chromatron.projectCell(x,y),[x,y]);
 const visible=(x,y)=>page.evaluate(([x,y])=>{
  const cell=window.chromatron.projectCell(x,y);
  return document.elementFromPoint(cell.x,cell.y)?.matches('#scene canvas')??false;
 },[x,y]);
 const tapCell=async(x,y)=>{
  const point=await project(x,y);
  await page.touchscreen.tap(point.x,point.y);
 };
 const panAway=()=>overview.tap({position:{x:60,y:60}});
 await zoom.tap();
 await panAway();
 await expect.poll(()=>visible(5,9)).toBe(false);
 await page.locator('#hint').tap();
 await expect(page.locator('#modal-credits')).toHaveText('5');
 for(let stage=0;stage<3;stage++){
  const reveal=page.locator('#reveal-hint');
  await expect(reveal).toBeEnabled();
  await reveal.tap();
 }
 await show.tap();
 await expect(guide).toContainText(/Przenieś.*\(5, 9\)/);
 await expect(zoom).toHaveAttribute('aria-pressed','true');
 await expect.poll(()=>visible(5,9)).toBe(true);
 const dismiss=await page.locator('#hint-dismiss-guide').boundingBox();
 expect(dismiss.width).toBeGreaterThanOrEqual(44);
 expect(dismiss.height).toBeGreaterThanOrEqual(44);
 const before=await page.evaluate(()=>window.chromatron.getState().pieces);
 const pick=page.locator('#hint-pick');
 await expect(pick).toBeVisible();
 expect((await pick.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await pick.tap();
 const after=await page.evaluate(()=>window.chromatron.getState());
 expect(after.pieces).toEqual(before);
 expect(after.selectedId).toBe(before.find(p=>p.x===5&&p.y===11).id);
 await expect(pick).toBeHidden();
 await expect(page.locator('#relocate')).toHaveAttribute('aria-pressed','true');
 await expect.poll(()=>visible(5,9)).toBe(true);
 await tapCell(5,9);
 await expect(guide).toContainText(/Obróć.*\(5, 9\)/);
 await expect(page.locator('#turn-right')).toHaveClass(/hint-cue/);
 await expect(page.locator('#turn-right')).toHaveCSS('border-top-color','rgb(214, 173, 255)');
 await page.locator('#turn-right').tap();
 await expect(guide).toContainText(/Przenieś.*\(5, 4\)/);
 await expect.poll(()=>visible(5,4)).toBe(true);
 await panAway();
 await expect.poll(()=>visible(5,4)).toBe(false);
 await page.locator('#phone-tools summary').tap();
 await page.locator('#receiver-toggle').tap();
 await expect(page.locator('#receiver-card')).toBeVisible();
 await page.locator('#hint').tap();
 await show.tap();
 await expect(page.locator('#receiver-card')).toBeHidden();
 await expect.poll(()=>visible(5,4)).toBe(true);
 // A tap on the goal needs context on both sides, even after panning away.
 for(const [x,y] of [[4,4],[6,4],[5,3],[5,5]])await expect.poll(()=>visible(x,y)).toBe(true);
 expect(await page.evaluate(()=>window.chromatron.getPuzzleTools())).toMatchObject({credits:0,unlocked:3});
 await page.screenshot({path:testInfo.outputPath('verified-hint-320x568.png')});
});

test('the phone goal opens on demand without shifting map or 3D camera framing',async({page})=>{
 test.setTimeout(100000);
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(()=>localStorage.setItem('chromatron-graphics-quality','performance'));
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 await page.evaluate(()=>{
  window.chromatron.setLanguage('pl');
  window.__debug.switchCampaign('demo');
  window.__debug.loadLevel(2);
  window.__debug.freezeAnimations(true,{onDemand:true});
 });
 const description=page.locator('#level-desc');
 const goal=page.locator('#phone-goal summary');
 const framing=()=>page.evaluate(()=>{
  window.__debug.renderStill();
  const {projectCell}=window.chromatron;
  return [[0,0],[7,7],[14,14]].map(([x,y])=>projectCell(x,y));
 });
 await expect(goal).toHaveAccessibleName('Cel poziomu');
 await expect(description).toBeHidden();
 const button=await goal.boundingBox();
 expect(button.width).toBeGreaterThanOrEqual(44);
 expect(button.height).toBeGreaterThanOrEqual(44);
 for(const mode of ['phone-camera-orbit','phone-magnify']){
  await page.locator('#'+mode).tap();
  const before=await framing();
  await goal.tap();
  await expect(description).toBeVisible();
  await expect(description).toHaveText(/Dwa odbicia/);
  expect(await framing()).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(goal).toBeFocused();
  await expect(description).toBeHidden();
  expect(await framing()).toEqual(before);
 }
 await page.setViewportSize({width:390,height:844});
 await expect(page.locator('#phone-overview')).toBeVisible();
 await goal.tap();
 await page.evaluate(()=>window.chromatron.setLanguage('en'));
 await expect(goal).toHaveAccessibleName('Level goal');
 await expect(description).toHaveText(/Two reflections/);
 await page.locator('#phone-overview').tap();
 await expect(description).toBeHidden();
 await goal.tap();
 await page.evaluate(()=>window.__debug.loadLevel(3));
 await expect(description).toBeHidden();
 await goal.tap();
 await expect(description).toHaveText(/filter blocks/i);
 await page.setViewportSize({width:1366,height:768});
 await expect(goal).toBeHidden();
 await expect(page.locator('.mission-copy #level-desc')).toBeVisible();
});

test('the portrait Abyss orbit frames the reef above the board and preserves a manual rotation',async({page})=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(()=>localStorage.setItem('chromatron-graphics-quality','performance'));
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 await page.evaluate(()=>{
  window.__debug.switchCampaign('demo');
  window.__debug.loadLevel(6);
  window.__debug.freezeAnimations(true,{onDemand:true});
 });
 await expect.poll(()=>page.evaluate(()=>window.__debug.getLevelState().pilotStatus)).toBe('ready');
 // Stress the header with wider metrics, as seen with the Linux system font.
 await page.addStyleTag({content:'#app .header .brand::after{letter-spacing:.18em} #app .header #levels-button{font-size:14px}'});
 await expect.poll(()=>page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth])).toEqual([320,320]);
 await expect(page.locator('#toggle-labels')).toBeHidden();
 const map=page.locator('#phone-camera-map'),orbit=page.locator('#phone-camera-orbit');
 const [,anchor,scale]=getCampaignWorld('abyss').models.find(([id])=>id==='abyss-fan-slope');
 const crown=[7+anchor[0]/1.3,7+anchor[2]/1.3,anchor[1]+4.2*scale];
 const framing=()=>page.evaluate(crown=>{
  const {projectCell}=window.chromatron;
  const bounds=selector=>document.querySelector(selector).getBoundingClientRect();
  const top=Math.max(bounds('.header').bottom,bounds('.mission').bottom);
  const bottom=bounds('.game-dock').top;
  const corners=[[-.5,-.5],[14.5,-.5],[14.5,14.5],[-.5,14.5]].map(([x,y])=>projectCell(x,y));
  const reef=projectCell(...crown);
  const boardTop=Math.min(...corners.map(({y})=>y));
  return {
   boardFits:corners.every(({x,y})=>x>=8&&x<=innerWidth-8&&y>=top&&y<=bottom),
   boardWidth:Math.max(...corners.map(({x})=>x))-Math.min(...corners.map(({x})=>x)),
   reefVisible:reef.x>=16&&reef.x<=innerWidth-16&&reef.y>=top&&reef.y<boardTop-4
  };
 },crown);
 await expect(map).toHaveAttribute('aria-pressed','true');
 for(const [width,height] of [[320,568],[390,844]]){
  await page.setViewportSize({width,height});
  await orbit.tap();
  await expect.poll(framing).toMatchObject({boardFits:true,reefVisible:true});
  expect((await framing()).boardWidth).toBeGreaterThan(width*.86);
  const occluded=await page.evaluate(()=>{
   window.__debug.renderStill();
   return window.__debug.getSceneryOcclusion();
  });
  expect(occluded).toEqual([]);
  await map.tap();
 }

 await orbit.tap();
 const project=(x,y)=>page.evaluate(([x,y])=>window.chromatron.projectCell(x,y),[x,y]);
 const start=await project(6,8),initial=await project(0,0);
 const touch=await page.context().newCDPSession(page);
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,...start}]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:start.x+52,y:start.y-18}]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await expect.poll(()=>project(0,0)).not.toEqual(initial);
 const rotated=await project(0,0);
 await map.tap();
 await orbit.tap();
 await expect.poll(()=>project(0,0)).toEqual(rotated);
 expect((await framing()).boardFits).toBe(true);
});

test('the Kepler phone map keeps the contextual receiver inspector reachable',async({page})=>{
 await page.setViewportSize({width:360,height:740});
 await page.goto('/?benchmark=orbital&debug=1');
 await expect(page.locator('#phone-camera-map')).toHaveAttribute('aria-pressed','true');
 await page.locator('#phone-magnify').tap();
 await expect(page.locator('#phone-overview')).toBeVisible();
 await page.locator('#phone-tools summary').tap();
 await page.locator('#receiver-toggle').tap();
 await expect(page.locator('#receiver-card')).toBeVisible();
 await page.locator('#receiver-close').tap();
 await expect(page.locator('#receiver-card')).toBeHidden();
 await page.locator('#phone-tools summary').tap();
 await expect(page.locator('#phone-tools #reset')).toBeVisible();
 await expect(page.locator('#spectral-toggle, #spectral-inspector')).toHaveCount(0);
});

test('dragging an unselected phone optic leaves the bottom row available until release',async({page},testInfo)=>{
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-start-campaign','demo');
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
 });
 await page.goto('/?play=1');
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Dolna krawędź',pieces:[
  ['laser',1,5,2,1],['target',12,3,0,1],['mirror',7,8,1,0]
 ]}]));
 const tools=page.locator('#transform-tools');
 const touch=await page.context().newCDPSession(page);
 const send=(type,point)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{id:1,...point}]:[]});
 const startDrag=async()=>{
  const {start,destination,available}=await page.evaluate(()=>{
   const {projectCell}=window.chromatron;
   const destination=projectCell(7,14);
   return {start:projectCell(7,8),destination,available:document.elementFromPoint(destination.x,destination.y)?.matches('#scene canvas')};
  });
  expect(available).toBe(true);
  await send('touchStart',start);
  await send('touchMove',destination);
  return destination;
 };
 const state=()=>page.evaluate(()=>window.chromatron.getState());
 const mirror=async()=>(await state()).pieces.find(piece=>piece.type==='mirror');
 await expect(tools).toBeHidden();
 await startDrag();
 await expect(tools).toBeHidden({timeout:2000});
 const target=()=>page.evaluate(()=>window.chromatron.getVisualStats().placementCell);
 await expect.poll(target).toMatchObject({x:7,y:14,occupied:false});
 await send('touchCancel');
 await expect.poll(target).toBeNull();
 expect((await state()).selectedId).toBeNull();
 expect(await mirror()).toMatchObject({x:7,y:8});

 const destination=await startDrag();
 expect(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.matches('#scene canvas'),destination)).toBe(true);
 await page.screenshot({path:testInfo.outputPath('telefon-przeciaganie-do-krawedzi.png')});
 await send('touchEnd');
 await expect.poll(mirror).toMatchObject({x:7,y:14});
 await expect(tools).toBeVisible();
 await expect(page.locator('#relocate')).toBeInViewport({ratio:1});
 await expect.poll(()=>page.evaluate(()=>{
  const {x,y}=window.chromatron.projectCell(7,14);
  return document.elementFromPoint(x,y)?.matches('#scene canvas');
 })).toBe(true);
 await page.screenshot({path:testInfo.outputPath('telefon-lustro-po-upuszczeniu.png')});
 await page.locator('#undo').tap();
 await expect.poll(mirror).toMatchObject({x:7,y:8});
});

test('dropping on the zoomed phone map keeps the entire destination tile in view',async({page},testInfo)=>{
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-start-campaign','demo');
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
 });
 await page.goto('/?play=1');
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Powiększona mapa',pieces:[
  ['laser',1,5,2,1],['target',12,3,0,1],['mirror',7,8,1,0]
 ]}]));
 await page.locator('#phone-magnify').tap();
 await expect(page.locator('#phone-overview')).toBeVisible();
 const touch=await page.context().newCDPSession(page);
 const send=(type,point)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{id:1,...point}]:[]});
 const frame=y=>page.evaluate(y=>{
  const {projectCell}=window.chromatron;
  const style=getComputedStyle(document.querySelector('#app'));
  const bottom=innerHeight-parseFloat(style.getPropertyValue('--phone-map-bottom'));
  return {start:projectCell(7,8),destination:projectCell(7,y),empty:projectCell(5,7),
   margin:bottom-projectCell(7,y+.5).y,tile:projectCell(7,y+1).y-projectCell(7,y).y};
 },y);
 const row=9;
 const {empty,margin,tile}=await frame(row);
 expect(tile).toBeGreaterThan(45);
 expect(margin-4).toBeGreaterThan(12);
 await send('touchStart',empty);
 await send('touchMove',{x:empty.x,y:empty.y+margin-4});
 await send('touchEnd');
 await expect.poll(async()=> (await frame(row)).margin).toBeCloseTo(4,0);

 const {start,destination}=await frame(row);
 await send('touchStart',start);
 await send('touchMove',destination);
 await send('touchEnd');
 await expect.poll(()=>page.evaluate(()=>window.chromatron.getState().pieces.find(piece=>piece.type==='mirror')))
  .toMatchObject({x:7,y:row});
 await expect(page.locator('#relocate')).toBeVisible();
 await expect.poll(async()=> (await frame(row)).margin,{timeout:2000}).toBeGreaterThanOrEqual(-1);
 expect((await frame(row)).tile).toBeCloseTo(tile,0);
 await page.screenshot({path:testInfo.outputPath('telefon-lustro-po-przeniesieniu-na-powiekszeniu.png')});
});

test('phone undo and redo reveal an optic moved across the zoomed map',async({page},testInfo)=>{
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-start-campaign','demo');
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
 });
 await page.goto('/?play=1');
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Historia ruchów',pieces:[
  ['laser',1,5,2,1],['target',12,3,0,1],['mirror',7,7,1,0]
 ]}]));
 await page.waitForLoadState('networkidle');
 const project=(x,y)=>page.evaluate(([x,y])=>window.chromatron.projectCell(x,y),[x,y]);
 const tapCell=async(x,y)=>{const point=await project(x,y);await page.touchscreen.tap(point.x,point.y)};
 const frame=x=>page.evaluate(x=>{
  const {projectCell}=window.chromatron;
  const style=getComputedStyle(document.querySelector('#app'));
  const top=parseFloat(style.getPropertyValue('--phone-map-top'));
  const bottom=innerHeight-parseFloat(style.getPropertyValue('--phone-map-bottom'));
  const first=projectCell(x-.5,6.5),last=projectCell(x+.5,7.5);
  return {span:last.x-first.x,margin:Math.min(first.x,innerWidth-last.x,first.y-top,bottom-last.y)};
 },x);
 const mirror=()=>page.evaluate(()=>window.chromatron.getState().pieces.find(piece=>piece.type==='mirror'));
 const overview=page.locator('#phone-overview');
 await tapCell(7,7);
 await expect(page.locator('#relocate')).toBeVisible();
 await page.locator('#phone-magnify').tap();
 await expect(overview).toBeVisible();
 const {span}=await frame(7);
 expect(span).toBeGreaterThan(45);
 await page.locator('#relocate').tap();
 await overview.tap({position:{x:60,y:32}});
 await tapCell(14,7);
 await expect.poll(mirror).toMatchObject({x:14,y:7,rot:1});
 expect((await frame(7)).margin).toBeLessThan(-48);

 await page.locator('#undo').tap();
 await expect.poll(mirror).toMatchObject({x:7,y:7,rot:1});
 await expect.poll(async()=> (await frame(7)).margin,{timeout:2000}).toBeGreaterThanOrEqual(-1);
 expect((await frame(7)).span).toBeCloseTo(span,0);
 await page.screenshot({path:testInfo.outputPath('telefon-lustro-po-cofnieciu.png')});
 await page.locator('#redo').tap();
 await expect.poll(mirror).toMatchObject({x:14,y:7,rot:1});
 await expect.poll(async()=> (await frame(14)).margin).toBeGreaterThanOrEqual(-1);
 expect((await frame(14)).span).toBeCloseTo(span,0);
 await page.screenshot({path:testInfo.outputPath('telefon-lustro-po-ponowieniu.png')});

 await page.locator('#turn-right').tap();
 await expect.poll(mirror).toMatchObject({x:14,y:7,rot:2});
 await overview.tap({position:{x:3,y:32}});
 expect((await frame(14)).margin).toBeLessThan(-48);
 const beforeRotationUndo=await project(2,7);
 await page.locator('#undo').tap();
 await expect.poll(mirror).toMatchObject({x:14,y:7,rot:1});
 expect(await project(2,7)).toEqual(beforeRotationUndo);
});

test('phone beam selector distinguishes two arrivals in portrait and landscape',async({page},testInfo)=>{
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-start-campaign','demo');
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
 });
 await page.goto('/?play=1');
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Wiązki',pieces:[
  ['laser',1,7,2,1],['target',7,7,0,1],['laser',7,12,0,4],['target',11,4,0,2],['mirror',10,10,1,0]
 ]}]));
 await page.waitForLoadState('networkidle');
 const point=await page.evaluate(()=>window.chromatron.projectCell(7,7));
 await page.touchscreen.tap(point.x,point.y);
 const cycle=page.locator('#receiver-path-next');
 for(const [width,height] of [[320,568],[568,320]]){
  await page.setViewportSize({width,height});
  await expect(cycle).toBeInViewport({ratio:1});
  expect((await cycle.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(page.locator('#receiver-next')).toBeInViewport({ratio:1});
  await expect.poll(()=>page.locator('#receiver-card').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await expect(page.locator('#receiver-path span')).toHaveText('LASER (7, 12)');
  await page.screenshot({path:testInfo.outputPath('receiver-'+width+'.png')});
  await cycle.tap();
  await expect(page.locator('#receiver-path span')).toHaveText('LASER (1, 7)');
  await cycle.tap();
 }
});

test('the phone receiver panel leaves the inspected cell visible and brings the next receiver into view',async({page},testInfo)=>{
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-start-campaign','demo');
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
 });
 await page.goto('/?play=1');
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Odczyt rezonatorów',pieces:[
  ['laser',1,6,2,5],['target',6,6,0,3],['target',13,13,0,6],
  ['laser',1,10,2,1],['target',5,10,0,1],['mirror',8,8,0,0]
 ]}]));
 await page.locator('#phone-magnify').tap();
 const card=page.locator('#receiver-card');
 const diagnosis=card.getByRole('status');
 const close=page.locator('#receiver-close'),next=page.locator('#receiver-next');
 await expect(card).toBeHidden();
 const project=(x,y)=>page.evaluate(([x,y])=>window.chromatron.projectCell(x,y),[x,y]);
 const first=await project(6,6);
 await page.touchscreen.tap(first.x,first.y);
 await expect(card).toBeVisible();
 await expect(page.locator('#receiver-name')).toHaveText(/6, 6$/);
 await expect(page.locator('#receiver-required')).toHaveText('Żółty');
 await expect(page.locator('#receiver-actual')).toHaveText('Magenta');
 await expect(diagnosis).toHaveText('Brakuje G · Nadmiar B');
 await expect(card.locator('#receiver-path strong')).toHaveText('Wiązka R + B');
 await expect(card.locator('#receiver-path span')).toHaveText('LASER (1, 6)');
 await expect(card.locator('#receiver-path-next')).toBeHidden();
 await page.evaluate(()=>window.chromatron.setLanguage('en'));
 await expect(diagnosis).toHaveText('Missing G · Extra B');
 await page.evaluate(()=>window.chromatron.setLanguage('pl'));
 const visibleLayout=(x,y)=>page.evaluate(([x,y])=>{
  const {projectCell}=window.chromatron;
  const style=getComputedStyle(document.querySelector('#app'));
  const top=parseFloat(style.getPropertyValue('--phone-map-top'));
  const bottom=innerHeight-parseFloat(style.getPropertyValue('--phone-map-bottom'));
  const panel=document.querySelector('#receiver-card').getBoundingClientRect();
  const dock=document.querySelector('.game-dock').getBoundingClientRect();
  const first=projectCell(x-.5,y-.5),last=projectCell(x+.5,y+.5);
  return panel.top>=bottom&&panel.bottom<=dock.top&&first.x>=-1&&last.x<=innerWidth+1&&first.y>=top-1&&last.y<=bottom+1;
 },[x,y]);
 await expect.poll(()=>visibleLayout(6,6)).toBe(true);
 await page.screenshot({path:testInfo.outputPath('telefon-rezonator-kolory.png')});
 const previous=page.locator('#receiver-prev');
 for(const button of [close,previous,next]){
  await expect(button).toBeInViewport({ratio:1});
  const {width,height}=await button.boundingBox();
  expect(Math.min(width,height)).toBeGreaterThanOrEqual(44);
 }
 await next.tap();
 await expect(page.locator('#receiver-name')).toHaveText(/13, 13$/);
 await expect(page.locator('#receiver-actual')).toHaveText(/brak światła/i);
 await expect(diagnosis).toHaveText('Brakuje G + B');
 await expect(card.locator('#receiver-path')).toBeHidden();
 await expect.poll(()=>visibleLayout(13,13)).toBe(true);
 await expect(page.locator('.board-symbol[data-optic-type=target].selected')).toHaveCount(1);
 await page.screenshot({path:testInfo.outputPath('telefon-rezonator-bez-swiatla.png')});
 await next.tap();
 await expect(page.locator('#receiver-name')).toHaveText(/5, 10$/);
 await expect(diagnosis).toHaveText('Zgodny kolor');
 await expect(card.locator('#receiver-path strong')).toHaveText('Wiązka R');
 await expect.poll(()=>visibleLayout(5,10)).toBe(true);
 await previous.tap();
 await expect(page.locator('#receiver-name')).toHaveText(/13, 13$/);
 await expect.poll(()=>visibleLayout(13,13)).toBe(true);
 await close.tap();
 await expect(card).toBeHidden();
 await expect(page.locator('.board-symbol[data-optic-type=target].selected')).toHaveCount(0);
});

test('the phone map paints each marker with its board frame after zooming or opening the optic panel',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-start-campaign','demo');
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
 });
 await page.goto('/?play=1&debug=1');
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Sąsiednie przyrządy',pieces:[
  ['laser',5,6,2,1],['target',8,6,0,2],['mirror',7,7,0,0],['splitter',8,7,1,0],
  ['filter',7,8,0,2],['prism',8,8,0,0]
 ]}]));
 const mirror=page.locator('.board-symbol[data-optic-type=mirror]');
 await expect(mirror).toBeVisible();
 const inside=()=>page.evaluate(()=>{
  const game=window.chromatron;
  return game.getState().pieces.every(piece=>{
   const box=document.querySelector('.board-symbol[data-optic-type="'+piece.type+'"]').getBoundingClientRect();
   const start=game.projectCell(piece.x-.5,piece.y-.5);
   const end=game.projectCell(piece.x+.5,piece.y+.5);
   return box.width>0&&box.left>=start.x&&box.top>=start.y&&box.right<=end.x&&box.bottom<=end.y;
  });
 });
 await expect.poll(inside).toBe(true);
 await page.evaluate(()=>window.__debug.freezeAnimations(true,{onDemand:true}));
 const previous=await mirror.boundingBox();
 const zoom=page.locator('#phone-magnify');
 await zoom.tap();
 await expect(zoom).toHaveAttribute('aria-pressed','true');
 expect(await mirror.boundingBox()).toEqual(previous);
 await page.evaluate(()=>window.__debug.renderStill());
 await expect.poll(inside).toBe(true);
 const box=await mirror.boundingBox();
 expect(box.width).toBeGreaterThan(previous.width);
 await page.evaluate(()=>window.__debug.freezeAnimations(false));
 await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
 await expect(mirror).toHaveClass(/selected/);
 const note=page.locator('#phone-optic-note');
 await note.tap();
 await expect(page.locator('#optic-info')).toBeVisible();
 await expect.poll(inside).toBe(true);
 const expanded=await mirror.boundingBox();
 await note.tap();
 await expect(page.locator('#optic-info')).toBeHidden();
 await expect.poll(()=>mirror.boundingBox()).not.toEqual(expanded);
 await expect.poll(inside).toBe(true);
 await page.screenshot({path:'test-results/phone-map-adjacent-symbols.png'});
});

test('the phone map keeps a selected edge cell visible as its controls expand',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-start-campaign','demo');
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
 });
 await page.goto('/?play=1');
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Przyrząd przy krawędzi',pieces:[
  ['laser',2,5,2,1],['target',9,6,0,2],['mirror',7,12,0,0]
 ]}]));
 await page.locator('#phone-magnify').tap();
 const cell=()=>page.evaluate(()=>{
  const {projectCell}=window.chromatron;
  const style=getComputedStyle(document.querySelector('#app'));
  const top=parseFloat(style.getPropertyValue('--phone-map-top'));
  const bottom=innerHeight-parseFloat(style.getPropertyValue('--phone-map-bottom'));
  return {center:projectCell(7,12),top:projectCell(7,11.5).y-top,bottom:bottom-projectCell(7,12.5).y,clipBottom:bottom};
 });
 const margin=async()=>{const {top,bottom}=await cell();return Math.min(top,bottom)};
 await expect.poll(margin).toBeGreaterThan(0);
 const {center,clipBottom:unselectedBottom}=await cell();
 await page.touchscreen.tap(center.x,center.y);
 await expect(page.locator('#relocate')).toBeVisible();
 await expect.poll(async()=>(await cell()).clipBottom).toBeLessThan(unselectedBottom);
 await expect.poll(margin).toBeGreaterThanOrEqual(-1);
 const note=page.locator('#phone-optic-note');
 await expect(note).toHaveAttribute('aria-expanded','false');
 await expect(page.locator('#optic-info')).toBeHidden();
 const toolbarBottom=(await cell()).clipBottom;
 await note.tap();
 await expect(page.locator('#optic-info')).toBeVisible();
 await expect.poll(async()=>(await cell()).clipBottom).toBeLessThan(toolbarBottom);
 await expect.poll(margin).toBeGreaterThanOrEqual(-1);
 await page.screenshot({path:'test-results/phone-map-edge-selection.png'});
 await page.locator('#phone-overview').tap({position:{x:32,y:3}});
 await expect.poll(margin).toBeLessThan(-24);
 await expect(note).toHaveAccessibleName(/lustro/i);
});

test('a near tap selects a single optic in phone 3D without guessing between neighbours',async({page})=>{
 await page.setViewportSize({width:360,height:740});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-start-campaign','demo');
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
 });
 await page.goto('/?play=1');
 await page.evaluate(()=>window.chromatron.loadLevels([{title:'Tap targets',pieces:[
  ['laser',2,3,2,1],['target',10,12,0,2],['mirror',7,7,0,0],['splitter',8,7,0,0]
 ]}]));
 const orbit=page.locator('#phone-camera-orbit');
 await orbit.tap();
 await expect(orbit).toHaveAttribute('aria-pressed','true');
 const findPoints=()=>page.evaluate(()=>{
  const game=window.chromatron;
  const mirror=game.getState().pieces.find(piece=>piece.type==='mirror');
  const center=game.projectCell(mirror.x,mirror.y,.55);
  const sample=(x,y)=>game.inspectPointer(x,y).hit?.pieceId;
  let near,ambiguous;
  for(let y=Math.round(center.y)-20;y<=center.y+20;y++){
   for(let x=Math.round(center.x)-22;x<=center.x+22;x++){
    const exact=game.inspectPointer(x,y);
    if(!exact.cell||exact.intent!=='clear')continue;
    for(const radius of [4,8]){
     const neighbours=new Set();
     for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      const hit=sample(x+radius*Math.cos(angle),y+radius*Math.sin(angle));
      if(hit)neighbours.add(hit);
     }
     if(!neighbours.size)continue;
     if(neighbours.has(mirror.id)){
      if(neighbours.size>1)ambiguous??={x,y};
      else near??={x,y};
     }
     break;
    }
    if(near&&ambiguous)return {near,ambiguous,id:mirror.id};
   }
  }
  return null;
 });
 await expect.poll(findPoints).toBeTruthy();
 const {near,ambiguous,id}=await findPoints();
 const state=()=>page.evaluate(()=>window.chromatron.getState());
 await page.touchscreen.tap(ambiguous.x,ambiguous.y);
 expect((await state()).selectedId).toBeNull();
 await page.touchscreen.tap(near.x,near.y);
 expect((await state()).selectedId).toBe(id);
 await expect(page.locator('#relocate')).toBeVisible();
 await page.screenshot({path:'test-results/phone-3d-assisted-pick.png'});
 await page.evaluate(()=>{
  document.querySelector('#relocate').addEventListener('click',()=>{
   window.relocationTapPoint=window.chromatron.projectCell(6,9);
  },{once:true});
 });
 await page.locator('#relocate').tap();
 const destination=await page.evaluate(()=>window.relocationTapPoint);
 const painted=await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
  resolve(window.chromatron.projectCell(6,9));
 }))));
 expect(Math.hypot(painted.x-destination.x,painted.y-destination.y)).toBeLessThan(.5);
 await page.touchscreen.tap(destination.x,destination.y);
 const {pieces}=await state();
 expect(pieces.find(piece=>piece.id===id)).toMatchObject({x:6,y:9});
 expect(pieces.find(piece=>piece.type==='splitter')).toMatchObject({x:8,y:7});
});

for(const [width,height] of [[320,568],[390,844]]){
 test(`the phone 3D view fits around controls and a touch slide places the optic at ${width} × ${height}`,async({page})=>{
  await page.setViewportSize({width,height});
  await page.addInitScript(()=>{
   localStorage.setItem('chromatron-start-campaign','demo');
   localStorage.setItem('chromatron-graphics-quality','performance');
   localStorage.setItem('chromatron-coach-dismissed','yes');
  });
  await page.goto('/');
  await page.locator('#menu-play').tap();
  const map=page.locator('#phone-camera-map'),orbit=page.locator('#phone-camera-orbit');
  const mirror=page.locator('#inventory [data-slot=mirror]');
  await expect(map).toHaveAttribute('aria-pressed','true');
  await expect(orbit).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('#camera-preset')).toBeHidden();
  for(const button of [map,orbit,page.locator('#phone-magnify')]){
   await expect(button).toBeInViewport({ratio:1});
   const box=await button.boundingBox();
   expect(box.width).toBeGreaterThanOrEqual(44);
   expect(box.height).toBeGreaterThanOrEqual(44);
  }
  await orbit.tap();
  await expect(orbit).toHaveAttribute('aria-pressed','true');
  await expect(map).toHaveAttribute('aria-pressed','false');
  const project=(x,y)=>page.evaluate(([x,y])=>window.chromatron.projectCell(x,y),[x,y]);
  const framing=()=>page.evaluate(()=>{
   const bounds=selector=>document.querySelector(selector).getBoundingClientRect();
   const workbench=bounds('.optic-workbench');
   const top=Math.max(bounds('.header').bottom,bounds('.mission').bottom);
   const bottom=Math.min(bounds('.game-dock').top,workbench.height?workbench.top:innerHeight);
   const corners=[[-.5,-.5],[14.5,-.5],[14.5,14.5],[-.5,14.5]];
   const points=corners.map(([x,y])=>window.chromatron.projectCell(x,y));
   const covered=points.some(p=>p.x<8||p.x>innerWidth-8||p.y<top||p.y>bottom);
   const span=Math.max(...points.map(p=>p.x))-Math.min(...points.map(p=>p.x));
   const center=window.chromatron.projectCell(7,7);
   return {covered,span,offset:Math.abs(center.y-(top+bottom)/2)};
  });
  await expect.poll(async()=>(await framing()).offset).toBeLessThan(3);
  expect((await framing()).span).toBeGreaterThan(width*.86);
  await mirror.tap();
  await expect.poll(async()=>(await framing()).covered).toBe(false);
  await expect.poll(async()=>(await framing()).offset).toBeLessThan(3);
  const start=await project(5,8),destination=await project(7,7);
  const before=await project(14,0);
  const touch=await page.context().newCDPSession(page);
  const send=(type,point)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{id:1,...point}]:[]});
  await send('touchStart',start);
  await send('touchMove',destination);
  expect(await project(14,0)).toEqual(before);
  await send('touchEnd');
  const placed=()=>page.evaluate(()=>window.chromatron.getState().pieces.find(p=>p.type==='mirror'));
  await expect.poll(placed).toMatchObject({x:7,y:7,inTray:false});
  await expect.poll(async()=>(await framing()).covered).toBe(false);
  await page.locator('#cancel-selection').tap();
  const empty=await project(10,8);
  const corner=await project(0,0);
  await send('touchStart',empty);
  await send('touchMove',{x:empty.x+55,y:empty.y-20});
  await send('touchEnd');
  await expect.poll(()=>project(0,0)).not.toEqual(corner);
  expect((await framing()).covered).toBe(false);
  await map.tap();
  await expect(map).toHaveAttribute('aria-pressed','true');
  await expect(orbit).toHaveAttribute('aria-pressed','false');
  expect(await placed()).toMatchObject({x:7,y:7,inTray:false});
 });

 test(`phone map at ${width} × ${height}: zoom, pan, place and solve by touch`,async({page})=>{
  await page.setViewportSize({width,height});
  await page.addInitScript(()=>{
   localStorage.setItem('chromatron-start-campaign','demo');
   localStorage.setItem('chromatron-graphics-quality','performance');
   localStorage.setItem('chromatron-coach-dismissed','yes');
  });
  await page.goto('/?play=1');
  const brand=page.locator('#main-menu-toggle');
  await expect(brand).toBeInViewport({ratio:1});
  if(width<=375){
   await expect(brand).toHaveAccessibleName(/menu gry/i);
   const box=await brand.boundingBox();
   expect(box.width).toBe(44);
   expect(box.height).toBeGreaterThanOrEqual(44);
   await expect(brand.locator('img')).toBeInViewport({ratio:1});
   expect(await brand.evaluate(el=>getComputedStyle(el,'::after').display)).toBe('none');
  }else expect((await brand.boundingBox()).width).toBeGreaterThan(95);
  const map=page.locator('#phone-camera-map'),zoom=page.locator('#phone-magnify');
  await expect(map).toHaveAttribute('aria-pressed','true');
  const project=(x,y)=>page.evaluate(([x,y])=>window.chromatron.projectCell(x,y),[x,y]);
  const tileWidth=async()=>(await project(8,7)).x-(await project(7,7)).x;
  const initial=await tileWidth();
  await zoom.tap();
  await expect.poll(tileWidth).toBeGreaterThan(45);
  await map.tap();
  await expect(zoom).toHaveAttribute('aria-pressed','true');
  await expect.poll(tileWidth).toBeGreaterThan(45);
  const before=await project(7,7);
  const touch=await page.context().newCDPSession(page);
  const send=(type,touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints});
  const empty=await project(6,6);
  await send('touchStart',[{id:1,...empty}]);
  await send('touchMove',[{id:1,x:empty.x+60,y:empty.y+42}]);
  await send('touchEnd',[]);
  const after=await project(7,7);
  expect(after.x-before.x).toBeCloseTo(60,0);
  expect(after.y-before.y).toBeCloseTo(42,0);
  const overview=page.locator('#phone-overview');
  await expect(overview).toBeVisible();
  const edgeGaps=()=>page.evaluate(()=>{
   const {projectCell}=window.chromatron;
   const style=getComputedStyle(document.querySelector('#app'));
   const top=parseFloat(style.getPropertyValue('--phone-map-top'));
   const bottom=innerHeight-parseFloat(style.getPropertyValue('--phone-map-bottom'));
   const first=projectCell(-.5,-.5),last=projectCell(14.5,14.5);
   return {left:first.x,right:innerWidth-last.x,top:first.y-top,bottom:bottom-last.y};
  });
  for(const {position,edges} of [{position:{x:3,y:3},edges:['left','top']},{position:{x:61,y:61},edges:['right','bottom']}]){
   await overview.tap({position});
   await expect.poll(async()=>{
    const gaps=await edgeGaps();
    return Math.max(...edges.map(edge=>Math.abs(gaps[edge])));
   },`${width} × ${height}, edges ${edges.join(' and ')}`).toBeLessThan(1.1);
  }
  expect(await page.evaluate(()=>document.elementFromPoint(innerWidth/2,55)?.closest('#scene')===null)).toBe(true);
  await zoom.tap();
  await expect(overview).toBeHidden();
  await expect.poll(tileWidth).toBeCloseTo(initial,0);
  await page.locator('#inventory [data-slot=mirror]').tap();
  await zoom.tap();
  await expect.poll(tileWidth).toBeGreaterThan(45);
  const destination=await project(7,7);
  await page.touchscreen.tap(destination.x,destination.y);
  await expect(page.locator('#inventory [data-slot=mirror]')).toHaveCount(0);
  expect(await page.evaluate(()=>window.chromatron.getState().pieces.find(p=>p.type==='mirror')))
   .toMatchObject({x:7,y:7,inTray:false});
  for(const id of ['turn-left','turn-right','relocate','return-tray','cancel-selection'])
   await expect(page.locator('#'+id)).toBeInViewport({ratio:1});
  const actions=await page.locator('.transform-controls button:visible').evaluateAll(buttons=>
   buttons.map(b=>{const {y,width,height}=b.getBoundingClientRect();return {y,width,height}}));
  expect(new Set(actions.map(b=>Math.round(b.y))).size).toBe(1);
  expect(actions.every(b=>b.width>=44&&b.height>=44)).toBe(true);
  const note=page.locator('#phone-optic-note');
  await expect(note).toHaveAccessibleName(/lustro/i);
  await expect(page.locator('#optic-info')).toBeHidden();
  await note.tap();
  await expect(page.locator('#optic-info')).toBeVisible();
  await expect(note).toHaveAttribute('aria-expanded','true');
  await note.tap();
  await expect(page.locator('#optic-info')).toBeHidden();
  await expect.poll(tileWidth).toBeGreaterThan(45);
  const boardHeight=()=>page.evaluate(()=>{
   const style=getComputedStyle(document.querySelector('#app'));
   return innerHeight-parseFloat(style.getPropertyValue('--phone-map-top'))-parseFloat(style.getPropertyValue('--phone-map-bottom'));
  });
  await expect.poll(boardHeight).toBeGreaterThanOrEqual(height*.42);
  await page.screenshot({path:`test-results/phone-selected-mirror-${width}x${height}.png`});
  await page.locator('#turn-right').tap();
  await expect(page.locator('#win')).toBeVisible();
 });
}
