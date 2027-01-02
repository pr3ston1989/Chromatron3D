import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createScorekeeper,clockLabel,readRecord,totals} from '../src/player-records.js';
import {waveTiming,createVictoryFX} from '../src/victory-vfx.js';

function setup(){
 const data=new Map();
 let now=0;
 const keeper=createScorekeeper(()=>now);
 const db={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 keeper.resume(db,'p1',null);keeper.focus(true);
 return {db,keeper,advance:n=>now+=n};
}
test('records exclude the menu, pause on blur, keep a resumed draft and score a win exactly once',()=>{
 const {db,keeper:k,advance}=setup();
 k.move();advance(1200);k.focus(false);advance(20000);k.focus(true);advance(250);
 k.save('draft');advance(1000);k.resume(db,'p1','draft');advance(1900);k.move();
 assert.equal(k.finish().ms,3350);
 assert.equal(k.finish(),null);
 const r=readRecord(db,'p1');
 assert.deepEqual(r,{wins:1,moves:2,ms:3350,clean:true,best:2,fastest:3350});
 assert.equal(clockLabel(3600000),'60:00');
 k.reset();advance(2540);k.move();k.hint();assert(k.finish().newBest);
 assert.deepEqual(totals([readRecord(db,'p1')]),{levels:1,clean:1,moves:3,ms:5890,wins:2});
});
test('unknown layouts, old checkpoints and history branches cannot fabricate clean records',()=>{
 const {db,keeper:k}=setup();
 k.move();k.hint();k.save('a');k.resume(db,'p1','b');
 k.move();assert.equal(k.finish().ranked,false);
 k.reset();k.move(true);k.move();assert.equal(k.finish().ranked,false);
 assert.equal(readRecord(db,'p1').best,0);
 k.reset();k.hint();k.move();k.finish();assert.equal(readRecord(db,'p1').clean,false);
 k.reset();k.move();k.finish();assert.equal(readRecord(db,'p1').clean,true);
});
test('the completion wave uses one instanced draw and the last input at each crystal',()=>{
 const pieces=[{type:'target',x:3,y:7,color:1},{type:'target',x:4,y:7,color:5},
  {type:'target',x:1,y:2,color:0},{type:'wall',x:4,y:5}];
 const edges=[4,3,4,5].map(nx=>({nx,ny:7}));
 assert.deepEqual(waveTiming(pieces,edges).map(r=>r.delay),[.16,.24,.32]);
 const world=new THREE.Group();
 const v=createVictoryFX(THREE,world,pieces,['',0xff2020,0,0,0,0xff55ff],(x,z,y)=>new THREE.Vector3(x,y,z),edges);
 assert.equal(world.children.length,1);
 assert.equal(world.children[0].geometry.instanceCount,3);
 assert(v.update(.5));assert(!v.update(1.4));v.dispose();
 assert.equal(world.children.length,0);
});
