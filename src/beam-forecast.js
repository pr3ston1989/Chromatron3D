import {beamSpans} from './beam-profile.js';

// A midpoint on a quarter-cell grid identifies an undirected optical edge.
// The extra bit disambiguates diagonals crossing in the middle of a square.
// Collector stubs end half a tile beyond the last centre.
export function edgeId(x,y,nx,ny){
 return ((x+nx)*2+1)*128+((y+ny)*2+1)*2+Number((nx-x)*(ny-y)<0);
}

function spectrum(result){
 const edges=new Map();
 function record({x,y,nx,ny,color}){
  const key=edgeId(x,y,nx,ny);
  const forward=x<nx||(x===nx&&y<ny);
  let edge=edges.get(key);
  if(!edge){
   edge={forward:0,backward:0,start:forward?{x,y,nx,ny}:{x:nx,y:ny,nx:x,ny:y}};
   edges.set(key,edge);
  }
  if(forward)edge.forward|=color;
  else edge.backward|=color;
 }
 result.segments.forEach(record);
 result.boundaryHits.forEach(record);
 return edges;
}

export function changedPath(before,after){
 const old=spectrum(before),next=spectrum(after);
 const dim=new Set(),out=[],back=[],both=[];
 for(const [key,edge] of next){
  const prev=old.get(key);
  if(prev){
   old.delete(key);
   if(prev.forward===edge.forward&&prev.backward===edge.backward)continue;
   dim.add(key);
  }
  const bucket=edge.forward?(edge.backward?both:out):back;
  bucket.push({...edge.start,color:edge.forward|edge.backward});
 }
 for(const key of old.keys())dim.add(key);
 if(!dim.size&&!out.length&&!back.length&&!both.length)return null;
 // Keep the entire length continuous, even through transparent targets.
 // Each bucket has one flow direction, so a reversal cannot be merged away.
 const spans=[];
 for(const [edges,flow] of [[out,1],[back,-1],[both,0]]){
  if(edges.length)for(const span of beamSpans(edges,new Set()))spans.push({...span,flow});
 }
 return {dim,spans};
}

// Each live span traverses at most 16 intervals, even with both collector
// halves. Measure along the dominant grid axis so the same mask works for
// diagonal rays, west-facing emitters and spans starting at a half-cell.
export function spanCoverage({x,y,nx,ny},firstTrim=0,lastTrim=0){
 const dx=Math.sign(nx-x),dy=Math.sign(ny-y);
 const a=dx?x:y,b=dx?nx:ny;
 const keys=[];
 for(let pos=a;pos<b;){
  const end=Math.min(b,Math.floor(pos)+1);
  keys.push(edgeId(x+dx*(pos-a),y+dy*(pos-a),x+dx*(end-a),y+dy*(end-a)));
  pos=end;
 }
 const offset=Math.floor(a);
 return {keys,from:a-offset+firstTrim,to:b-offset-lastTrim};
}
