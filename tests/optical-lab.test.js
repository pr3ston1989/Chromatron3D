import test from 'node:test';
import assert from 'node:assert/strict';
import {labTypes,experiment,preset} from '../src/optical-lab.js';
import {lessons,completed} from '../src/lab-lessons.js';

test('lab examples trace every device and keep paired rotations complementary',()=>{
 assert.equal(new Set(labTypes).size,24);
 for(const type of labTypes)for(let rot=0;rot<8;rot++){
  const r=experiment({...preset(type),rot});
  assert.equal(r.result.truncated,false,type);
  assert.deepEqual(r.result.unsupported,[]);
  if(type==='linkedMirror')assert.equal((rot+r.saved[1].rot)%8,4);
 }
 const white=experiment(preset('spectralSwitch'));
 assert.deepEqual(white.outputs,[{dir:2,color:6},{dir:0,color:1}]);
 assert.deepEqual(experiment(preset('teleporter')).outputs,[{dir:2,color:7}]);
});

test('each practice exercise begins unsolved and has a verified answer under every ruleset',()=>{
 for(const game of [undefined,1,2,3,4])for(const task of lessons){
  const first=preset(task[0]);
  assert(!completed(task,first,experiment(first,game)),task[0]);
  let wins=0;
  for(let rot=0;rot<8;rot++)for(let color=1;color<=7;color++)for(let second=1;second<=7;second++){
   const state={...first,rot,color,second};
   if(completed(task,state,experiment(state,game)))wins++;
  }
  assert(wins>0,task[0]);
 }
});
