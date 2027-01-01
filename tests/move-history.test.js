import test from 'node:test';
import assert from 'node:assert/strict';
import {captureFrame,findHit,reached,stepChanges,takeSteps,targetChanges,timeline} from '../src/move-history.js';
import {movable,trace} from '../src/optics.js';
import {COUPLED_LEVELS} from '../src/coupling.js';
import {attachment,otherAngle,validPairs} from '../src/mirror-links.js';

test('a jump across the full undo limit keeps the exact ordering of past and future',()=>{
 const frames=Array.from({length:101},(_,n)=>({pieces:[n]}));
 const past=frames.slice(0,100),future=[];
 assert.equal(takeSteps(past,future,frames[100],101),null);
 assert.equal(takeSteps(past,future,frames[100],0),null);
 assert.equal(takeSteps(past,future,frames[100],2.5),null);
 assert.deepEqual(takeSteps(past,future,frames[100],100),[0]);
 assert.equal(past.length,0);
 assert.deepEqual(takeSteps(future,past,frames[0],76),[76]);
 assert.deepEqual(timeline(past,frames[76],future).frames,frames);
 assert.deepEqual(takeSteps(past,future,frames[76]),[75]);
 assert.deepEqual(takeSteps(future,past,frames[75],25),[100]);
 assert.deepEqual(past,frames.slice(0,100));
 assert.equal(future.length,0);
});

test('same score can mean a completely different set of matched receivers, including dark goals',()=>{
 const red={id:1,color:1},dark={id:2,color:0};
 const a={active:1,received:new Map([[1,1],[2,2]])};
 const b={active:1,received:new Map([[1,5]])};
 const view=timeline([a],b,[a]);
 assert.equal(view.peak,1);
 assert.equal(findHit(view,red),0);
 assert.equal(findHit(view,dark),1);
 assert.deepEqual(targetChanges([red,dark],a,b),{gained:[2],lost:[1]});
 assert.equal(findHit(timeline([],b,[b,a]),red),1);
 assert.equal(findHit(timeline([],b,[]),red),null);
});

test('an incomplete trace gives no false match, even for an unlit receiver',()=>{
 const incomplete={active:2,received:new Map(),unsupported:[],truncated:true};
 for(const result of [incomplete,{...incomplete,truncated:false,unsupported:['unknown']}]){
  const frame=captureFrame([],result);
  assert.equal(timeline([],frame,[]).peak,null);
  assert.equal(reached(frame,{id:5,color:0}),false);
  assert.equal(targetChanges([],frame,frame),null);
 }
});

test('reviewing rotations keeps the live pieces independent and retains no beam geometry',()=>{
 const pieces=[{id:1,type:'mirror',rot:0,x:1,y:2,inTray:true}];
 const from=captureFrame(pieces,trace(pieces));
 pieces[0].rot=3;
 const to=captureFrame(pieces,trace(pieces));
 assert.equal(from.pieces[0].rot,0);
 assert.equal(stepChanges(from,to).length,1);
 assert.deepEqual(Object.keys(from).sort(),['active','pieces','received']);
});

test('both mirrors stay paired when scrubbing across rotations in every Coupling level',()=>{
 for(const level of COUPLED_LEVELS){
  const pieces=level.pieces.map(([type,x,y,rot,color],i)=>({
   id:i,type,x,y,rot,color,inTray:movable.has(type)&&level.startMovablesInTray,...attachment(level,i)
  }));
  const history=[];
  const {a,b}=level.couplings[0];
  for(let n=0;n<3;n++){
   history.push(captureFrame(pieces,trace(pieces)));
   pieces[a].rot=(pieces[a].rot+1)%8;
   pieces[b].rot=otherAngle(pieces[a],pieces[a].rot);
  }
  const redo=[],live=captureFrame(pieces,trace(pieces));
  assert.equal(stepChanges(history[2],live).length,2);
  const old=takeSteps(history,redo,live,3);
  assert(validPairs(level,old));
  assert.deepEqual(takeSteps(redo,history,captureFrame(old,trace(old)),3),pieces);
 }
});
