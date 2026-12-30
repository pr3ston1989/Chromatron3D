import {switchSignals} from './analysis.js';
import {bendRoutes,inletRoutes,litTurns} from './bend-routes.js';

// Each sibling gets a first pass before the highest ranked source gets
// more time. The cap applies to complete arrangements sent to the tracer.
function* interleave(streams,within,pair){
 while(streams.length&&within()){
  for(let i=0;i<streams.length&&within();){
   const stream=streams[i];
   const quota=pair?(i<2?50:9):(i<2?24:7);
   for(let k=0;k<quota&&within();k++){
    const {value,done}=stream.next();
    if(done){streams.splice(i,1);break}
    yield value;
   }
   if(streams[i]===stream)i++;
  }
 }
}

// A dark receiver is not always one reflection away. A working switch
// can initially lower the score on both branches. Keep these paths long
// enough to test the second colour, or a return through a portal.
function circuitValue(pieces,targets,route,result,portalCount,newWall){
 const fed=new Set(),hits=new Set();
 let value=0;
 const portals=portalCount>1?route.filter(m=>pieces[m.index].type==='mobileTeleporter'):[];
 let seeking=portals.length>0&&portals.length<portalCount;
 for(const s of result.segments){
  fed.add(s.x+s.y*15);
  hits.add(s.nx+s.ny*15);
  if(!seeking||!newWall(s))continue;
  const dx=s.nx-s.x,dy=s.ny-s.y;
  if(portals.some(m=>(m.x-s.nx)*dy===(m.y-s.ny)*dx&&(m.x-s.nx)*dx+(m.y-s.ny)*dy>0)){
   value+=170;
   seeking=false;
  }
 }
 for(const m of route){
  const cell=m.x+15*m.y;
  if(!hits.has(cell)&&!fed.has(cell))continue;
  value+=fed.has(cell)?150:15;
  // A portal entrance can be working even if it has no local exit.
  // Preserve paired inversions while their intermediate colour is wrong.
  if(portals.length&&pieces[m.index].type==='mobileTeleporter')value+=175;
  if(pieces[m.index].type==='complementor'&&fed.has(cell))value+=300;
  if(pieces[m.index].type.endsWith('Gate')&&fed.has(cell))value+=350;
  if(pieces[m.index].type==='spectralSwitch'){
   const {straight,turn}=switchSignals(m,result);
   if(turn)value+=225;
   if(straight&&turn)value+=90;
  }
 }
 for(const t of targets)if(result.received.get(t.id)&&t.color)value+=20;
 return value;
}

