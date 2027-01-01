import test from 'node:test';
import assert from 'node:assert/strict';
import {captureProgress,exportProgress,planProgress,applyProgress,progressCounts} from '../src/progress-transfer.js';
import {MASTER_LEVELS,campaignProgressId} from '../src/master-trials.js';
import {PARADOX_LEVELS,draftPackId} from '../src/paradox.js';
import {COUPLED_LEVELS} from '../src/coupling.js';
import {attachment} from '../src/mirror-links.js';
import {draftKey,encodePuzzleDraft} from '../src/puzzle-drafts.js';
import {movable} from '../src/optics.js';
import {pinKey} from '../src/puzzle-library.js';
import {variantKey} from '../src/board-variants.js';
import {stageKey,rewardOnce,buyNextHint,normalizeWallet} from '../src/hint-economy.js';

const id='abc',wallet='chromatron-reborn-credit-wallet',campaign='paradox';
const level={title:'Private puzzle',startMovablesInTray:true,
 pieces:[['laser',1,5,2,1],['target',13,12,0,2],['mirror',7,7,0,0]]};
const initial=l=>l.pieces.map(([type,x,y,rot,color],i)=>({id:i,type,x,y,rot,color,inTray:movable.has(type)}));
const base=draftKey(id,1);
const saved=x=>encodePuzzleDraft(level,initial(level).map(p=>p.inTray?{...p,x,inTray:false}:p),movable);
function profile(){
 const data=new Map();
 const storage={
  getItem:key=>data.get(key)??null,
  setItem:(key,value)=>data.set(key,String(value)),
  removeItem:key=>data.delete(key)
 };
 return {storage,data,initial,baseKey:draftKey,sources:[{campaign,packId:id,pack:[level,level,level]}]};
}
function advanced(){
 const ctx=profile(),{data}=ctx;
 const earned=rewardOnce(normalizeWallet(),stageKey(id,0)).wallet;
 const hint=buyNextHint(buyNextHint(earned,stageKey(id,1)).wallet,stageKey(id,1)).wallet;
 data.set(wallet,JSON.stringify(hint));
 data.set('chromatron-start-campaign',campaign);
 data.set('chromatron-play-entered','yes');
 data.set('chromatron-reborn-level-'+id,'1');
 data.set('chromatron-reborn-solved-'+id,'[0]');
 data.set('chromatron-reborn-skipped-'+id,'[0,1]');
 data.set(base,saved(4));
 data.set(variantKey(base,'C'),saved(8));
 data.set(pinKey(id,1),'1');
 data.set('chromatron-classic-1','sensitive');
 data.set('chromatron-graphics-quality','ultra');
 data.set('chromatron-reborn-access-'+id,'49');
 return ctx;
}
const file=exportProgress;

test('one backup restores a real attempt from every expert, Paradox and Coupling puzzle',()=>{
 const source=profile(),target=profile();
 source.sources=target.sources=[['master',MASTER_LEVELS],['paradox',PARADOX_LEVELS],['coupling',COUPLED_LEVELS]]
  .map(([campaign,pack])=>({campaign,pack,packId:campaignProgressId(pack)}));
 source.baseKey=target.baseKey=(id,i)=>draftKey(draftPackId(id,i),i);
 source.initial=target.initial=level=>initial(level).map((part,i)=>({...part,...attachment(level,i)}));
 for(const {packId,pack} of source.sources){
  for(const [index,level] of pack.entries()){
   const pieces=source.initial(level);
   const move=level.solution.find(m=>pieces[m.index].inTray);
   Object.assign(pieces[move.index],move,{inTray:false});
   const raw=encodePuzzleDraft(level,pieces,movable);
   assert(raw);
   source.data.set(source.baseKey(packId,index),raw);
  }
 }
 const text=file(source);
 const plan=planProgress(target,text);
 assert.equal(plan.after.drafts,150);
 applyProgress(target.storage,plan.writes);
 assert.equal(file(target),text);
});

