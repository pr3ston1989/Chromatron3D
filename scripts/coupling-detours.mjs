import {COUPLED_LEVELS} from '../src/coupling.js';
import {createPuzzlePieces,verifyPuzzleSolution} from '../src/puzzle-solver.js';

// Independent fixtures for a second wiring of the upper and lower paths.
// The player can enter it with only one mirror in play. The required
// dial settings differ both from the saved poses and the published ones.
export function crossFeed(){
 const level=COUPLED_LEVELS[4];
 const ps=createPuzzlePieces(level);
 const poses=new Map([['4,7',[4,7,7]],['10,7',[10,7,3]],['6,5',[6,5,3]],['8,10',[8,10,7]],
  ['4,5',[10,5,7]],['10,10',[4,10,3]],['6,3',[6,4,2]]]);
 const solution=level.solution.map(m=>{
  const pose=poses.get(m.x+','+m.y);
  if(!pose)return m;
  const [x,y,rot]=pose;
  return {index:m.index,x,y,rot};
 });
 const draft=solution.filter(m=>ps[m.index].coupling||m.x===10&&m.y===5||m.x===6&&m.y===4)
  .map(m=>ps[m.index].coupling?.letter==='B'?{...m,rot:ps[m.index].rot}:m);
 return {level,solution,draft};
}

// Find two or three simultaneous substitutions with the real optics.
// Start the guide with the alternatives in place, the rest in the tray
// and one dial partly rotated. Keep only full, verified solutions.
export function* detours(){
 for(const [i,l] of COUPLED_LEVELS.entries()){
  const ps=createPuzzlePieces(l);
  const loose=l.solution.filter(p=>ps[p.index].inTray);
  const variants=[];
  for(const src of loose){
   const p=ps[src.index];
   if(!['filter','doppler','complementor','multiFilter','mobileTeleporter'].includes(p.type))continue;
   const options=[];
   for(let d=1;d<6;d++){
    for(const [dx,dy] of [[d,0],[0,d],[-d,0],[0,-d],[d,d],[-d,d],[d,-d],[-d,-d]]){
     const m={...src,x:src.x+dx,y:src.y+dy};
     const moves=l.solution.map(q=>q===src?m:q);
     if(verifyPuzzleSolution(l,moves).valid)options.push(m);
    }
   }
   if(options.length)variants.push(options);
  }
  if(variants.length<2)continue;
  let best=[];
  for(const choices of variants){
   for(const candidate of choices){
    const moves=l.solution.map(m=>[...best,candidate].find(p=>p.index===m.index)??m);
    if(verifyPuzzleSolution(l,moves).valid){best.push(candidate);break}
   }
   if(best.length===3)break;
  }
  if(best.length<2)continue;
  const draft=l.solution.filter(m=>ps[m.index].coupling).map(m=>{
   const c=ps[m.index].coupling;
   return c.letter==='B'?{...m,rot:ps[m.index].rot}:m;
  });
  yield {number:i+1,level:l,draft:[...draft,...best],changed:best};
 }
}
