import test from 'node:test';
import assert from 'node:assert/strict';
import {receiverCue,mixValue,createLoop,instrumentSounds,soundtrack} from '../src/soundscape.js';
import {movable,trace} from '../src/optics.js';
import {createRepertoire,lightEvents,sceneEvents,spatialPosition} from '../src/sound-direction.js';
import {stationFlights} from '../src/campaign-traffic.js';
import {PerspectiveCamera,Vector3} from 'three';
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

test('24 local tracks, progress weighting, independent bags and no repeat at a round boundary',()=>{
 const choose=createRepertoire(()=>0),files=new Set();
 for(const {id} of CAMPAIGN_WORLDS){
  const first=[.8,.4,0].map(progress=>choose(id,progress));
  assert.deepEqual(first,[3,2,1].map(n=>'score/'+id+'-'+n+'.mp3'));
  for(const name of first){
   assert.ok(statSync(new URL('../public/audio/'+name,import.meta.url)).size>1000000);
   files.add(name);
  }
 }
 assert.equal(files.size,24);
 for(const {id} of CAMPAIGN_WORLDS)assert.notEqual(choose(id,0),'score/'+id+'-1.mp3');
});

test('audible beam changes follow real paths, including colour, splitting and absorption',()=>{
 const laser={type:'laser',x:1,y:7,rot:2,color:7},base=trace([laser]);
 const optic={type:'mirror',x:6,y:7,rot:1};
 const cues=(piece,before=base)=>{
  const parts=[laser,piece];
  return lightEvents(parts,before,trace(parts)).map(hit=>hit.key);
 };
 assert.deepEqual(cues(optic),['reflect']);
 assert.deepEqual(cues({...optic,rot:5}),['absorb']);
 assert.deepEqual(cues({...optic,type:'splitter'}),['split']);
 assert.deepEqual(cues({...optic,type:'filter',rot:0,color:2}),['filter']);
 assert.deepEqual(cues({...optic,type:'filter',rot:0,color:7}),[]);
 assert.deepEqual(cues({...optic,inTray:true}),[]);
 assert.deepEqual(cues(optic,null),[]);
 assert.deepEqual(cues(optic,{...base,truncated:true}),[]);
 assert.deepEqual(cues(optic,trace([laser,optic])),[]);
 const wall={type:'wall',x:6,y:7};
 assert.deepEqual(cues(wall),['absorb']);
 assert.deepEqual(cues(wall,trace([laser,wall])),[]);
 // A new hit from the back is audible even while the first beam reflects.
 const reverse={...laser,x:12,rot:6};
 const crossed=[laser,optic,reverse];
 assert.deepEqual(lightEvents(crossed,trace([laser,optic]),trace(crossed)).map(e=>e.key),['absorb']);
 assert.deepEqual(lightEvents(crossed,trace(crossed),trace(crossed)),[]);
 const chain=[laser,...[3,5,7,9].map(x=>({...optic,type:'splitter',x}))];
 assert.deepEqual(lightEvents(chain,base,trace(chain)).map(hit=>hit.piece.x),[3,5]);
});

test('the sound of an optic follows the camera across the board',()=>{
 const camera=new PerspectiveCamera(),target=new Vector3();
 for(const sign of [-1,1]){
  camera.position.set(0,20,20*sign);
  camera.lookAt(target);camera.updateMatrixWorld();
  const [side,,z]=spatialPosition(7,0,0,camera,target);
  assert.ok(Math.abs(side-sign*7)<.001);
  assert.ok(z<0);
 }
});

test('moving sources in every biome fire on marker crossings only, without replay after a pause',()=>{
 const passes=new Set(),centre={x:2,y:4,z:6};
 for(const {id,traffic} of CAMPAIGN_WORLDS){
  const spec=traffic??stationFlights[id];
  const scene={traffic:{spec,centre,root:{visible:true}}};
  const hits=[];
  const emit=(key,point)=>{assert.equal(point,centre);hits.push(key)};
  for(let i=1;i<=spec.period*10;i++){
   scene.seconds=i/10;
   sceneEvents(id,(i-1)/10,scene,emit);
   sceneEvents(id,scene.seconds,scene,emit);
   sceneEvents(id,null,scene,emit);
   sceneEvents(id,scene.seconds-2,scene,emit);
  }
  assert.equal(hits.length,1,id);
  passes.add(hits[0]);
 }
 assert.equal(passes.size,8);
 const events=[];
 for(const [world,time] of [['forge',1.3],['forge',9.5],['frost',13],['abyss',22.4],['observatory',2],['observatory',48]]){
  const mesh={position:centre};
  sceneEvents(world,time-.1,{seconds:time,extra:mesh,furnace:mesh},name=>events.push(name));
 }
 assert.deepEqual(events,['press','lava','ice','manta','launch','dock']);
});
