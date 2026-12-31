// Offline only. Do not read imported puzzles, private saves or local libraries.
import {writeFileSync} from 'node:fs';
import {MASTER_LEVELS} from '../src/master-trials.js';
import {PARADOX_LEVELS} from '../src/paradox.js';
import {COUPLED_LEVELS} from '../src/coupling.js';
import {createPuzzlePieces,verifyPuzzleSolution} from '../src/puzzle-solver.js';
import {crossFeed,detours} from './coupling-detours.mjs';
import {paradoxDetours} from './paradox-detours.mjs';

const book=new Map();
function add(level,moves){
 if(!verifyPuzzleSolution(level,moves).valid)return;
 // Store only slots that differ from the shipped route. -1 leaves a spare in the tray.
 const patch=[];
 for(const ref of level.solution){
  const m=moves.find(s=>s.index===ref.index);
  if(!m)patch.push([ref.index,-1]);
  else if(ref.x!==m.x||ref.y!==m.y||ref.rot!==m.rot)patch.push([m.index,m.x,m.y,m.rot]);
 }
 if(!patch.length)return;
 if(!book.has(level))book.set(level,new Map());
 book.get(level).set(JSON.stringify(patch),patch);
}
const crossed=crossFeed();
add(crossed.level,crossed.solution);
for(const {level,solution} of paradoxDetours())add(level,solution);
for(const {level,changed} of detours()){
 add(level,level.solution.map(m=>changed.find(p=>p.index===m.index)??m));
}

const output={};
for(const [id,pack] of Object.entries({master:MASTER_LEVELS,paradox:PARADOX_LEVELS,coupling:COUPLED_LEVELS})){
 output[id]=pack.map(level=>{
  const initial=createPuzzlePieces(level);
  const solution=level.solution;
  // Check translations along cardinal and diagonal runs outside the game.
  // Limit single-piece detours so a long straight path cannot fill the book.
  const movable=solution.filter(m=>!initial[m.index].coupling);
  const keep=(book.get(level)?.size??0)+16;
  outer:for(let distance=1;distance<15;distance++){
   for(const p of movable){
    for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
     const x=p.x+distance*dx,y=p.y+distance*dy;
     if(Math.min(x,y)<0||Math.max(x,y)>14)continue;
     add(level,solution.map(m=>p===m?{...m,x,y}:m));
     if(book.get(level)?.size>=keep)break outer;
    }
   }
  }
  return [...(book.get(level)?.values()??[])];
 });
 console.log(id,output[id].filter(routes=>routes.length).length,'levels with',output[id].flat().length,'alternate routes');
}
writeFileSync(new URL('../src/hint-routes.json',import.meta.url),'{\n'+Object.entries(output)
 .map(([id,pack])=>' "'+id+'":[\n  '+pack.map(s=>JSON.stringify(s)).join(',\n  ')+'\n ]').join(',\n')+'\n}\n');