// From each live colour try reaching a receiver, then trace forwards.
// A gate can require another input before it helps a single receiver.
// Retain neutral setups and alternative locations of the same filter.
export function finishFromLight({pieces,targets,draft,result,left,additions,signature,score,probe,allowance,circuit=false}){
 const pair=left===2,seen=new Set(),baseline=score(result);
 const coupled=circuit&&!pair;
 const portalCount=coupled?pieces.filter(p=>p.type==='mobileTeleporter').length:0;
 const walls=new Set(portalCount>1?pieces.filter(p=>p.type==='wall').map(p=>p.x+p.y*15):[]);
 const newWall=s=>walls.has(s.nx+s.ny*15)&&
  !result.segments.some(t=>t.x===s.x&&t.y===s.y&&t.nx===s.nx&&t.ny===s.ny);
 function* options(node,first){
  const {layout,result}=node;
  // In a deep search the final two layers get few candidates per parent.
  // Prioritize closing a receiver before attempting another interconnect.
  const lastPair=coupled&&left===5&&layout.length>=draft.length+3;
  if(coupled&&!lastPair)yield* inletRoutes(pieces,layout,result);
  if(!first)yield* bendRoutes(pieces,layout,result,1);
  if(lastPair)yield* inletRoutes(pieces,layout,result);
  for(const a of litTurns(pieces,result,additions(layout,result)))yield [...layout,a];
 }
 let front=[{layout:draft,result}];
 for(let n=left;n>0&&front.length;n--){
  // A fan of equivalent first turns must leave time for the last move,
  // even when a caller has requested a very small simulation budget.
  const within=allowance(n===1?1:n-.1);
  const streams=front.map(node=>options(node,pair&&n===2));
  // Long circuits consume the edge budget sooner. Narrow the beam of
  // candidates so we can actually test their final instrument.
  const width=pair?16:!coupled?14:result.segments.length>140?(n===2?16:10):(n===2?20:16);
  const next=[];
  for(const route of interleave(streams,within,pair)){
   const hash=signature(route);
   if(seen.has(hash))continue;
   seen.add(hash);
   const check=probe(route);
   if(check.valid)return route;
   const r=check.result;
   if(n===1||!r||r.truncated)continue;
   const spectrum=targets.map(t=>r.received.get(t.id)??0).join('');
   const stock=route.slice(draft.length).map(x=>x.index).sort().join(',');
   // With one step left, two mirrors can light identical receivers
   // while pointing at different cells for the last instrument.
   const last=route.at(-1);
   const elbow=coupled&&n===2&&pieces[last.index].type==='mirror';
   // Jumps over different spans can reach identical receivers from
   // opposite directions. Do not merge every such branch.
   const span=portalCount>1?':'+r.segments.length:'';
   const key=stock+':'+spectrum+span+(elbow?':'+(last.x+15*last.y):'');
   const length=r.segments.length;
   let rank=score(r)+(pair?0:Math.min(30,length*.3));
   if(coupled)rank+=circuitValue(pieces,targets,route,r,portalCount,newWall);
   // In a pair first try one opening for every distinct set of receiver
   // colours. Keep a second, longer ray as another possible intercept.
   const prior=pair&&!next.some(b=>b.key===key);
   if(!prior&&(!pair||rank!==baseline)){
    let matches=0;
    const second=next.findIndex(b=>b.key===key&&++matches===2);
    if(second>=0){
     if(pair?next[second].length>=length:next[second].rank>=rank)continue;
     next.splice(second,1);
    }
   }
   next.push({layout:route,result:r,key,rank,prior,length});
   next.sort((a,b)=>b.prior-a.prior||b.rank-a.rank);
   if(next.length>width)next.pop();
  }
  front=next;
 }
}

// The forward and reverse passes prune different prefixes. Keep a small
// cross-section at each depth, then try the remaining bends from there.
// All moves here append to an untouched draft. Only the suffix is needed
// to detect repeats. Never keep a frontier full of beam traces.
export function makeFallback({pieces,targets,draft,left,signature,score,probe,additions}){
 const seen=new Set(),byDepth=[null,[],[],[]];
 function remember(layout,r){
  const suffix=layout.slice(draft.length);
  const hash=signature(suffix);
  if(seen.has(hash))return;
  seen.add(hash);
  const list=byDepth[suffix.length];
  if(!list||suffix.length===left||!r||r.truncated||!r.segments.length)return;
  // A working AND has already connected two paths. Preserve this
  // junction even if no receiver can see its output until the next turn.
  let rank=score(r)+Math.min(50,r.segments.length*.42);
  for(const p of suffix){
   if(pieces[p.index].type.endsWith('Gate')&&r.segments.some(s=>s.x===p.x&&s.y===p.y))rank+=50;
  }
  if(list.length===10&&rank<=list.at(-1).rank)return;
  const key=targets.map(t=>r.received.get(t.id)??0).join('')+':'+suffix.map(a=>a.index).sort().join();
  let same=0;
  const index=list.findIndex(b=>b.key===key&&++same===3);
  if(index>=0){
   if(list[index].rank>=rank)return;
   list.splice(index,1);
  }
  list.push({layout,key,rank});
  list.sort((a,b)=>b.rank-a.rank);
  if(list.length>10)list.pop();
 }
 function* options(layout,result){
  const remaining=left-(layout.length-draft.length);
  yield* bendRoutes(pieces,layout,result,Math.min(3,remaining));
  if(remaining===1){
   for(const a of litTurns(pieces,result,additions(layout,result)))yield [...layout,a];
  }
 }
 function resume(available){
  const [,one,two,three]=byDepth;
  const priority=[...one.slice(0,4),...two.slice(0,4),...three,...one.slice(4),...two.slice(4)];
  for(const {layout} of priority){
   if(!available())break;
   const {result}=probe(layout);
   let count=0;
   for(const route of options(layout,result)){
    if(!available()||count>=55)break;
    const hash=signature(route.slice(draft.length));
    if(seen.has(hash))continue;
    seen.add(hash);
    count++;
    if(probe(route).valid)return route;
   }
  }
 }
 return {remember,resume};
}
