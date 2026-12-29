import {DX,DY} from './optics.js';

/**
 * Pure, renderer-independent explanation of the current beam simulation.
 * Never guesses a solution: summarizes only verified, observable state.
 * Color masks are internal RGB: R=1 G=2 B=4.
 */
const NAMES = {
 pl:['Brak','Czerwony','Zielony','Żółty','Niebieski','Magenta','Cyjan','Biały'],
 en:['None','Red','Green','Yellow','Blue','Magenta','Cyan','White']
};
export const colorName = (mask, lang='pl') => NAMES[lang==='en'?'en':'pl'][mask & 7];
export const channels = mask => ['R','G','B'].filter((_,i)=>(mask & (1<<i))!==0);
export function compareSpectrum(required,received){
 required&=7;
 received&=7;
 return {required,received,correct:received===required,missing:required&~received,unexpected:received&~required};
}

// Keep the level's ordering within both groups. An unlit dark receiver
// has no entry in the simulation's Map, but already meets its objective.
export function receiverOrder(pieces,result){
 const pending=[],matched=[];
 for(const p of pieces){
  if(p.type!=='target'||p.inTray)continue;
  const light=result?.received.get(p.id)??0;
  (light===p.color?matched:pending).push(p);
 }
 return pending.concat(matched);
}

// Visit incorrect mixtures first, then empty sockets, preserving the
// level's own order in each group. Never advance on a partial trace.
export function nextUnmatched(pieces,result,id){
 if(!result||result.truncated)return;
 const wrong=[],empty=[];
 for(const p of pieces){
  if(p.type!=='target'||p.inTray)continue;
  const mask=result.received.get(p.id)??0;
  if(mask!==p.color)(mask?wrong:empty).push(p);
 }
 const queue=wrong.concat(empty);
 if(queue.length)return queue[(queue.findIndex(p=>p.id===id)+1)%queue.length];
}
const cell=(x,y)=>x+','+y;

// A compact marker per cell, sorted in grid order. Keep the individual
// wavelengths in the full analyser. Don't suggest that two separate
// arrivals make a third colour of beam.
export function stoppedCells(result){
 if(!result||result.truncated)return [];
 const cells=new Map();
 for(const {nx,ny,color,stopped} of result.segments){
  if(!stopped)continue;
  const key=cell(nx,ny);
  const hit=cells.get(key);
  if(!hit)cells.set(key,{x:nx,y:ny,color});
  else if(hit.color!==color)hit.color=null;
 }
 return [...cells.values()].sort((a,b)=>a.y-b.y||a.x-b.x);
}

// Inspect only the last optical leg. Targets and reserved cells pass light
// unchanged. A portal exit, splitter or colour changer starts a new leg.
export function receiverInputs(pieces,result,target){
 if(!result||result.truncated)return [];
 const stops=new Map();
 for(const p of pieces){
  if(p.inTray||p.type==='occupiedSquare'||(p.type==='target'&&p.id!==target.id))continue;
  stops.set(cell(p.x,p.y),p);
 }
 // Aggregate only co-directed edges. A linked ray can change colour in
 // empty space when its partner passes through a Doppler. In that case
 // the device is still upstream, but only the final edge feeds the target.
 const edges=new Map(),incoming=[];
 const edge=(x,y,dx,dy)=>cell(x,y)+':'+dx+','+dy;
 for(const {x,y,nx,ny,color} of result.segments){
  const key=edge(nx,ny,nx-x,ny-y);
  edges.set(key,(edges.get(key)??0)|color);
 }
 for(let dir=0;dir<8;dir++){
  const dx=DX[dir],dy=DY[dir];
  let {x,y}=target;
  const colors=[];
  while(true){
   const mask=edges.get(edge(x,y,dx,dy));
   if(!mask)break;
   if(mask!==colors[0])colors.unshift(mask);
   x-=dx;y-=dy;
   const source=stops.get(cell(x,y));
   if(!source)continue;
   const color=colors.at(-1);
   const ray={source,color,extra:color&~target.color};
   if(colors.length>1)ray.changes=colors;
   incoming.push(ray);
   break;
  }
 }
 // Keep the order stable when propagation order changes after a rotation.
 return incoming.sort((a,b)=>Number(!!b.extra)-Number(!!a.extra)||
  a.source.y-b.source.y||a.source.x-b.source.x);
}

/** Summarize targets, intersections and beam absorptions without modifying play. */
export function inspectLight(pieces,result){
 const board=pieces.filter(p=>!p.inTray&&p.x>=0&&p.y>=0&&p.x<15&&p.y<15);
 const targets=board.filter(p=>p.type==='target').map(p=>({
  id:p.id,x:p.x,y:p.y,...compareSpectrum(p.color,result.received?.get(p.id))
 }));
 const collisions=[],seen=new Set();
 const occupied=new Map(board.map(p=>[cell(p.x,p.y),p]));
 for(const {nx,ny,color,stopped} of result.segments||[]){
  if(!stopped||result.truncated)continue;
  const p=occupied.get(cell(nx,ny)),key=cell(nx,ny)+':'+color;
  if(!p||seen.has(key))continue;
  seen.add(key);
  collisions.push({x:nx,y:ny,type:p.type,color});
 }
 return {
  lasers:board.filter(p=>p.type==='laser').length,
  segments:(result.segments||[]).length,
  targets,
  collisions,
  unsupported:result.unsupported||[],
  truncated:Boolean(result.truncated),
  allCorrect:targets.length>0&&targets.every(t=>t.correct)
 };
}