test('transfer carries the exact playable progress to a blank PC without copying campaign data',()=>{
 const source=advanced(),target=profile();
 target.data.set('chromatron-graphics-quality','balanced');
 const text=file(source);
 for(const privateText of ['Private puzzle','laser','sensitive','ultra','access','solution'])assert(!text.includes(privateText));
 const prior=new Map(target.data);
 const {writes,after}=planProgress(target,text);
 assert.deepEqual(prior,target.data);
 assert.deepEqual(after,{solved:1,skipped:1,pinned:1,drafts:1,variants:1,bests:0,solutions:0,hints:2,credits:6});
 applyProgress(target.storage,writes);
 assert.deepEqual(captureProgress(target),captureProgress(source));
 assert.equal(target.data.get('chromatron-graphics-quality'),'balanced');
 assert.equal(target.data.get('chromatron-reborn-access-'+id),undefined);
 assert.deepEqual(planProgress(target,text).writes,[]);
});

test('collisions preserve the local draft and reserve native slots before relocating attempts',()=>{
 const source=advanced(),target=profile();
 target.data.set(base,saved(5));
 target.data.set(variantKey(base,'A'),saved(7));
 target.data.set('chromatron-reborn-skipped-'+id,'[0]');
 const text=file(source),plan=planProgress(target,text);
 assert.deepEqual(plan.stats,{moved:1,full:0});
 applyProgress(target.storage,plan.writes);
 assert.equal(target.data.get(base),saved(5));
 assert.equal(target.data.get(variantKey(base,'B')),saved(4));
 assert.equal(target.data.get(variantKey(base,'C')),saved(8));
 assert.equal(target.data.get('chromatron-reborn-skipped-'+id),'[1]');
 assert.deepEqual(planProgress(target,text).writes,[]);
 source.data.set(base,saved(9));
 const full=planProgress(target,file(source));
 assert.deepEqual(full.writes,[]);
 assert.equal(full.stats.full,1);
});

test('overlapping rewards and paid hints count once across repeated or older snapshots',()=>{
 const source=advanced(),target=advanced();
 const next=rewardOnce(JSON.parse(target.data.get(wallet)),stageKey(id,2)).wallet;
 target.data.set(wallet,JSON.stringify(next));
 target.data.set('chromatron-reborn-solved-'+id,'[0,2]');
 source.data.set(wallet,JSON.stringify(buyNextHint(JSON.parse(source.data.get(wallet)),stageKey(id,1)).wallet));
 const plan=planProgress(target,file(source));
 assert.equal(plan.after.credits,8);
 assert.equal(plan.after.hints,3);
 applyProgress(target.storage,plan.writes);
 const state=captureProgress(target);
 assert.equal(progressCounts(state).solved,2);
 assert.equal(rewardOnce(state.wallet,stageKey(id,0)).awarded,0);
 assert.deepEqual(planProgress(target,file(source)).writes,[]);
});

test('mismatched campaigns, invalid saves and malformed keys fail before writing anything',()=>{
 const target=profile();
 for(const corrupt of [
  b=>b.packs.push(b.packs[0]),b=>b.packs[0].id='another',
  b=>b.packs[0].pinned=[-1],b=>b.packs[0].solved=[999],
  b=>b.packs[0].layouts[0].base='chromatron-video',
  b=>b.packs[0].layouts[0].saves.live=saved(42),b=>b.packs[0].layouts[0].saves.live='oops',
  b=>b.packs[0].layouts[0].saves.D=saved(1),b=>b.wallet.unlocked={'constructor':2},
  b=>b.wallet.rewarded=[],b=>b.resume='unknown',b=>b.format='other'
 ]){
  const payload=captureProgress(advanced());
  corrupt(payload);
  assert.throws(()=>planProgress(target,JSON.stringify(payload)));
  assert.equal(target.data.size,0);
 }
});

test('quota failure rolls back previous changes and a stale preview cannot replace a newer save',()=>{
 const target=profile(),before=new Map(target.data),{writes}=planProgress(target,file(advanced()));
 const storage={...target.storage,setItem:(key,value)=>{
  if(key===wallet)throw Error('quota');
  target.storage.setItem(key,value);
 }};
 assert.throws(()=>applyProgress(storage,writes),/transferStorage/);
 assert.deepEqual(target.data,before);
 target.data.set(base,saved(10));
 assert.throws(()=>applyProgress(target.storage,writes),/transferStale/);
 assert.deepEqual(target.data,new Map([[base,saved(10)]]));
});
