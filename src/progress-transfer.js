import {slots,variantKey,readVariant} from './board-variants.js';
import {bestKey,readBest} from './best-attempt.js';
import {solutionKey,readSolutions,solutionText} from './solution-archive.js';
import {pinKey} from './puzzle-library.js';
import {normalizeWallet,stageKey,SOLVE_REWARD,START_CREDITS,HINT_COSTS} from './hint-economy.js';
import {encodePuzzleDraft} from './puzzle-drafts.js';
import {movable} from './optics.js';
import {progressKey} from './hints.js';

const format='chromatron-progress-v1';
export const fileLimit=8*1024*1024;
const walletKey='chromatron-reborn-credit-wallet';
const field=(key,id)=>'chromatron-reborn-'+key+'-'+id;
const places=['live',...slots];
const locationKey=(base,slot)=>slot==='live'?base:variantKey(base,slot);
const unique=(a,b)=>[...new Set([...a,...b])];
const validIndex=(n,size)=>Number.isInteger(n)&&n>=0&&n<size;
const list=(data,length)=>Array.isArray(data)&&data.length<=length&&new Set(data).size===data.length&&
 data.every(i=>validIndex(i,length));

function requireValue(value,message='transferInvalid'){
 if(!value)throw Error(message);
}
// Only the built-in campaign slots are portable. Never serialise a level,
// an imported file, a renderer preference, or arbitrary localStorage keys.
export function captureProgress({storage,sources,baseKey}){
 const get=key=>storage.getItem(key);
 const wallet=normalizeWallet(get(walletKey));
 const selected=get('chromatron-start-campaign')||'demo';
 const resume=get('chromatron-play-entered')==='yes'&&sources.some(s=>s.campaign===selected)?selected:null;
 const packs=[];
 for(const {campaign,packId:id,pack} of sources){
  const read=name=>get(field(name,id))??(campaign==='demo'?get('chromatron-reborn-'+name):null);
  const completed=name=>[...new Set(JSON.parse(read(name)??'[]').filter(i=>validIndex(i,pack.length)))];
  const solved=completed('solved'),skipped=completed('skipped').filter(i=>!solved.includes(i));
  const last=Number(read('level')),index=validIndex(last,pack.length)?last:0;
  const pinned=[],layouts=[],bests=[],solutions=[];
  for(let i=0;i<pack.length;i++){
   if(get(pinKey(id,i))==='1')pinned.push(i);
   const base=baseKey(id,i);
   const best=get(bestKey(base));
   if(best)bests.push({i,base,raw:best});
   const raw=get(solutionKey(base));
   if(raw&&solved.includes(i))solutions.push({i,base,raw});
   const saves={};
   for(const place of places){
    const raw=get(locationKey(base,place));
    if(raw)saves[place]=raw;
   }
   if(Object.keys(saves).length)layouts.push({i,base,saves});
   if(campaign==='demo'){
    const legacy=Number(get(progressKey(i))),key=stageKey(id,i);
    if(validIndex(legacy,4)&&legacy>(wallet.unlocked[key]||0))wallet.unlocked[key]=legacy;
   }
  }
  if(solved.length||skipped.length||pinned.length||layouts.length||bests.length||index||resume===campaign)
   packs.push({campaign,id,index,solved,skipped,pinned,layouts,...(bests.length?{bests}:{}),...(solutions.length?{solutions}:{})});
 }
 // Zero entries are created just by visiting a stage.
 wallet.unlocked=Object.fromEntries(Object.entries(wallet.unlocked).filter(([,n])=>n));
 return {format,resume,packs,wallet};
}

export function progressCounts({packs,wallet}){
 const counts={solved:0,skipped:0,pinned:0,drafts:0,variants:0,bests:0,solutions:0,credits:wallet.balance,
  hints:Object.values(wallet.unlocked).reduce((a,b)=>a+b,0)};
 for(const p of packs){
  for(const name of ['solved','skipped','pinned'])counts[name]+=p[name].length;
  counts.bests+=p.bests?.length??0;
  for(const {raw} of p.solutions??[]){
   try{const values=JSON.parse(raw);if(Array.isArray(values))counts.solutions+=values.length}catch{}
  }
  for(const {saves} of p.layouts){
   if(saves.live)counts.drafts++;
   counts.variants+=slots.filter(s=>saves[s]).length;
  }
 }
 return counts;
}

export function exportProgress(context){
 const snapshot=captureProgress(context);
 checkWallet(snapshot.wallet);
 for(const saved of snapshot.packs){
  const {pack}=context.sources.find(s=>s.campaign===saved.campaign);
  checkLayouts(saved,pack,context);
  checkBests(saved,pack,context);
  checkSolutions(saved,pack,context);
 }
 return JSON.stringify(snapshot);
}

