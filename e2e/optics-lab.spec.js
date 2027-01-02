import {test,expect} from '@playwright/test';
import {labTypes} from '../src/optical-lab.js';

test('optics lab uses real models, colours and steering independently from play',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug&&document.querySelector('#startup-screen').hidden);
 await page.evaluate(()=>{window.__debug.freezeAnimations(true,{onDemand:true});window.__debug.switchCampaign('paradox',0)});
 const key=k=>page.keyboard.press(k),get=id=>page.locator('#'+id);
 const snapshot=()=>page.evaluate(()=>[window.chromatron.getState().pieces,window.chromatron.getPuzzleTools().credits]);
 const initial=await snapshot();
 await get('help').click();
 await get('lab-open').click();
 const type=get('lab-instrument'),view=get('lab-model');
 await type.selectOption('spectralSwitch');
 await expect(view).toHaveAttribute('data-ready','true');
 await expect(get('lab-output')).toContainText('GB');
 await page.locator('#lab-second button[value="4"]').click();
 await expect(get('lab-output')).toContainText('RG');
 const capture=()=>view.evaluate(canvas=>canvas.toDataURL());
 const original=await capture();
 await view.focus();
 await key('ArrowRight');
 expect(await capture()).not.toBe(original);
 await key('q');
 await expect(get('lab-output')).toContainText('Brak');
 await key('e');
 await expect(get('lab-output')).toContainText('RG');
 for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1093,614]]){
  await page.setViewportSize({width,height});
  expect(await page.locator('#lab-overlay .lab-window').evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1),String(width)).toBe(true);
 }
 for(const id of labTypes){
  await type.selectOption(id);
  await expect(view,id).toHaveAttribute('data-ready','true',{timeout:15000});
  expect(await view.evaluate(canvas=>canvas.getContext('2d').getImageData(0,0,408,408).data.some(x=>x>48)),id).toBe(true);
 }
 await get('lab-start').click();
 const complete=async steps=>{
  await expect(get('lab-next')).toBeDisabled();
  for(const action of steps){
   if(typeof action==='string')await key(action);
   else await page.locator('#lab-'+action[0]+' button[value="'+action[1]+'"]').click();
  }
  await expect(get('lab-next')).toBeEnabled();
  await get('lab-next').click();
 };
 await complete(['q','q']);
 await complete([['second',4]]);
 await complete(['q','q']);
 await complete([['color',2]]);
 await complete([['second',2]]);
 await complete([['second',3]]);
 await complete(['q']);
 await expect(get('lab-exercise')).toBeHidden();
 await key('Escape');
 await expect(get('lab-open')).toBeFocused();
 await key('Escape');
 expect(await snapshot()).toEqual(initial);
 expect(errors).toEqual([]);
});
