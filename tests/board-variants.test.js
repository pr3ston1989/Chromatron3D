import test from 'node:test';
import assert from 'node:assert/strict';
import {compareLayouts,readVariant,saveableLayout,slots,variantKey,writeVariant} from '../src/board-variants.js';
import {draftKey,encodePuzzleDraft} from '../src/puzzle-drafts.js';
import {movable,trace} from '../src/optics.js';
import {mapBeams} from '../src/variant-map.js';
import {createPuzzlePieces} from '../src/puzzle-solver.js';
import {MASTER_LEVELS} from '../src/master-trials.js';
import {PARADOX_LEVELS} from '../src/paradox.js';
import {COUPLED_LEVELS} from '../src/coupling.js';

test('A opens the legacy checkpoint and no slot can overwrite a draft or another puzzle',()=>{
 const names=new Set();
 for(const pack of ['archive','original','paradox','coupling','paradox-r2']){
  for(let i=0;i<50;i++){
   const base=draftKey(pack,i);
   assert.equal(variantKey(base,'A'),base+'-checkpoint');
   names.add(base);
   for(const slot of slots)names.add(variantKey(base,slot));
  }
 }
 assert.equal(names.size,1000);
 assert.throws(()=>variantKey('level','D'));
});

test('differences mark both ends of a move, ignore identical tool swaps and include angles',()=>{
 const piece={type:'mirror',rot:0,color:0,inTray:false,x:1,y:1};
 const a=[piece,{...piece,x:2}];
 assert.equal(compareLayouts(a,a.slice().reverse()).changed,0);
 const b=[{...piece,x:3},{...piece,x:2,rot:3}];
 assert.deepEqual(compareLayouts(a,b).delta,new Set([16,17,18]));
 assert.equal(compareLayouts(a,[piece,{...piece,inTray:true}]).changed,1);
});

test('saved layouts for each authored challenge use live IDs, exact rays and coupled angles on reload',()=>{
 for(const level of [...MASTER_LEVELS,...PARADOX_LEVELS,...COUPLED_LEVELS]){
  const pieces=createPuzzlePieces(level);
  const step=level.solution.find(s=>!pieces[s.index].coupling);
  Object.assign(pieces[step.index],{x:step.x,y:step.y,rot:step.rot,inTray:false});
  const first=trace(pieces);
  const raw=saveableLayout(level,pieces,first);
  assert.ok(raw,JSON.stringify(level.title));
  const fresh=createPuzzlePieces(level);
  for(const p of fresh)p.id+=900;
  const initial=structuredClone(fresh);
  const {saved,result}=readVariant(level,fresh,raw);
  assert.deepEqual(initial,fresh);
  assert.equal(compareLayouts(initial,saved).changed,1);
  assert.equal(compareLayouts(pieces,saved).changed,0);
  assert.equal(result.active,first.active);
  assert.deepEqual([...mapBeams(result)],[...mapBeams(first)]);
  for(let i=0;i<saved.length;i++)assert.equal(saved[i].id,fresh[i].id);
  if(level.couplings?.length){
   const bad=JSON.parse(raw);
   const item=bad.items.find(i=>i.index===level.couplings[0].a);
   item.rot=(item.rot+1)%8;
   assert.equal(readVariant(level,fresh,JSON.stringify(bad)).invalid,true);
  }
 }
});

test('layout slots reject corrupt data, solved boards, incomplete traces and overlapping tools',()=>{
 const level={startMovablesInTray:true,pieces:[
  ['laser',0,1,2,1],['target',10,1,0,1],['mirror',2,3,0,0]
 ]};
 const pieces=createPuzzlePieces(level);
 pieces[2].inTray=false;
 assert.equal(saveableLayout(level,pieces,trace(pieces)),null);
 const solved=encodePuzzleDraft(level,pieces,movable);
 assert.equal(readVariant(level,pieces,solved).invalid,true);
 assert.equal(readVariant(level,pieces,null),null);
 assert.equal(readVariant(level,pieces,'{').invalid,true);
 pieces[2].y=1;
 assert.equal(saveableLayout(level,pieces,{truncated:true}),null);
 const raw=JSON.parse(encodePuzzleDraft(level,pieces,movable));
 raw.items[0].x=0;
 assert.equal(readVariant(level,pieces,JSON.stringify(raw)).invalid,true);
});

test('compare and save detects a second window and preserves the old value on a quota error',()=>{
 let value=null;
 const db={getItem:()=>value,setItem:(key,raw)=>{value=raw},removeItem:()=>{value=null}};
 assert.equal(writeVariant(db,'key',null,'one'),true);
 assert.equal(writeVariant(db,'key',null,'two'),false);
 assert.equal(writeVariant(db,'key','two',null),false);
 db.setItem=()=>{throw Error('quota')};
 assert.throws(()=>writeVariant(db,'key','one','two'),/quota/);
 assert.equal(value,'one');
 assert.equal(writeVariant(db,'key','one',null),true);
 assert.equal(value,null);
});

test('map combines opposing colours, keeps half-cell edges and does not edit the live trace',()=>{
 const a={x:0,y:0,nx:1,ny:1,color:2};
 const b={x:1,y:1,nx:0,ny:0,color:4};
 const end={x:0,y:0,nx:-.5,ny:-.5,color:4};
 const cross={x:0,y:1,nx:1,ny:0,color:1};
 assert.deepEqual([...mapBeams({segments:[a,b,cross],boundaryHits:[end]})],[{...a,color:6},cross,end]);
 assert.equal(a.color,2);
});
