import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignWorld, CAMPAIGN_WORLDS, scenerySeed} from '../src/campaign-worlds.js';

test('all campaign worlds have 25 classic stages and one public demo example',()=>{
 const counts=new Map();
 for(let game=1;game<=4;game++)for(let i=0;i<50;i++){
  const world=campaignWorld('classic'+game,i);
  counts.set(world.id,(counts.get(world.id)??0)+1);
 }
 assert.deepEqual([...counts.values()],Array(8).fill(25));
 const demos=Array.from({length:8},(_,i)=>campaignWorld('demo',i).id);
 assert.equal(new Set(demos).size,CAMPAIGN_WORLDS.length);
 assert.equal(demos[7],'shipyard');
 assert.equal(campaignWorld('classic4',50),null);
 assert.equal(campaignWorld('demo',8),null);
});

test('imported boards cycle through the complete campaign sets without legacy scenery',()=>{
 for(let i=0;i<200;i++){
  const world=campaignWorld('imported',i);
  assert.equal(world,campaignWorld('demo',i%8));
  assert.ok(world.deck);
 }
 assert.equal(campaignWorld('imported',0).scene,'kepler');
 assert.equal(campaignWorld('imported',-1),null);
 assert.equal(campaignWorld('unknown',1),null);
});

test('a return to a stage provides the same placement seed',()=>{
 assert.equal(scenerySeed('classic2',23),scenerySeed('classic2',23));
 assert.notEqual(scenerySeed('classic2',23),scenerySeed('classic2',24));
 assert.notEqual(scenerySeed('classic2',23),scenerySeed('classic3',23));
});

test('the Prism Observatory campaign sector selects the Kepler scene and matching instrument finishes',()=>{
 for(let index=0;index<25;index++){
  const world=campaignWorld('classic1',index);
  assert.equal(world.id,'observatory');
  assert.equal(world.scene,'kepler');
  assert.equal(world.deck,'kepler');
 }
 assert.equal(campaignWorld('demo',0).scene,'kepler');
 assert.equal(campaignWorld('demo',7).id,'shipyard');
});
