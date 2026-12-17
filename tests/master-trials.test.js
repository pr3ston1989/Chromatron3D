import test from 'node:test';
import assert from 'node:assert/strict';
import {MASTER_LEVELS,MASTER_WORLDS,masterClue} from '../src/master-trials.js';
import {campaignWorld} from '../src/campaign-worlds.js';
import {PROTOTYPE_LEVELS} from '../src/levels.js';
import {trace} from '../src/optics.js';
import {createPuzzlePieces,verifyPuzzleSolution} from '../src/puzzle-solver.js';
import {contextualHint} from '../src/hint-assistant.js';
import {packFingerprint} from '../src/hint-economy.js';

test('five hand-authored trials have distinct settings, progress and optical toolkits',()=>{
 assert.equal(MASTER_LEVELS.length,5);
 assert.equal(new Set(MASTER_WORLDS).size,5);
 assert.notEqual(packFingerprint(MASTER_LEVELS),packFingerprint(PROTOTYPE_LEVELS));
 assert.equal(new Set(MASTER_LEVELS.map(l=>l.mechanics.slice().sort().join())).size,5);
 assert.equal(campaignWorld('master',5),null);
 for(const [i,l] of MASTER_LEVELS.entries()){
  assert.equal(campaignWorld('master',i).id,MASTER_WORLDS[i]);
  assert.ok(!l.sourceGame&&l.startMovablesInTray&&l.difficulty>=4);
  const initial=createPuzzlePieces(l);
  assert.equal(initial.filter(p=>p.inTray).length,l.solution.length);
  assert.equal(trace(initial).won,false);
  const {valid,result}=verifyPuzzleSolution(l,l.solution);
  assert.ok(valid,l.title.en);
  assert.ok(result.total>=8&&result.segments.length>=50);
  // No subset of the reference route should win, including cases where
  // removing two instruments reinstates a previously blocked line.
  for(let mask=0;mask<2**l.solution.length-1;mask++){
   const subset=l.solution.filter((_,k)=>mask&(1<<k));
   assert.ok(!verifyPuzzleSolution(l,subset).valid,l.title.en+' subset '+mask);
  }
 }
});

test('a later clue appears only after the relevant route is live',()=>{
 for(const [i,level] of MASTER_LEVELS.entries()){
  const pieces=createPuzzlePieces(level);
  const progress=[[0,1,2,3,4],[0,1,2],[0,1,2,3,4,5,6,8],[0,1,2,4,5,6],[0,1,2,3,4]][i];
  for(const n of progress){
   const m=level.solution[n];
   Object.assign(pieces[m.index],m,{inTray:false});
  }
  assert.equal(masterClue(level,pieces,trace(pieces),1),level.hints[2],level.title.en);
  assert.equal(masterClue(level,pieces,trace(pieces),2),null);
 }
});

test('solutions use two-way travel, three colour pairs, all three gates, entanglement and feedback',()=>{
 const [hinge,sums,veto,tides,loop]=MASTER_LEVELS.map(l=>verifyPuzzleSolution(l,l.solution).result);
 const edge=(r,x,y,nx,ny)=>r.segments.filter(s=>s.x===x&&s.y===y&&s.nx===nx&&s.ny===ny).map(s=>s.color);
 assert.deepEqual(edge(hinge,7,3,8,3),[4]);
 assert.deepEqual(edge(hinge,8,3,7,3),[2]);
 assert.deepEqual(new Set(sums.received.values()),new Set([1,2,3,4,5,6,7]));
 for(const [x,y,nx,ny,c] of [[3,3,4,4,1],[3,11,4,10,4],[12,10,11,9,2]])
  assert.deepEqual(edge(veto,x,y,nx,ny),[c]);
 assert.equal(tides.entangledPairs,1);
 assert.deepEqual(edge(tides,8,12,9,12),[4]);
 assert.deepEqual(edge(tides,3,1,2,1),[4]);
 assert.deepEqual(new Set(edge(loop,3,6,3,7)),new Set([1,2,4]));
});

for(const lang of ['pl','en'])test('expert hints lead to five wins without assuming tray IDs · '+lang,()=>{
 for(const level of MASTER_LEVELS){
  const pieces=createPuzzlePieces(level);
  for(const [index,p] of pieces.entries())p.id=index+801;
  const clue=step=>contextualHint(level,pieces,step,lang,level.solution);
  for(const stage of [1,2]){
   const opening=clue(stage);
   assert.equal(opening.body,level.hints[stage-1][lang]);
   assert.equal(opening.focus,null);
   assert.ok(!opening.preview);
  }
  for(let i=0;i<level.solution.length;i++){
   const {verified,preview,action,body}=clue(3);
   assert.ok(verified&&preview&&action.kind==='place',level.title.en+' move '+i);
   assert.doesNotMatch(body,/undefined|NaN/);
   const item=pieces.find(p=>p.id===action.pieceId);
   assert.ok(item.inTray&&item.type===preview.type);
   const equivalent=pieces.findLast(p=>p.inTray&&p.type===item.type);
   Object.assign(equivalent,preview,{inTray:false});
   for(const stage of [1,2])assert.doesNotMatch(clue(stage).body,/undefined|NaN/);
  }
  assert.ok(trace(pieces).won,level.title.en);
  assert.equal(masterClue(level,pieces,trace(pieces),1),null);
 }
});
