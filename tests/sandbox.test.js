import test from 'node:test';
import assert from 'node:assert/strict';
import {editScene,simulateScene,workbench,encodeScene,decodeScene} from '../src/sandbox.js';
import {labTypes} from '../src/optical-lab.js';

test('sandbox round-trips every instrument and keeps linked mirrors atomic during replace, rotate and undo',()=>{
 const bench=workbench();
 for(const [i,type] of labTypes.entries()){
  bench.edit(editScene(bench.board,i%14,Math.floor(i/14),{type,rot:1,color:2,anchor:{x:14,y:14,rot:6}}));
 }
 const before=bench.board;
 assert.deepEqual(decodeScene(encodeScene(before)),before);
 const pair=before.filter(p=>p.link!==undefined);
 assert.equal(pair.length,2);
 bench.edit(editScene(before,14,14,1));
 const changed=bench.board.filter(p=>p.link!==undefined);
 assert.deepEqual(changed.map(p=>p.rot),[7,0]);
 assert.equal(simulateScene(bench.board).saved.filter(p=>p.coupling).length,2);
 bench.edit(editScene(bench.board,14,14,'erase'));
 assert.equal(bench.board.length,before.length-2);
 bench.back();bench.back();assert.deepEqual(bench.board,before);
 bench.forward();assert.deepEqual(bench.board.filter(p=>p.link!==undefined),changed);
});
test('sandbox rejects overlapping cells, bad bounds, incomplete pairs and unrelated files',()=>{
 for(const bad of [{pieces:[['laser',15,0,0,1]]},{pieces:[['laser',1,1,1,1],['wall',1,1,1,1]]},
  {pieces:[['mirror',0,0,0,0]],pairs:[[0,1]]},{levels:[]}])
  assert.throws(()=>decodeScene(JSON.stringify([bad])));
});
