import test from 'node:test';
import assert from 'node:assert/strict';
import {separateLabels} from '../src/receiver-labels.js';

test('desktop channel labels stay anchored when the camera leaves enough room',()=>{
 const row=[{x:6,y:15,width:22,height:20},{x:36,y:13,width:26,height:20}];
 const initial=structuredClone(row);
 separateLabels(row);
 assert.deepEqual(row,initial);
});

test('nearby RGB labels keep their order and separate along a foreshortened row',()=>{
 for(const [dx,dy] of [[19,-3],[3,15],[0,17]]){
  const row=Array.from({length:4},(_,i)=>({x:503+dx*i,y:225+dy*i,width:27,height:22}));
  const center=()=>row.reduce((sum,p)=>sum+p.x+p.y,0);
  const sum=center();
  separateLabels(row);
  assert.ok(Math.abs(center()-sum)<1e-6);
  for(let i=1;i<row.length;i++){
   const a=row[i-1],b=row[i];
   assert.ok((b.x-a.x)*dx+(b.y-a.y)*dy>0);
   assert.ok(b.x-a.x>=26||b.y-a.y>=21);
  }
 }
});
