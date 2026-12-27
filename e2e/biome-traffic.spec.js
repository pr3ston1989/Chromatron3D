import {expect,test} from '@playwright/test';
import {PNG} from 'pngjs';
import {luminance} from './frame.js';
import {campaignWorld} from '../src/campaign-worlds.js';
import {trafficProgress} from '../src/campaign-traffic.js';

for(const [level,actor] of [[2,'survey-glider'],[3,'cavern-moth'],[4,'polar-mapper'],[6,'pelagic-fish'],[7,'meridian-aerostat']])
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
 // A valid 3D flight path can still be completely off screen after an
 // orbit change. Check the centre line against the real camera and HUD.
 const route=campaignWorld('demo',level-1).traffic;
 const t=trafficProgress(2.5,route,false);
 const point=route.from.map((v,i)=>v+(route.to[i]-v)*t);
 const inside=await page.evaluate(([x,y,z])=>{
  const project=(x,y,z)=>window.chromatron.projectCell(7+x/1.3,7+z/1.3,y);
  const p=project(x,y,z);
  const corners=[[-10,-10],[10,-10],[10,10],[-10,10]].map(([x,z])=>project(x,0,z));
  const signs=corners.map((a,i)=>{
   const b=corners[(i+1)%4];
   return Math.sign((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x));
  });
  return p.x>20&&p.x<innerWidth-20&&p.y>54&&p.y<innerHeight-80&&new Set(signs).size>1;
 },point);
 expect(inside,actor+' stays in view beyond the playing surface').toBe(true);
 expect(await page.evaluate(()=>window.__debug.getSceneryOcclusion())).toEqual([]);
 const center=await page.evaluate(()=>window.chromatron.projectCell(7,7));
 const frame=PNG.sync.read(await page.screenshot({path:info.outputPath(actor+'.png')}));
 expect(luminance(frame,center.x,center.y),'lit playing surface').toBeGreaterThan(30);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(()=>window.__debug.renderPreviewAt(2.5));
 expect(await visible()).toBeNull();
 expect(shaderErrors).toEqual([]);
});
