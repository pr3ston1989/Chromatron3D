import test from 'node:test';
import assert from 'node:assert/strict';
import {PARADOX_LEVELS as levels,draftPackId} from '../src/paradox.js';
import {MASTER_LEVELS,campaignProgressId} from '../src/master-trials.js';
import {campaignWorld} from '../src/campaign-worlds.js';
import {createPuzzlePieces,verifyPuzzleSolution} from '../src/puzzle-solver.js';
import {contextualHint} from '../src/hint-assistant.js';
import {trace,DX,DY,port,movable} from '../src/optics.js';
import {paradoxDetours} from '../scripts/paradox-detours.mjs';
import {checkEndings,playCase} from '../scripts/audit-continuations.mjs';
import {switchSignals} from '../src/analysis.js';
import {instrumentReading} from '../src/optic-tooltip.js';

const optic=(type,x,y,rot,color=0)=>({type,x,y,rot,color,id:15*y+x});
const at=(type,d,offset,rot,color)=>optic(type,7+DX[d]*offset,7+DY[d]*offset,rot,color);

test('all switch orientations and RGB pairs conserve payload and isolate the control',()=>{
 for(let rot=0;rot<8;rot++)for(let main=0;main<8;main++)for(let key=0;key<8;key++){
  const side=(rot+6)%8;
  const forward=at('target',rot,2,0,main&~key),left=at('target',side,2,0,main&key);
  const lens=optic('spectralSwitch',7,7,rot);
  const pieces=[lens,forward,left,at('laser',rot,-3,rot,main),at('laser',side,-4,side,key)];
  const links=new Map(),res=trace(pieces,links);
  assert.ok(res.won);
  assert.deepEqual(switchSignals(lens,res),{main,key,side,straight:main&~key,turn:main&key});
  assert.equal(links.get(port(lens,side))?.size??0,main&key?2:0);
  assert.equal(links.get(port(lens,rot))?.size??0,main&~key?1:0);
  assert.ok(trace(pieces.reverse()).won);
 }
});

test('wrong faces absorb, mixed control routes add and no old split survives a turn',()=>{
 const s=optic('spectralSwitch',7,7,2);
 for(const d of [1,3,4,5,6,7]){
  const r=trace([s,at('laser',d,-3,d,7)]);
  assert.ok(!r.segments.some(seg=>seg.x===7&&seg.y===7));
 }
 const merge=optic('splitter',7,10,1);
 const parts=[s,merge,optic('laser',7,13,0,1),optic('laser',3,10,2,2),optic('laser',2,7,2,7)];
 const links=new Map(),r=trace(parts,links);
 assert.deepEqual(switchSignals(s,r),{main:7,key:3,side:0,straight:4,turn:3});
 assert.match(instrumentReading(s,r,'pl'),/Klucz Żółty/);
 assert.match(instrumentReading(s,r,'en'),/Key Yellow/);
 assert.ok(links.has(port(s,0)));
 s.rot=3;
 trace(parts,links);
 assert.equal(links.has(port(s,0)),false);
});

test('a self-cancelling key is inconclusive, never a transient win',()=>{
 const s=optic('spectralSwitch',7,7,2);
 const parts=[optic('laser',0,7,2,1),s,optic('mirror',10,7,7),optic('mirror',10,11,1),
  optic('mirror',7,11,3),optic('target',6,7,0,1)];
 const links=new Map(),res=trace(parts,links);
 assert.equal(res.truncated,true);
 assert.equal(res.won,false);
 assert.equal(links.size,0);
 assert.match(instrumentReading(s,res,'pl'),/Niestabilny/);
});

