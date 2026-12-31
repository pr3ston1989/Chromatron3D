import {test,expect} from '@playwright/test';

test('Windows graphics controls keep keyboard help and include auto-detect in navigation',async({page})=>{
 // Mount only the desktop panel. No Electron privileges or WebGL context needed.
 await page.route('**/video-test',route=>route.fulfill({contentType:'text/html',body:
  '<section id="settings-content"><select id="menu-quality"><option value="ultra">Ultra</option></select></section>'}));
 await page.goto('/video-test');
 await page.evaluate(async()=>{
  const {mountVideoSettings}=await import('/src/video-settings.js');
  const {displayOptions,videoProfile}=await import('/src/display-options.js');
  const options=displayOptions(),profile=videoProfile('ultra','balanced',options);
  const ui=mountVideoSettings(id=>document.getElementById(id),{
   read:()=>({options,profile,level:'ultra',size:{width:1920,height:1080},fps:null}),
   change:()=>{throw Error('Navigation must not change graphics')}
  });
  ui.sync(true,false);
 });
 await page.locator('#tab-video').click();
 const first=page.locator('#video-mode'),auto=page.locator('#video-auto'),note=page.locator('#video-tip');
 for(const [width,height] of [[1093,614],[1280,720],[1366,768]]){
  await page.setViewportSize({width,height});
  await first.focus();
  await page.keyboard.press('ArrowUp');
  await expect(auto).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(first).toBeFocused();
  await page.keyboard.press('End');
  await expect(auto).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#video-post')).toBeFocused();
  await auto.hover();
  await expect(note).toContainText('Włącz Auto');
  await page.locator('#tab-video').hover();
  await expect(note).toContainText('Korekcja barw');
  await page.keyboard.press('Home');
  await expect(first).toBeFocused();
 }
});
