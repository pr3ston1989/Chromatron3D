import test from 'node:test';
import assert from 'node:assert/strict';
import {boardDraft,findContinuation,fitsRoute,followsPlan} from '../src/continuation.js';
import {createPuzzlePieces,verifyPuzzleSolution} from '../src/puzzle-solver.js';
import {contextualHint} from '../src/hint-assistant.js';
import {trace} from '../src/optics.js';
import {MASTER_LEVELS} from '../src/master-trials.js';

const level={
 pieces:[['laser',0,3,2,1],['target',13,9,0,1],['laser',0,12,2,2],['target',12,10,0,2],
  ['mirror',5,3,7,0],['mirror',5,9,3,0],['mirror',12,12,1,0]],
 solution:[{index:4,x:5,y:3,rot:7},{index:5,x:5,y:9,rot:3},{index:6,x:12,y:12,rot:1}]
};
function position(moves){
 const pieces=createPuzzlePieces(level);
 for(const p of pieces)p.id+=70;
 for(const {index,...pose} of moves)Object.assign(pieces[index],pose,{inTray:false});
 return pieces;
}
const pair=[{index:6,x:8,y:3,rot:7},{index:4,x:8,y:9,rot:3}];

test('the guide keeps a working pair of shifted bends even when neither is a valid single substitution',()=>{
 assert.ok(verifyPuzzleSolution(level,level.solution).valid);
 for(const m of level.solution.slice(0,2))
  assert.ok(!verifyPuzzleSolution(level,level.solution.map(v=>v===m?{...v,x:8}:v)).valid);
 const pieces=position(pair),copy=structuredClone(pieces);
 for(const lang of ['pl','en']){
  for(const step of [1,2,3]){
   const hint=contextualHint(level,pieces,step,lang,level.solution);
   assert.ok(hint.verified&&hint.alternative);
   if(step===3){
    assert.deepEqual(hint.focus,{x:12,y:12});
    assert.equal(hint.action.pieceId,pieces[5].id);
    assert.equal(hint.preview.rot,1);
   }
  }
 }
 assert.deepEqual(pieces,copy);
});

test('one and two piece completions use the actual first reflection and verify every suggested move',()=>{
 for(const draft of [pair,pair.slice(0,1)]){
  const original=structuredClone(draft);
  const answer=findContinuation({pieces:level.pieces},draft);
  assert.equal(answer.status,'solved');
  assert.ok(fitsRoute(level,draft,answer.solution));
  assert.ok(!fitsRoute(level,draft,level.solution));
  assert.ok(verifyPuzzleSolution(level,answer.solution).valid);
  assert.deepEqual(draft,original);
  const pieces=position(draft);
  for(let i=0;i<3-draft.length;i++){
   const h=contextualHint(level,pieces,3,'pl',answer.solution,trace(pieces),true);
   assert.equal(h.action.kind,'place');
   Object.assign(pieces.find(p=>p.id===h.action.pieceId),h.preview,{inTray:false});
  }
  assert.ok(trace(pieces).won);
 }
});

test('one turn, removal and spare optics can finish a board larger than the opening solver cap',()=>{
 const big={...level,pieces:[...level.pieces,['filter',1,5,0,4],['filter',2,5,0,2]]};
 const wrong=[...pair,{index:5,x:12,y:12,rot:0}];
 const answer=findContinuation(big,wrong);
 assert.deepEqual(answer.solution.at(-1),{index:5,x:12,y:12,rot:1});
 assert.ok(verifyPuzzleSolution(big,answer.solution).valid);
 const blocked=[...answer.solution,{index:7,x:1,y:3,rot:0},{index:8,x:2,y:5,rot:0}];
 const removal=findContinuation(big,blocked);
 assert.ok(verifyPuzzleSolution(big,removal.solution).valid);
 assert.equal(removal.solution.length,4);
 assert.ok(!removal.solution.some(m=>m.index===7));
 assert.ok(!fitsRoute(big,[blocked.at(-1)],[{...blocked.at(-1),index:7}]));
 assert.ok(fitsRoute(big,[pair[0]],[{...pair[0],index:5}]));
});

