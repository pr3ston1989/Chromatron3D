import {changedDial,nearbyDials,swappedCorners} from './paired-routes.js';
import {lockPairs} from './mirror-links.js';
import {switchSignals} from './analysis.js';
import {movable} from './optics.js';
import {bendRoutes,distinctTurns,litTurns} from './bend-routes.js';
import {finishFromLight,makeFallback} from './lit-routes.js';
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

// A placement and its rotation are separate player gestures. If the
// player puts the right optic at a verified destination, track turns from
// its arrival angle, just like parts already present when the worker ran.
// Never adopt an unrelated move as an intermediate step of this plan.
export function placementBaseline(level,plan,initial,pose){
 const target=plan.find(m=>m.x===pose.x&&m.y===pose.y);
 if(!target||!fitsRoute(level,[{...pose,rot:target.rot}],plan))return initial;
 return [...initial.filter(m=>m.index!==pose.index||m.x!==pose.x||m.y!==pose.y),pose];
}

// A guide can have several uncorrected angles. Preserve it while the
// remaining discrepancies are on the way from their baseline to the plan.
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

// A displaced instrument can require its partner to change both position
// and angle. Try completing the rest of the circuit around the live poses,
// then reopen one *unplayed* slot. A hole exposes the actual incident light,
// including rays that were blocked by the old position of that instrument.
function reconnect({level,pieces,draft,probe,available,additions,signature,score}){
 const seen=new Set(),holes=[];
 const poses=draft.filter(m=>!fitsRoute(level,[m],level.solution));
 if(!poses.length)return;
 const aligned=(p,q)=>p.x===q.x||p.y===q.y||Math.abs(p.x-q.x)===Math.abs(p.y-q.y);
 for(const {moves} of extensions(level,pieces,draft,level.solution)){
  for(const m of moves.slice(draft.length)){
   if(!available())return;
   const layout=moves.filter(p=>p!==m);
   const id=signature(layout);
   if(seen.has(id))continue;
   seen.add(id);
   const {valid,result}=probe(layout);
   if(valid)return layout;
   if(!result||result.truncated)continue;
   const rank=score(result);
   holes.push({layout,result,rank,index:m.index});
   holes.sort((a,b)=>b.rank-a.rank);
   if(holes.length>18)holes.pop();
  }
 }
 // Keep multiple plausible assignments of identical mirrors. Examine
 // openings on the pivot axes before searching arbitrary unplayed cells.
 function* candidates({layout,result,index}){
  yield* bendRoutes(pieces,layout,result,1);
  const rest=[];
  for(const m of litTurns(pieces,result,additions(layout,result,index))){
   if(poses.some(p=>aligned(p,m)))yield [...layout,m];
   else rest.push(m);
  }
  for(const m of rest)yield [...layout,m];
 }
 const lanes=holes.map(candidates);
 while(available()&&lanes.length){
  for(let i=0;i<lanes.length&&available();){
   const lane=lanes[i];
   for(let j=0;j<12&&available();j++){
    const {value,done}=lane.next();
    if(done){lanes.splice(i,1);break}
    const id=signature(value);
    if(seen.has(id))continue;
    seen.add(id);
    if(probe(value).valid)return value;
   }
   if(lanes[i]===lane)i++;
  }
 }
}

