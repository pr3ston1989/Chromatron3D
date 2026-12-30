import test from 'node:test';
import assert from 'node:assert/strict';
import {boardDraft,findContinuation,fitsRoute} from '../src/continuation.js';
import {createPuzzlePieces,verifyPuzzleSolution} from '../src/puzzle-solver.js';
import {contextualHint} from '../src/hint-assistant.js';
import {trace} from '../src/optics.js';
import {MASTER_LEVELS} from '../src/master-trials.js';

const level={
 pieces:[['laser',0,3,2,1],['target',13,9,0,1],['laser',0,12,2,2],['target',12,10,0,2],
  ['mirror',5,3,7,0],['mirror',5,9,3,0],['mirror',12,12,1,0]],
 solution:[{index:4,x:5,y:3,rot:7},{index:5,x:5,y:9,rot:3},{index:6,x:12,y:12,rot:1}]
};
function position(moves){
 const pieces=createPuzzlePieces(level);
 for(const p of pieces)p.id+=70;
 for(const {index,...pose} of moves)Object.assign(pieces[index],pose,{inTray:false});
 return pieces;
}
const pair=[{index:6,x:8,y:3,rot:7},{index:4,x:8,y:9,rot:3}];

test('the guide keeps a working pair of shifted bends even when neither is a valid single substitution',()=>{
 assert.ok(verifyPuzzleSolution(level,level.solution).valid);
 for(const m of level.solution.slice(0,2))
  assert.ok(!verifyPuzzleSolution(level,level.solution.map(v=>v===m?{...v,x:8}:v)).valid);
 const pieces=position(pair),copy=structuredClone(pieces);
 for(const lang of ['pl','en']){
  for(const step of [1,2,3]){
   const hint=contextualHint(level,pieces,step,lang,level.solution);
   assert.ok(hint.verified&&hint.alternative);
   if(step===3){
    assert.deepEqual(hint.focus,{x:12,y:12});
    assert.equal(hint.action.pieceId,pieces[5].id);
    assert.equal(hint.preview.rot,1);
   }
  }
 }
 assert.deepEqual(pieces,copy);
});

test('one and two piece completions use the actual first reflection and verify every suggested move',()=>{
 for(const draft of [pair,pair.slice(0,1)]){
  const original=structuredClone(draft);
  const answer=findContinuation({pieces:level.pieces},draft);
  assert.equal(answer.status,'solved');
  assert.ok(fitsRoute(level,draft,answer.solution));
  assert.ok(!fitsRoute(level,draft,level.solution));
  assert.ok(verifyPuzzleSolution(level,answer.solution).valid);
  assert.deepEqual(draft,original);
  const pieces=position(draft);
  for(let i=0;i<3-draft.length;i++){
   const h=contextualHint(level,pieces,3,'pl',answer.solution,trace(pieces),true);
   assert.equal(h.action.kind,'place');
   Object.assign(pieces.find(p=>p.id===h.action.pieceId),h.preview,{inTray:false});
  }
  assert.ok(trace(pieces).won);
 }
});

test('one turn, removal and spare optics can finish a board larger than the opening solver cap',()=>{
 const big={...level,pieces:[...level.pieces,['filter',1,5,0,4],['filter',2,5,0,2]]};
 const wrong=[...pair,{index:5,x:12,y:12,rot:0}];
 const answer=findContinuation(big,wrong);
 assert.deepEqual(answer.solution.at(-1),{index:5,x:12,y:12,rot:1});
 assert.ok(verifyPuzzleSolution(big,answer.solution).valid);
 const blocked=[...answer.solution,{index:7,x:1,y:3,rot:0},{index:8,x:2,y:5,rot:0}];
 const removal=findContinuation(big,blocked);
 assert.ok(verifyPuzzleSolution(big,removal.solution).valid);
 assert.equal(removal.solution.length,4);
 assert.ok(!removal.solution.some(m=>m.index===7));
 assert.ok(!fitsRoute(big,[blocked.at(-1)],[{...blocked.at(-1),index:7}]));
 assert.ok(fitsRoute(big,[pair[0]],[{...pair[0],index:5}]));
});

test('sliding the first mirror can preserve a longer route with three missing pieces',()=>{
 const long={...level,pieces:[...level.pieces,['laser',1,1,2,4],['target',3,2,0,4],['mirror',3,1,7,0]],
  solution:[...level.solution,{index:9,x:3,y:1,rot:7}]};
 const draft=[pair[0]];
 const answer=findContinuation(long,draft,{maxChecks:12});
 assert.equal(answer.status,'solved');
 assert.ok(verifyPuzzleSolution(long,answer.solution).valid);
 assert.ok(fitsRoute(long,draft,answer.solution));
 assert.deepEqual(answer.solution[1],{...level.solution[1],x:8});
});

test('moving an optic tests the light exposed by lifting it first',()=>{
 const draft=[...pair,{index:5,x:1,y:12,rot:1}];
 const answer=findContinuation(level,draft);
 assert.equal(answer.status,'solved');
 assert.deepEqual(answer.solution.at(-1),{index:5,x:12,y:12,rot:1});
 assert.ok(fitsRoute(level,pair,answer.solution));
});

test('expert 7 can finish with an off-ray exit and a player-oriented entry portal',()=>{
 const level=MASTER_LEVELS[6],pieces=createPuzzlePieces(level);
 const portals=level.solution.filter(m=>pieces[m.index].type==='mobileTeleporter');
 const [entry,exit]=portals;
 for(const m of level.solution)if(m!==exit)Object.assign(pieces[m.index],m,{inTray:false});
 pieces[entry.index].rot=1;
 const actual=trace(pieces);
 assert.ok(!actual.won);
 assert.ok(!actual.segments.some(s=>s.nx===exit.x&&s.ny===exit.y));
 // A cell search can miss this exit. Rechecking the entire reference
 // with the player's portal pose must keep it in both language guides.
 for(const lang of ['pl','en']){
  const h=contextualHint(level,pieces,3,lang,level.solution,actual);
  assert.ok(h.alternative&&h.verified);
  assert.equal(h.action.kind,'place');
  assert.deepEqual(h.focus,{x:exit.x,y:exit.y});
  assert.equal(h.preview.type,'mobileTeleporter');
 }
 Object.assign(pieces[exit.index],exit,{inTray:false});
 assert.ok(trace(pieces).won);
});

test('empty budget, collisions and an incomplete search do not certify a position',()=>{
 const draft=boardDraft(position(pair));
 assert.equal(draft.length,2);
 for(const maxChecks of [0,1,3]){
  const failed=findContinuation(level,draft,{maxChecks});
  assert.deepEqual(failed,{status:'budget',solution:null,checks:maxChecks});
 }
 assert.equal(findContinuation(level,draft,{maxEdges:2}).status,'budget');
 assert.equal(findContinuation(level,[...draft,draft[0]]).status,'unsupported');
 const impossible={pieces:[['laser',1,3,2,1],['target',1,1,0,2],['mirror',2,3,0,0]]};
 const miss=findContinuation(impossible,[{index:2,x:2,y:3,rot:0}]);
 assert.equal(miss.status,'incomplete');
 assert.equal(miss.solution,null);
});
