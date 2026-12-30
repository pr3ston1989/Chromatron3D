import test from 'node:test';
import assert from 'node:assert/strict';
import {trace,port} from '../src/optics.js';
import {lightField,receiverInputs} from '../src/analysis.js';
import {tracePath} from '../src/incident-light.js';

function board(...rows){
 const pieces=rows.map(([type,x,y,rot,color],id)=>({type,x,y,rot,color,id}));
 const links=new Map(),res=trace(pieces,links);
 assert.deepEqual(res,trace(pieces));
 const target=pieces.at(-1),read=lightField(pieces,res.segments);
 const root=receiverInputs(pieces,res,target)[0];
 return {pieces,res,links,route:choices=>tracePath(read,links,root?.source,target,choices)};
}

test('inspection only follows real gate inputs and keeps both spectra at the junction',()=>{
 for(const type of ['logicGate','primaryLogicGate']){
  const {route,res}=board(['laser',3,3,3,3],['laser',3,11,1,5],['laser',0,7,2,7],
   [type,7,7,2],['target',13,7,0,1]);
  assert.ok(res.won);
  const a=route(),b=route([0,1]);
  assert.equal(a.length,2);
  assert.deepEqual(a[0].bands,Array(6).fill(1));
  assert.equal(a[1].options.length,2);
  assert.equal(a[1].source.id,0);
  assert.equal(b[1].source.id,1);
  assert.deepEqual(b[1].bands,[5,5,5,5]);
  assert.deepEqual(a[1].bands,[3,3,3,3]);
  assert.equal(route([0,15])[1].source.id,0);
 }
});

test('portal path resumes at the matching entrance, omitting the gap and unrelated crossings',()=>{
 const {route,res}=board(['laser',0,7,2,1],['teleporter',3,7,0],
  ['mobileTeleporter',9,7,0],['laser',9,0,4,4],['target',14,7,0,1]);
 assert.ok(res.won);
 const path=route();
 assert.deepEqual(path.map(p=>[p.source.x,p.target.x,p.bands.length]),[[9,14,5],[0,3,3]]);
 assert.equal(path[1].options.length,1);
});

test('a stopped beam does not become an input to a lit mirror or to the other axis of a complementor',()=>{
 const mirror=board(['laser',0,7,2,1],['mirror',7,7,1],['laser',7,12,0,4],['target',7,3,0,1]);
 assert.deepEqual(mirror.route().map(p=>p.source.id),[1,0]);
 const complement=board(['laser',0,7,2,1],['laser',7,0,4,4],['complementor',7,7,0],['target',14,7,0,6]);
 assert.ok(complement.res.won);
 assert.deepEqual(complement.route().map(p=>p.bands[0]),[6,1]);
 assert.equal(complement.route()[1].options.length,1);
});

test('an inspection crosses long chains, never reuses prior connections after a new trace',()=>{
 const line=Array.from({length:13},(_,i)=>['conduit',i+1,7,2]);
 const {pieces,links,route}=board(['laser',0,7,2,7],...line,['target',14,7,0,7]);
 assert.equal(route().length,14);
 assert.equal(links.size,13);
 pieces[4].rot=0;
 trace(pieces,links);
 assert.equal(links.size,3);
 assert.ok(!links.has(port(pieces[4],2)));
 trace([],links);
 assert.equal(links.size,0);
});
