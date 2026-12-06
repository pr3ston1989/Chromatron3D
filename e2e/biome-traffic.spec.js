import {expect,test} from '@playwright/test';
import {PNG} from 'pngjs';
import {luminance} from './frame.js';

for(const [level,actor] of [[3,'cavern-moth'],[4,'polar-mapper'],[6,'pelagic-fish'],[7,'meridian-aerostat']])
test(`${actor} renders during its pass and parks with reduced motion`,async({page},info)=>{
 const shaderErrors=[];
 page.on('console',message=>{
  if(message.type()==='error'&&/WebGLProgram|WebGLShader/.test(message.text()))shaderErrors.push(message.text());
 });
 await page.setViewportSize({width:1366,height:768});
 await page.addInitScript(()=>localStorage.setItem('chromatron-graphics-quality','balanced'));
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>Boolean(window.__debug));
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.evaluate(level=>{
  window.__debug.freezeAnimations(true,{onDemand:true});
  window.__debug.switchCampaign('demo');
  window.__debug.loadLevel(level);
 },level);
 await expect.poll(()=>page.evaluate(()=>window.__debug.getLevelState().pilotStatus)).toBe('ready');
 await page.evaluate(()=>{
  window.__debug.renderStill(); // complete the level transition before posing the flight
  window.__debug.renderPreviewAt(2.5);
 });
 const visible=()=>page.evaluate(()=>window.__debug.getAmbientMotion().visibleTraffic);
 expect(await visible()).toBe('ambient-'+actor);
 expect(await page.evaluate(()=>window.__debug.getSceneryOcclusion())).toEqual([]);
 const center=await page.evaluate(()=>window.chromatron.projectCell(7,7));
 const frame=PNG.sync.read(await page.screenshot({path:info.outputPath(actor+'.png')}));
 expect(luminance(frame,center.x,center.y),'lit playing surface').toBeGreaterThan(30);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(()=>window.__debug.renderPreviewAt(2.5));
 expect(await visible()).toBeNull();
 expect(shaderErrors).toEqual([]);
});