test('sliding the first mirror can preserve a longer route with three missing pieces',()=>{
 const long={...level,pieces:[...level.pieces,['laser',1,1,2,4],['target',3,2,0,4],['mirror',3,1,7,0]],
  solution:[...level.solution,{index:9,x:3,y:1,rot:7}]};
 const draft=[pair[0]];
 const answer=findContinuation(long,draft,{maxChecks:12});
 assert.equal(answer.status,'solved');
 assert.ok(verifyPuzzleSolution(long,answer.solution).valid);
 assert.ok(fitsRoute(long,draft,answer.solution));
 assert.deepEqual(answer.solution[1],{...level.solution[1],x:8});
});

test('moving an optic tests the light exposed by lifting it first',()=>{
 const draft=[...pair,{index:5,x:1,y:12,rot:1}];
 const answer=findContinuation(level,draft);
 assert.equal(answer.status,'solved');
 assert.deepEqual(answer.solution.at(-1),{index:5,x:12,y:12,rot:1});
 assert.ok(fitsRoute(level,pair,answer.solution));
});

test('expert 7 can finish with an off-ray exit and a player-oriented entry portal',()=>{
 const level=MASTER_LEVELS[6],pieces=createPuzzlePieces(level);
 const portals=level.solution.filter(m=>pieces[m.index].type==='mobileTeleporter');
 const [entry,exit]=portals;
 for(const m of level.solution)if(m!==exit)Object.assign(pieces[m.index],m,{inTray:false});
 pieces[entry.index].rot=1;
 const actual=trace(pieces);
 assert.ok(!actual.won);
 assert.ok(!actual.segments.some(s=>s.nx===exit.x&&s.ny===exit.y));
 // A cell search can miss this exit. Rechecking the entire reference
 // with the player's portal pose must keep it in both language guides.
 for(const lang of ['pl','en']){
  const h=contextualHint(level,pieces,3,lang,level.solution,actual);
  assert.ok(h.alternative&&h.verified);
  assert.equal(h.action.kind,'place');
  assert.deepEqual(h.focus,{x:exit.x,y:exit.y});
  assert.equal(h.preview.type,'mobileTeleporter');
 }
 Object.assign(pieces[exit.index],exit,{inTray:false});
 assert.ok(trace(pieces).won);
});

test('empty budget, collisions and an incomplete search do not certify a position',()=>{
 const draft=boardDraft(position(pair));
 assert.equal(draft.length,2);
 for(const maxChecks of [0,1,3]){
  const failed=findContinuation(level,draft,{maxChecks});
  assert.deepEqual(failed,{status:'budget',solution:null,checks:maxChecks});
 }
 assert.equal(findContinuation(level,draft,{maxEdges:2}).status,'budget');
 assert.equal(findContinuation(level,[...draft,draft[0]]).status,'unsupported');
 const impossible={pieces:[['laser',1,3,2,1],['target',1,1,0,2],['mirror',2,3,0,0]]};
 const miss=findContinuation(impossible,[{index:2,x:2,y:3,rot:0}]);
 assert.equal(miss.status,'incomplete');
 assert.equal(miss.solution,null);
});

test('without a reference, separate branches can be completed in three or four moves',()=>{
 const relay={pieces:[
  ['laser',0,3,2,1],['target',4,1,0,1],['laser',0,7,2,2],['target',8,5,0,2],
  ['laser',0,11,2,4],['target',12,9,0,4],['laser',0,14,2,1],['target',2,13,0,1],
  ...[0,1,2,3].map(i=>['mirror',i,0,0,0])
 ]};
 const built={index:11,x:2,y:14,rot:1};
 const doubleTurn=[{index:9,x:8,y:7,rot:6},{index:10,x:12,y:11,rot:0}];
 for(const draft of [[],[built],doubleTurn]){
  const {status,solution,checks}=findContinuation(relay,draft);
  assert.equal(status,'solved');
  assert.ok(checks<=4500);
  assert.ok(verifyPuzzleSolution(relay,solution).valid);
  if(draft.includes(built))assert.ok(fitsRoute(relay,draft,solution));
  for(const lang of ['pl','en']){
   const live=createPuzzlePieces(relay);
   for(const p of live)p.id+=100;
   for(const {index,...rest} of draft)Object.assign(live[index],rest,{inTray:false});
   for(let i=0;i<4&&!trace(live).won;i++){
    const h=contextualHint(relay,live,3,lang,solution,trace(live),true);
    assert.ok(h.verified&&h.alternative);
    assert.ok(['turn','place'].includes(h.action.kind));
    Object.assign(live.find(p=>p.id===h.action.pieceId),h.preview,{inTray:false});
    assert.ok(followsPlan(relay,boardDraft(live),solution,draft));
   }
   assert.ok(trace(live).won);
  }
  assert.equal(followsPlan(relay,[{...built,y:8}],solution,draft),false);
 }
});

