import test from 'node:test';
import assert from 'node:assert/strict';
import {COUPLED_LEVELS as levels,COUPLED_WORLDS} from '../src/coupling.js';
import {createPuzzlePieces as make,verifyPuzzleSolution as verify} from '../src/puzzle-solver.js';
import {contextualHint} from '../src/hint-assistant.js';
import {boardDraft,findContinuation} from '../src/continuation.js';
import {movable,trace} from '../src/optics.js';
import {otherAngle,validPairs} from '../src/mirror-links.js';
import {encodePuzzleDraft,restorePuzzleDraft} from '../src/puzzle-drafts.js';
import {createMovePreview} from '../src/move-preview.js';

function setPose(ps,part,rot){
 part.rot=rot;
 if(part.coupling)ps[part.coupling.peer].rot=otherAngle(part,rot);
}
function solve(level){
 const ps=make(level);
 for(const m of level.solution)Object.assign(ps[m.index],m,{inTray:false});
 return ps;
}

test('50 original circuits across eight environments require working pairs and loose optics',()=>{
 assert.equal(levels.length,50);
 assert.equal(new Set(COUPLED_WORLDS).size,16);
 for(const lang of ['pl','en']){
  assert.equal(new Set(levels.map(l=>l.title[lang])).size,50);
  assert.equal(new Set(levels.flatMap(l=>l.hints.map(h=>h[lang]))).size,100);
 }
 for(const l of levels){
  const ps=solve(l),why=l.title.pl;
  assert.ok(verify(l,l.solution).valid,why);
  assert.ok(l.couplings.length>=2&&l.couplings.length<=3);
  assert.ok(l.couplings.every(({a,b})=>ps[a].rot!==l.pieces[a][3]&&ps[b].rot!==l.pieces[b][3]));
  for(const p of ps.filter(p=>p.coupling))assert.equal(trace(ps.filter(q=>q!==p)).won,false,why);
  const free=l.solution.filter(p=>!ps[p.index].coupling);
  assert.ok(free.length>=3,why);
  for(let mask=1;mask<2**free.length;mask++){
   free.forEach(({index},j)=>ps[index].inTray=!!(mask&(1<<j)));
   assert.equal(trace(ps).won,false,why+' omitted '+mask);
  }
  const ref=l.couplings.map(p=>ps[p.a].rot);
  for(let n=0;n<8**l.couplings.length;n++){
   l.couplings.forEach(({a},j)=>setPose(ps,ps[a],(n>>(3*j))%8));
   for(const p of free)ps[p.index].inTray=true;
   assert.equal(trace(ps).won,false,why+' empty tray route '+n);
   if(l.couplings.every(({a},j)=>ps[a].rot===ref[j]))continue;
   for(const p of free)ps[p.index].inTray=false;
   assert.equal(trace(ps).won,false,why+' dials '+n);
   for(const {index} of free){
    ps[index].inTray=true;
    assert.equal(trace(ps).won,false,why+' bypass '+index);
    ps[index].inTray=false;
   }
  }
 }
});

test('both language guides finish all 50 circuits with legal actions from an untouched board',()=>{
 for(const level of levels)for(const lang of ['pl','en']){
  const ps=make(level),why=level.title[lang];
  assert.equal(encodePuzzleDraft(level,ps,movable),null);
  const hint=step=>contextualHint(level,ps,step,lang,level.solution);
  for(const step of [1,2])assert.equal(hint(step).body,level.hints[step-1][lang],why);
  for(let i=0;i<level.solution.length&&!trace(ps).won;i++){
   const h=hint(3);
   assert.ok(h.verified&&h.action&&h.preview,why+' '+h.body);
   const part=ps.find(p=>p.id===h.action.pieceId);
   assert.ok(part,why);
   assert.deepEqual(h.action.kind,part.coupling?'turn':'place',why+' '+h.body);
   const {x,y,rot}=h.preview;
   assert.equal(ps.some(p=>p!==part&&!p.inTray&&p.x===x&&p.y===y),false);
   Object.assign(part,{x,y,inTray:false});
   setPose(ps,part,rot);
   assert.ok(validPairs(level,ps),why);
  }
  assert.ok(trace(ps).won,why);
 }
});

test('a joint turn is atomic in drafts, predictions and alternative completions',()=>{
 for(const l of levels){
  const ps=solve(l),{a,b}=l.couplings[0],start=ps[a].rot;
  setPose(ps,ps[b],(ps[b].rot+1)%8);
  const raw=encodePuzzleDraft(l,ps,movable);
  const restored=restorePuzzleDraft(l,make(l),raw,movable);
  assert.equal(restored[b].rot,ps[b].rot);
  const broken=JSON.parse(raw);
  broken.items.find(m=>m.index===a).rot=start;
  assert.equal(restorePuzzleDraft(l,make(l),JSON.stringify(broken),movable),null);
  assert.equal(verify(l,broken.items).valid,false);
  const draft=boardDraft(ps);
  assert.equal(findContinuation(l,draft,{maxChecks:0}).status,'budget');
  const alt=findContinuation(l,draft);
  assert.equal(alt.status,'solved');
  assert.ok(verify(l,alt.solution).valid);
  const h=contextualHint(l,ps,3,'pl',alt.solution,null,true);
  assert.ok(h.alternative&&[ps[a].id,ps[b].id].includes(h.action.pieceId));
  const preview=createMovePreview()(ps,trace(ps),ps[a],ps[a].x,ps[a].y,start);
  assert.equal(preview.active,preview.total,l.title.pl);
  assert.notEqual(ps[a].rot,start);
 }
});

test('a shifted Doppler is kept while the guide completes two remaining loose mirrors',()=>{
 const level=levels[0],parts=solve(level);
 const doppler=parts.find(p=>p.type==='doppler');
 doppler.y=6;
 for(const p of parts)if(p.type==='mirror'&&!p.coupling&&p.y===13)p.inTray=true;
 const {status,solution}=findContinuation(level,boardDraft(parts));
 assert.equal(status,'solved');
 assert.ok(verify(level,solution).valid);
 for(let i=0;i<2;i++){
  const h=contextualHint(level,parts,3,'pl',solution,null,true);
  assert.equal(h.action.kind,'place');
  assert.equal(h.preview.type,'mirror');
  const p=parts.find(p=>p.id===h.action.pieceId);
  assert.ok(p.inTray&&!p.coupling);
  Object.assign(p,h.preview,{inTray:false});
 }
 assert.ok(trace(parts).won);
 assert.equal(doppler.y,6);
});
