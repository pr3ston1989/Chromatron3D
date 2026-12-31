import {test,expect} from '@playwright/test';

// Opt-in profiling on a local GPU. CI uses SwiftShader and has no timing
// threshold. One camera pose and one context are shared by both variants.
test.skip(process.env.CHROMATRON_PROFILE_SHORE!=='1','Run on a desktop with WebGL 2');
test.use({
 launchOptions:{executablePath:process.env.CHROMATRON_CHROME_PATH,args:['--enable-webgl']},
 trace:'off',reducedMotion:'reduce',viewport:{width:1366,height:768}
});

const maps=[
 ['paradox',1,'greece'],['coupling',1,'nordic'],['paradox',5,'steam'],['paradox',10,'japan'],
 ['coupling',7,'cyber'],['paradox',7,'ink'],['coupling',10,'rome'],['coupling',5,'springs']
];

function sample(id){
 const scene=window.shoreScenes.find(s=>s.getObjectByName('hall-'+id));
 const targets=[];
 let court=scene.getObjectByName('hall-'+id);
 while(!court.name.endsWith(' · court'))court=court.parent;
 court.traverse(n=>{if(n.material?.name==='Quay depth')targets.push(n)});
 if(!targets.length)throw Error('Missing shore depth for '+id);
 const gl=document.querySelector('#scene canvas').getContext('webgl2');
 if(!gl)throw Error('Missing WebGL2 scene');
 const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
 const pixel=new Uint8Array(4),capture=new Uint8Array(w*h*4);
 const frame=()=>{
  window.__debug.renderStill();
  gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
 };
 const timings=[[],[]],diff=[];
 let base,eye;
 const original=scene.onBeforeRender;
 scene.onBeforeRender=function(renderer,s,camera,...args){
  eye??=camera.position.y;
  return original.call(this,renderer,s,camera,...args);
 };
 try{
  frame();
  for(const k of [0,1,1,0]){
   for(const n of targets)n.visible=!!k;
   frame();
   for(let i=0;i<9;i++){
    const t=performance.now();
    frame();
    timings[k].push(performance.now()-t);
   }
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,capture);
   if(gl.getError()!==gl.NO_ERROR)throw Error('Failed to read frame');
   if(!base){
    if(!capture.some((value,j)=>j%4!==3&&value!==0))throw Error('Blank frame');
    base=capture.slice();
   }
   let changes=0;
   for(let j=0;j<capture.length;j++)if(capture[j]!==base[j])changes++;
   diff.push(changes);
  }
 }finally{
  scene.onBeforeRender=original;
  for(const n of targets)n.visible=true;
 }
 return [window.chromatron.getVisualStats().effectiveQuality,
  timings.map(t=>Math.round(t.sort((a,b)=>a-b)[9]*10)/10),diff,eye];
}

test('quay depth preserves the Ultra frame at both camera elevations',async({page})=>{
 test.setTimeout(770000);
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(()=>{
  window.__THREE_DEVTOOLS__=new EventTarget();
  window.shoreScenes=[];
  window.__THREE_DEVTOOLS__.addEventListener('observe',({detail})=>{
   if(detail.isScene)window.shoreScenes.push(detail);
  });
 });
 await page.goto('/?debug=1');
 await page.waitForFunction(()=>window.__debug&&document.querySelector('#startup-screen').hidden);
 await page.locator('#menu-quality').selectOption('ultra',{force:true});
 await page.evaluate(()=>window.__debug.freezeAnimations(true,{onDemand:true}));
 for(const [pack,no,id] of maps){
  await page.evaluate(([pack,n])=>{
   const d=window.__debug;
   if(window.chromatron.getCampaign()!==pack)d.switchCampaign(pack,0);
   d.loadLevel(n);
  },[pack,no]);
  await page.waitForFunction(()=>window.__debug.getLevelState().pilotStatus==='ready');
  await page.waitForLoadState('networkidle');
  await page.evaluate(()=>window.__debug.renderStill());
  let upper;
  for(const angle of ['AB','LOW']){
   if(angle==='LOW'){
    await page.mouse.move(1180,477);
    await page.mouse.down();
    await page.mouse.move(980,405,{steps:5});
    await page.mouse.up();
    await page.mouse.move(1320,690);
   }
   const result=await page.evaluate(sample,id);
   console.log(angle,id,JSON.stringify(result));
   expect(result[0]).toBe('ultra');
   expect(errors).toEqual([]);
   expect(result[2]).toEqual([0,0,0,0]);
   if(angle==='AB')upper=result[3];
   else expect(result[3]).toBeLessThan(upper-1);
  }
  await page.keyboard.press('Home');
 }
});
