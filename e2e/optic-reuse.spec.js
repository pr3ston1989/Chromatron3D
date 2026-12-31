import {test,expect} from '@playwright/test';
import {MASTER_LEVELS} from '../src/master-trials.js';
import {campaignWorld} from '../src/campaign-worlds.js';

test('a stowed optic leaves the scene and returns without rebuilding the other bodies',async({page})=>{
 test.setTimeout(180000);
 await page.setViewportSize({width:1280,height:720});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>{
  localStorage.setItem('chromatron-graphics-quality','performance');
  window.__THREE_DEVTOOLS__=new EventTarget();
  const scenes=[];
  window.__THREE_DEVTOOLS__.addEventListener('observe',({detail})=>{
   if(detail.isScene)scenes.push(detail);
  });
  window.findCourt=name=>scenes.map(scene=>scene.getObjectByName(name+' · court')).find(Boolean);
  window.findBody=id=>{
   let group;
   for(const scene of scenes)scene.traverse(node=>{
    if(node.userData.piece?.id===id&&node.children.some(child=>child.userData.motionHead))
     group=node;
   });
   return group;
  };
 });
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug&&document.querySelector('#startup-screen').hidden);
 const first=campaignWorld('master',0).en;
 const open=async n=>{
  await page.evaluate(n=>{
   const d=window.__debug;
   d.freezeAnimations(true,{onDemand:true});
   if(window.chromatron.getCampaign()!=='master')d.switchCampaign('master',0);
   d.loadLevel(n);
  },n);
  await page.waitForFunction(()=>window.__debug.getLevelState().pilotStatus==='ready');
 };
 await open(1);
 expect(await page.evaluate(name=>Boolean(window.savedCourt=window.findCourt(name)),first)).toBe(true);
 await open(27);
 expect(await page.evaluate(name=>Boolean(window.findCourt(name)),first)).toBe(false);
 const move=MASTER_LEVELS[26].solution[0];
 await page.evaluate(m=>window.__debug.applyMove(m),move);
 await page.waitForLoadState('networkidle');
 await page.waitForFunction(i=>window.findBody(window.chromatron.getState().pieces[i].id),move.index);
 const result=await page.evaluate(m=>{
  const game=window.chromatron,debug=window.__debug;
  const id=game.getState().pieces[m.index].id;
  const old=window.findBody(id);
  const count=()=>game.getVisualStats().componentRebuilds;
  const before=count();
  const returned=debug.applyMove({index:m.index,inTray:true});
  const detached=!window.findBody(id);
  const placed=debug.applyMove(m);
  return {returned,detached,placed,reused:old===window.findBody(id),builds:count()-before};
 },move);
 expect(result).toEqual({returned:true,detached:true,placed:true,reused:true,builds:0});
 await open(1);
 expect(await page.evaluate(name=>window.findCourt(name)===window.savedCourt,first)).toBe(true);
});
