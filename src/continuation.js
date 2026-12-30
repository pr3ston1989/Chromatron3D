import {movable} from './optics.js';
import {createPuzzlePieces,verifyPuzzleSolution} from './puzzle-solver.js';

// The tray order is stable, but two mirrors can trade places and still
// describe exactly the same route. A red and a green filter cannot.
export function boardDraft(pieces){
 return pieces.flatMap(({type,x,y,rot,inTray},index)=>
  !inTray&&movable.has(type)?[{index,x,y,rot}]:[]);
}
export function fitsRoute(level,draft,route){
 return draft.every(p=>route.some(m=>{
  if(m.x!==p.x||m.y!==p.y||m.rot!==p.rot)return false;
  const [type,,,,color]=level.pieces[p.index];
  const other=level.pieces[m.index];
  return type===other[0]&&(type!=='filter'||color===other[4]);
 }));
}

// Even early in a long puzzle, see whether a two-bend detour can slide
// sideways with the player's mirror. All other instruments stay in the
// reference slots. Reserve already built cells, regardless of inventory ID.
function* translatedPairs(level,draft,reference){
 if(!reference||reference.length<3||draft.length>=reference.length)return;
 const spare=reference.filter(m=>!fitsRoute(level,[m],draft));
 const changed=draft.filter(m=>!fitsRoute(level,[m],reference));
 if(changed.length!==1)return;
 const [pivot]=changed;
 if(level.pieces[pivot.index][0]!=='mirror')return;
 for(const entry of spare){
  if(entry.rot!==pivot.rot||level.pieces[entry.index][0]!=='mirror')continue;
  const dx=pivot.x-entry.x,dy=pivot.y-entry.y;
  for(const exit of spare){
   if(exit===entry||level.pieces[exit.index][0]!=='mirror')continue;
   const x=exit.x+dx,y=exit.y+dy;
   if(x<0||y<0||x>=15||y>=15)continue;
   yield reference.map(m=>m===entry||m===exit?{...m,x:m.x+dx,y:m.y+dy}:m);
  }
 }
}

// Search from a real position, including all of the player's working paths.
// Only the worker explores branches. A miss does not disprove this layout.
export function findContinuation(level,draft,{maxChecks=4500,maxEdges=380000}={}){
 let checks=0,edges=0;
 const stop=()=>checks>=maxChecks||edges>=maxEdges;
 const end=(status,solution=null)=>({status,solution,checks});
 function probe(moves){
  checks++;
  const check=verifyPuzzleSolution(level,moves);
  edges+=check.result?.segments.length??0;
  return check;
 }
 if(stop())return end('budget');
 const start=probe(draft);
 if(!start.result||start.result.truncated||start.result.unsupported.length)return end('unsupported');
 if(start.valid)return end('solved',draft);
 if(level.solution){
  for(const route of translatedPairs(level,draft,level.solution)){
   if(stop())return end('budget');
   if(checks>=97)break;
   if(probe(route).valid)return end('solved',route);
  }
 }
 const pieces=createPuzzlePieces(level);
 const targets=pieces.filter(p=>p.type==='target');
 const fixed=new Set(pieces.filter(p=>!p.inTray).map(p=>p.y*15+p.x));
 function* additions(layout,result,onlyIndex=null){
  const used=new Set(layout.map(p=>p.index)),seen=new Set(),tray=[];
  for(const [index,p] of pieces.entries()){
   if(!p.inTray||used.has(index)||(onlyIndex!==null&&index!==onlyIndex))continue;
   const kind=p.type==='filter'?p.type+p.color:p.type;
   if(!seen.has(kind)){seen.add(kind);tray.push(index)}
  }
  if(!tray.length)return;
  const occupied=new Set(fixed),cells=[];
  for(const p of layout)occupied.add(p.y*15+p.x);
  const dark=targets.filter(t=>result.received.get(t.id)!==t.color);
  // Try intersections of the current ray and a receiver axis first.
  // This is a ranking only. Diagonals and mixed spectra stay eligible.
  for(const {nx:x,ny:y} of result.segments){
   const key=y*15+x;
   if(occupied.has(key))continue;
   occupied.add(key);
   const score=dark.reduce((sum,t)=>sum+Number(x===t.x||y===t.y||
    Math.abs(t.x-x)===Math.abs(t.y-y)),0);
   cells.push({x,y,score});
  }
  cells.sort((a,b)=>b.score-a.score);
  for(const {x,y} of cells)for(const index of tray)for(let rot=0;rot<8;rot++)yield {index,x,y,rot};
 }
 // Prefer finishing with one extra piece. Retain productive first turns
 // for the two-piece pass. Store moves, never thousands of trace graphs.
 const first=[];
 for(const m of additions(draft,start.result)){
  if(stop())return end('budget');
  const route=[...draft,m],check=probe(route);
  if(check.valid)return end('solved',route);
  if(!check.result||check.result.truncated)continue;
  if(check.result.segments.some(s=>s.x===m.x&&s.y===m.y))
   first.push({m,lit:check.result.active});
 }
 // A single turn or removal may already finish the puzzle. Check every
 // orientation, including asymmetric optics and colour-changing devices.
 for(const p of draft){
  for(const delta of [1,-1,2,-2,3,-3,4,0]){
   if(stop())return end('budget');
   const route=delta?draft.map(m=>m===p?{...p,rot:(p.rot+8+delta)%8}:m):draft.filter(m=>m!==p);
   if(probe(route).valid)return end('solved',route);
  }
 }
 // Moving one wrong optic exposes a different beam, so trace without
 // that optic before listing possible new cells. Reserve half the budget
 // for branches that use two pieces from the tray.
 const twoLeft=pieces.filter(p=>p.inTray).length>=draft.length+2;
 const moveLimit=twoLeft?Math.floor(maxChecks/2):maxChecks;
 for(const p of draft){
  if(stop())return end('budget');
  if(checks>=moveLimit)break;
  const rest=draft.filter(m=>m!==p),{result}=probe(rest);
  if(!result||result.truncated)continue;
  for(const m of additions(rest,result,p.index)){
   if(stop())return end('budget');
   if(checks>=moveLimit)break;
   if(m.x===p.x&&m.y===p.y)continue;
   const route=[...rest,m];
   if(probe(route).valid)return end('solved',route);
  }
 }
 if(twoLeft){
  first.sort((a,b)=>b.lit-a.lit);
  for(const {m} of first){
   if(stop())return end('budget');
   const partial=[...draft,m],{result}=probe(partial);
   for(const last of additions(partial,result)){
    if(stop())return end('budget');
    const route=[...partial,last];
    if(probe(route).valid)return end('solved',route);
   }
  }
 }
 return end(stop()?'budget':'incomplete');
}