// Search from a real position, including all of the player's working paths.
// Only the worker explores branches. A miss does not disprove this layout.
export function findContinuation(level,draft,{maxChecks=4500,maxEdges=380000}={}){
 let checks=0,edges=0,fallback=null;
 const stop=()=>checks>=maxChecks||edges>=maxEdges;
 const end=(status,solution=null)=>({status,solution,checks});
 function probe(moves){
  checks++;
  const check=verifyPuzzleSolution(level,moves);
  edges+=check.result?.segments.length??0;
  if(fallback)fallback.remember(moves,check.result);
  return check;
 }
 if(stop())return end('budget');
 const start=probe(draft);
 if(!start.result||start.result.unsupported.length)return end('unsupported');
 if(start.valid)return end('solved',draft);
 if(level.couplings){
  const indices=new Set(level.couplings.flatMap(p=>[p.a,p.b]));
  const loose=draft.filter(m=>!indices.has(m.index));
  const live=draft.filter(m=>indices.has(m.index));
  const reference=level.solution.filter(m=>indices.has(m.index));
  if(live.length!==indices.size)return end('unsupported');
  const mounted=lockPairs(level,reference);
  const looseParts=createPuzzlePieces(mounted);
  const offRoute=!fitsRoute(level,loose,mounted.solution);
  const dialOnly=changedDial(level,live);
  // A correct intervention can look like several wrong placements. Try
  // exchanging destinations and completing the rest around the live
  // instruments, even if a different filter or Doppler has also moved.
  const settings=nearbyDials(level,live,reference);
  const cornerLimit=Math.min(300,Math.ceil(maxChecks*.15));
  corners:for(const {route,matched} of swappedCorners(level,loose,mounted.solution,dialOnly)){
   const plans=fitsRoute(level,loose,route)?[{moves:route}]:extensions(mounted,looseParts,loose,route);
   let count=0;
   for(const {moves} of plans){
    if(++count>4)break;
    for(const {mounts,preserved} of settings){
     if(!matched&&!preserved)continue;
     if(stop())return end('budget');
     if(checks>cornerLimit)break corners;
     const candidate=[...mounts,...moves];
     if(probe(candidate).valid)return end('solved',candidate);
    }
   }
  }
  if(!offRoute){
   if(stop())return end('budget');
   if(probe(level.solution).valid)return end('solved',level.solution);
  }
  // Test multi-piece substitutions before spending thousands of probes
  // on a dial setting that may still be several clicks from completion.
  // This includes translated bends, simultaneously shifted filters and
  // partially adjusted dials. No new location is assigned to a mount.
  if(offRoute){
   const setups=fitsRoute(level,live,reference)?[live]:[live,reference];
   for(const route of repairs(mounted,looseParts,loose)){
    if(checks>maxChecks*.15)break;
    for(const mounts of setups){
     if(stop())return end('budget');
     const candidate=[...mounts,...route];
     if(probe(candidate).valid)return end('solved',candidate);
    }
   }
  }
  // A solution might require only a change in gearing. Check all dials
  // together while preserving every freely placed optic (at most 8³).
  if(loose.length+2>=level.solution.length-reference.length){
   const route=[...loose,...live.map(m=>({...m}))];
   const mounts=new Map(route.map(m=>[m.index,m]));
   for(let n=0;n<8**level.couplings.length;n++){
    if(stop())return end('budget');
    level.couplings.forEach(({a,b,phase},j)=>{
     mounts.get(a).rot=(n>>(3*j))&7;
     mounts.get(b).rot=(phase+8-mounts.get(a).rot)%8;
    });
    if(probe(route).valid)return end('solved',route);
   }
  }
  // Prefer keeping the player's dials, then try the published setting.
  // Reserve one final check in the unprojected game for either branch.
  const options=fitsRoute(level,live,reference)?[live]:[live,reference];
  for(const [i,mounts] of options.entries()){
   const share=options.length-i;
   const limit=Math.floor((maxChecks-checks-1)/share);
   const edgeLimit=Math.floor((maxEdges-edges)/share);
   if(limit<=0||edgeLimit<=0)return end('budget');
   const branch=findContinuation(lockPairs(level,mounts),loose,{maxChecks:limit,maxEdges:edgeLimit});
   checks+=branch.checks;
   edges+=edgeLimit;
   if(branch.solution){
    const moves=[...mounts,...branch.solution];
    if(probe(moves).valid)return end('solved',moves);
   }
   if(i===options.length-1)return end(branch.status==='budget'?'budget':'incomplete');
  }
 }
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
 function* additions(layout,result,onlyIndex=null,exitsOnly=false){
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
  // A portal is the exception to "place on a lit tile". Its partner
  // can be behind a wall, in an unlit corridor. Scan along each actual
  // arrival, stopping only at the first other portal. A closer exit is
  // also legal. Rotation has no effect on a portal's optical function.
  const exit=tray.find(i=>pieces[i].type==='mobileTeleporter');
  if(exit!==undefined){
   const portals=new Set(pieces.filter(p=>!p.inTray&&p.type==='teleporter').map(p=>p.y*15+p.x));
   for(const p of layout)if(pieces[p.index].type==='mobileTeleporter')portals.add(p.y*15+p.x);
   const explored=new Set(),places=new Map();
   for(const {x,y,nx,ny} of result.segments){
    if(!portals.has(ny*15+nx))continue;
    const dx=nx-x,dy=ny-y;
    for(let a=nx+dx,b=ny+dy;a>=0&&b>=0&&a<15&&b<15;a+=dx,b+=dy){
     const key=b*15+a;
     if(portals.has(key))break;
     if(occupied.has(key))continue;
     const id=(key*3+dx)*3+dy;
     if(explored.has(id))break;
     explored.add(id);
     const aligned=dark.some(t=>(t.x-a)*dy===(t.y-b)*dx&&((t.x-a)*dx+(t.y-b)*dy)>0);
     places.set(key,Number(aligned)||places.get(key)||0);
    }
   }
   for(const [key] of [...places].sort((a,b)=>b[1]-a[1]))
    yield {index:exit,x:key%15,y:Math.floor(key/15),rot:0};
  }
  if(exitsOnly)return;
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
  for(const {x,y} of cells)for(const index of tray){
   const rotations=distinctTurns(pieces[index].type);
   for(let rot=0;rot<rotations;rot++)yield {index,x,y,rot};
  }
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
 // A working split can temporarily darken a target until its downstream
 // key is ready. Allow such a branch to compete with short-term gains.
 function junctionBonus(route,from,result){
  let bonus=0;
  for(let i=from;i<route.length;i++){
   const m=route[i];
   if(pieces[m.index].type!=='spectralSwitch')continue;
   const {straight,turn}=switchSignals(m,result);
   if(straight&&turn)bonus+=60;
  }
  return bonus;
 }
 function* actions({layout,result},depth){
  const hits=new Set(result.segments.map(s=>s.ny*15+s.nx));
  for(const p of layout){
   if(depth>1&&!hits.has(p.y*15+p.x))continue;
   for(const delta of pieces[p.index].type==='mobileTeleporter'?[0]:[1,-1,2,-2,3,-3,4,0]){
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
 // A portal entrance can initially do nothing except block a working
 // beam. Do not lose that half of a jump to the score cutoff. With two
 // slots left, try completing the pair before displacing any live optic.
 const tray=pieces.flatMap((p,index)=>p.inTray&&!draft.some(d=>d.index===index)?[index]:[]);
 if(level.solution&&draft.length&&tray.length>=2&&(level.linkedStudy||pieces.some(p=>p.type==='spectralSwitch'))){
  const available=()=>checks<maxChecks*.22&&edges<maxEdges*.22;
  const route=reconnect({level,pieces,draft,probe,available,additions,signature,score});
  if(route)return end('solved',route);
 }
 if(tray.length===2&&tray.some(i=>pieces[i].type==='mobileTeleporter')){
  const portal=tray.find(i=>pieces[i].type==='mobileTeleporter');
  const other=tray.find(i=>i!==portal);
  const twoPortals=pieces[other].type==='mobileTeleporter';
  const openings=[],attempts=new Set();
  // On boards with multiple live gates, an exit may complete one jump
  // and enable a different one. Prefer these over fresh standalone pairs.
  const independent=twoPortals&&!additions(draft,start.result,portal,true).next().done;
  const reserve=()=>checks<maxChecks*.56&&edges<maxEdges*.56;
  // A missing upstream turn may be the only way to illuminate the
  // entrance. Try both orders. Keep at most sixteen live traces.
  for(const first of twoPortals?[portal]:[portal,other]){
   const second=first===portal?other:portal;
   for(const a of additions(draft,start.result,first)){
    if(!reserve())break;
    const pair=[...draft,a],check=probe(pair);
    if(check.valid)return end('solved',pair);
    const r=check.result;
    if(!r||r.truncated)continue;
    if(!twoPortals&&!r.segments.some(s=>s.x===a.x&&s.y===a.y))continue;
    // For paired portals the first placement can darken an entire
    // branch. Test its real exits immediately, before ranking by score.
    if(!independent&&(twoPortals||second===portal)){
     const lit=twoPortals?{received:r.received,segments:r.segments.filter(s=>s.nx===a.x&&s.ny===a.y)}:r;
     for(const b of additions(pair,lit,second,true)){
      if(!reserve())break;
      const key=signature([a,b]);
      if(attempts.has(key))continue;
      attempts.add(key);
      const full=[...pair,b];
      if(probe(full).valid)return end('solved',full);
     }
     if(!twoPortals)continue;
    }
    const rank=score(r);
    if(openings.length===16&&rank<=openings.at(-1).rank)continue;
    openings.push({a,rank,options:additions(pair,r,second)});
    openings.sort((a,b)=>b.rank-a.rank);
    if(openings.length>16)openings.pop();
   }
  }
  while(openings.length&&reserve()){
   for(let i=0;i<openings.length&&reserve();){
    const {a,options}=openings[i];
    let done=false;
    for(let n=0;n<(i<4?12:3)&&reserve();n++){
     const item=options.next();
     if(item.done){done=true;break}
     const b=item.value,key=signature([a,b]);
     if(attempts.has(key))continue;
     attempts.add(key);
     const full=[...draft,a,b];
     if(probe(full).valid)return end('solved',full);
    }
    if(done)openings.splice(i,1);
    else i++;
   }
  }
 }
 if(tray.length>=3&&tray.length<=5){
  fallback=makeFallback({pieces,targets,draft,left:tray.length,signature,score,probe,additions});
 }
 // Try to close dark routes before asking the player to turn or remove
 // working optics. Keep several distinct improvements for independent
 // receivers. Spent checks and edges come out of the same worker budget.
 if(tray.length>=2&&!tray.some(i=>pieces[i].type==='mobileTeleporter')){
  const within=()=>checks<maxChecks*.32&&edges<maxEdges*.32;
  const queued=new Set();
  let open=[{layout:draft,result:start.result}];
  for(let depth=0;depth<4&&open.length&&within();depth++){
   const next=[];
   for(const node of open){
    if(!within())break;
    const prior=score(node.result);
    let progress=Infinity;
    for(const route of bendRoutes(pieces,node.layout,node.result)){
     if(!within()||(route.length>progress&&next.length>=5))break;
     const key=signature(route);
     if(queued.has(key))continue;
     queued.add(key);
     const check=probe(route);
     if(check.valid)return end('solved',route);
     const result=check.result;
     if(!result||result.truncated||depth===3||route.length===draft.length+tray.length)continue;
     const rank=score(result)+junctionBonus(route,node.layout.length,result);
     if(rank<=prior)continue;
     progress=Math.min(progress,route.length);
     next.push({layout:route,result,rank});
     next.sort((a,b)=>b.rank-a.rank||a.layout.length-b.layout.length);
     if(next.length>6)next.pop();
    }
   }
   open=next;
  }
 }
 // Complete promising branches before spending the whole budget on
 // unrelated first moves. A single deflection can wake a chain of
 // dormant instruments even when the previous receivers are already lit.
 if(tray.length>=3&&!tray.some(i=>pieces[i].type==='mobileTeleporter')){
  const cap=checks+maxChecks*.15,edgeCap=edges+maxEdges*.15;
  const within=()=>!stop()&&checks<cap&&edges<edgeCap;
  const visited=new Set();
  let walks=0;
  function close(layout,result,left){
   const initial=score(result);
   for(let turns=1;turns<=Math.min(2,left)&&within();turns++){
    if(++walks>40)return;
    const best=[],limit=checks+(left===1?64:88);
    for(const route of bendRoutes(pieces,layout,result,turns)){
     if(!within()||checks>=limit)break;
     if(route.length!==layout.length+turns)continue;
     const key=signature(route);
     if(visited.has(key))continue;
     visited.add(key);
     const attempt=probe(route);
     if(attempt.valid)return route;
     const next=attempt.result;
     if(!next||next.truncated||left===turns)continue;
     const rank=score(next)+junctionBonus(route,layout.length,next);
     if(rank<=initial)continue;
     // Distinct placements of a straight filter in the same lane often
     // produce identical gains. Keep room for the other receivers.
     const gain=targets.map(t=>next.received.get(t.id)??0).join('');
     if(best.some(b=>b.gain===gain))continue;
     best.push({route,next,rank,gain});
     best.sort((a,b)=>b.rank-a.rank);
     if(best.length>5)best.pop();
    }
    for(const b of best){
     if(!within())return;
     const path=close(b.route,b.next,left-turns);
     if(path)return path;
    }
   }
  }
  const route=close(draft,start.result,Math.min(4,tray.length));
  if(route)return end('solved',route);
 }
 // Reserve part of both budgets for changing misplaced pieces below.
 const circuit=pieces.some(p=>p.type==='spectralSwitch');
 if(tray.length>=2&&tray.length<=(circuit?5:4)){
  const pair=tray.length===2;
  const cap=(spent,max)=>Math.min(max*(pair?.88:.81),spent+max*(pair?.54:.56));
  const total=cap(checks,maxChecks),edgeTotal=cap(edges,maxEdges);
  function allowance(divisor){
   const limit=checks+(total-checks)/divisor;
   const edgeLimit=edges+(edgeTotal-edges)/divisor;
   return ()=>checks<limit&&edges<edgeLimit;
  }
  const route=finishFromLight({pieces,targets,draft,result:start.result,left:tray.length,
   additions,signature,score,probe,allowance,circuit});
  if(route)return end('solved',route);
 }
 if(fallback){
  // Leave the final fifth of the remaining budget for edits to a bad draft.
  const ceiling=checks+(maxChecks-checks)*.8,edgeCeiling=edges+(maxEdges-edges)*.8;
  const {resume}=fallback;
  fallback=null;
  const route=resume(()=>checks<ceiling&&edges<edgeCeiling);
  if(route)return end('solved',route);
 }
 seen.add(signature(draft));
 let frontier=[{layout:draft,result:start.result}];
 const maxDepth=Math.min(4,pieces.filter(p=>p.inTray).length);
 const priorChecks=checks,priorEdges=edges;
 for(let depth=1;depth<=maxDepth&&frontier.length;depth++){
  const streams=frontier.map(node=>actions(node,depth)),best=new Map();
  // Reserve work for a relocation after the first pass, and time for
  // deeper branches even on boards with thousands of possible first moves.
  const share=depth===1?.26:depth/maxDepth;
  const limit=Math.min(maxChecks,Math.max(32,priorChecks+Math.ceil((maxChecks-priorChecks)*share)));
  const within=()=>checks<limit&&edges<priorEdges+(maxEdges-priorEdges)*share;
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
   const movesLimit=maxDepth===1?maxChecks:priorChecks+Math.floor((maxChecks-priorChecks)*.39);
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
