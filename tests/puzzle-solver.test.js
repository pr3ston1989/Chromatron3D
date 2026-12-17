import test from 'node:test';
import assert from 'node:assert/strict';
import {validateLevels,PROTOTYPE_LEVELS} from '../src/levels.js';
import {createPuzzlePieces,verifyPuzzleSolution,solvePuzzle} from '../src/puzzle-solver.js';
import {contextualHint} from '../src/hint-assistant.js';
import {trace} from '../src/optics.js';

test('a half-turned splitter already doing its job is left alone',()=>{
 const level={pieces:[['laser',1,7,2,1],['target',12,7,0,1],['target',10,3,0,1],
  ['splitter',7,7,1,0],['mirror',7,3,5,0]]};
 const plan=[{index:3,x:7,y:7,rot:1},{index:4,x:7,y:3,rot:5}];
 const pieces=createPuzzlePieces(level);
 Object.assign(pieces[3],{rot:5,inTray:false});
 const before=structuredClone(pieces);
 const hint=contextualHint(level,pieces,3,'pl',plan);
 assert.deepEqual(hint.focus,{x:7,y:3});
 assert.equal(hint.preview.type,'mirror');
 assert.deepEqual(pieces,before);
 Object.assign(pieces[4],hint.preview,{inTray:false});
 assert.equal(trace(pieces).won,true);
});

test('a relocated filter is retained only if the resulting full plan still wins',()=>{
 const level={pieces:[['laser',0,7,2,7],['target',9,3,0,1],['filter',3,7,0,1],['mirror',9,7,1,0]]};
 const plan=[{index:2,x:3,y:7,rot:0},{index:3,x:9,y:7,rot:1}];
 const pieces=createPuzzlePieces(level);
 Object.assign(pieces[2],{x:6,inTray:false});
 assert.deepEqual(contextualHint(level,pieces,3,'pl',plan).focus,{x:9,y:7});
 pieces[2].x=12;
 assert.deepEqual(contextualHint(level,pieces,3,'pl',plan).focus,{x:3,y:7});
});

test('opening clues give way to a verified alternative that preserves the player’s first bend',()=>{
 const level=validateLevels(PROTOTYPE_LEVELS)[1];
 const pieces=createPuzzlePieces(level);
 for(const p of pieces)p.inTray=false;
 for(const lang of ['pl','en'])for(const step of [1,2]){
  assert.equal(contextualHint(level,pieces,step,lang,level.solution).body,level.hints[step-1][lang]);
 }
 Object.assign(pieces[3],{x:4,y:9,rot:1});
 const before=structuredClone(pieces);
 const ask=step=>contextualHint(level,pieces,step,'pl',level.solution);
 assert.match(ask(1).body,/Zostaw pierwsze odbicie/);
 assert.match(ask(2).body,/gwiazdka/);
 assert.deepEqual(ask(2).focus,{x:4,y:4});
 assert.match(ask(3).instruction,/\(9, 11\).*\(4, 4\).*225°/);
 assert.deepEqual(pieces,before);
 const blocked={...level,pieces:[...level.pieces,['wall',4,4,0,0]]};
 const obstacle=createPuzzlePieces(blocked).at(-1);
 const fallback=contextualHint(blocked,[...pieces,obstacle],3,'pl',level.solution);
 assert.notDeepEqual(fallback.focus,{x:4,y:4});
 Object.assign(pieces[4],{x:4,y:4,rot:5});
 assert.equal(trace(pieces).won,true);
});

test('a correctly angled splitter one cell early slides directly to the second receiver line',()=>{
 const level=validateLevels(PROTOTYPE_LEVELS)[7],pieces=createPuzzlePieces(level);
 Object.assign(pieces[3],{x:6,y:8,rot:1,inTray:false});
 const ask=step=>contextualHint(level,pieces,step,'en',level.solution);
 assert.match(ask(1).body,/Keep the splitter angle/);
 assert.match(ask(2).body,/crystal should light up/);
 assert.match(ask(3).instruction,/from \(6, 8\) to \(7, 8\).*45°/);
 pieces[3].x=7;
 assert.equal(trace(pieces).won,true);
});

