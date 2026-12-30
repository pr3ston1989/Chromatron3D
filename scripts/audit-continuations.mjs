/**
 * Reproduce difficult late-game hint requests without looking up a solution.
 * Only case identifiers, verification counts and outcomes leave this process.
 */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readLocalCampaigns} from './local-campaigns.mjs';
import {MASTER_LEVELS} from '../src/master-trials.js';
import {createPuzzlePieces,verifyPuzzleSolution} from '../src/puzzle-solver.js';
import {findContinuation,fitsRoute} from '../src/continuation.js';
import {contextualHint} from '../src/hint-assistant.js';
import {trace} from '../src/optics.js';

function replay(level,draft,solution,id){
 const live=createPuzzlePieces(level);
 for(const {index,x,y,rot} of draft)Object.assign(live[index],{x,y,rot,inTray:false});
 const seen=new Set();
 for(let i=0;i<=(draft.length+solution.length)*2;i++){
  const result=trace(live);
  if(result.won)return;
  const state=live.map(p=>p.inTray?'-':[p.x,p.y,p.rot].join(',')).join('/');
  assert.ok(!seen.has(state),id+' repeated hint position');
  seen.add(state);
  const hint=(lang,stage)=>contextualHint(level,live,stage,lang,solution,result,true);
  for(const lang of ['pl','en'])for(const stage of [1,2]){
   assert.ok(hint(lang,stage).body?.trim(),id+' missing clue '+lang+' '+stage);
  }
  const pl=hint('pl',3),en=hint('en',3);
  assert.ok(pl.verified&&en.verified&&pl.action,id+' no exact move');
  // Do not dump private positions to the console even on a failed check.
  assert.ok(JSON.stringify([pl.action,pl.preview])===JSON.stringify([en.action,en.preview]),
   id+' languages disagree');
  const piece=live.find(p=>p.id===pl.action.pieceId);
  assert.ok(piece,id+' unknown instrument');
  if(pl.action.kind==='remove')piece.inTray=true;
  else{
   const {x,y,rot}=pl.preview;
   assert.ok(!live.some(p=>p!==piece&&!p.inTray&&p.x===x&&p.y===y),id+' collision');
   Object.assign(piece,{x,y,rot,inTray:false});
  }
 }
 throw Error(id+' hints did not finish');
}

export function checkEndings(level,number,depths=[2,3]){
 assert.ok(verifyPuzzleSolution(level,level.solution).valid,number+' invalid starting reference');
 // The same reproducible sample is used across Windows, CI and local runs.
 // A solution is used to make the partial position, never as search input.
 const order=p=>(p.index+number)*31%67;
 const moves=level.solution.slice().sort((a,b)=>order(a)-order(b));
 const blind={...level,solution:null};
 const cases=[];
 for(const missing of depths){
  if(moves.length<missing)continue;
  const draft=moves.slice(missing);
  if(verifyPuzzleSolution(blind,draft).valid)continue;
  const id=number+'-'+missing;
  const {status,solution,checks}=findContinuation(blind,draft);
  assert.ok(checks<=4500,id+' too many candidates');
  assert.ok(status!=='unsupported',id+' unsupported start');
  if(status==='solved'){
   assert.ok(verifyPuzzleSolution(blind,solution).valid,id+' invalid finish');
   replay(blind,draft,solution,id);
  }else assert.equal(solution,null);
  cases.push({id,missing,status,checks,preserved:!!solution&&fitsRoute(blind,draft,solution)});
 }
 return cases;
}

export function regressions(before,after){
 const lookup=new Map(after.map(row=>[row.id,row]));
 return before.filter(row=>{
  const now=lookup.get(row.id);
  return !now||(row.status==='solved'&&now.status!=='solved')||(row.preserved&&!now.preserved);
 }).map(row=>row.id);
}

function audit(args){
 const depths=args.includes('--four')?[2,3,4]:[2,3];
 const groups=[[6,MASTER_LEVELS]];
 if(args.includes('--local')){
  const packs=readLocalCampaigns(fileURLToPath(new URL('../original/',import.meta.url)));
  assert.ok(packs.length===4&&packs.every(p=>p.levels.length===50)&&packs[0].archive?.length===12,
   'Expected four local campaigns and Archive I');
  groups.unshift(...packs.map(p=>[p.game,p.levels]),[5,packs[0].archive]);
 }
 const rows=groups.flatMap(([n,list])=>list.flatMap((l,i)=>checkEndings(l,100*n+i+1,depths)));
 if(args.includes('--json'))console.log(JSON.stringify(rows));
 else for(const missing of depths){
  const batch=rows.filter(row=>row.missing===missing);
  console.log({missing,cases:batch.length,solved:batch.filter(r=>r.status==='solved').length,
   preserved:batch.filter(r=>r.preserved).length,budget:batch.filter(r=>r.status==='budget').length,
   incomplete:batch.filter(r=>r.status==='incomplete').length});
 }
 const compare=args.indexOf('--compare');
 if(compare!==-1){
  const before=JSON.parse(readFileSync(args[compare+1],'utf8').replace(/^\uFEFF/,''));
  const lost=regressions(before,rows);
  if(lost.length)throw Error('Missing or regressed cases: '+lost.join(', '));
 }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))audit(process.argv.slice(2));
