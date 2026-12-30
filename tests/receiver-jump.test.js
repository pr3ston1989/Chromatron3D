import test from 'node:test';
import assert from 'node:assert/strict';
import {pathJump,spectrumSteps} from '../src/receiver-path.js';

test('adjacent jumps use the mouth on the requested side of the current ray',()=>{
 const portal=x=>({x,y:7,type:'teleporter'});
 const [a,b,c,d]=[2,5,8,11].map(portal);
 d.type='mobileTeleporter';
 const route=[{source:d,target:{type:'target'}},{source:b,target:c},{source:{type:'laser'},target:a}];
 assert.deepEqual(pathJump(route,1),{entry:a,exit:b,delta:1,partner:a});
 assert.deepEqual(pathJump(route,1,-1),{entry:c,exit:d,delta:-1,partner:d});
 assert.equal(pathJump(route,0,-1).partner,c);
 assert.equal(pathJump(route,2).partner,b);
 assert.equal(pathJump(route,3),null);
 assert.equal(pathJump([{source:a},{target:{...a}}],0),null);
 assert.equal(pathJump([{source:a},{target:{...c,type:'prism'}}],0),null);
});

test('a split marker belongs at the changed edge on each heading and clears on a fresh ray',()=>{
 const origin={x:7,y:7};
 for(const [dx,dy] of [[1,-1],[-1,0],[0,1],[1,1]]){
  const at=n=>({x:7+n*dx,y:7+n*dy});
  const segment={source:origin,target:at(4),bands:[1,1,4,2]};
  assert.deepEqual(spectrumSteps(segment),[{...at(2),at:.5,from:1,to:4},{...at(3),at:.75,from:4,to:2}]);
  assert.deepEqual(spectrumSteps({...segment,bands:[3,3,3,3]}),[]);
 }
 assert.deepEqual(spectrumSteps(),[]);
});
