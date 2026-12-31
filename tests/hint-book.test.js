import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHintBook,preparedRoutes} from '../src/hint-book.js';
import {contextualHint} from '../src/hint-assistant.js';
import {createPuzzlePieces,verifyPuzzleSolution} from '../src/puzzle-solver.js';
import {MASTER_LEVELS} from '../src/master-trials.js';
import {PARADOX_LEVELS} from '../src/paradox.js';
import {COUPLED_LEVELS} from '../src/coupling.js';
import {crossFeed} from '../scripts/coupling-detours.mjs';
import {paradoxDetours} from '../scripts/paradox-detours.mjs';

test('runtime has no solver worker or search entry point',()=>{
 const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 assert.doesNotMatch(source,/solver-worker|findContinuation|requestContinuation|solvePuzzle\(/);
});
for(const [id,levels] of Object.entries({master:MASTER_LEVELS,paradox:PARADOX_LEVELS,coupling:COUPLED_LEVELS})){
 test(id+' book contains only complete solutions and starts on the authored route',()=>{
  let alternatives=0;
  for(const [i,level] of levels.entries()){
   const book=createHintBook(level,id,i);
   const pieces=createPuzzlePieces(level);
   const initial=book.select(pieces);
   assert.equal(initial.moves,level.solution);
   assert.equal(initial,book.current());
   for(const moves of preparedRoutes(level,id,i)){
    const check=verifyPuzzleSolution(level,moves);
    assert.ok(check.valid,id+' '+(i+1));
    if(moves!==level.solution){
     alternatives++;
     for(const lang of ['pl','en']){
      const hint=contextualHint(level,pieces,3,lang,moves,null,true,check);
      assert.ok(hint.verified&&hint.instruction&&hint.alternative,id+' '+(i+1));
     }
    }
   }
   for(const lang of ['pl','en'])for(const stage of [1,2,3]){
    const hint=contextualHint(level,pieces,stage,lang,initial.moves,null,false,initial.check);
    assert.ok(hint.verified&&hint.body,id+' '+(i+1));
    if(stage===3)assert.ok(hint.instruction);
   }
  }
  assert.ok(alternatives>=100);
 });
}

test('reopening matches known paths without changing the saved route between turns',()=>{
 const specs=[['coupling',4,crossFeed()],['paradox',11,Array.from(paradoxDetours())
  .find(x=>x.number===12&&x.level.pieces[x.draft[0].index][0]==='spectralSwitch')]];
 for(const [id,i,{level,draft}] of specs){
  const book=createHintBook(level,id,i),pieces=createPuzzlePieces(level);
  for(const m of draft)Object.assign(pieces[m.index],m,{inTray:false});
  const route=book.select(pieces);
  assert.ok(route.alternative);
  const piece=pieces[draft[0].index];
  piece.rot=(piece.rot+1)%8;
  assert.equal(book.current(),route);
  assert.equal(book.select(createPuzzlePieces(level)).moves,level.solution);
 }
});

test('imports cannot acquire a book entry by name or buy a move for an unverified solution',()=>{
 const level=MASTER_LEVELS[0];
 assert.deepEqual(preparedRoutes(level,'imported',0),[level.solution]);
 for(const solution of [null,[],[{index:-1,x:0,y:0,rot:0}]]){
  const book=createHintBook({...level,solution},'imported',0);
  assert.equal(book.select(createPuzzlePieces(level)),null);
  assert.equal(book.current(),null);
 }
});
