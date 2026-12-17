// Offline shortcut audit. Keep any subset of the reference layout, then
// reposition or rotate up to one more piece. Also try building from an
// empty tray layout with two entirely different placements. This is not
// a proof of global minimality. Run with node scripts/audit-master-trials.mjs.
import {MASTER_LEVELS} from '../src/master-trials.js';
import {trace,DX,DY} from '../src/optics.js';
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
  const cells=new Set(result.segments.map(s=>key(s.nx,s.ny)));
  // An exit can affect light without ever being hit by an incident ray.
  // Follow lit entrances through obstacles, up to the next existing exit.
  const exits=new Set();
  if(pieces.some(p=>p.inTray&&p.type==='mobileTeleporter')){
   const portals=new Set(pieces.filter(p=>!p.inTray&&['teleporter','mobileTeleporter'].includes(p.type)).map(p=>key(p.x,p.y)));
   for(const s of result.segments){
    if(!portals.has(key(s.nx,s.ny)))continue;
    const d=DX.findIndex((dx,i)=>dx===s.nx-s.x&&DY[i]===s.ny-s.y);
    for(let x=s.nx+DX[d],y=s.ny+DY[d];x>=0&&x<15&&y>=0&&y<15;x+=DX[d],y+=DY[d]){
     if(portals.has(key(x,y)))break;
     exits.add(key(x,y));
    }
   }
  }
  for(const p of pieces)if(!p.inTray){
   cells.delete(key(p.x,p.y));
   exits.delete(key(p.x,p.y));
  }
  const tried=new Set();
  for(const p of pieces){
   if(!p.inTray||tried.has(p.type))continue;
   tried.add(p.type);
   const turns=({dualReflector:4,splitter:4,multiFilter:4,quadBender:4,complementor:2,mobileTeleporter:1})[p.type]??8;
   p.inTray=false;
   for(const c of p.type==='mobileTeleporter'?new Set([...cells,...exits]):cells){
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
const selected=process.argv.slice(2).map(Number);
if(selected.some(n=>!Number.isInteger(n)||!MASTER_LEVELS[n-1]))throw Error('Invalid trial number');
for(const [i,level] of MASTER_LEVELS.entries())if(!selected.length||selected.includes(i+1))total+=audit(level);
console.log(total,'layouts checked including repeated paths. No shortcuts in this search.');
