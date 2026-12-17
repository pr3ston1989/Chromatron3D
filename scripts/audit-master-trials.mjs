// Offline shortcut audit. Keep any subset of the reference layout, then
// reposition or rotate up to one more piece. Also try building from an
// empty tray layout with two entirely different placements. This is not
// a proof of global minimality. Run with node scripts/audit-master-trials.mjs.
import {MASTER_LEVELS} from '../src/master-trials.js';
import {trace} from '../src/optics.js';
import {createPuzzlePieces} from '../src/puzzle-solver.js';

function audit(level){
 const pieces=createPuzzlePieces(level);
 const solution=level.solution;
 const key=(x,y)=>x*15+y;
 let checks=0;
 function inspect(depth){
  const result=trace(pieces);
  checks++;
  if(result.won){
   const route=pieces.filter(p=>!p.inTray&&solution.some(s=>s.index===p.id-1));
   throw Error(level.title.en+' shortcut '+JSON.stringify(route));
  }
  if(!depth)return;
  // All tools in these trials require an incident ray to have any effect.
  // Two-sided reflectors and splitters repeat after a half turn.
  const cells=new Set(result.segments.map(s=>key(s.nx,s.ny)));
  for(const p of pieces)if(!p.inTray)cells.delete(key(p.x,p.y));
  const tried=new Set();
  for(const p of pieces){
   if(!p.inTray||tried.has(p.type))continue;
   tried.add(p.type);
   const turns=['dualReflector','splitter'].includes(p.type)?4:8;
   p.inTray=false;
   for(const c of cells){
    p.x=Math.floor(c/15);
    p.y=c%15;
    for(p.rot=0;p.rot<turns;p.rot++)inspect(depth-1);
   }
   p.inTray=true;
  }
 }
 for(let mask=0;mask<2**solution.length-1;mask++){
  let removed=0;
  for(const [j,m] of solution.entries()){
   const inTray=!(mask&1<<j);
   Object.assign(pieces[m.index],m,{inTray});
   if(inTray)removed++;
  }
  inspect(mask===0?2:removed>1?1:0);
 }
 console.log(level.title.en,checks,'checks');
 return checks;
}

let total=0;
for(const level of MASTER_LEVELS)total+=audit(level);
console.log(total,'layouts checked including repeated paths. No shortcuts in this search.');