test('two shifted filters retain their actual colours and leave four slots to fill',()=>{
 const l={pieces:[['laser',0,3,2,7],['target',4,1,0,1],['laser',0,7,2,7],['target',8,5,0,2],
  ['filter',1,3,0,1],['filter',1,7,0,2],['mirror',4,3,1,0],['mirror',8,7,1,0],
  ['laser',0,11,2,4],['target',12,9,0,4],['laser',0,14,2,1],['target',2,13,0,1],
  ['mirror',12,11,1,0],['mirror',2,14,1,0]]};
 l.solution=[4,5,6,7,12,13].map(index=>{
  const [,x,y,rot]=l.pieces[index];
  return {index,x,y,rot};
 });
 const draft=[{...l.solution[0],x:2},{...l.solution[1],x:5}];
 assert.ok(verifyPuzzleSolution(l,l.solution).valid);
 const answer=findContinuation(l,draft,{maxChecks:4});
 assert.ok(verifyPuzzleSolution(l,answer.solution).valid);
 assert.ok(fitsRoute(l,draft,answer.solution));
 assert.equal(findContinuation(l,draft.map(m=>({...m,index:9-m.index})),{maxChecks:4}).solution,null);
});

test('three independent offsets retain all three mirrors and guide five further placements',()=>{
 const relay={pieces:[],solution:[]};
 for(const [x,y,color] of [[5,2,1],[9,6,2],[12,10,4]]){
  const i=relay.pieces.length;
  relay.pieces.push(['laser',0,y,2,color],['target',14,y+2,0,color],['mirror',x,y,7,0],['mirror',x,y+2,3,0]);
  relay.solution.push({index:i+2,x,y,rot:7},{index:i+3,x,y:y+2,rot:3});
 }
 relay.pieces.push(['laser',0,0,2,2],['target',7,1,0,2],['mirror',7,0,7,0],
  ['laser',0,14,2,4],['target',6,13,0,4],['mirror',6,14,1,0]);
 relay.solution.push({index:14,x:7,y:0,rot:7},{index:17,x:6,y:14,rot:1});
 const draft=[{index:6,x:6,y:2,rot:7},{index:10,x:8,y:6,rot:7},{index:2,x:11,y:10,rot:7}];
 const answer=findContinuation(relay,draft,{maxChecks:120});
 assert.equal(answer.status,'solved');
 assert.ok(fitsRoute(relay,draft,answer.solution));
 assert.ok(verifyPuzzleSolution(relay,answer.solution).valid);
 assert.ok(!fitsRoute(relay,draft,relay.solution));
 for(const lang of ['pl','en']){
  const live=createPuzzlePieces(relay);
  for(const p of live)p.id+=900;
  for(const {index,...move} of draft)Object.assign(live[index],move,{inTray:false});
  for(let turn=0;turn<5;turn++){
   const h=contextualHint(relay,live,3,lang,answer.solution,trace(live),true);
   assert.ok(h.verified&&h.alternative);
   assert.equal(h.action.kind,'place');
   Object.assign(live.find(p=>p.id===h.action.pieceId),h.preview,{inTray:false});
   assert.ok(followsPlan(relay,boardDraft(live),answer.solution,draft));
  }
  assert.ok(trace(live).won);
 }
});

test('one new bend, an independent turn, and a pending angle correction can coexist',()=>{
 const l={...level,pieces:[...level.pieces,['filter',1,12,0,2],['laser',1,1,2,4],
  ['target',3,2,0,4],['mirror',3,1,7,0]],
  solution:[...level.solution,{index:7,x:1,y:12,rot:0},{index:10,x:3,y:1,rot:7}]};
 const shifted=[pair[0],{index:7,x:1,y:12,rot:4}];
 const rotated={index:5,x:12,y:12,rot:7};
 const draft=[...shifted,rotated];
 const answer=findContinuation(l,draft,{maxChecks:100});
 assert.equal(answer.status,'solved');
 assert.ok(verifyPuzzleSolution(l,answer.solution).valid);
 assert.ok(fitsRoute(l,shifted,answer.solution));
 assert.ok(followsPlan(l,[...shifted,{...rotated,rot:0}],answer.solution,draft));
 assert.ok(!followsPlan(l,[...shifted,{...rotated,rot:6}],answer.solution,draft));
 assert.equal(findContinuation(l,draft,{maxChecks:2}).status,'budget');
});

