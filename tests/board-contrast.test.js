import test from 'node:test';
import assert from 'node:assert/strict';
import {boardContrast} from '../src/board-contrast.js';
import {beamSpans} from '../src/beam-profile.js';

const row=y=>({x:0,nx:14,y,ny:y,color:1});
const col=x=>({y:0,ny:14,x,nx:x,color:2});
const at=(x,y)=>x+15*y;

test('a lattice needs more separation than parallel light of equal length',()=>{
 const rows=Array.from({length:6},(_,y)=>row(y));
 const lattice=[...rows.slice(0,3),col(1),col(2),col(3)];
 const {crowding,density}=boardContrast(lattice,[],0);
 assert.ok(crowding>boardContrast(rows,[],0).crowding);
 assert.equal(density[at(2,1)],255);
 assert.ok(density[at(9,1)]>0&&density[at(9,1)]<255);
 assert.equal(density[at(9,9)],0);
 assert.equal(boardContrast([row(0),col(2)],[],1).crowding,0);
 assert.equal(boardContrast([...rows,...rows.map((_,x)=>col(x))],[],40).crowding,1);
});

test('half-cell intersections soften the four neighbours and edge contacts never wrap',()=>{
 const diagonals=[{x:0,y:0,nx:3,ny:3},{x:0,y:3,nx:3,ny:0}];
 const {density}=boardContrast([...diagonals,{x:-.5,y:7,nx:1,ny:7}],[],0);
 assert.equal(density.filter(x=>x===255).length,4);
 for(const x of [1,2])for(const y of [1,2])assert.equal(density[at(x,y)],255);
 assert.equal(density[at(14,6)],0);
 assert.equal(density[at(14,7)],0);
});

test('coincident rays, occupied corners and unused stock never create a crossing',()=>{
 const edges=[row(7),col(7)],positions=new Map();
 const measure=es=>boardContrast(beamSpans(es,positions),[],25);
 assert.deepEqual(measure([...edges,{...row(7),x:14,nx:0,color:2}]),measure(edges));
 const pieces=Array.from({length:81},(_,i)=>({x:i%9,y:Math.floor(i/9)}));
 assert.equal(boardContrast(edges,pieces,0).density[at(7,7)],0);
 assert.ok(boardContrast(edges,pieces,0).crowding>.3);
 assert.deepEqual(boardContrast(edges,pieces.map(p=>({...p,inTray:true})),25),measure(edges));
});