function checkWallet(w){
 const stage=key=>typeof key==='string'&&/^[a-z0-9]{1,7}:(0|[1-9]\d{0,2})$/.test(key)&&Number(key.split(':')[1])<250;
 requireValue(Array.isArray(w?.rewarded)&&w.rewarded.length<=2000&&w.rewarded.every(stage)&&
  new Set(w.rewarded).size===w.rewarded.length&&validIndex(w.balance,100001)&&
  w.unlocked&&typeof w.unlocked==='object'&&!Array.isArray(w.unlocked)&&
  Object.entries(w.unlocked).every(([key,n])=>stage(key)&&validIndex(n,4)));
}
function mergeWallet(a,b){
 checkWallet(b);
 const rewarded=unique(a.rewarded,b.rewarded);
 requireValue(rewarded.length<=2000);
 const unlocked={...a.unlocked};
 let balance=a.balance+SOLVE_REWARD*(rewarded.length-a.rewarded.length);
 for(const [key,n] of Object.entries(b.unlocked)){
  const old=unlocked[key]||0;
  if(n<=old)continue;
  for(let i=old;i<n;i++)balance-=HINT_COSTS[i];
  unlocked[key]=n;
 }
 // A fresh profile inherits the exact wallet, including legacy free hints.
 // When merging two profiles only new rewards and new hint tiers count.
 if(!a.rewarded.length&&!Object.keys(a.unlocked).length&&a.balance===START_CREDITS)
  balance=Math.min(b.balance,START_CREDITS+rewarded.length*SOLVE_REWARD);
 return {unlocked,rewarded,balance:Math.max(0,balance)};
}

function checkLayouts(p,pack,{initial,baseKey}){
 const seen=new Set();
 requireValue(Array.isArray(p.layouts)&&p.layouts.length<=pack.length);
 for(const {i,base,saves} of p.layouts){
  requireValue(validIndex(i,pack.length)&&!seen.has(i));
  seen.add(i);
  requireValue(base===baseKey(p.id,i),'transferMismatch');
  const level=pack[i],pieces=initial(level,level.pieces.map((_,id)=>({id:id+1})));
  requireValue(saves&&Object.keys(saves).length);
  for(const [place,raw] of Object.entries(saves)){
   requireValue(places.includes(place)&&typeof raw==='string');
   const layout=readVariant(level,pieces,raw);
   requireValue(layout?.saved&&encodePuzzleDraft(level,layout.saved,movable)===raw);
  }
 }
}
// Optional v1 extension. Keep automatic records outside the four normal
// layout locations so an older importer can still read the other saves.
function checkBests({bests=[],id},pack,{initial,baseKey},accept){
 requireValue(Array.isArray(bests)&&bests.length<=pack.length);
 const seen=new Set();
 for(const {i,base,raw} of bests){
  requireValue(validIndex(i,pack.length)&&!seen.has(i));
  seen.add(i);
  requireValue(base===baseKey(id,i),'transferMismatch');
  const level=pack[i],pieces=initial(level,level.pieces.map((_,id)=>({id:id+1})));
  const best=readBest(level,pieces,raw);
  requireValue(best);
  accept?.({i,base,raw},best.result.active,level,pieces);
 }
}
function checkSolutions({solutions=[],solved,id},pack,{initial,baseKey},accept){
 requireValue(Array.isArray(solutions)&&solutions.length<=pack.length);
 const seen=new Set();
 for(const {i,base,raw} of solutions){
  requireValue(validIndex(i,pack.length)&&solved.includes(i)&&!seen.has(i));
  seen.add(i);
  requireValue(base===baseKey(id,i),'transferMismatch');
  const level=pack[i],pieces=initial(level,level.pieces.map((_,id)=>({id:id+1})));
  const records=readSolutions(level,pieces,raw);
  requireValue(records.length&&solutionText(records)===raw);
  accept?.(i,base,records,level,pieces);
 }
}
function mergeLayouts(target,incoming,stats){
 // First reserve every original slot that is still free. Only then try
 // to relocate conflicting attempts to spare A/B/C slots.
 const pending=[];
 for(const slot of places){
  if(!incoming[slot]||target[slot]===incoming[slot])continue;
  if(!target[slot])target[slot]=incoming[slot];
  else pending.push(incoming[slot]);
 }
 for(const raw of pending){
  if(Object.values(target).includes(raw))continue;
  const free=slots.find(slot=>!target[slot]);
  if(free){target[free]=raw;stats.moved++}
  else stats.full++;
 }
}