test('find an unlit exit beyond a wall after a missing turn without a stored plan',()=>{
 const l={sourceGame:4,pieces:[
  ['laser',0,2,2,1],['teleporter',7,5,0,0],['wall',7,7,0,0],['target',7,13,0,1],
  ['mirror',-1,-1,0,0],['mobileTeleporter',-1,-1,0,0]
 ]};
 const answer=findContinuation(l,[]);
 assert.equal(answer.status,'solved');
 assert.ok(verifyPuzzleSolution(l,answer.solution).valid);
 assert.equal(findContinuation(l,[],{maxChecks:1}).status,'budget');
 const pieces=createPuzzlePieces(l);
 const bend=answer.solution.find(m=>m.index===4);
 Object.assign(pieces[4],bend,{inTray:false});
 const actual=trace(pieces);
 assert.ok(!actual.won);
 const exit=findContinuation(l,boardDraft(pieces));
 assert.equal(exit.status,'solved');
 for(const lang of ['pl','en']){
  const ask=step=>contextualHint(l,pieces,step,lang,exit.solution,actual,true);
  const a=ask(1),b=ask(2),c=ask(3);
  assert.match(a.body,lang==='pl'?/po drugiej stronie/i:/after the jump/i);
  assert.match(b.body,lang==='pl'?/za ścianą/i:/beyond the wall/i);
  assert.equal(c.preview.x,7);
  assert.ok(c.preview.y>7&&c.preview.y<13);
  assert.doesNotMatch(c.instruction,/°/);
  assert.match(c.instruction,lang==='pl'?/obrót nie ma znaczenia/i:/orientation does not matter/i);
  assert.ok(!actual.segments.some(s=>s.nx===c.preview.x&&s.ny===c.preview.y));
 }
});

test('both ends of a jump can be missing and every free angle on the entrance stays legal',()=>{
 const l={pieces:[['laser',0,6,2,5],['target',12,6,0,5],['wall',6,6,0,0],
  ['mobileTeleporter',-1,-1,0,0],['mobileTeleporter',-1,-1,0,0]]};
 const result=findContinuation(l,[],{maxChecks:120});
 assert.equal(result.status,'solved');
 assert.ok(verifyPuzzleSolution(l,result.solution).valid);
 const entry=result.solution.find(p=>p.x<6);
 for(let rot=0;rot<8;rot++){
  const draft=[{...entry,rot}];
  const answer=findContinuation(l,draft,{maxChecks:40});
  assert.ok(fitsRoute(l,draft,answer.solution));
  assert.ok(verifyPuzzleSolution(l,answer.solution).valid);
  assert.ok(answer.solution.some(p=>p.y===6&&p.x>6&&p.x<12));
 }
});

test('guide compares the two verified diagonal gate spectra, excluding a third ray',()=>{
 const l={sourceGame:4,pieces:[['laser',3,3,3,3],['laser',3,11,1,5],['laser',0,7,2,7],
  ['logicGate',-1,-1,0,0],['target',13,7,0,1]]};
 const plan=[{index:3,x:7,y:7,rot:2}];
 const ps=createPuzzlePieces(l);
 for(const lang of ['pl','en']){
  const ask=step=>contextualHint(l,ps,step,lang,plan,trace(ps),true);
  const intro=ask(1);
  assert.equal(intro.focus,null);
  assert.match(intro.body,lang==='pl'?/żółty/i:/yellow/i);
  assert.match(intro.body,/magenta/i);
  assert.doesNotMatch(intro.body,/white|biały/i);
  assert.match(ask(2).body,lang==='pl'?/po skosie/i:/diagonally/i);
  assert.match(ask(3).reason,lang==='pl'?/czerwony/i:/red/i);
 }
});

function folded(){
 const list=[['laser',0,12,2,1],['target',10,9,0,1],['teleporter',4,9,0,0],['teleporter',4,5,0,0],
  ...Array.from({length:4},()=>['mirror',-1,-1,0,0])];
 for(let x=0;x<15;x++)for(let y=0;y<15;y++){
  if(y===12&&x<5||x===4&&(y>=9&&y<12||y>=2&&y<=5)||y===2&&x>4&&x<=10||x===10&&y>2&&y<=9)continue;
  list.push(['wall',x,y,0,0]);
 }
 return {sourceGame:4,pieces:list};
}

