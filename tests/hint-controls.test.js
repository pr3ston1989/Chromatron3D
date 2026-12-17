import test from 'node:test';
import assert from 'node:assert/strict';
import {cellAddress,guideCue,turnLabel,turnSteps} from '../src/hint-controls.js';

test('guide and inspector use logical coordinates including the outermost cells',()=>{
 assert.equal(cellAddress({x:0,y:14}),'0, 14');
 assert.equal(cellAddress({x:7,y:3}),'7, 3');
});

test('filter guidance distinguishes channels and accepts an equivalent tray copy',()=>{
 const part={type:'filter',color:4,id:8,inTray:true,rot:0};
 const hint={action:{pieceId:8,kind:'place'},preview:{...part,rot:7}};
 for(const other of [null,{...part,id:5,color:1},{...part,id:9,inTray:false}]){
  assert.deepEqual(guideCue(hint,other,false),{pick:8,slot:'filter:4'});
 }
 assert.deepEqual(guideCue(hint,{...part,id:3},false),{control:'turn-left',trayTurns:-1});
 assert.deepEqual(guideCue(hint,{...part,rot:7},false),{});
 assert.deepEqual(guideCue(null,part,false),{});
});

test('board guidance tracks identity even for identical mirrors',()=>{
 const hint={action:{pieceId:1,kind:'move'}};
 assert.equal(guideCue(hint,{id:2},false).pick,1);
 assert.equal(guideCue(hint,{id:1},false).control,'relocate');
 assert.deepEqual(guideCue(hint,{id:1},true),{});
});

test('all 64 rotations lead to the verified angle within four detents',()=>{
 for(let rot=0;rot<8;rot++)for(let to=0;to<8;to++){
  const steps=turnSteps(rot,to);
  assert.ok(Math.abs(steps)<=4);
  assert.equal((rot+steps+8)%8,to);
  const hint={action:{kind:'turn',pieceId:1},preview:{rot:to}};
  const {control}=guideCue(hint,{id:1,rot},false);
  assert.equal(control,steps===0?undefined:steps>0?'turn-right':'turn-left');
 }
 assert.equal(turnLabel(turnSteps(0,6),'pl'),'2 × w lewo');
 assert.equal(turnLabel(turnSteps(7,0),'en'),'1 × right');
});
