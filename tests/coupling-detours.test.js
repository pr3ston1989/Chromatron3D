import test from 'node:test';
import assert from 'node:assert/strict';
import {crossFeed,detours} from '../scripts/coupling-detours.mjs';
import {COUPLED_LEVELS as levels} from '../src/coupling.js';
import {campaignProgressId} from '../src/master-trials.js';
import {draftPackId} from '../src/paradox.js';
import {createPuzzlePieces as make,verifyPuzzleSolution as verify} from '../src/puzzle-solver.js';
import {findContinuation,fitsRoute,followsPlan,boardDraft,placementBaseline} from '../src/continuation.js';
import {guideTarget,turnSteps} from '../src/hint-controls.js';
import {otherAngle,validPairs} from '../src/mirror-links.js';
import {contextualHint} from '../src/hint-assistant.js';
import {trace} from '../src/optics.js';

test('Coupling preserves 0.2.62 campaign progress and isolates only changed layouts',()=>{
 const id=campaignProgressId(levels);
 assert.equal(id,'15wuyg6');
 const updated=new Set([5,6,7,10,11,12,14,15,19,20,22,23,24,26,31,32,33,36,37,38,41,42,44]);
 for(const index of levels.keys()){
  assert.equal(draftPackId(id,index),updated.has(index+1)?'15wuyg6-r2':id);
 }
});

test('each board has a distinct toolbox and requires multiple mechanisms',()=>{
 const toolkits=levels.map(l=>make(l).filter(p=>p.inTray).map(p=>p.type).sort());
 assert.equal(new Set(toolkits.map(a=>a.join(','))).size,levels.length);
 for(const kit of toolkits){
  assert.ok(kit.length>=5);
  assert.ok(new Set(kit).size>=2);
 }
});

test('two alternative paths through opposite dial settings both solve Trading places',()=>{
 const {level,solution,draft}=crossFeed();
 assert.ok(verify(level,solution).valid);
 assert.ok(verify(level,level.solution).valid);
 const snapshot=structuredClone(draft);
 for(const count of [4,5,6]){
  const live=draft.slice(0,count);
  const route=findContinuation(level,live);
  assert.equal(route.status,'solved');
  assert.ok(verify(level,route.solution).valid);
  // One dial alone is enough to infer the crossed wiring. When the
  // player has also shifted a filter, the continuation must keep it.
  assert.ok(fitsRoute(level,solution.slice(0,4),route.solution));
  assert.ok(fitsRoute(level,live.slice(4),route.solution));
  assert.ok(route.checks<100);
 }
 for(const budget of [{maxChecks:1},{maxEdges:1}]){
  const limited=findContinuation(level,draft,budget);
  assert.equal(limited.status,'budget');
  assert.equal(limited.solution,null);
 }
 assert.deepEqual(draft,snapshot);
});

test('two colours leaving the same mirror on different headings are described separately',()=>{
 const level=levels[14],ps=make(level);
 const h=contextualHint(level,ps,3,'pl',level.solution);
 assert.match(h.reason,/Niebieski w dół, Czerwony w prawo/);
 assert.match(h.reason,/Niebieski w lewo, Czerwony w górę/);
 assert.doesNotMatch(h.reason,/magenta/i);
 assert.ok(h.forecast);
});

test('the first concrete step supplies a live input before turning an unlit pair',()=>{
 const level=levels[5],ps=make(level);
 const h=contextualHint(level,ps,3,'pl',level.solution);
 assert.equal(h.action.kind,'place');
 assert.equal(h.preview.type,'spectralSwitch');
});

