// Local, per revision. Only uninterrupted runs from a known beginning
// can set a best. A restored branch can still complete the puzzle normally.
export const recordKey=base=>base+'-records';
const runKey=base=>base+'-run';

export function clockLabel(ms){
 const n=Math.floor(ms/1000);
 return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
}
function number(n){
 return Number.isSafeInteger(n)&&n>=0?n:0;
}
function read(storage,key){
 try{return JSON.parse(storage.getItem(key))||{}}catch{return {}}
}
export function readRecord(storage,base){
 const r=read(storage,recordKey(base));
 return {wins:number(r.wins),moves:number(r.moves),ms:number(r.ms),clean:!!r.clean,
  best:number(r.best),fastest:number(r.fastest)};
}
export function totals(records){
 const data={levels:0,clean:0,moves:0,ms:0,wins:0};
 for(const r of records){
  if(!r.wins)continue;
  data.levels++;data.moves+=r.moves;data.ms+=r.ms;data.wins+=r.wins;
  if(r.clean)data.clean++;
 }
 return data;
}

export function createScorekeeper(now=()=>performance.now()){
 let base,storage,run,from=null,finished=false,active=false;
 function pause(){
  if(from!==null)run.ms+=Math.max(0,Math.round(now()-from));
  from=null;
 }
 function focus(on){
  active=on;
  if(!on)pause();
  else if(run&&!finished&&from===null)from=now();
 }
 function resume(db,key,raw){
  pause();storage=db;base=key;finished=false;
  const r=raw?read(db,runKey(base)):{};
  const known=raw&&r.raw===raw;
  run={moves:known?number(r.moves):0,ms:known?number(r.ms):0,
   assisted:!!(known&&r.assisted),ranked:!raw||!!(known&&r.ranked)};
  focus(active);
 }
 function save(raw){
  if(!run||!storage||finished)return;
  pause();focus(active);
  try{
   if(raw)storage.setItem(runKey(base),JSON.stringify({...run,raw}));
   else storage.removeItem(runKey(base));
  }catch{}
 }
 function move(branch=false){
  if(!run)return;
  if(finished){resume(storage,base,null);branch=true}
  if(branch)run.ranked=false;
  run.moves++;
 }
 function finish(){
  if(!run||finished)return null;
  pause();finished=true;
  const prev=readRecord(storage,base);
  const ranked=run.ranked&&run.moves>0;
  const record=ranked&&(!prev.best||run.moves<prev.best);
  const fastest=ranked&&(!prev.fastest||run.ms<prev.fastest);
  const result={wins:prev.wins+1,moves:prev.moves+run.moves,ms:prev.ms+run.ms,
   clean:prev.clean||(ranked&&!run.assisted),best:record?run.moves:prev.best,
   fastest:fastest?Math.max(1,run.ms):prev.fastest};
  let saved=false;
  try{
   storage.setItem(recordKey(base),JSON.stringify(result));saved=true;
   storage.removeItem(runKey(base));
  }catch{}
  return {...run,ranked,newBest:saved&&!!prev.best&&(record||fastest),saved};
 }
 return {focus,resume,save,move,finish,
  reset(){resume(storage,base,null)},
  hint(){if(run&&!finished)run.assisted=true},
  get base(){return base}};
}
