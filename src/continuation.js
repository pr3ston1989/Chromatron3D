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

const redirector=new Set(['mirror','bender','dualReflector','quadBender','splitter','twister','tangler','prism']);

// Match the remaining slots by optical function, not by inventory ID.
// A pair of independently rerouted filters can require *both* substitutions
// at once. Keep every live optic, including any useful spare from the tray.
function* extensions(level,pieces,draft,reference){
 const changed=draft.filter(m=>!fitsRoute(level,[m],reference));
 if(!changed.length)return;
 const kind=i=>pieces[i].type==='filter'?'filter'+pieces[i].color:pieces[i].type;
 const free=pieces.flatMap((p,i)=>p.inTray&&!draft.some(d=>d.index===i)?[i]:[]);
 let matches=[{left:reference.filter(m=>!fitsRoute(level,[m],draft)),cost:0,shifts:[]}];
 for(const p of changed){
  const next=new Map();
  for(const {left,cost,shifts} of matches){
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
    if(!next.has(key)||score<next.get(key).cost){
     const moved=distance&&m.rot===p.rot&&redirector.has(pieces[p.index].type);
     next.set(key,{left:rest,cost:score,shifts:moved?[...shifts,{from:m,to:p}]:shifts});
    }
   }
  }
  matches=[...next.values()].sort((a,b)=>a.cost-b.cost).slice(0,32);
 }
 for(const {left,shifts} of matches){
  const stock=free.slice(),moves=draft.slice();
  for(const m of left){
   const slot=stock.findIndex(i=>kind(i)===kind(m.index));
   if(slot<0)break;
   moves.push({...m,index:stock.splice(slot,1)[0]});
  }
  if(moves.length===left.length+draft.length)yield {moves,shifts};
 }
}

// The last live mirror may be the first half of a detour. Its partner
// can move with it, even when other routes have been altered independently.
// Try translations along rows, columns and diagonals before arbitrary ones.
// Pair only the missing instruments, never move the player's working subset.
function* linkedRoutes(pieces,{moves,shifts},placed){
 const partners=moves.slice(placed);
 const occupied=new Set(moves.slice(0,placed).map(m=>m.x+15*m.y));
 const groups=[];
 for(const {from,to} of shifts){
  const dx=to.x-from.x,dy=to.y-from.y;
  const choices=[];
  for(const m of partners){
   if(!redirector.has(pieces[m.index].type))continue;
   const x=m.x+dx,y=m.y+dy;
   if(x<0||x>=15||y<0||y>=15||occupied.has(x+y*15))continue;
   const u=Math.abs(m.x-from.x),v=Math.abs(m.y-from.y);
   const aligned=!u||!v||u===v;
   choices.push({pose:{...m,x,y},cost:(aligned?0:20)+Math.max(u,v)});
  }
  if(choices.length)groups.push(choices.sort((a,b)=>a.cost-b.cost).slice(0,10));
  if(groups.length>=6)break;
 }
 // Combine up to three independent bends. Bound the intermediary sets as
 // well as the number of optical simulations on a large imported level.
 let candidates=[{changes:[],cost:0}];
 for(const group of groups){
  const expanded=[];
  for(const {changes,cost} of candidates){
   if(changes.length>=3)continue;
   for(const option of group){
    const p=option.pose;
    if(changes.some(c=>c.index===p.index||c.x===p.x&&c.y===p.y))continue;
    expanded.push({changes:[...changes,p],cost:cost+option.cost});
   }
  }
  candidates.push(...expanded);
  candidates.sort((a,b)=>a.cost-b.cost);
  candidates.length=Math.min(64,candidates.length);
 }
 // A close collinear partner for each pivot is stronger evidence than
 // a lone partner that leaves two otherwise independent routes broken.
 const priority=c=>c.cost-6*c.changes.length;
 candidates.sort((a,b)=>priority(a)-priority(b));
 for(const {changes} of candidates){
  if(changes.length)yield moves.map(m=>changes.find(p=>p.index===m.index)??m);
 }
}

// Breadth first across plausible assignments of identical instruments.
// If the route is broken by just one wrong angle, check the exact turn as
// part of the full completion before asking the player to undo any work.
function* repairs(level,pieces,draft){
 const reference=level.solution;
 const routes=[...extensions(level,pieces,draft,reference)];
 for(const {moves} of routes)yield moves;
 const queues=routes.filter(r=>r.shifts.length).map(r=>linkedRoutes(pieces,r,draft.length));
 const changed=draft.filter(m=>!fitsRoute(level,[m],reference));
 const useful=changed.filter(p=>reference.some(m=>m.x===p.x&&m.y===p.y&&m.rot!==p.rot));
 const turns=useful.map(p=>({p,rot:reference.find(m=>m.x===p.x&&m.y===p.y).rot}));
 if(changed.length===1&&!queues.length)return;
 const promising=routes.slice(0,4).map(r=>r.moves);
 // Give close assignments more chances to complete all three pairs
 // before less likely permutations consume the remaining work budget.
 let kept=0;
 for(let pass=0;queues.length&&kept<96;pass++){
  const width=Math.min(queues.length,2**pass);
  for(let i=0;i<width&&kept<96;){
   const queue=queues[i];
   if(!queue)break;
   const {value,done}=queue.next();
   if(done){queues.splice(i,1);continue}
   kept++;i++;
   yield value;
   if(promising.length<20)promising.push(value);
  }
 }
 for(const route of promising){
  for(const {p,rot} of turns){
   const fixed=route.map(m=>m===p?{...m,rot}:m);
   if(!fitsRoute(level,fixed,reference))yield fixed;
  }
 }
}

// Several corrections may be pending when the player follows a guide.
// Keep it while the remaining discrepancies are a subset of the initial ones.
export function followsPlan(level,draft,plan,initial){
 const distance=(a,b)=>Math.min((a-b+8)%8,(b-a+8)%8);
 return draft.every(p=>{
  if(fitsRoute(level,[p],plan))return true;
  const before=initial.find(m=>m.index===p.index&&m.x===p.x&&m.y===p.y);
  if(before?.rot===p.rot)return true;
  // Do not discard the guide between two wheel detents of a 90° turn.
  const goal=plan.find(m=>m.x===p.x&&m.y===p.y);
  if(!before||!goal||!fitsRoute(level,[{...p,rot:goal.rot}],plan))return false;
  return distance(before.rot,p.rot)+distance(p.rot,goal.rot)===distance(before.rot,goal.rot);
 });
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
   for(const route of repairs(level,pieces,draft)){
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
   for(const route of repairs(level,pieces,draft)){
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