test('50 original Paradox circuits use different kits, eight worlds and independent progress',()=>{
 assert.equal(levels.length,50);
 assert.notEqual(campaignProgressId(levels),campaignProgressId(MASTER_LEVELS));
 assert.equal(new Set(levels.map((_,i)=>campaignWorld('paradox',i).id)).size,16);
 assert.equal(new Set(levels.map(l=>l.solution.map(s=>l.pieces[s.index][0]).sort().join())).size,50);
 for(const language of ['pl','en']){
  assert.equal(new Set(levels.map(l=>l.title[language])).size,50);
  assert.equal(new Set(levels.map(l=>l.description[language])).size,50);
  assert.equal(new Set(levels.flatMap(l=>l.hints.map(h=>h[language]))).size,100);
 }
 for(const [i,l] of levels.entries()){
  const ps=createPuzzlePieces(l),start=trace(ps);
  assert.ok(!start.won&&!start.truncated&&l.startMovablesInTray);
  assert.ok(l.solution.length>=7&&start.total>=10);
  assert.ok(verifyPuzzleSolution(l,l.solution).valid,l.title.pl);
  for(const s of l.solution)Object.assign(ps[s.index],s,{inTray:false});
  const result=trace(ps);
  assert.ok(result.won&&trace(ps.slice().reverse()).won);
  const switches=ps.filter(p=>p.type==='spectralSwitch');
  assert.ok(switches.length);
  for(const p of switches){
   const {straight,turn}=switchSignals(p,result);
   assert.ok(straight&&turn,'both outlets in '+(i+1));
  }
  for(const s of l.solution){
   assert.ok(movable.has(ps[s.index].type));
   assert.ok(!trace(ps.filter(p=>p!==ps[s.index])).won,l.title.en);
  }
  // Stronger exhaustive check available offline. No personal data needed.
  if(process.env.PARADOX_SUBSETS){
   const fixed=ps.filter(p=>!movable.has(p.type));
   const tools=ps.filter(p=>movable.has(p.type));
   for(let mask=0;mask<(1<<tools.length)-1;mask++){
    const subset=fixed.concat(tools.filter((_,k)=>mask&(1<<k)));
    assert.ok(!trace(subset).won,l.title.en+' shortcut '+mask);
   }
  }
 }
});

test('all Paradox hints replay in both languages to a win, including the stable loop',()=>{
 for(const level of levels){
  const ps=createPuzzlePieces(level);
  for(let n=0;n<=level.solution.length;n++){
   const r=trace(ps);
   if(r.won)break;
   for(const stage of [1,2])for(const lang of ['pl','en']){
    const h=contextualHint(level,ps,stage,lang,level.solution,r);
    assert.ok(h.verified&&h.body.trim());
    if(n===0)assert.equal(h.body,level.hints[stage-1][lang]);
   }
   const hints=['pl','en'].map(lang=>contextualHint(level,ps,3,lang,level.solution,r));
   const [a,b]=hints;
   assert.ok(a.verified&&b.verified&&a.action&&a.preview,level.title.pl+' '+n);
   assert.deepEqual(a.preview,b.preview);
   assert.deepEqual(a.action,b.action);
   const p=ps.find(t=>t.id===a.action.pieceId);
   assert.ok(p.inTray,level.title.pl+' repeated move '+n);
   const {x,y,rot}=a.preview;
   assert.ok(!ps.some(t=>!t.inTray&&t.x===x&&t.y===y));
   Object.assign(p,{x,y,rot,inTray:false});
  }
  assert.ok(trace(ps).won,level.title.pl);
 }
});

test('late switch routes keep the draft even without consulting the reference solution',()=>{
 // Include a temporary loss of a receiver (30), paired control (15)
 // and a portal carrying one of the inputs (34).
 for(const id of [2,15,30,34,47,48]){
  const rows=checkEndings(levels[id-1],700+id,[2,3]);
  assert.equal(rows.length,2);
  assert.ok(rows.every(r=>r.preserved),id+' displaced a working optic');
 }
});