export function planProgress(context,text){
 requireValue(typeof text==='string'&&text.length<=fileLimit);
 const incoming=JSON.parse(text);
 requireValue(incoming?.format===format&&Array.isArray(incoming.packs)&&incoming.packs.length<=9);
 const local=captureProgress(context),merged=structuredClone(local);
 merged.wallet=mergeWallet(local.wallet,incoming.wallet);
 const stats={moved:0,full:0},seen=new Set(),writes=[];
 const stage=(key,value)=>{
  const prior=context.storage.getItem(key),next=String(value);
  if(prior!==next)writes.push({key,prior,next});
 };
 for(const p of incoming.packs){
  const source=context.sources.find(s=>s.campaign===p.campaign&&s.packId===p.id);
  requireValue(source,'transferMismatch');
  const {campaign,pack,packId:id}=source;
  requireValue(!seen.has(campaign)&&validIndex(p.index,pack.length));
  seen.add(campaign);
  for(const name of ['solved','skipped','pinned'])requireValue(list(p[name],pack.length));
  requireValue(p.solved.every(i=>incoming.wallet.rewarded.includes(stageKey(id,i))));
  checkLayouts(p,pack,context);
  let existing=merged.packs.find(item=>item.campaign===campaign);
  if(!existing){
   existing={campaign,id,index:p.index,solved:[],skipped:[],pinned:[],layouts:[]};
   merged.packs.push(existing);
   if(p.index)stage(field('level',id),p.index);
  }
  const solved=unique(existing.solved,p.solved);
  const skipped=unique(existing.skipped,p.skipped).filter(i=>!solved.includes(i));
  for(const [key,value] of Object.entries({solved,skipped})){
   if(JSON.stringify(existing[key])===JSON.stringify(value))continue;
   stage(field(key,id),JSON.stringify(value));
   if(campaign==='demo')stage('chromatron-reborn-'+key,JSON.stringify(value));
   existing[key]=value;
  }
  for(const i of p.pinned)stage(pinKey(id,i),'1');
  existing.pinned=unique(existing.pinned,p.pinned);
  checkSolutions(p,pack,context,(i,base,records,level,pieces)=>{
   const solutions=(existing.solutions??=[]);
   const entry=solutions.find(row=>row.i===i);
   const prior=readSolutions(level,pieces,entry?.raw);
   const raw=solutionText([...prior,...records]);
   if(entry)entry.raw=raw;
   else solutions.push({i,base,raw});
   stage(solutionKey(base),raw);
  });
  checkBests(p,pack,context,(entry,score,level,pieces)=>{
   const bests=(existing.bests??=[]);
   const at=bests.findIndex(row=>row.i===entry.i);
   if(at>=0){
    const localBest=readBest(level,pieces,bests[at].raw);
    if(localBest&&localBest.result.active>=score)return;
    bests[at]=entry;
   }else bests.push(entry);
   stage(bestKey(entry.base),entry.raw);
   stats.improved=(stats.improved??0)+1;
  });
  for(const {i,base,saves} of p.layouts){
   let layout=existing.layouts.find(row=>row.i===i);
   if(!layout){layout={i,base,saves:{}};existing.layouts.push(layout)}
   mergeLayouts(layout.saves,saves,stats);
   for(const [slot,raw] of Object.entries(layout.saves))stage(locationKey(base,slot),raw);
  }
 }
 requireValue(incoming.resume===null||seen.has(incoming.resume));
 if(!local.resume&&incoming.resume){
  stage('chromatron-start-campaign',incoming.resume);
  stage('chromatron-play-entered','yes');
 }
 const {wallet}=merged;
 if(wallet.balance!==local.wallet.balance||wallet.rewarded.length!==local.wallet.rewarded.length||
    Object.entries(wallet.unlocked).some(([k,n])=>n!==local.wallet.unlocked[k]))
  stage(walletKey,JSON.stringify(wallet));
 return {writes,stats,local:progressCounts(local),file:progressCounts(incoming),after:progressCounts(merged)};
}

export function applyProgress(storage,writes){
 // A second tab may have saved while the player was reading the preview.
 for(const {key,prior} of writes)requireValue(storage.getItem(key)===prior,'transferStale');
 const done=[];
 try{
  for(const op of writes){
   storage.setItem(op.key,op.next);
   done.push(op);
  }
 }catch{
  for(const {key,prior} of done.reverse()){
   if(prior===null)storage.removeItem(key);
   else storage.setItem(key,prior);
  }
  throw Error('transferStorage');
 }
}
