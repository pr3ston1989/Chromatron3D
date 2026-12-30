import test from 'node:test';
import assert from 'node:assert/strict';
import {findContinuation,fitsRoute} from '../src/continuation.js';
import {MASTER_LEVELS} from '../src/master-trials.js';
import {createPuzzlePieces} from '../src/puzzle-solver.js';
import {contextualHint} from '../src/hint-assistant.js';
import {trace} from '../src/optics.js';

test('a remote Doppler explains two successive changes in a real Expert alternative',()=>{
 const level=MASTER_LEVELS[3],order=p=>(p.index+604)*31%67;
 const draft=level.solution.slice().sort((a,b)=>order(a)-order(b)).slice(4);
 const detour=findContinuation({...level,solution:null},draft).solution;
 const extra=detour.find(m=>!level.solution.some(p=>p.x===m.x&&p.y===m.y));
 const start=[...draft,extra];
 const {solution}=findContinuation(level,start);
 assert.ok(fitsRoute(level,start,solution)&&!fitsRoute(level,start,level.solution));
 const pieces=createPuzzlePieces(level);
 for(const {index,...move} of start)Object.assign(pieces[index],move,{inTray:false});
 for(const [pl,en,cell] of [[/czerwony.*niebieski/,/red.*blue/,'(6, 1)'],[/niebieski.*zielony/,/blue.*green/,'(2, 2)']]){
  const before=trace(pieces);
  const clue=(n,lang)=>contextualHint(level,pieces,n,lang,solution,before,true);
  assert.match(clue(1,'pl').body,/powiązane wiązki/);
  assert.match(clue(2,'en').body,/twin/);
  const a=clue(3,'pl'),b=clue(3,'en');
  assert.match(a.reason,/Doppler na drugim torze/);
  assert.match(a.reason,pl);
  assert.ok(a.reason.includes(cell)&&b.reason.includes(cell));
  assert.match(b.reason,en);
  assert.deepEqual(a.preview,b.preview);
  Object.assign(pieces.find(p=>p.id===a.action.pieceId),a.preview,{inTray:false});
  assert.ok(trace(pieces).active>before.active);
 }
});

test('direct conversion stays distinct from a linked beam and from an unrelated crossing',()=>{
 const level={sourceGame:4,pieces:[['laser',0,2,2,1],['target',5,10,0,2],
  ['doppler',5,5,2,0],['mirror',-1,-1,0,0]],solution:[{index:2,x:5,y:5,rot:2},{index:3,x:5,y:2,rot:7}]};
 const clue=()=>{
  const pieces=createPuzzlePieces(level);
  pieces[2].inTray=false;
  return contextualHint(level,pieces,3,'en',level.solution,trace(pieces),true);
 };
 const direct=clue();
 assert.match(direct.reason,/Doppler.*red.*green/);
 assert.doesNotMatch(direct.reason,/other arm/);
 level.pieces[1][4]=1;
 level.pieces[2][1]=level.solution[0].x=9;
 level.pieces.push(['laser',0,5,2,1]);
 assert.doesNotMatch(clue().reason,/Doppler/);
});
