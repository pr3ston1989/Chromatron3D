import {test,expect} from '@playwright/test';

// Measure first use, including the draw. A warm loop over applyMove() misses
// driver stalls. Count program links and first-use queries instead of timing
// the software GL runner, which varies greatly between CI machines.
test('first placement and first turn use prepared GPU programs',async({page})=>{
 test.setTimeout(240000);
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.setViewportSize({width:1093,height:614});
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug&&document.querySelector('#startup-screen').hidden);
 await page.evaluate(()=>window.__debug.freezeAnimations(true,{onDemand:true}));
 await page.locator('#menu-quality').selectOption('cinematic',{force:true});
 await page.evaluate(()=>{
  const d=window.__debug;
  d.switchCampaign('master',0);
  d.loadLevel(1);
 });
 await page.waitForFunction(()=>window.__debug.getLevelState().pilotStatus==='ready');
 await page.waitForLoadState('networkidle');
 const log=await page.evaluate(()=>{
  const d=window.__debug,game=window.chromatron;
  const index=game.getState().pieces.findIndex(p=>p.inTray&&p.type==='mirror');
  const render=()=>d.renderPreviewAt(performance.now()/1000);
  render();
  const proto=WebGL2RenderingContext.prototype;
  const methods=['linkProgram','getProgramInfoLog'];
  const original=methods.map(key=>proto[key]);
  const calls=[];
  try{
   methods.forEach((key,i)=>{
    proto[key]=function(...args){
     calls.push(key);
     return original[i].apply(this,args);
    };
   });
   const lit=()=>game.getVisualStats().beamDynamicLights;
   const counts=[lit()];
   for(const rot of [0,1,2]){
    if(!d.applyMove({index,x:1,y:1,rot}))throw Error('Rejected mirror move');
    render();
    counts.push(lit());
   }
   return {counts,calls,solver:game.getPuzzleTools().solverStatus};
  }finally{
   methods.forEach((key,i)=>{proto[key]=original[i]});
  }
 });
 expect(log.counts[0]).toBeGreaterThan(log.counts[1]);
 expect(log.counts[2]).toBe(log.counts[0]);
 expect(log.calls).toEqual([]);
 expect(log.solver).toBe('offline');
 expect(errors).toEqual([]);
});
