import {test,expect} from '@playwright/test';

test('desktop motion setting persists and a system override preserves the player choice',async({page})=>{
 await page.setViewportSize({width:1093,height:614});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('/');
 const settings=page.locator('#menu-settings'),still=page.locator('#menu-still');
 await settings.click();
 await expect(still).toHaveAccessibleName('Ogranicz animacje 3D');
 await page.locator('#menu-quality').focus();
 await page.keyboard.press('Tab');
 await expect(still).toBeFocused();
 await page.keyboard.press('Space');
 await expect(still).toBeChecked();
 await page.reload();
 await settings.click();
 await expect(still).toBeChecked();
 await page.locator('#menu-language').selectOption('en');
 await expect(still).toHaveAccessibleName('Reduce 3D motion');
 await still.uncheck();
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(still).toBeChecked();
 await expect(still).toBeDisabled();
 await expect(still).toHaveAccessibleDescription('Enabled in system preferences.');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await expect(still).not.toBeChecked();
 await expect(still).toBeEnabled();
});

test('stationary optics skip GPU frames but respond to the mouse, rotation, zoom and keyboard',async({page})=>{
 await page.setViewportSize({width:1280,height:720});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug);
 await page.evaluate(()=>{
  const quality=document.querySelector('#graphics-quality');
  quality.value='performance';quality.dispatchEvent(new Event('change'));
  window.__debug.switchCampaign('demo');
  window.__debug.loadLevel(1);
 });
 await page.waitForFunction(()=>window.__debug.getLevelState().pilotStatus==='ready'&&
  !document.querySelector('#scene[data-pending]'));
 await page.waitForLoadState('networkidle');
 const frames=()=>page.evaluate(()=>window.__debug.getStats().frames);
 const settle=()=>page.evaluate(async()=>{
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  for(let i=0;i<5;i++)await frame();
 });
 const idle=async()=>{
  await settle();
  const start=await frames();
  await settle();
  expect(await frames()).toBe(start);
 };
 const redraw=async action=>{
  const start=await frames();
  await action();
  await expect.poll(frames).toBeGreaterThan(start);
 };
 await idle();
 await redraw(()=>page.locator('#inventory button[data-optic-type=mirror]').first().click());
 const point=await page.evaluate(()=>window.chromatron.projectCell(7,7));
 await redraw(()=>page.mouse.move(point.x,point.y));
 await idle();
 const counter=await frames();
 await page.mouse.move(point.x+1,point.y+1);
 await settle();
 expect(await frames()).toBe(counter);
 await redraw(()=>page.keyboard.press('e'));
 await redraw(()=>page.keyboard.press('Equal'));
 await redraw(()=>page.keyboard.press('Home'));
 await redraw(()=>page.keyboard.press('g'));
 await redraw(()=>page.keyboard.press('ArrowRight'));
 await idle();
 await page.emulateMedia({reducedMotion:'no-preference'});
 const last=await frames();
 await expect.poll(frames).toBeGreaterThan(last+2);
});