test('without a solution, explain a completely blocked filter without inventing a move',()=>{
 const level=validateLevels(PROTOTYPE_LEVELS)[2],pieces=createPuzzlePieces(level);
 pieces[2].inTray=false;
 const second=contextualHint(level,pieces,2,'pl');
 assert.match(contextualHint(level,pieces,1,'pl').body,/Porównaj kolor/);
 assert.match(second.body,/brakuje barwy/);
 assert.equal(second.verified,false);
 assert.equal(second.focus,null);
 assert.doesNotMatch(second.body,/°|\(\d/);
});

test('every bundled demonstration has a machine-verified complete solution',()=>{
 const all=validateLevels(PROTOTYPE_LEVELS);
 assert.equal(all.length,8);
 for(const [i,level] of all.entries()){
  assert.ok(Array.isArray(level.solution),String(i));
  const check=verifyPuzzleSolution(level,level.solution);
  assert.equal(check.valid,true,'solution '+(i+1));
  const solved=solvePuzzle(level);
  assert.equal(solved.status,'solved');
  assert.equal(solved.method,'verified-authored');
  assert.deepEqual(solved.solution,level.solution);
 }
});
test('bad hints and overlapping optics can never pass as verified solutions',()=>{
 const [level]=validateLevels(PROTOTYPE_LEVELS);
 assert.equal(verifyPuzzleSolution(level,[{index:2,x:7,y:7,rot:0}]).valid,false);
 assert.equal(verifyPuzzleSolution(level,[{index:2,x:2,y:7,rot:1}]).reason,'collision');
 assert.equal(verifyPuzzleSolution(level,[{index:0,x:7,y:7,rot:1}]).valid,false);
});
test('bounded search solves an unannotated one-mirror optics puzzle',()=>{
 const [level]=validateLevels([{title:'Simple',pieces:[
  ['laser',2,7,2,4],['target',7,3,0,4],['mirror',7,11,0,0]
 ]}]);
 const found=solvePuzzle(level,{maxChecks:5000});
 assert.equal(found.status,'solved');
 assert.ok(found.checks<=5000);
 assert.equal(verifyPuzzleSolution(level,found.solution).valid,true);
});
test('puzzles exceeding maxMovables report complex status',()=>{
 const pieces=[['laser',1,7,2,1],['target',12,7,0,4],
  ...[[1,1],[2,2],[3,3],[4,4],[5,5]].map(([x,y])=>['mirror',x,y,0,0])];
 const [level]=validateLevels([{title:'Many optics',pieces}]);
 const result=solvePuzzle(level,{maxMovables:4});
 assert.equal(result.status,'complex');
 assert.equal(result.solution,null);
});
test('bounded search solves a puzzle with three movable mirrors',()=>{
 // Laser shoots east from (1,7). Three mirrors must route beam:
 //   (1,7)→E to mirror at (5,7) rot=1 →N to mirror at (5,3) rot=5 →E
 //   to mirror at (10,3) rot=7 →S to target at (10,10).
 const pieces=[
  ['laser',1,7,2,4],['target',10,10,0,4],
  ['mirror',5,12,0,0],['mirror',5,14,0,0],['mirror',10,14,0,0]
 ];
 const [level]=validateLevels([{title:'Three mirrors',pieces}]);
 const found=solvePuzzle(level,{maxChecks:80000,maxMovables:4});
 assert.equal(found.status,'solved');
 assert.equal(found.solution.length,3);
 assert.equal(verifyPuzzleSolution(level,found.solution).valid,true);
});
test('state-aware progressive hints use current colors, validate next step and never fabricate',()=>{
 const [level]=validateLevels(PROTOTYPE_LEVELS);
 const pieces=createPuzzlePieces(level),result=trace(pieces);
 assert.equal(result.won,false);
 const first=contextualHint(level,pieces,1,'pl',null);
 assert.match(first.body,/Rezonator/);
 const second=contextualHint(level,pieces,2,'en',level.solution);
 assert.equal(second.verified,true);
 assert.deepEqual(second.focus,{x:7,y:7});
 const third=contextualHint(level,pieces,3,'pl',level.solution);
 assert.equal(third.verified,true);
 assert.match(third.body,/\(7, 7\)/);
 const notVerified=contextualHint(level,pieces,3,'en',null);
 assert.equal(notVerified.verified,false);
 assert.match(notVerified.body,/No verified solution/);
});

test('verified clues pick the first reachable optic before a downstream move in the stored solution',()=>{
 const level={pieces:[['laser',1,7,2,1],['target',11,3,0,1],
  ['mirror',8,3,5,0],['mirror',8,7,1,0]]};
 const solution=[{index:2,x:8,y:3,rot:5},{index:3,x:8,y:7,rot:1}];
 assert.ok(verifyPuzzleSolution(level,solution).valid);
 const pieces=createPuzzlePieces(level);
 const clue=contextualHint(level,pieces,1,'en',solution);
 assert.match(clue.body,/red beam travelling right/i);
 assert.match(clue.body,/red up/i);
 assert.equal(clue.focus,null);
 const exact=contextualHint(level,pieces,3,'pl',solution);
 assert.deepEqual(exact.focus,{x:8,y:7});
 // Player chose the other identical mirror and set it correctly upstream.
 Object.assign(pieces[2],{x:8,y:7,rot:1,inTray:false});
 assert.deepEqual(contextualHint(level,pieces,3,'pl',solution).focus,{x:8,y:3});
 Object.assign(pieces[3],{x:8,y:3,rot:0,inTray:false});
 const rotate=contextualHint(level,pieces,3,'en',solution);
 assert.match(rotate.body,/Rotate.*225° \(3 × left\)/);
 assert.equal(rotate.instruction,rotate.body);
});

test('an extra tool interrupting the verified route is removed before a downstream placement',()=>{
 const level={pieces:[['laser',1,7,2,1],['target',7,3,0,1],
  ['mirror',7,7,1,0],['filter',4,7,0,4]]};
 const plan=[{index:2,x:7,y:7,rot:1}],pieces=createPuzzlePieces(level);
 pieces[3].inTray=false;
 assert.ok(verifyPuzzleSolution(level,plan).valid);
 const clue=contextualHint(level,pieces,3,'en',plan);
 assert.match(clue.body,/Return FILTER.*Blue.*tray/);
 assert.deepEqual(clue.focus,{x:4,y:7});
});

test('a verified clue can move a tool already used off the winning path',()=>{
 const [level]=validateLevels(PROTOTYPE_LEVELS);
 const pieces=createPuzzlePieces(level);
 const mirror=pieces.find(p=>p.type==='mirror');
 Object.assign(mirror,{x:5,y:10,inTray:false});
 const hint=contextualHint(level,pieces,3,'en',level.solution);
 assert.match(hint.body,/from \(5, 10\) to \(7, 7\)/);
 assert.deepEqual(hint.focus,{x:7,y:7});
 const experiment=contextualHint(level,pieces,2,'en',level.solution);
 assert.match(experiment.body,/Check for Blue up/);
});
