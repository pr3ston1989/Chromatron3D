import {test,expect} from '@playwright/test';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {readLocalCampaigns} from '../scripts/local-campaigns.mjs';

const files=['chromatron','chromatron2','chromatron3','chromatron4'].map(name=>resolve('original',name+'.exe'));
test('fresh local game opens the first of four retail campaigns and restores the chosen game',async({page})=>{
 test.skip(!files.every(f=>existsSync(f)),'Requires the four user-owned Windows files');
 test.setTimeout(180000);
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-graphics-quality','performance');
  if(!localStorage.getItem('chromatron-reborn-credit-wallet'))
   localStorage.setItem('chromatron-reborn-credit-wallet',JSON.stringify({balance:8}));
  Object.defineProperty(window,'devicePixelRatio',{get:()=>.5});
 });
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:1093,height:614});
 await page.goto('/?play=1');
 await page.locator('#hint').click();
 await page.locator('#reveal-hint').click();
 await expect(page.locator('#hint-steps .hint-step p')).toContainText('Jedno lustro na przecięciu wystarczy.');
 await page.locator('#reveal-hint').click();
 const clue=page.locator('#hint-steps .hint-step p').last();
 await expect(clue).toContainText('Przedłuż w myślach kolumnę rezonatora');
 await expect(clue).not.toContainText(/\(\d+, \d+\)|\d+°/);
 await page.locator('#reveal-hint').click();
 await expect(clue).toContainText(/\(\d+, \d+\).*\d+°/);
 await expect(clue).toContainText('Czerwień ma wyjść z lustra');
 await page.locator('#close-hint').click();
 await page.locator('#levels-button').click();
 await expect(page.locator('#level-title')).toContainText('CHROMATRON 1');
 await expect(page.locator('#level-pack-label')).toHaveText('ORYGINAŁ');
 await expect(page.locator('[data-campaign=expert]')).toHaveCount(0);
 const tab=key=>page.locator('[data-campaign="'+key+'"]');
 await tab('classic1').focus();
 await page.keyboard.press('ArrowRight');
 await expect(tab('classic2')).toBeFocused();
 await expect(page.locator('#atlas-content')).toHaveAttribute('aria-labelledby','campaign-classic2');
 await page.keyboard.press('Home');
 await expect(tab('demo')).toBeFocused();
 await expect(page.locator('#level-grid .level-atlas-card')).toHaveCount(8);
 await page.keyboard.press('End');
 await expect(tab('archive')).toBeFocused();
 await expect(page.locator('#level-grid .level-atlas-card')).toHaveCount(12);
 await expect(page.locator('#level-grid .level-atlas-card-title').first()).toHaveText('Powrót błękitu');
 expect(await page.evaluate(()=>window.chromatron.getCampaign())).toBe('classic1');
 for(const i of [1,2,3,4]){
  await tab('classic'+i).click();
  await expect(tab('classic'+i)).toHaveAttribute('aria-selected','true');
  await expect(page.locator('#level-title')).toContainText('CHROMATRON 1');
  await expect(page.locator('#level-grid .level-atlas-card')).toHaveCount(50);
  await expect(page.locator('.atlas-sector')).toHaveCount(2);
  await expect(page.locator('.atlas-sector').first().locator('.level-atlas-card')).toHaveCount(25);
 }
 await page.locator('#levels-close').click();
 expect(await page.evaluate(()=>window.chromatron.getCampaign())).toBe('classic1');
 await page.locator('#levels-button').click();
 await expect(tab('classic1')).toHaveAttribute('aria-selected','true');
 await tab('classic4').click();
 await page.locator('#level-grid [data-level-index="0"]').click();
 await expect(page.locator('#level-title')).toContainText('CHROMATRON 4');
 expect(await page.evaluate(()=>window.chromatron.getPuzzleTools().verifiedSolution)).toBe(true);
 await page.reload();
 await expect(page.locator('#level-title')).toContainText('CHROMATRON 4');
 await page.locator('#levels-button').click();
 await tab('demo').click();
 await expect(tab('classic4')).toBeVisible();
 await expect(page.locator('#level-grid .level-atlas-card')).toHaveCount(8);
 await page.locator('#level-grid [data-level-index="0"]').click();
 await expect(page.locator('#level-pack-label')).toHaveText('PROTOTYP');
 expect(errors).toEqual([]);
});

test('Archive checkpoints are separate from drafts, undoable and local to each long puzzle',async({page})=>{
 test.skip(!existsSync(files[0]),'Requires a locally owned copy of part I');
 test.setTimeout(180000);
 const {archive}=readLocalCampaigns(resolve('original'))[0];
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug);
 await page.evaluate(()=>window.__debug.freezeAnimations(true,{onDemand:true}));
 await page.locator('#levels-button').click();
 await page.locator('#campaign-archive').click();
 await page.locator('#level-grid button').first().click();
 const open=()=>page.locator('#hint').click();
 const close=()=>page.locator('#close-hint').click();
 const save=page.locator('#archive-save'),restore=page.locator('#archive-restore');
 await open();
 await expect(save).toBeHidden();
 await page.locator('#reveal-hint').click();
 await expect(page.locator('#hint-steps')).toContainText('Co łączy cyjan i magentę?');
 await close();
 const placed=()=>page.evaluate(()=>window.chromatron.getState().pieces.filter(p=>!p.inTray).length);
 const balance=()=>page.evaluate(()=>window.chromatron.getPuzzleTools().credits);
 const initial=await balance();
 for(const [width,height,n] of [[1366,768,7],[1280,720,8],[1093,614,7]]){
  await page.setViewportSize({width,height});
  await page.evaluate(n=>window.__debug.loadLevel(n),n);
  const counts=page.locator('#archive-channels');
  await expect(counts).toBeInViewport();
  await expect(counts).toContainText(n===7?'B 0/19':'B 0/11');
  const move=async k=>expect(await page.evaluate(m=>window.__debug.applyMove(m),archive[n-1].solution[k])).toBe(true);
  const start=await placed();
  if(width!==1093){
   await move(0);
   await open();
   await expect(restore).toBeDisabled();
   await save.click();
   await expect(save).toBeDisabled();
   await close();
   await move(1);
  }
  await open();
  await expect(restore).toBeInViewport();
  await save.click();
  await expect(page.locator('#archive-saved')).toHaveText('Nadpisać wariant A?');
  await close();
  await page.keyboard.press('k');
  await expect(page.locator('[data-slot="A"] .layout-load')).toBeEnabled();
  await page.keyboard.press('Escape');
  await open();
  await expect(save).toHaveText('Zapisz w A');
  await restore.click();
  expect(await placed()).toBe(start+(width===1093?-1:1));
  await page.locator('#undo').click();
  expect(await placed()).toBe(start+(width===1093?0:2));
  expect(await balance()).toBe(initial);
 }
});
