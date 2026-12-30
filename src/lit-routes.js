import {bendRoutes,litTurns} from './bend-routes.js';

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

// From each live colour try reaching a receiver, then trace forwards.
// A gate can require another input before it helps a single receiver.
// Retain neutral setups and alternative locations of the same filter.
export function finishFromLight({pieces,targets,draft,result,left,additions,signature,score,probe,allowance}){
 const pair=left===2,seen=new Set(),baseline=score(result);
 function* options(node,first){
  const {layout,result}=node;
  if(!first)yield* bendRoutes(pieces,layout,result,1);
  for(const a of litTurns(pieces,result,additions(layout,result)))yield [...layout,a];
 }
 let front=[{layout:draft,result}];
 for(let n=left;n>0&&front.length;n--){
  // A fan of equivalent first turns must leave time for the last move,
  // even when a caller has requested a very small simulation budget.
  const within=allowance(n===1?1:n-.1);
  const streams=front.map(node=>options(node,pair&&n===2));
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
   const key=stock+':'+spectrum;
   const length=r.segments.length;
   const rank=score(r)+(pair?0:Math.min(30,length*.3));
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
   if(next.length>(pair?16:14))next.pop();
  }
  front=next;
 }
}
