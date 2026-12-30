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

// Match the remaining slots by optical function, not by inventory ID.
// A pair of independently rerouted filters can require *both* substitutions
// at once. Keep every live optic, including any useful spare from the tray.
function* extensions(level,pieces,draft,reference){
 const changed=draft.filter(m=>!fitsRoute(level,[m],reference));
 if(!changed.length)return;
 const kind=i=>pieces[i].type==='filter'?'filter'+pieces[i].color:pieces[i].type;
 const free=pieces.flatMap((p,i)=>p.inTray&&!draft.some(d=>d.index===i)?[i]:[]);
 let matches=[{left:reference.filter(m=>!fitsRoute(level,[m],draft)),cost:0}];
 for(const p of changed){
  const next=new Map();
  for(const {left,cost} of matches){
   const same=left.filter(m=>kind(m.index)===kind(p.index));
   const pinned=left.find(m=>m.x===p.x&&m.y===p.y);
   // A live piece occupying a required cell must replace that exact slot.
   // For crossed placements, other kinds can claim their own slots later.
   const options=pinned&&same.includes(pinned)?[pinned]:same;
   if(free.filter(i=>kind(i)===kind(p.index)).length>=same.length)options.push(null);
   for(const m of options){
    const rest=m?left.filter(v=>v!==m):left;
    const distance=m?Math.abs(p.x-m.x)+Math.abs(p.y-m.y):0;
    const score=cost+distance+(distance&&m.rot!==p.rot?8:0);
    const key=rest.map(v=>v.index).join(',');
    if(!next.has(key)||score<next.get(key).cost)next.set(key,{left:rest,cost:score});
   }
  }
  matches=[...next.values()].sort((a,b)=>a.cost-b.cost).slice(0,32);
 }
 for(const {left} of matches){
  const stock=free.slice(),moves=draft.slice();
  for(const m of left){
   const slot=stock.findIndex(i=>kind(i)===kind(m.index));
   if(slot<0)break;
   moves.push({...m,index:stock.splice(slot,1)[0]});
  }
  if(moves.length===left.length+draft.length)yield moves;
 }
}

// Several corrections may be pending when the player follows a guide.
// Keep it while the remaining discrepancies are a subset of the initial ones.
export function followsPlan(level,draft,plan,initial){
 return draft.every(p=>fitsRoute(level,[p],plan)||initial.some(m=>
  m.index===p.index&&m.x===p.x&&m.y===p.y&&m.rot===p.rot));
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
 if(!start.result||start.result.unsupported.length)return end('unsupported');
 if(start.valid)return end('solved',draft);
 const pieces=createPuzzlePieces(level);
 if(level.solution){
  for(const route of translatedPairs(level,draft,level.solution)){
   if(stop())return end('budget');
   if(checks>=97)break;
   if(probe(route).valid)return end('solved',route);
  }
  if(start.result.truncated||draft.length+1<level.solution.length){
   for(const route of extensions(level,pieces,draft,level.solution)){
    if(stop())return end('budget');
    if(probe(route).valid)return end('solved',route);
   }
  }
 }
 // A looping draft may be repaired by a verified completion, but its
 // incomplete ray trace is never a basis for ranking or suggesting moves.
 if(start.result.truncated)return end('incomplete');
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
 // Explore independent light paths together. Round-robin siblings keep a
 // single long beam or a full tray from consuming the entire next depth.
 const count=[0,1,1,2,1,2,2,3];
 const seen=new Set();
 function score(result){
  let value=result.active*100;
  for(const t of targets){
   const light=result.received.get(t.id)??0;
   value+=8*count[light&t.color]-5*count[light&~t.color];
  }
  return value;
 }
 function* actions({layout,result},depth){
  const hits=new Set(result.segments.map(s=>s.ny*15+s.nx));
  for(const p of layout){
   if(depth>1&&!hits.has(p.y*15+p.x))continue;
   for(const delta of [1,-1,2,-2,3,-3,4,0]){
    const turn={...p,rot:(p.rot+8+delta)%8};
    yield [delta?layout.map(m=>m===p?turn:m):layout.filter(m=>m!==p),p];
   }
  }
  for(const m of additions(layout,result))yield [[...layout,m],m];
 }
 const signature=layout=>layout.map(({index,x,y,rot})=>{
  const p=pieces[index];
  return (p.type==='filter'?'filter'+p.color:p.type)+':'+((15*y+x)*8+rot);
 }).sort().join('/');
 seen.add(signature(draft));
 let frontier=[{layout:draft,result:start.result}];
 const maxDepth=Math.min(4,pieces.filter(p=>p.inTray).length);
 for(let depth=1;depth<=maxDepth&&frontier.length;depth++){
  const streams=frontier.map(node=>actions(node,depth)),best=new Map();
  // Reserve work for a relocation after the first pass, and time for
  // deeper branches even on boards with thousands of possible first moves.
  const share=depth===1?.26:depth/maxDepth;
  const limit=Math.min(maxChecks,Math.max(32,Math.ceil(maxChecks*share)));
  const within=()=>checks<limit&&edges<maxEdges*share;
  while(streams.length&&within()){
   for(let i=0;i<streams.length&&within();){
    const {value,done}=streams[i].next();
    if(done){streams.splice(i,1);continue}
    i++;
    const [route,p]=value,key=signature(route);
    if(seen.has(key))continue;
    seen.add(key);
    const check=probe(route);
    if(check.valid)return end('solved',route);
    const result=check.result;
    if(depth===maxDepth||!result||result.truncated||result.unsupported.length)continue;
    // Coalesce orientations that emit the same light from this cell.
    // Keep distinct positions even if no target is reached yet.
    const outgoing=result.segments.filter(s=>s.x===p.x&&s.y===p.y)
     .map(s=>[s.nx,s.ny,s.color].join(',')).join('/');
    const removal=!route.some(m=>m.index===p.index);
    if(!outgoing&&!removal&&pieces[p.index].type!=='mobileTeleporter')continue;
    const rank=score(result)-(removal?2:0);
    const id=[i,p.x,p.y,pieces[p.index].type,outgoing].join(':');
    if(!best.has(id)||best.get(id).rank<rank)best.set(id,{rank,layout:route});
   }
  }
  if(depth===1&&level.solution&&draft.length+1>=level.solution.length){
   for(const route of extensions(level,pieces,draft,level.solution)){
    if(stop())return end('budget');
    if(probe(route).valid)return end('solved',route);
   }
  }
  if(depth===1){
   // Moving one wrong optic exposes a different beam. Trace without it.
   const movesLimit=maxDepth===1?maxChecks:Math.floor(maxChecks*.39);
   for(const p of draft){
    if(stop()||checks>=movesLimit)break;
    const rest=draft.filter(m=>m!==p),{result}=probe(rest);
    if(!result||result.truncated)continue;
    for(const m of additions(rest,result,p.index)){
     if(stop()||checks>=movesLimit)break;
     if(m.x===p.x&&m.y===p.y)continue;
     const route=[...rest,m];
     if(probe(route).valid)return end('solved',route);
    }
   }
  }
  frontier=[];
  // Store at most 16 live traces, independent of the number of probes.
  for(const {layout} of [...best.values()].sort((a,b)=>b.rank-a.rank).slice(0,16)){
   if(stop())return end('budget');
   frontier.push({layout,result:probe(layout).result});
  }
 }
 return end(stop()?'budget':'incomplete');
}
