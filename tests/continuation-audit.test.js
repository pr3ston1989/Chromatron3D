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
