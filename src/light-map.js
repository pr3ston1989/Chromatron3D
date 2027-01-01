import {compareSpectrum,receiverInputs} from './analysis.js';

// Use the measured colour on each directed edge. A filter on the diagram
// must never re-run a switch, gate or Doppler with a different input.
export function lightRoutes(result,mask=7){
 if(result.truncated)return [];
 const edges=new Map();
 const key=(x,y,nx,ny)=>x+','+y+'>'+nx+','+ny;
 for(const list of [result.segments,result.boundaryHits])for(const s of list){
  if(!(s.color&mask)||(s.x===s.nx&&s.y===s.ny))continue;
  const id=key(s.x,s.y,s.nx,s.ny);
  const edge=edges.get(id);
  if(edge)edge.color|=s.color&mask;
  else edges.set(id,{x:s.x,y:s.y,nx:s.nx,ny:s.ny,color:s.color&mask});
 }
 // Keep counter-propagating colours in separate lanes. Coalesce only
 // across consecutive unit steps of the same colour, never across portals.
 for(const e of edges.values())e.paired=edges.has(key(e.nx,e.ny,e.x,e.y));
 const runs=[];
 for(const e of edges.values()){
  const dx=e.nx-e.x,dy=e.ny-e.y;
  const same=other=>other?.color===e.color&&other.paired===e.paired;
  if(same(edges.get(key(e.x-dx,e.y-dy,e.x,e.y))))continue;
  const run={...e};
  while(same(edges.get(key(run.nx,run.ny,run.nx+dx,run.ny+dy)))){
   run.nx+=dx;run.ny+=dy;
  }
  runs.push(run);
 }
 return runs;
}

export function mapReceivers(pieces,result,mask=7){
 const incomplete=result.truncated||!!result.unsupported?.length;
 return pieces.filter(p=>!p.inTray&&p.type==='target').map(p=>{
  const {id,x,y,color}=p;
  if(incomplete)return {id,x,y,required:color,status:'unknown'};
  const reading=compareSpectrum(color,result.received.get(id));
  const missing=reading.missing&mask,extra=reading.unexpected&mask;
  const status=missing&&extra?'mixed':missing?'missing':extra?'extra':
   mask!==7&&!(reading.required&mask)?'inactive':reading.correct?'matched':'partial';
  return {id,x,y,...reading,status,missingHere:missing,extraHere:extra};
 }).sort((a,b)=>a.y-b.y||a.x-b.x);
}

// Only the last instrument in the incoming direction, not a guessed
// upstream source. The ray can change colour on the way to the crystal.
export function mapArrivals(record,target,mask){
 if(!target||target.status==='unknown')return [];
 const {saved,result}=record;
 const crystal=saved.find(p=>p.id===target.id);
 return receiverInputs(saved,result,crystal).filter(ray=>ray.color&mask);
}

export function stepReceiver(items,id,field,direction=1){
 const start=items.findIndex(p=>p.id===id);
 for(let i=1;i<=items.length;i++){
  const p=items[(start+direction*i+items.length)%items.length];
  if(!field||p[field])return p;
 }
}
