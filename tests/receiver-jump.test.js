import test from 'node:test';
import assert from 'node:assert/strict';
import {pathJump} from '../src/receiver-path.js';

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
