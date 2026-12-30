import test from 'node:test';
import assert from 'node:assert/strict';
import {checkEndings,regressions} from '../scripts/audit-continuations.mjs';

test('alternative audit replays both languages and keeps all board data out of reports',()=>{
 const level={sourceGame:4,pieces:[['laser',0,3,2,1],['target',13,9,0,1],
  ['laser',0,12,2,2],['target',12,10,0,2],
  ['mirror',5,3,7,0],['mirror',5,9,3,0],['mirror',12,12,1,0]],
  solution:[{index:4,x:5,y:3,rot:7},{index:5,x:5,y:9,rot:3},{index:6,x:12,y:12,rot:1}]};
 const original=structuredClone(level);
 const rows=checkEndings(level,612);
 assert.deepEqual(level,original);
 assert.deepEqual(rows.map(row=>row.id),['612-2','612-3']);
 for(const row of rows){
  assert.deepEqual(Object.keys(row).sort(),['checks','id','missing','preserved','status']);
  assert.ok(row.status==='solved'&&row.preserved);
 }
 assert.deepEqual(regressions(rows,rows.slice().reverse()),[]);
 assert.deepEqual(regressions(rows,[rows[1]]),['612-2']);
 assert.deepEqual(regressions(rows,[{...rows[0],preserved:false},rows[1]]),['612-2']);
 const broken={...rows[1],status:'budget',preserved:false};
 assert.deepEqual(regressions([{...rows[1],preserved:false}],[broken]),['612-3']);
});

test('optional four-piece audit closes the loop on the first Expert board',async()=>{
 const {MASTER_LEVELS}=await import('../src/master-trials.js');
 const rows=checkEndings(MASTER_LEVELS[0],601,[4]);
 assert.equal(rows.length,1);
 assert.equal(rows[0].id,'601-4');
 assert.ok(rows[0].status==='solved'&&rows[0].preserved);
});

test('late gates and colour converters finish without touching the live Expert draft',async()=>{
 const {MASTER_LEVELS}=await import('../src/master-trials.js');
 for(const id of [603,610,616,627,629,631,636,643]){
  const rows=checkEndings(MASTER_LEVELS[id-601],id,[2]);
  assert.equal(rows.length,1);
  assert.ok(rows[0].status==='solved'&&rows[0].preserved,id+' lost draft');
 }
});

test('a new hint request after a real detour keeps off-reference optics',async()=>{
 const {MASTER_LEVELS}=await import('../src/master-trials.js');
 const rows=checkEndings(MASTER_LEVELS[3],604,[2,3,4],true);
 assert.deepEqual(new Set(rows.map(r=>r.missing)),new Set([1,2,3]));
 for(const r of rows){
  assert.deepEqual(Object.keys(r).sort(),['checks','id','missing','preserved','status']);
  assert.ok(r.status==='solved'&&r.preserved);
 }
});

test('four missing instruments can feed separate gates within the normal budget',async()=>{
 const {MASTER_LEVELS}=await import('../src/master-trials.js');
 for(const id of [603,623,627,631,643,649,650]){
  const rows=checkEndings(MASTER_LEVELS[id-601],id,[3,4]);
  assert.equal(rows.length,2);
  assert.ok(rows.every(r=>r.status==='solved'&&r.preserved),id+' failed to complete');
 }
});

test('the live port pass respects tiny worker budgets',async()=>{
 const {MASTER_LEVELS}=await import('../src/master-trials.js');
 const {findContinuation}=await import('../src/continuation.js');
 const {verifyPuzzleSolution}=await import('../src/puzzle-solver.js');
 const level={...MASTER_LEVELS[42],solution:null};
 for(const n of [2,3,4]){
  const order=p=>(p.index+643)*31%67;
  const draft=MASTER_LEVELS[42].solution.slice().sort((a,b)=>order(a)-order(b)).slice(n);
  for(const maxChecks of [1,8,32]){
   const result=findContinuation(level,draft,{maxChecks});
   assert.ok(result.checks<=maxChecks);
   if(result.status==='solved'){
    assert.ok(verifyPuzzleSolution(level,result.solution).valid);
   }else{
    assert.equal(result.status,'budget');
    assert.equal(result.solution,null);
   }
  }
 }
});

test('resume a partial double bend only while budget remains and keep the player’s draft',async()=>{
 const {makeFallback}=await import('../src/lit-routes.js');
 const {createPuzzlePieces,verifyPuzzleSolution}=await import('../src/puzzle-solver.js');
 const level={sourceGame:4,pieces:[['laser',0,3,2,1],['target',13,9,0,1],
  ['laser',0,12,2,2],['target',12,10,0,2],['laser',1,1,2,4],['target',8,2,0,4],
  ...Array(4).fill(['mirror',0,0,0,0])]};
 const draft=[{index:8,x:12,y:12,rot:1}];
 const setup=[...draft,{index:9,x:8,y:1,rot:7},{index:6,x:5,y:3,rot:7}];
 const before=structuredClone(setup);
 const pieces=createPuzzlePieces(level),targets=pieces.filter(p=>p.type==='target');
 let checks=0;
 const probe=moves=>{checks++;return verifyPuzzleSolution(level,moves)};
 const search=makeFallback({pieces,targets,draft,left:3,signature:JSON.stringify,
  score:()=>0,probe,additions:()=>[]});
 const partial=verifyPuzzleSolution(level,setup);
 assert.equal(partial.valid,false);
 search.remember(setup,partial.result);
 assert.equal(search.resume(()=>false),undefined);
 assert.equal(checks,0);
 const route=search.resume(()=>checks<56);
 assert.ok(verifyPuzzleSolution(level,route).valid);
 assert.deepEqual(setup,before);
 assert.deepEqual(route.slice(0,setup.length),before);
});
