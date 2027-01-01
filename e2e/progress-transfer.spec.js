import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

test('transfer progress previews files, merges once and preserves PC settings',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?play=1');
 const ready=()=>page.waitForFunction(()=>window.chromatron&&document.querySelector('#startup-screen').hidden);
 await ready();
 const open=async()=>{
  await page.keyboard.press('p');
  await page.locator('#transfer-open').click();
  await expect(page.locator('#transfer-export')).toBeFocused();
 };
 const file=page.locator('#transfer-input'),apply=page.locator('#transfer-apply');
 const pick=buffer=>file.setInputFiles({name:'Chromatron.json',mimeType:'application/json',buffer});
 const metric=(key,n)=>page.locator('[data-metric="'+key+'"] td').nth(n);
 await page.evaluate(()=>document.activeElement?.blur());
 await page.keyboard.press('Shift+p');
 await open();
 await expect(metric('pinned',0)).toHaveText('1');
 const downloading=page.waitForEvent('download');
 await page.locator('#transfer-export').click();
 const saved=await readFile(await (await downloading).path());
 expect(JSON.parse(saved).format).toBe('chromatron-progress-v1');
 await pick(Buffer.from('not a save'));
 await expect(page.locator('#transfer-report')).toContainText('Nieprawidłowy');
 await expect(apply).toBeDisabled();
 await page.keyboard.press('Escape');
 await expect(page.locator('#transfer-open')).toBeFocused();
 await page.keyboard.press('Escape');
 await page.keyboard.press('Shift+p');
 await page.evaluate(()=>window.chromatron.setLanguage('en'));
 await open();
 await pick(saved);
 await expect(apply).toBeEnabled();
 await expect(metric('pinned',0)).toHaveText('0');
 await expect(metric('pinned',1)).toHaveText('1');
 await expect(metric('pinned',2)).toHaveText('1');
 for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1093,614]]){
  await page.setViewportSize({width,height});
  expect(await page.locator('.progress-panel').evaluate(panel=>{
   const r=panel.getBoundingClientRect();
   return r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&
    panel.scrollHeight<=panel.clientHeight+1&&panel.scrollWidth<=panel.clientWidth+1;
  }),width+'x'+height).toBe(true);
 }
 const pins=()=>page.evaluate(()=>Object.keys(localStorage).filter(s=>s.startsWith('chromatron-reborn-pin-v1-')).length);
 expect(await pins()).toBe(0);
 await Promise.all([page.waitForEvent('load'),apply.click()]);
 await ready();
 expect(await pins()).toBe(1);
 await open();
 await expect(page.locator('#transfer-title')).toHaveText('Transfer progress');
 await pick(saved);
 await expect(page.locator('#transfer-report')).toContainText('already on this PC');
 await expect(apply).toBeDisabled();
 expect(errors).toEqual([]);
});
