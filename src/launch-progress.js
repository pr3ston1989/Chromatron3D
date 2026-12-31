// Stage weights, not a byte estimate. Three discovers extra textures while
// parsing GLBs. Its counts are cumulative across scenes, so subtract the
// previously completed batch and never move the visible meter backwards.
export function assetProgress(done,total,baseline,previous,ceiling=89){
 const fraction=(done-baseline)/Math.max(1,total-baseline);
 return Math.max(previous,Math.min(ceiling,22+Math.floor((ceiling-22)*fraction)));
}

// Submit all variants before the first draw. Otherwise drawing the first
// mesh for each material blocks while the driver compiles it, one at a time.
// Like Three's compileAsync, poll readiness without reading shader logs.
// Count distinct programs, including both faces of transparent materials.
export function queueLighting(renderer,scene,camera,target){
 if(!renderer.extensions.has('KHR_parallel_shader_compile'))return null;
 const previous=renderer.getRenderTarget();
 // The composer draws into a linear buffer, not the sRGB canvas.
 try{
  renderer.setRenderTarget(target);
  renderer.compile(scene,camera);
 }finally{
  renderer.setRenderTarget(previous);
 }
 const pending=new Set(renderer.info.programs.filter(p=>typeof p.isReady==='function'));
 const count=pending.size;
 const deadline=performance.now()+25000;
 return ()=>{
  // Fall back to the normal draw if the driver never reports completion.
  if(performance.now()>=deadline)return 1;
  for(const p of pending)if(!p.program||p.isReady())pending.delete(p);
  return pending.size?1-pending.size/count:1;
 };
}

export function trackLaunch(manager,desktop,invalidate){
 const byId=id=>document.getElementById(id);
 const en=document.documentElement.lang==='en'||byId('startup-copy').textContent==='Loading game…';
 const labels=en?['Starting 3D engine','Loading models','Preparing lighting','Rendering scene','Ready']:
  ['Uruchamianie silnika 3D','Wczytywanie modeli','Przygotowanie oświetlenia','Renderowanie sceny','Gotowe'];
 let boot=true,loading=false,fontsReady=!desktop,baseline=0,done=0,amount=3;
 let lighting=null;
 if(desktop)document.fonts.ready.then(()=>{fontsReady=true;invalidate()});
 function progress(n,phase){
  if(n<=amount)return;
  amount=n;
  const track=byId(boot?'startup-track':'scene-track');
  track.style.setProperty('--amount',n/100);
  track.setAttribute('aria-valuenow',String(n));
  if(!boot)return;
  byId('startup-value').textContent=n+'%';
  if(byId('startup-copy').textContent!==labels[phase])byId('startup-copy').textContent=labels[phase];
  window.chromatronDesktop?.progress(n);
 }
 progress(12,0);
 const oldStart=manager.onStart,oldProgress=manager.onProgress,oldLoad=manager.onLoad;
 manager.onStart=function(...args){
  oldStart?.apply(this,args);
  loading=true;
  lighting=null;
  baseline=done;
  if(!boot)amount=0;
  progress(22,1);
 };
 manager.onProgress=function(url,finished,total){
  oldProgress?.call(this,url,finished,total);
  done=finished;
  progress(assetProgress(done,total,baseline,amount,desktop?35:89),1);
 };
 manager.onLoad=function(){
  oldLoad?.call(this);
  loading=false;
  progress(desktop?36:92,2);
  invalidate();
 };
 function ready(){
  lighting=null;
  progress(100,4);
  if(!boot)return;
  boot=false;
  window.dispatchEvent(new Event('chromatron:ready'));
 }
 return {
  // A web tab can open its static title page before the GLBs arrive.
  // The installed game has the live scene in the title page itself.
  menuReady(){if(!desktop)ready()},
  // A cached biome can still need a new set of shaders after Auto selects
  // another quality. In that case the loader won't issue an asset event.
  beginBoard(){
   lighting=null;
   if(boot)return;
   amount=0;
   byId('scene').dataset.pending='loading';
   byId('scene-message').textContent=labels[2]+'…';
   byId('scene-retry').hidden=true;
   progress(36,2);
  },
  preparing(renderer,scene,camera,target){
   if(loading||!fontsReady)return true;
   lighting??=queueLighting(renderer,scene,camera,target);
   const fraction=lighting?.()??1;
   progress(36+Math.floor(62*fraction),fraction===1?3:2);
   return fraction<1;
  },
  firstFrame(){
   if(boot&&loading)return;
   ready();
  },
  failed(message){
   if(!boot)return;
   window.dispatchEvent(new CustomEvent('chromatron:failed',{detail:{message}}));
  },
  waiting(){return boot&&(loading||!fontsReady)}
 };
}
