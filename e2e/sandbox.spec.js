import {test,expect} from '@playwright/test';

test('sandbox saves, exchanges and retraces a playable optical layout without campaign effects',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug&&document.querySelector('#startup-screen').hidden);
 await page.evaluate(()=>{window.__debug.freezeAnimations(true,{onDemand:true});window.__debug.switchCampaign('paradox',0)});
 const key=k=>page.keyboard.press(k),get=id=>page.locator('#'+id);
 const snapshot=()=>page.evaluate(()=>[window.chromatron.getState().pieces,window.chromatron.getPuzzleTools().credits]);
 const initial=await snapshot();
 await get('help').click();await get('bench-open').click();
 const canvas=get('bench-canvas'),select=get('bench-type');
 await expect(select).toBeFocused();
 await key('Shift+Tab');
 await expect(canvas).toBeFocused();
 await key('ArrowRight');await key('Enter');
 await expect(get('bench-undo')).toBeEnabled();
 await key('Control+z');
 await expect(get('bench-clear')).toBeDisabled();
 await key('Tab');
 await expect(select).toBeFocused();
 for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1093,614]]){
  await page.setViewportSize({width,height});
  expect(await page.locator('#bench-overlay .lab-window').evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1),String(width)).toBe(true);
 }
 const place=async(x,y)=>{
  const r=await canvas.boundingBox();
  await page.mouse.click(r.x+(x+1.5)*r.width/17,r.y+(y+1.5)*r.height/17);
 };
 await place(2,7);
 await select.selectOption('target');
 await place(12,7);
 await expect(get('bench-result')).toHaveText('Świeci 0 z 1');
 await select.selectOption('filter');
 await place(6,7);
 await expect(get('bench-result')).toHaveText('✓ Świeci 1 z 1');
 await key('Control+z');
 await expect(get('bench-result')).toHaveText('Świeci 0 z 1');
 await key('Control+y');
 const download=page.waitForEvent('download');
 await get('bench-save').click();
 const path=await (await download).path();
 await get('bench-clear').click();
 await expect(get('bench-result')).toHaveText('Świeci 0 z 0');
 await get('bench-import').setInputFiles(path);
 await expect(get('bench-result')).toHaveText('✓ Świeci 1 z 1');
 await key('Escape');await get('bench-open').click();
 await expect(get('bench-result')).toHaveText('✓ Świeci 1 z 1');
 await key('Escape');await key('Escape');
 expect(await snapshot()).toEqual(initial);
 expect(errors).toEqual([]);
});