test('complete alternate plays keep all live tools through every paired detent and forecast',()=>{
 const cases=[crossFeed(),...detours()];
 assert.ok(cases.length>=18);
 assert.ok(cases.some(f=>f.changed?.length===3));
 for(const {level,draft} of cases){
  const {status,solution,checks}=findContinuation(level,draft);
  assert.equal(status,'solved',level.title.en);
  assert.ok(checks<=100);
  assert.ok(verify(level,solution).valid);
  const fixed=draft.filter(m=>!make(level)[m.index].coupling);
  assert.ok(fitsRoute(level,fixed,solution));
  for(const lang of ['en','pl']){
   const ps=make(level),why=level.title[lang];
   for(const m of draft)Object.assign(ps[m.index],m,{inTray:false});
   for(let n=0;n<solution.length&&!trace(ps).won;n++){
    const before=structuredClone(ps);
    const hints=[1,2,3].map(step=>contextualHint(level,ps,step,lang,solution,null,true));
    assert.deepEqual(ps,before);
    for(const hint of hints){
     assert.ok(hint.verified&&hint.alternative&&hint.body,why);
     assert.doesNotMatch(hint.body,/mountedMirror|undefined|NaN|type[A-Z]/);
    }
    const {action,preview,forecast}=hints[2];
    const part=ps.find(p=>p.id===action.pieceId);
    assert.ok(part,why);
    const {x,y,rot}=preview;
    assert.deepEqual(guideTarget(hints[2],ps,null),{part,x,y},why);
    if(part.coupling){
     assert.equal(action.kind,'turn');
     assert.equal(part.x,x);
     assert.equal(part.y,y);
     const dir=(rot+8-part.rot)%8<=4?1:-1;
     for(let step=0;step<4&&part.rot!==rot;step++){
      part.rot=(part.rot+8+dir)%8;
      ps[part.coupling.peer].rot=otherAngle(part,part.rot);
      assert.ok(followsPlan(level,boardDraft(ps),solution,draft),why);
     }
     assert.equal(part.rot,rot);
    }else{
     assert.ok(part.inTray&&action.kind==='place',why);
     assert.ok(!ps.some(p=>!p.inTray&&x===p.x&&y===p.y),why);
     // Locate, confirm, then turn. Every possible arrival angle should
     // keep this route through all intermediate steps of a shortest turn.
     const index=ps.indexOf(part);
     Object.assign(part,{x,y,inTray:false});
     for(let arrival=0;arrival<8;arrival++){
      const origin=placementBaseline(level,solution,draft,{index,x,y,rot:arrival});
      const delta=turnSteps(arrival,rot);
      for(let step=0;step<=Math.abs(delta);step++){
       part.rot=(arrival+Math.sign(delta)*step+8)%8;
       assert.ok(followsPlan(level,boardDraft(ps),solution,origin),why);
      }
     }
     assert.equal(part.rot,rot);
    }
    assert.ok(validPairs(level,ps),why);
    assert.ok(fitsRoute(level,fixed,boardDraft(ps)),why);
    assert.ok(followsPlan(level,boardDraft(ps),solution,draft),why);
    assert.equal(forecast?.active,trace(ps).active,why);
   }
   assert.ok(trace(ps).won,why);
  }
 }
});

test('a newly placed mirror can finish a three-click turn without abandoning the crossed path',()=>{
 const {level,draft}=crossFeed(),ps=make(level);
 const {solution}=findContinuation(level,draft);
 for(const m of draft)Object.assign(ps[m.index],m,{inTray:false});
 const {a,b}=level.couplings[1];
 for(const index of [a,b])ps[index].rot=solution.find(m=>m.index===index).rot;
 const hint=lang=>contextualHint(level,ps,3,lang,solution,trace(ps),true);
 const place=hint('pl'),next=ps.find(p=>p.id===place.action.pieceId);
 assert.equal(place.action.kind,'place');
 assert.deepEqual(place.focus,{x:4,y:10});
 const pose={index:ps.indexOf(next),...place.focus,rot:0};
 assert.equal(placementBaseline(level,solution,draft,{...pose,x:1}),draft);
 const filter=ps.findIndex(p=>p.type==='filter');
 assert.equal(placementBaseline(level,solution,draft,{...pose,index:filter}),draft);
 const start=placementBaseline(level,solution,draft,pose);
 Object.assign(next,place.focus,{inTray:false});
 for(let rot=0;rot<=3;rot++){
  next.rot=rot;
  assert.ok(followsPlan(level,boardDraft(ps),solution,start));
  for(const lang of ['pl','en']){
   const advice=hint(lang);
   assert.ok(advice.alternative&&advice.verified);
   if(rot===3)assert.deepEqual(advice.focus,{x:8,y:11});
   else{
    assert.equal(advice.action.kind,'turn');
    assert.equal(advice.action.pieceId,next.id);
    assert.equal(advice.preview.rot,3);
   }
  }
 }
 next.rot=4;
 assert.ok(!followsPlan(level,boardDraft(ps),solution,start));
 assert.equal(pose.rot,0);
});
