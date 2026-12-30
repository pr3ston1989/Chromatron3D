import {test,expect} from '@playwright/test';
import {crossFeed} from '../scripts/coupling-detours.mjs';
import {createPuzzlePieces} from '../src/puzzle-solver.js';
import {draftKey,encodePuzzleDraft} from '../src/puzzle-drafts.js';
import {movable} from '../src/optics.js';
import {COUPLED_LEVELS} from '../src/coupling.js';

test('Coupling atlas, mirrored turns, mounts and saved dials',async({page})=>{
 test.setTimeout(180000);
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('console',m=>{if(/WebGLProgram|WebGLShader/.test(m.text()))errors.push(m.text())});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-graphics-quality','performance');
  localStorage.setItem('chromatron-coach-dismissed','yes');
 });
 await page.goto('/');
 await page.locator('#menu-campaign').click();
 await page.locator('#campaign-coupling').click();
 const cards=page.locator('#level-grid button');
 await expect(cards).toHaveCount(50);
 const backgrounds=await cards.evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).backgroundImage));
 backgrounds.forEach((art,i)=>expect(art).toContain('coupling-'+(i+1)+'.webp'));
 await expect(cards.nth(1)).toBeDisabled();
 for(const lang of ['en','pl']){
  await page.evaluate(lang=>window.chromatron.setLanguage(lang),lang);
  await expect(cards.locator('strong')).toHaveText(COUPLED_LEVELS.map(l=>l.title[lang]));
  for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1093,614]]){
   await page.setViewportSize({width,height});
   await expect(page.locator('#campaign-coupling')).toBeInViewport({ratio:.98});
   await page.evaluate(()=>document.fonts.ready);
   const clipped=await cards.evaluateAll(nodes=>nodes.filter(n=>{
    const t=n.querySelector('strong'),r=n.getBoundingClientRect(),g=n.parentElement.getBoundingClientRect();
    return r.top<Math.max(0,g.top)-1||r.bottom>Math.min(innerHeight,g.bottom)+1||
     t.scrollHeight>t.clientHeight+1||t.scrollWidth>t.clientWidth+1;
   }).map(n=>n.querySelector('strong').textContent));
   expect(clipped,lang+' '+width).toEqual([]);
  }
 }
 await cards.first().click();
 await expect(page.locator('#level-title')).toHaveText(COUPLED_LEVELS[0].title.pl);
 await page.waitForFunction(()=>window.chromatron.getVisualStats().environment.visible);
 await expect.poll(()=>page.evaluate(()=>window.chromatron.getVisualStats().courtModels)).toBeGreaterThan(0);
 await expect.poll(()=>page.locator('#equipment-slots img').evaluateAll(imgs=>
  imgs.length>0&&imgs.every(img=>img.naturalWidth===160&&img.src.includes('nordic-')))).toBe(true);
 expect(await page.evaluate(()=>window.chromatron.getVisualStats().environment.biome)).toBe('nordic');
 await page.locator('#hint').click();
 await page.locator('#reveal-hint').click();
 await expect(page.locator('#hint-steps .hint-step p').first()).toHaveText(COUPLED_LEVELS[0].hints[0].pl);
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>!document.querySelector('#scene[data-pending]'));
 const pair=COUPLED_LEVELS[0].couplings[0];
 const live=()=>page.evaluate(({a,b})=>{
  const parts=window.chromatron.getState().pieces;
  return [parts[a].rot,parts[b].rot];
 },pair);
 const before=await live();
 await expect(page.locator('#pair-markers span:visible')).toHaveCount(4);
 const after=[(before[0]+1)%8,(before[1]+7)%8];
 const point=await page.evaluate(()=>window.chromatron.projectCell(5,3,.42));
 await page.mouse.click(point.x,point.y,{button:'right'});
 await expect.poll(live).toEqual(after);
 await expect(page.locator('#pair-markers .paired')).toHaveCount(2);
 await expect(page.locator('#return-tray')).toBeDisabled();
 await expect(page.locator('#relocate')).toBeHidden();
 await page.keyboard.press('Delete');
 await expect.poll(live).toEqual(after);
 await page.locator('#undo').click();
 await expect.poll(live).toEqual(before);
 await page.locator('#redo').click();
 await expect.poll(live).toEqual(after);
 await page.locator('#levels-button').click();
 await page.locator('#campaign-master').click();
 await cards.first().click();
 await expect(page.locator('#pair-markers span:visible')).toHaveCount(0);
 await page.locator('#levels-button').click();
 await page.locator('#campaign-coupling').click();
 await cards.first().click();
 await expect.poll(live).toEqual(after);
 await expect(page.locator('#pair-markers span:visible')).toHaveCount(4);
 expect(errors).toEqual([]);
});

