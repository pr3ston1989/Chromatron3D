import {test,expect} from '@playwright/test';
import {PARADOX_LEVELS} from '../src/paradox.js';
import {paradoxDetours} from '../scripts/paradox-detours.mjs';
import {movable} from '../src/optics.js';
import {createPuzzlePieces} from '../src/puzzle-solver.js';
import {draftKey,encodePuzzleDraft} from '../src/puzzle-drafts.js';

test('Paradox atlas, bilingual control, placement and saved switch rotation',async({page})=>{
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
 await page.locator('#campaign-paradox').click();
 const cards=page.locator('#level-grid button');
 await expect(cards).toHaveCount(50);
 const backgrounds=await cards.evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).backgroundImage));
 backgrounds.forEach((art,i)=>expect(art).toContain('paradox-'+(i+1)+'.webp'));
 await expect(cards.nth(1)).toBeDisabled();
 for(const lang of ['en','pl']){
  await page.evaluate(lang=>window.chromatron.setLanguage(lang),lang);
  await expect(cards.locator('strong')).toHaveText(PARADOX_LEVELS.map(l=>l.title[lang]));
  for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1093,614]]){
   await page.setViewportSize({width,height});
   await expect(page.locator('#campaign-paradox')).toBeInViewport({ratio:.98});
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
 await expect(page.locator('#level-title')).toHaveText(PARADOX_LEVELS[0].title.pl);
 await page.waitForFunction(()=>window.chromatron.getVisualStats().environment.visible);
 await expect.poll(()=>page.evaluate(()=>window.chromatron.getVisualStats().courtModels)).toBeGreaterThan(0);
 await expect.poll(()=>page.locator('#equipment-slots img').evaluateAll(imgs=>
  imgs.length>0&&imgs.every(img=>img.naturalWidth===160&&img.src.includes('greece-')))).toBe(true);
 expect(await page.evaluate(()=>window.chromatron.getVisualStats().environment.biome)).toBe('greece');
 await page.locator('#hint').click();
 await page.locator('#reveal-hint').click();
 await expect(page.locator('#hint-steps .hint-step p').first()).toHaveText(PARADOX_LEVELS[0].hints[0].pl);
 await page.keyboard.press('Escape');
 const button=page.locator('#inventory button[data-optic-type=spectralSwitch]');
 await expect(button).toContainText('ZWROTNICA');
 await button.click();
 const cell=await page.evaluate(()=>window.chromatron.projectCell(9,6));
 await page.mouse.click(cell.x,cell.y);
 const live=()=>page.evaluate(()=>window.chromatron.getState().pieces.find(p=>p.type==='spectralSwitch'));
 await expect.poll(live).toMatchObject({inTray:false,x:9,y:6});
 const initial=await live();
 await page.keyboard.press('KeyE');
 await expect.poll(async()=>(await live()).rot).not.toBe(initial.rot);
 const placed=await live();
 await page.locator('#levels-button').click();
 await page.locator('#campaign-master').click();
 await expect(cards.nth(1)).toBeDisabled();
 await cards.first().click();
 await page.locator('#levels-button').click();
 await page.locator('#campaign-paradox').click();
 await cards.first().click();
 await expect.poll(live).toMatchObject({rot:placed.rot,x:9,y:6,inTray:false});
 expect(errors).toEqual([]);
});

test('Paradox preserves an old unlocked detour and guides the player without resetting the switch',async({page})=>{
 test.setTimeout(120000);
 const {level,number,draft}=Array.from(paradoxDetours()).find(f=>f.number===12&&
  f.level.pieces[f.draft[0].index][0]==='spectralSwitch');
 const pieces=createPuzzlePieces(level);
 for(const pose of draft)Object.assign(pieces[pose.index],pose,{inTray:false});
 const save=encodePuzzleDraft(level,pieces,movable);
 expect(save).toBeTruthy();
 const id='133p8hq';
 await page.addInitScript(cache=>{
  for(const [key,value] of Object.entries(cache))localStorage.setItem(key,value);
 },{
  'chromatron-graphics-quality':'performance','chromatron-coach-dismissed':'yes',
  'chromatron-start-campaign':'paradox','chromatron-reborn-credit-wallet':JSON.stringify({balance:5}),
  ['chromatron-reborn-solved-'+id]:'[0]',['chromatron-reborn-access-'+id]:'49',
  [draftKey(id,number-1)]:save
 });
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.setViewportSize({width:1093,height:614});
 await page.goto('/');
 await page.locator('#menu-campaign').click();
 await page.locator('#campaign-paradox').click();
 const cards=page.locator('#level-grid button');
 await expect(cards.last()).toBeEnabled();
 await cards.nth(number-1).click();
 await page.waitForFunction(()=>!document.querySelector('#scene[data-pending]'));
 const board=()=>page.evaluate(()=>window.chromatron.getState().pieces);
 const {x,y,rot}=draft[0];
 await expect.poll(board).toContainEqual(expect.objectContaining({type:'spectralSwitch',x,y,rot,inTray:false}));
 const before=await board();
 await page.locator('#hint').click();
 await expect.poll(()=>page.evaluate(()=>window.chromatron.getPuzzleTools()),{timeout:45000})
  .toMatchObject({checkingLayout:false,alternative:true});
 for(let step=0;step<3;step++)await page.locator('#reveal-hint').click();
 await expect(page.locator('.hint-step').last()).toContainText('TWÓJ WARIANT');
 await page.locator('#hint-show-move').click();
 await expect(page.locator('#hint-guide-copy')).toBeInViewport({ratio:.95});
 await page.evaluate(()=>window.chromatron.setLanguage('en'));
 await expect(page.locator('#hint-guide-title')).toHaveText('YOUR ROUTE');
 expect(await board()).toEqual(before);
});