test('find two or three turns across an unlit jump even when a middle mirror was placed first',()=>{
 const l=folded();
 for(const draft of [[],[{index:7,x:4,y:2,rot:5}]]){
  const copy=structuredClone(draft);
  assert.equal(findContinuation(l,draft,{maxChecks:1}).status,'budget');
  const answer=findContinuation(l,draft,{maxChecks:36});
  assert.equal(answer.status,'solved');
  assert.equal(answer.solution.length,3);
  assert.ok(fitsRoute(l,draft,answer.solution));
  assert.ok(verifyPuzzleSolution(l,answer.solution).valid);
  assert.deepEqual(draft,copy);
  const live=createPuzzlePieces(l);
  for(const {index,...move} of draft)Object.assign(live[index],move,{inTray:false});
  for(let i=draft.length;i<3;i++){
   const ask=lang=>contextualHint(l,live,3,lang,answer.solution,trace(live),true);
   const a=ask('pl'),b=ask('en');
   assert.ok(a.verified&&b.verified);
   assert.equal(a.action.kind,'place');
   assert.deepEqual(a.action,b.action);
   const part=live.find(p=>p.id===a.action.pieceId);
   assert.ok(part.inTray);
   Object.assign(part,a.preview,{inTray:false});
  }
  assert.ok(trace(live).won);
 }
});

test('inverse routing follows the input channel of a filter or Doppler, always checking the final spectrum',()=>{
 for(const type of ['filter','multiFilter','doppler']){
  const l={sourceGame:4,pieces:[['laser',0,8,2,type==='doppler'?4:7],['target',12,4,0,1],
   [type,-1,-1,0,type==='filter'?1:0],['mirror',-1,-1,0,0]]};
  const answer=findContinuation(l,[],{maxChecks:48});
  assert.equal(answer.status,'solved',type);
  assert.ok(verifyPuzzleSolution(l,answer.solution).valid);
  assert.equal(answer.solution.length,2);
  l.pieces[0][4]=1;
  l.pieces[1][4]=7;
  assert.equal(findContinuation(l,[],{maxChecks:48}).solution,null);
 }
});

test('clues distinguish a lateral detour from a return, without disclosing the first tile',()=>{
 for(const [x,rot] of [[11,3],[1,1]]){
  const l={sourceGame:4,pieces:[['laser',0,3,2,1],['target',x,9,0,1],['mirror',-1,-1,0,0],['mirror',-1,-1,0,0]]};
  const ps=createPuzzlePieces(l);
  const plan=[{index:2,x:6,y:3,rot:7},{index:3,x:6,y:9,rot}];
  assert.ok(verifyPuzzleSolution(l,plan).valid);
  for(const lang of ['pl','en']){
   const hint=step=>contextualHint(l,ps,step,lang,plan,trace(ps),true);
   const a=hint(1);
   assert.equal(a.focus,null);
   assert.deepEqual(a.crystal,{x,y:9});
   assert.doesNotMatch(a.body,/\d|°/);
   assert.match(a.body,rot===3?/równolegle|sideways/i:/zawróć|back along/i);
   assert.match(hint(2).body,rot===3?/w prawo do celu|right to the receiver/i:/w lewo do celu|left to the receiver/i);
   assert.equal(hint(3).preview.rot,7);
   // A stray arrival erased by the second mirror is not a unique input.
   const crossed={...l,pieces:[...l.pieces,['laser',6,13,0,2]]};
   assert.ok(verifyPuzzleSolution(crossed,plan).valid);
   const live=createPuzzlePieces(crossed);
   const unrelated=contextualHint(crossed,live,1,lang,plan,trace(live),true);
   assert.doesNotMatch(unrelated.body,/równolegle|sideways|zawróć|back along/i);
  }
 }
});

test('isolate two independent channels from excess white before considering a reroute',()=>{
 const l={sourceGame:4,pieces:[['laser',0,1,2,7],['target',14,1,0,2],
  ['laser',0,12,2,7],['target',14,12,0,4],['multiFilter',-1,-1,0,0],['multiFilter',-1,-1,0,0]]};
 const completion=findContinuation(l,[],{maxChecks:120});
 assert.equal(completion.status,'solved');
 assert.ok(verifyPuzzleSolution(l,completion.solution).valid);
 const first=completion.solution[0];
 const draft=[{...first,rot:first.rot+4}];
 const second=findContinuation(l,draft);
 assert.ok(fitsRoute(l,draft,second.solution));
 assert.ok(verifyPuzzleSolution(l,second.solution).valid);
});