test('a saved crossed path and a shifted filter survive guidance and a joint turn',async({page})=>{
 test.setTimeout(150000);
 const {level,draft}=crossFeed();
 const ps=createPuzzlePieces(level);
 for(const m of draft)Object.assign(ps[m.index],m,{inTray:false});
 const save=encodePuzzleDraft(level,ps,movable);
 expect(save).toBeTruthy();
 const id='15wuyg6';
 await page.addInitScript(cache=>{
  for(const [key,value] of Object.entries(cache))localStorage.setItem(key,value);
 },{
  'chromatron-graphics-quality':'performance','chromatron-coach-dismissed':'yes',
  'chromatron-start-campaign':'coupling','chromatron-reborn-credit-wallet':JSON.stringify({balance:5}),
  ['chromatron-reborn-solved-'+id]:'[0]',['chromatron-reborn-access-'+id]:'49',
  [draftKey(id+'-r2',4)]:save
 });
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.setViewportSize({width:1093,height:614});
 await page.goto('/');
 await page.locator('#menu-campaign').click();
 await page.locator('#campaign-coupling').click();
 const cards=page.locator('#level-grid button');
 await expect(cards.last()).toBeEnabled();
 await cards.nth(4).click();
 await page.waitForFunction(()=>!document.querySelector('#scene[data-pending]'));
 const board=()=>page.evaluate(()=>window.chromatron.getState().pieces);
 const before=await board();
 expect(before).toContainEqual(expect.objectContaining({type:'filter',x:6,y:4,inTray:false}));
 await page.locator('#hint').click();
 const tools=()=>page.evaluate(()=>window.chromatron.getPuzzleTools());
 await expect.poll(tools,{timeout:45000}).toMatchObject({checkingLayout:false,alternative:true});
 for(let step=0;step<3;step++)await page.locator('#reveal-hint').click();
 await page.locator('#hint-show-move').click();
 await expect(page.locator('#hint-guide-title')).toHaveText('TWÓJ WARIANT');
 await expect(page.locator('#hint-guide-copy')).toContainText('135°');
 await expect(page.locator('#hint-outcome')).toHaveText('Po ruchu 5/12 (+1)');
 await expect(page.locator('#hint-reason')).toBeHidden();
 await expect(page.locator('#hint-guide-copy')).toBeInViewport({ratio:.95});
 await page.locator('#hint-pick').click();
 expect(await board()).toEqual(before);
 await page.keyboard.press('KeyE');
 await expect(page.locator('#hint-guide-copy')).toContainText('(4, 10)');
 await expect(page.locator('#hint-outcome')).toBeEmpty();
 await expect.poll(tools).toMatchObject({alternative:true});
 await page.evaluate(()=>window.chromatron.setLanguage('en'));
 await expect(page.locator('#hint-guide-title')).toHaveText('YOUR ROUTE');
 const after=await board();
 expect(after.filter(p=>p.coupling?.letter!=='B')).toEqual(before.filter(p=>p.coupling?.letter!=='B'));
 const guide=page.locator('#hint-guide-copy');
 const why=page.locator('#hint-why'),reason=page.locator('#hint-reason');
 await expect(why).toHaveText('Why?');
 await expect(reason).toBeHidden();
 await why.click();
 await expect(reason).toBeVisible();
 await expect(why).toHaveAttribute('aria-expanded','true');
 await expect(guide).toContainText('135°');
 await why.click();
 await page.evaluate(()=>window.chromatron.setLanguage('pl'));
 for(const [width,height] of [[1366,768],[1280,720],[1093,614]]){
  await page.setViewportSize({width,height});
  await expect(page.locator('#hint-guide')).toBeInViewport({ratio:.99});
  expect(await guide.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThanOrEqual(1);
  await expect.poll(()=>page.evaluate(()=>{
   const obstacles=[];
   for(let x=0;x<15;x++)for(let y=0;y<15;y++){
    const p=window.chromatron.projectCell(x,y);
    if(document.elementFromPoint(p.x,p.y)?.closest('#hint-guide'))obstacles.push([x,y]);
   }
   return obstacles;
  })).toEqual([]);
 }
 await page.keyboard.press('KeyJ');
 await expect(page.locator('#scene canvas')).toBeFocused();
 await expect(page.locator('#hint-pick')).toBeHidden();
 await expect(page.locator('#board-cell-status')).toContainText(/4, ?10/);
 expect(await board()).toEqual(after);
 await page.keyboard.press('Enter');
 for(let n=0;n<3;n++){
  await expect(page.locator('#hint-guide-title')).toHaveText('TWÓJ WARIANT');
  await expect(guide).toContainText((3-n)+' × w prawo');
  expect(await tools()).toMatchObject({checkingLayout:false,alternative:true});
  await page.keyboard.press('KeyE');
 }
 await expect(guide).toContainText('(8, 11)');
 await expect(reason).toBeHidden();
 const beforeLocate=await board();
 await page.locator('#hint-aim').click();
 await expect(page.locator('#board-cell-status')).toContainText(/8, ?11/);
 expect(await board()).toEqual(beforeLocate);
 expect(await tools()).toMatchObject({alternative:true,credits:0});
 await page.locator('#hint-dismiss-guide').click();
 await expect(page.locator('#hint-aim')).toBeHidden();
 await page.keyboard.press('KeyJ');
 await expect(page.locator('#scene canvas')).not.toBeFocused();
});
