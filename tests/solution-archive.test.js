import test from 'node:test';
import assert from 'node:assert/strict';
import {solutionKey,readSolutions,archiveWin,replayFrame} from '../src/solution-archive.js';
import {trace,movable} from '../src/optics.js';
import {MASTER_LEVELS} from '../src/master-trials.js';
import {PARADOX_LEVELS} from '../src/paradox.js';
import {COUPLED_LEVELS} from '../src/coupling.js';
import {attachment} from '../src/mirror-links.js';
import {draftKey} from '../src/puzzle-drafts.js';
import {stageKey,rewardOnce,normalizeWallet} from '../src/hint-economy.js';
import {applyProgress,exportProgress,planProgress} from '../src/progress-transfer.js';

const level={startMovablesInTray:true,pieces:[
 ['laser',0,7,2,7],['filter',0,0,0,1],['target',12,7,0,1]
]};
const initial=l=>l.pieces.map(([type,x,y,rot,color],i)=>({id:i+1,type,x,y,rot,color,
 inTray:movable.has(type),...attachment(l,i)}));
const base=draftKey('abc',0);
const key=solutionKey(base);
function profile(){
 const data=new Map();
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 return {storage,initial,baseKey:draftKey,sources:[{campaign:'master',packId:'abc',pack:[level]}]};
}
function win({storage},x){
 const pieces=initial(level);
 Object.assign(pieces[1],{x,y:7,inTray:false});
 const reward=rewardOnce(normalizeWallet(),stageKey('abc',0));
 storage.setItem('chromatron-reborn-solved-abc','[0]');
 storage.setItem('chromatron-reborn-credit-wallet',JSON.stringify(reward.wallet));
 assert(archiveWin(storage,base,level,pieces,trace(pieces)));
}
const list=ctx=>readSolutions(level,initial(level),ctx.storage.getItem(key));

test('three distinct solved layouts survive replay, quota failure and duplicate wins',()=>{
 const ctx=profile();
 for(const x of [1,2,3,4,3])win(ctx,x);
 assert.deepEqual(list(ctx).map(r=>r.saved[1].x),[3,4,2]);
 const record=list(ctx)[0];
 assert.equal(replayFrame(record,0).lit.size,0);
 assert.equal(replayFrame(record,12).lit.size,1);
 assert.equal(record.result.segments.length,14);
 assert.equal(archiveWin(ctx.storage,base,level,initial(level),trace(initial(level))),false);
 assert.equal(archiveWin(ctx.storage,base,level,record.saved,{...record.result,truncated:true}),false);
 assert.throws(()=>win({storage:{...ctx.storage,setItem:k=>{if(k===key)throw Error('quota')}}},5),/quota/);
 assert.equal(list(ctx)[0].saved[1].x,3);
});

test('solution transfer re-traces entries, preserves local layouts, refuses corrupt or unsolved data and merges only once',()=>{
 const a=profile(),b=profile();
 win(a,2);win(a,5);win(b,7);
 const file=exportProgress(a);
 assert(!file.includes('laser'));
 const plan=planProgress(b,file);
 assert.equal(plan.after.solutions,3);
 applyProgress(b.storage,plan.writes);
 assert.deepEqual(list(b).map(r=>r.saved[1].x),[7,5,2]);
 assert.deepEqual(planProgress(b,file).writes,[]);
 for(const mutate of [p=>p.solved=[],p=>p.solutions[0].base='foreign',
  p=>p.solutions[0].raw='[]',p=>p.solutions[0].raw=p.solutions[0].raw.replaceAll(':7,',':6,')]){
  const corrupt=JSON.parse(file);mutate(corrupt.packs[0]);
  assert.throws(()=>planProgress(b,JSON.stringify(corrupt)));
 }
});

test('verified solutions round-trip across all 150 expert, switch and linked mirror puzzles',()=>{
 for(const pack of [MASTER_LEVELS,PARADOX_LEVELS,COUPLED_LEVELS])for(const l of pack){
  const pieces=initial(l),ctx=profile();
  for(const m of l.solution)Object.assign(pieces[m.index],m,{inTray:false});
  assert(archiveWin(ctx.storage,base,l,pieces,trace(pieces)));
  const [record]=readSolutions(l,initial(l),ctx.storage.getItem(key));
  assert(record?.result.won);
  assert.equal(replayFrame(record,record.result.segments.length).lit.size,record.result.total);
 }
});