test('Expert recovery can chain independent branches without a reference, preserving placed optics',()=>{
 for(const [id,n] of [[601,4],[641,4],[642,3],[642,4]]){
  const level=MASTER_LEVELS[id-601],order=m=>(m.index+id)*31%67;
  const draft=level.solution.slice().sort((a,b)=>order(a)-order(b)).slice(n);
  const blind={...level,solution:null};
  const {solution,checks}=findContinuation(blind,draft);
  assert.ok(solution&&checks<=4500,'Expert '+id+' / '+n);
  assert.ok(fitsRoute(level,draft,solution));
  assert.ok(verifyPuzzleSolution(level,solution).valid);
  for(const maxChecks of [1,24,76]){
   const stop=findContinuation(blind,draft,{maxChecks});
   assert.ok(stop.checks<=maxChecks);
   assert.equal(stop.solution,null);
   assert.notEqual(stop.status,'solved');
  }
 }
});

test('a linked alternative explains a delayed gain in beam-relative terms without changing the draft',()=>{
 const board=folded(),pieces=createPuzzlePieces(board);
 const {solution}=findContinuation(board,[]);
 for(const p of pieces)p.id+=900;
 const copy=structuredClone(pieces);
 const hint=(step,lang)=>contextualHint(board,pieces,step,lang,solution,trace(pieces),true);
 for(const lang of ['pl','en']){
  const one=hint(1,lang),two=hint(2,lang),three=hint(3,lang);
  assert.match(one.body,/3 (ruchy|moves)/);
  assert.doesNotMatch(one.body,/\d+°|\(\d+,/);
  assert.doesNotMatch(two.body,/\(10, 9\)/);
  assert.deepEqual(one.crystal,{x:10,y:9});
  assert.equal(three.forecast.gained,0);
  assert.equal(three.forecast.lost,0);
  assert.match(three.reason,/\(10, 9\)/);
  assert.equal(three.reason.match(/\((w prawo|right)\)/g)?.length,2);
  assert.ok(pieces.some(p=>p.id===three.action.pieceId));
 }
 assert.deepEqual(pieces,copy);
});

test('a later independent gain cannot be credited to a preceding detour',()=>{
 // The red beam turns first. Two subsequent green bends light their own
 // goal independently. The fourth move adds blue to complete magenta.
 const board={sourceGame:4,pieces:[
  ['laser',0,1,2,1],['laser',0,4,2,2],['laser',12,14,0,4],
  ['target',13,8,0,2],['target',2,12,0,5],
  ...Array.from({length:4},()=>['mirror',-1,-1,0,0])
 ]};
 const solution=[{index:5,x:2,y:1,rot:7},{index:6,x:7,y:4,rot:7},
  {index:7,x:7,y:8,rot:3},{index:8,x:12,y:12,rot:7}];
 assert.equal(verifyPuzzleSolution(board,solution.slice(1,3)).result.active,1);
 const pieces=createPuzzlePieces(board);
 assert.ok(verifyPuzzleSolution(board,solution).valid);
 const hint=contextualHint(board,pieces,3,'pl',solution,trace(pieces),true);
 assert.equal(hint.forecast.gained,0);
 assert.equal(hint.preview.x,2);
 assert.equal(hint.preview.y,1);
 assert.doesNotMatch(hint.reason,/Kolejne kroki|\(13, 8\)/);
});

test('off-route hints skip a parked spare only when the shortened solution also wins',()=>{
 const board={sourceGame:4,pieces:[
  ['laser',0,1,2,1],['laser',0,7,2,2],['target',13,10,0,2],['wall',2,3,0,0],
  ...Array.from({length:3},()=>['mirror',-1,-1,0,0])
 ]};
 const solution=[{index:4,x:2,y:1,rot:7},{index:5,x:7,y:7,rot:7},{index:6,x:7,y:10,rot:3}];
 const pieces=createPuzzlePieces(board),copy=structuredClone(solution);
 assert.ok(verifyPuzzleSolution(board,solution).valid);
 assert.ok(verifyPuzzleSolution(board,solution.slice(1)).valid);
 for(const lang of ['pl','en']){
  const clue=contextualHint(board,pieces,3,lang,solution,trace(pieces),true);
  assert.deepEqual([clue.preview.x,clue.preview.y],[7,7]);
  assert.ok(clue.verified);
 }
 assert.deepEqual(solution,copy);
});