test('Paradox preserves creative mirror shortcuts but still measures the critical signals',()=>{
 // Two bends can be collapsed into one on 8 and 11. In the later
 // circuits the receiver between events must see the intermediate colour.
 const cases=[
  [8,[[12,13],[12,10]],['mirror',11,10,7],true],
  [11,[[3,8],[3,11]],['mirror',2,11,3],true],
  [13,[[13,4],[7,4]],['splitter',13,3,3],false],
  [13,[[13,4],[11,4]],['mirror',13,3,7],false],
  [29,[[10,7],[5,7]],['doppler',5,7,4],false],
  [45,[[8,5],[7,7]],['doppler',8,7,4],false],
  [45,[[8,5],[8,2]],['splitter',4,4,1],false]
 ];
 for(const [id,pair,[type,x,y,rot],wins] of cases){
  const level=levels[id-1];
  const removed=level.solution.filter(m=>pair.some(([u,v])=>m.x===u&&m.y===v));
  assert.equal(removed.length,2);
  const {index}=removed.find(m=>level.pieces[m.index][0]===type);
  const route=level.solution.filter(m=>!removed.includes(m)).concat({index,x,y,rot});
  const check=verifyPuzzleSolution(level,route);
  if(id===45&&type==='doppler'){
   // The red receiver now occupies the bypass cell itself.
   assert.ok(level.pieces.some(([t,u,v,,c])=>t==='target'&&x===u&&y===v&&c===1));
   assert.equal(check.reason,'collision');
  }else assert.ok(check.result&&!check.result.truncated,level.title.pl);
  assert.equal(check.valid,wins,level.title.pl);
 }
});

test('Paradox preserves 0.2.60 progress but isolates revised board drafts',()=>{
 const id=campaignProgressId(levels);
 assert.equal(id,'133p8hq');
 const revised=new Set([2,6,10,14,15,16,18,22,32,36,48,49]);
 for(const index of levels.keys()){
  assert.equal(draftPackId(id,index),revised.has(index+1)?id+'-r2':id);
  assert.equal(draftPackId('expert',index),'expert');
 }
});

test('both ports are explained at the right moment in the opening puzzle',()=>{
 const level=levels[0],ps=createPuzzlePieces(level);
 let held=false,lit=false;
 for(let turn=0;turn<level.solution.length;turn++){
  const before=trace(ps);
  const clue=(s,lang)=>contextualHint(level,ps,s,lang,level.solution,before);
  const h=clue(3,'pl');
  const optic=ps.find(o=>o.id===h.action.pieceId);
  const switchOnBoard=ps.find(p=>p.type==='spectralSwitch'&&!p.inTray);
  const keep=clue(1,'pl').body.includes('Zostaw zwrotnicę');
  if(keep){
   assert.match(clue(1,'en').body,/Keep the switch/);
   assert.ok(switchOnBoard);
   assert.notEqual(switchOnBoard,optic);
   assert.equal(switchSignals(switchOnBoard,before).turn,0);
  }
  const {x,y,rot}=h.preview;
  Object.assign(optic,{x,y,rot,inTray:false});
  const after=trace(ps);
  if(optic.type==='spectralSwitch'){
   assert.match(h.reason,/Zachowaj ten kąt.*złotego portu.*zielony/);
   assert.equal(switchSignals(optic,after).key,0);
   held=true;
  }
  if(keep){
   const {turn,straight}=switchSignals(switchOnBoard,after);
   assert.deepEqual([turn,straight],[2,5]);
   lit=true;
  }
 }
 assert.ok(held&&lit);
});

test('five missing instruments including paired inversions or portal chains',()=>{
 for(const row of checkEndings(levels[47],1033-2*47,[4,5]))assert.ok(row.preserved,'two live gate inputs');
 for(const id of [21,31]){
  const rows=checkEndings(levels[id-1],700+id,[4,5]);
  assert.equal(rows.length,2);
  assert.ok(rows.every(r=>r.preserved),id+' displaced a working optic');
 }
});

test('switch, entanglement and simultaneous mirror detours survive bilingual hints',()=>{
 const fixtures=[...paradoxDetours()];
 const examples=[...['spectralSwitch','tangler'].map(type=>fixtures.find(f=>
  f.level.pieces[f.draft[0].index][0]===type)),fixtures.find(f=>f.double),fixtures.findLast(f=>f.double),
  fixtures.find(f=>f.number===45)];
 for(const {level,draft,number,missing} of examples){
  const {row}=playCase(level,draft,'Paradox '+number,missing);
  assert.ok(row.preserved,'player route lost on stage '+number);
 }
});
