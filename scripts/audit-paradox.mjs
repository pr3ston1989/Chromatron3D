// Reproducible checks of alternate, unfinished and shortened Paradox routes.
// Run separately from the fast suite. Do not feed winning detours to the solver.
import assert from 'node:assert/strict';
import {PARADOX_LEVELS as levels} from '../src/paradox.js';
import {trace} from '../src/optics.js';
import {distinctTurns} from '../src/bend-routes.js';
import {createPuzzlePieces} from '../src/puzzle-solver.js';
import {findContinuation} from '../src/continuation.js';
import {paradoxDetours} from './paradox-detours.mjs';
import {checkEndings,playCase} from './audit-continuations.mjs';

function auditHints(){
 const blind=[],empty=[],detours=[];
 for(const [index,level] of levels.entries()){
  const opening=findContinuation({...level,solution:null},[]);
  if(opening.solution)empty.push(index+1);
  // Vary which live optics surround the missing section. The second
  // ordering is independent of the cases used when tuning frontier width.
  for(const [sample,seed,depths] of [[1,701+index,[2,3,4,5]],[2,1033-2*index,[3,4,5]]]){
   for(const row of checkEndings(level,seed,depths)){
    blind.push({...row,level:index+1,sample});
   }
  }
 }
 console.log('Solved from scratch within the worker budget',empty);
 for(const depth of [2,3,4,5]){
  const batch=blind.filter(r=>r.missing===depth);
  const missed=batch.filter(r=>!r.preserved).map(r=>[r.level,r.sample]);
  console.log({depth,total:batch.length,preserved:batch.length-missed.length,missed});
 }
 for(const {level,number,draft,missing,double} of paradoxDetours()){
  const live=draft.slice().sort((a,b)=>a.index-b.index);
  const {row}=playCase(level,live,'Paradox '+number,missing);
  assert.ok(row.preserved,'detour lost on stage '+number);
  detours.push({number,double,checks:row.checks});
 }
 console.log({detours:detours.length,double:detours.filter(r=>r.double).length,
  stages:new Set(detours.map(r=>r.number)).size,maxChecks:Math.max(...detours.map(r=>r.checks))});
}

// Remove two reference pieces. Try either one alone in every live beam,
// scanning the entire board for portal endpoints or unstable circuits.
// These are local reductions. They cannot prove global minimality.
function auditShortcuts(){
 let checks=0;
 const shortcuts=[];
 for(const [i,level] of levels.entries()){
  const pieces=createPuzzlePieces(level);
  for(const a of level.solution)Object.assign(pieces[a.index],a,{inTray:false});
  for(const a of level.solution)for(const b of level.solution){
   if(b.index>=a.index)continue;
   const ps=pieces.filter((_,k)=>k!==a.index&&k!==b.index);
   const occupied=new Set(ps.map(p=>p.x+15*p.y));
   const result=trace(ps);
   const lit=new Set(result.segments.filter(s=>s.nx>=0&&s.ny>=0&&s.nx<15&&s.ny<15)
    .map(s=>s.nx+15*s.ny));
   const tried=new Set();
   for(const s of [a,b]){
    const p={...pieces[s.index]},key=p.type+(p.type==='filter'?p.color:0);
    if(tried.has(key))continue;
    tried.add(key);
    const stock=ps.concat(p);
    const cells=p.type==='mobileTeleporter'||result.truncated?Array.from({length:225},(_,i)=>i):lit;
    search:for(const c of cells){
     if(occupied.has(c))continue;
     p.x=c%15;
     p.y=Math.floor(c/15);
     for(p.rot=0;p.rot<distinctTurns(p.type);p.rot++){
      checks++;
      if(!trace(stock).won)continue;
      shortcuts.push({stage:i+1,removed:[a.index,b.index],replacement:[p.type,p.x,p.y,p.rot]});
      break search;
     }
    }
   }
  }
 }
 console.log(JSON.stringify({checks,shortcuts}));
}

if(process.argv.includes('--shortcuts'))auditShortcuts();
else auditHints();
