// Stage weights, not a byte estimate. Three discovers extra textures while
// parsing GLBs. Its counts are cumulative across scenes, so subtract the
// previously completed batch and never move the visible meter backwards.
export function assetProgress(done,total,baseline,previous){
 const fraction=(done-baseline)/Math.max(1,total-baseline);
 return Math.max(previous,Math.min(89,22+Math.floor(67*fraction)));
}

export function trackLaunch(manager,desktop,invalidate){
 const byId=id=>document.getElementById(id);
 const en=document.documentElement.lang==='en'||byId('startup-copy').textContent==='Loading game…';
 const labels=en?['Starting 3D engine','Loading models','Preparing lighting','Ready']:
  ['Uruchamianie silnika 3D','Wczytywanie modeli','Przygotowanie oświetlenia','Gotowe'];
 let boot=true,loading=false,fontsReady=!desktop,baseline=0,done=0,amount=3;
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
  baseline=done;
  if(!boot)amount=0;
  progress(22,1);
 };
 manager.onProgress=function(url,finished,total){
  oldProgress?.call(this,url,finished,total);
  done=finished;
  progress(assetProgress(done,total,baseline,amount),1);
 };
 manager.onLoad=function(){
  oldLoad?.call(this);
  loading=false;
  progress(92,2);
  invalidate();
 };
 function ready(){
  progress(100,3);
  if(!boot)return;
  boot=false;
  window.dispatchEvent(new Event('chromatron:ready'));
 }
 return {
  // A web tab can open its static title page before the GLBs arrive.
  // The installed game has the live scene in the title page itself.
  menuReady(){if(!desktop)ready()},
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
