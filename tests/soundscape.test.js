import test from 'node:test';
import assert from 'node:assert/strict';
import {receiverCue,mixValue,createLoop,instrumentSounds,soundtrack} from '../src/soundscape.js';
import {movable} from '../src/optics.js';
import {CAMPAIGN_WORLDS} from '../src/campaign-worlds.js';
import {statSync} from 'node:fs';

test('every movable optic has a distinct voicing and every location has two local layers',()=>{
 assert.deepEqual(new Set(Object.keys(instrumentSounds)),movable);
 assert.equal(new Set(Object.values(instrumentSounds).map(String)).size,movable.size);
 const files=new Set();
 for(const {id} of CAMPAIGN_WORLDS){
  const {music,air}=soundtrack(id);
  assert.deepEqual(soundtrack(id,true),{music:'orrery.mp3',air});
  for(const name of [music,air]){
   assert.ok(statSync(new URL('../public/audio/'+name,import.meta.url)).size>50000);
   files.add(name);
  }
 }
 assert.equal(files.size,16);
 assert.deepEqual(soundtrack('kepler'),soundtrack('observatory'));
});

test('loop changes abort stale loads, preserve the current phase and retire one fading tail',async()=>{
 const pending={},started=[],stops=[];
 const ctx={currentTime:10,
  createGain:()=>({connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},cancelAndHoldAtTime(){}}}),
  createBufferSource:()=>({connect:bus=>bus,start(){started.push(this.buffer)},stop(at){stops.push([this.buffer,at])}})
 };
 const change=createLoop(ctx,{},(file,signal)=>new Promise(resolve=>{pending[file]={signal,resolve}}));
 async function finish(file){
  const request=change(file);
  pending[file].resolve(file);
  await request;
 }
 await finish('ice');
 const stale=change('garden');
 await change('ice');
 assert.equal(pending.garden.signal.aborted,true);
 pending.garden.resolve('garden');
 await stale;
 assert.deepEqual(started,['ice']);
 await finish('forge');
 await finish('abyss');
 assert.deepEqual(stops,[['ice',11.15],['ice',undefined],['forge',11.15]]);
 const muted=change('cave');
 await change(null);
 pending.cave.resolve('cave');
 await muted;
 assert.deepEqual(started,['ice','forge','abyss']);
 assert.deepEqual(stops.at(-1),['abyss',11.15]);
});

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
