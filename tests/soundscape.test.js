import test from 'node:test';
import assert from 'node:assert/strict';
import {receiverCue,mixValue} from '../src/soundscape.js';

const pieces=[{id:'a',type:'target',color:1},{id:'b',type:'target',color:0}];
const result=(a,b)=>({received:new Map([['a',a],['b',b]])});
test('one light cue per move, even if a different receiver went dark',()=>{
 assert.equal(receiverCue(pieces,result(0,0),result(1,2)),'lit');
 assert.equal(receiverCue(pieces,result(1,2),result(2,2)),'lost');
 assert.equal(receiverCue(pieces,result(2,2),result(2,undefined)),'lit');
 assert.equal(receiverCue(pieces,result(2,0),result(2,undefined)),undefined);
 assert.equal(receiverCue(pieces,result(2,2),{...result(1,0),won:true}),undefined);
 assert.equal(receiverCue(pieces,null,result(1,0)),undefined);
 assert.equal(receiverCue(pieces,result(0,2),{...result(1,2),truncated:true}),undefined);
});
test('zero is a saved volume, missing settings restore defaults',()=>{
 for(const value of [null,undefined,'','bad'])assert.equal(mixValue(value,42),42);
 assert.equal(mixValue('0',42),0);
 assert.equal(mixValue('142',42),100);
 assert.equal(mixValue('-10',42),0);
});
