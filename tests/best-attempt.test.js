import test from 'node:test';
import assert from 'node:assert/strict';
import {bestKey,createBestAttempt,readBest} from '../src/best-attempt.js';
import {movable,trace} from '../src/optics.js';
import {draftKey,encodePuzzleDraft} from '../src/puzzle-drafts.js';
import {variantKey} from '../src/board-variants.js';
import {exportProgress,planProgress,applyProgress} from '../src/progress-transfer.js';

const level={startMovablesInTray:true,pieces:[
 ['laser',0,7,2,7],['filter',7,8,0,1],['target',6,7,0,1],['target',8,7,0,1],['target',10,10,0,2]
]};
const initial=l=>l.pieces.map(([type,x,y,rot,color],i)=>({id:i,type,x,y,rot,color,inTray:movable.has(type)}));
const base=draftKey('test',0),key=bestKey(base);
function attempt(x,y=7){
 const pieces=initial(level);
 Object.assign(pieces[1],{x,y,inTray:false});
 const raw=encodePuzzleDraft(level,pieces,movable);
 return {pieces,raw,result:trace(pieces)};
}
function profile(){
 const data=new Map(),storage={
  getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)
 };
 const consider=createBestAttempt();
 const save=({pieces,raw,result})=>consider(storage,base,level,pieces,raw,result);
 return {storage,data,save,initial,baseKey:draftKey,sources:[{campaign:'master',packId:'test',pack:[level]}]};
}
test('only strict improvements count and the hot path uses the live trace without touching storage',()=>{
 const {save,data,storage}=profile();
 assert.equal(save(attempt(4,8)),false);
 assert.equal(save(attempt(7)),true);
 assert.equal(save(attempt(4)),true);
 storage.getItem=()=>assert.fail('read for a tie or weaker attempt');
 assert.equal(save(attempt(3)),false);
 assert.equal(save(attempt(7)),false);
 assert.deepEqual([...data],[[key,attempt(4).raw]]);
});
test('a later or concurrent record wins and storage failures do not advance the cached score',()=>{
 const {save,data,storage}=profile();
 const write=storage.setItem;
 storage.setItem=()=>{throw Error('quota')};
 assert.throws(()=>save(attempt(7)),/quota/);
 storage.setItem=write;
 assert.equal(save(attempt(7)),true);
 data.set(key,attempt(3).raw);
 assert.equal(save(attempt(4)),false);
 assert.equal(data.get(key),attempt(3).raw);
 const next=profile();
 next.data.set(key,data.get(key));
 assert.equal(next.save(attempt(7)),false);
 next.data.set(key,'broken');
 const {pieces,raw,result}=attempt(4);
 assert.equal(createBestAttempt()(next.storage,base,level,pieces,raw,result),true);
});
test('tray changes, empty results, wins, incomplete and unsupported traces never become records',()=>{
 const {save,data}=profile(),valid=attempt(4);
 for(const override of [{won:true},{truncated:true},{unsupported:['unknown']},{active:0}]){
  assert.equal(save({...valid,result:{...valid.result,...override}}),false);
 }
 const prelit={...level,pieces:level.pieces.map((p,i)=>i===2?['target',6,7,0,7]:p)};
 const pieces=initial(prelit);
 pieces[1].rot=2;
 assert.equal(trace(pieces).active,1);
 const tray=encodePuzzleDraft(prelit,pieces,movable);
 assert.ok(tray);
 assert.equal(readBest(prelit,pieces,tray),null);
 assert.equal(readBest(level,valid.pieces,'{}'),null);
 assert.equal(data.size,0);
});
test('transfer verifies actual hits, upgrades records, preserves local ties, and never occupies a manual slot',()=>{
 const laptop=profile(),pc=profile();
 laptop.save(attempt(7));
 pc.save(attempt(4));
 laptop.data.set(variantKey(base,'A'),attempt(3).raw);
 const old=exportProgress(laptop),file=exportProgress(pc);
 const plan=planProgress(laptop,file);
 assert.deepEqual(plan.writes,[{key,prior:attempt(7).raw,next:attempt(4).raw}]);
 assert.equal(plan.stats.improved,1);
 applyProgress(laptop.storage,plan.writes);
 assert.equal(laptop.data.get(variantKey(base,'A')),attempt(3).raw);
 assert.equal(planProgress(laptop,old).writes.length,0);
 const other=profile();
 other.save(attempt(3));
 assert.equal(planProgress(other,file).writes.length,0);
 const fresh=profile(),first=planProgress(fresh,file);
 assert.equal(first.after.bests,1);
 assert.equal(first.after.variants,0);
 fresh.data.set(key,attempt(3).raw);
 assert.throws(()=>applyProgress(fresh.storage,first.writes),/transferStale/);
});
test('transfer rejects fabricated scores, mismatched levels and duplicate automatic entries',()=>{
 const source=profile(),target=profile();
 source.save(attempt(7));
 const copy=JSON.parse(exportProgress(source)),pack=copy.packs[0],entry=pack.bests[0];
 for(const invalid of [[{...entry,raw:attempt(4,8).raw,active:3}],[{...entry,base:'wrong'}],[entry,entry],null]){
  pack.bests=invalid;
  assert.throws(()=>planProgress(target,JSON.stringify(copy)),/transfer/);
 }
 assert.equal(target.data.size,0);
});
