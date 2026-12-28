import test from 'node:test';
import assert from 'node:assert/strict';
import {archiveStories} from '../src/archive-stories.js';
import {archiveAdvice,colourCounts,prepareArchive} from '../src/archive.js';
import {campaignWorld} from '../src/campaign-worlds.js';
import {trace} from '../src/optics.js';

test('Archive has twelve distinct bilingual lessons and assigns all eight environments',()=>{
 assert.equal(archiveStories.length,12);
 assert.equal(new Set(archiveStories.map(s=>s.key.split(':')[0])).size,12);
 assert.equal(new Set(archiveStories.map((_,i)=>campaignWorld('archive',i).id)).size,8);
 assert.equal(campaignWorld('archive',12),null);
 assert.deepEqual(archiveStories.flatMap((s,i)=>s.long?[i+1]:[]),[7,8]);
 for(const lang of ['pl','en']){
  const content=archiveStories.flatMap(s=>[s.title,s.look,s.try,...Object.values(s.beats)]).map(t=>t[lang]);
  assert.ok(content.every(t=>t?.trim().length>4));
  assert.equal(new Set(content).size,content.length);
  assert.doesNotMatch(content.join(' '),/\(\d+, \d+\)|\d+°|undefined|NaN/);
 }
 assert.equal(prepareArchive([]),null);
});

test('Archive counters require the exact light, including for a dark or overloaded receiver',()=>{
 const targets=[1,1,1,2,4,4].map((color,id)=>({type:'target',color,id}));
 const received=new Map([[0,1],[1,3],[3,2],[5,4]]);
 assert.deepEqual(colourCounts(targets,{received}),['1/3','1/1','1/2']);
});

test('the guide stages the second mirror before diverting a working beam',()=>{
 const pieces=[
  {id:0,type:'laser',x:0,y:5,rot:2,color:1},
  {id:1,type:'target',x:5,y:5,color:1},
  {id:2,type:'mirror',inTray:true},{id:3,type:'mirror',inTray:true},{id:4,type:'mirror',inTray:true}
 ];
 // A synthetic square detour returns through the same crystal from above.
 const moves=[{index:2,x:2,y:5,rot:1},{index:3,x:2,y:2,rot:5},{index:4,x:5,y:2,rot:7}];
 const plan={moves,result:{segments:moves.map(m=>({nx:m.x,ny:m.y}))}};
 const action={kind:'place',part:pieces[2],...moves[0]};
 const hint=archiveAdvice({long:true,beats:{}},plan,pieces,trace(pieces),action,'en');
 assert.equal(hint.prepare?.part,pieces[2]);
 assert.equal(hint.prepare?.y,2);
 assert.ok(pieces.slice(2).every(p=>p.inTray));
});
