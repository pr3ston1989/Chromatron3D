import assert from 'node:assert/strict';
import test from 'node:test';
import {lightRoutes,mapReceivers,mapArrivals,stepReceiver} from '../src/light-map.js';
import {trace} from '../src/optics.js';
import {createPuzzlePieces} from '../src/puzzle-solver.js';
import {MASTER_LEVELS} from '../src/master-trials.js';
import {PARADOX_LEVELS} from '../src/paradox.js';
import {COUPLED_LEVELS} from '../src/coupling.js';

const edge=(x,nx,color)=>({x,nx,y:2,ny:2,color});

test('opposing rays retain distinct directions, half cells and mid-ray colour changes',()=>{
 const result={segments:[edge(1,2,1),edge(0,1,1),edge(2,1,4),edge(1,2,2),edge(2,3,3),edge(7,8,2)],
  boundaryHits:[edge(0,-.5,4)]};
 const before=structuredClone(result);
 assert.deepEqual(lightRoutes(result),[
  {...edge(1,2,3),paired:true},{...edge(0,1,1),paired:false},{...edge(2,1,4),paired:true},
  {...edge(2,3,3),paired:false},{...edge(7,8,2),paired:false},{...edge(0,-.5,4),paired:false}
 ]);
 assert.deepEqual(lightRoutes(result,1),[{...edge(0,3,1),paired:false}]);
 assert.deepEqual(lightRoutes(result,4),[{...edge(2,1,4),paired:false},{...edge(0,-.5,4),paired:false}]);
 assert.deepEqual(result,before);
});

test('channel counts distinguish mixed errors, unwanted light on dark sockets and unused channels',()=>{
 const parts=[1,6,0,0].map((color,id)=>({type:'target',color,id,x:id,y:8}));
 const result={received:new Map([[0,6],[1,2],[2,1]])};
 const all=mapReceivers(parts,result);
 assert.deepEqual(all.map(p=>p.status),['mixed','missing','extra','matched']);
 const red=mapReceivers(parts,result,1);
 assert.deepEqual(red.map(p=>p.status),['missing','inactive','extra','inactive']);
 assert.equal(stepReceiver(red,0,'extraHere').id,2);
 assert.equal(stepReceiver(red,2,'missingHere').id,0);
 assert.equal(stepReceiver(red,0,null,-1).id,3);
 assert.equal(stepReceiver(red,3,null).id,0);
 const green=mapReceivers(parts,result,2);
 assert.equal(stepReceiver(green,0,'missingHere'),undefined);
 assert.equal(green[1].status,'partial');
 assert.equal(green[1].correct,false);
 assert.equal(green[1].missing,4);
 assert.equal(stepReceiver([],undefined,null),undefined);
 for(const fault of [{truncated:true},{unsupported:['unknown']}]){
  const rows=mapReceivers(parts,{...result,...fault});
  assert.ok(rows.every(p=>p.status==='unknown'&&p.correct===undefined&&!p.extraHere&&!p.missingHere));
 }
 assert.deepEqual(lightRoutes({truncated:true}),[]);
});

test('excess light first, then the last incoming instrument per channel',()=>{
 const saved=[
  {id:1,type:'laser',x:0,y:7,rot:2,color:7},
  {id:2,type:'filter',x:3,y:7,rot:0,color:1},
  {id:3,type:'target',x:5,y:7,color:1},
  {id:4,type:'laser',x:8,y:0,rot:4,color:4},
  {id:5,type:'target',x:8,y:7,color:1}
 ];
 const record={saved,result:trace(saved)};
 const item=mapReceivers(saved,record.result).find(p=>p.id===5);
 const sources=mask=>mapArrivals(record,item,mask).map(p=>p.source.id);
 assert.deepEqual(sources(7),[4,2]);
 assert.deepEqual(sources(4),[4]);
 assert.deepEqual(sources(1),[2]);
 assert.deepEqual(sources(2),[]);
});

// Expand the displayed runs independently and compare every directed
// edge, including the half-cell at the barrier, to the actual trace.
function checkRoutes(result,mask){
 const expected=new Map(),actual=new Map();
 for(const s of [...result.segments,...result.boundaryHits]){
  const id=[s.x,s.y,s.nx,s.ny].join(',');
  if(mask&s.color)expected.set(id,(expected.get(id)??0)|(s.color&mask));
 }
 for(const run of lightRoutes(result,mask)){
  const n=Math.max(Math.abs(run.nx-run.x),Math.abs(run.ny-run.y),1);
  const dx=(run.nx-run.x)/n,dy=(run.ny-run.y)/n;
  for(let i=0;i<n;i++){
   const x=run.x+dx*i,y=run.y+dy*i;
   const key=[x,y,x+dx,y+dy].join(',');
   assert.equal(run.paired,expected.has([x+dx,y+dy,x,y].join(',')));
   assert(!actual.has(key));actual.set(key,run.color);
  }
 }
 assert.deepEqual(actual,expected);
}
test('RGB and single-channel routes agree on the start and solution of all 150 authored puzzles',()=>{
 for(const level of [...MASTER_LEVELS,...PARADOX_LEVELS,...COUPLED_LEVELS]){
  const pieces=createPuzzlePieces(level);
  for(const moves of [[],level.solution]){
   for(const {index,x,y,rot} of moves)Object.assign(pieces[index],{x,y,rot,inTray:false});
   const result=trace(pieces);
   assert.equal(result.truncated,false);
   for(const mask of [7,1,2,4])checkRoutes(result,mask);
  }
 }
});
