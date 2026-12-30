import {colorName,switchSignals} from './analysis.js';

// Keep opposite paths distinct even if they traverse the same optic.
// A single path may carry several additive colours (including linked rays).
export function instrumentReading(part,result,language){
 if(part.type==='spectralSwitch'&&result&&!part.inTray){
  const pl=language==='pl';
  if(result.truncated)return pl?'Niestabilny układ. Sprawdź powrót sygnału.':'Unstable circuit. Check the return path.';
  const {main,key,straight,turn,side}=switchSignals(part,result);
  const c=n=>colorName(n,language),arrow='↑↗→↘↓↙←↖';
  return (pl?'Wejście ':'In ')+c(main)+' · '+(pl?'Klucz ':'Key ')+c(key)+'\n'+
   arrow[part.rot]+' '+c(straight)+'   '+arrow[side]+' '+c(turn);
 }
 if(!result||result.truncated||part.inTray||
    ['target','occupiedSquare'].includes(part.type))return '';
 const entry=new Map(),exit=new Map();
 const stops=new Set();
 function add(map,x,y,mask){
  if(mask)map.set(x+','+y,(map.get(x+','+y)??0)|mask);
 }
 for(const {x,y,nx,ny,color,stopped} of result.segments){
  if(nx===part.x&&ny===part.y){
   add(entry,x,y,color);
   if(stopped)stops.add(color);
  }
  if(x===part.x&&y===part.y)add(exit,nx,ny,color);
 }
 if(!entry.size)return '';
 const pl=language==='pl';
 const special=['laser','teleporter','mobileTeleporter'].includes(part.type);
 if(stops.size&&(special||entry.size>1||exit.size)){
  return (pl?'Zatrzymane światło · ':'Stopped light · ')+[...stops].map(mask=>colorName(mask,language)).join(', ');
 }
 if(special)return '';
 for(const {x,y,nx,ny,color} of result.boundaryHits){
  if(x===part.x&&y===part.y)add(exit,nx,ny,color);
 }
 if(entry.size===1&&exit.size<=1){
  const first=map=>colorName(map.values().next().value,language);
  return first(entry)+' → '+(exit.size?first(exit):pl?'Brak wyjścia':'No output');
 }
 return (pl?'Wejścia ':'Inputs ')+entry.size+' · '+(pl?'Wyjścia ':'Outputs ')+exit.size;
}

// Work in CSS pixels. A raised instrument can project across its neighbour
// in the oblique camera. Protect both the foot and the crown of the model.
function footprint(piece,project){
 const radius=piece.type==='wall'?.48:.40;
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
 for(const h of [0,piece.type==='occupiedSquare'?.24:1.41]){
  for(const dx of [-radius,radius])for(const dy of [-radius,radius]){
   const {x,y}=project(piece.x+dx,piece.y+dy,h);
   left=Math.min(left,x);right=Math.max(right,x);
   top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
 }
 return {left,right,top,bottom};
}

// Evaluate once when entering an instrument. A distant clear margin is
// preferable to hiding a target in a densely packed row.
export function positionReadout({part,pieces,segments,project,hud,frame,width,height}){
 const focus=footprint(part,project);
 const cx=(focus.left+focus.right)/2,cy=(focus.top+focus.bottom)/2;
 const boxes=[];
 for(const rect of hud)if(rect.width&&rect.height)boxes.push([rect,40]);
 const occupied=new Set();
 for(const p of pieces){
  if(p.inTray)continue;
  occupied.add(p.y*15+p.x);
  if(p!==part)boxes.push([footprint(p,project),p.type==='wall'?4:12]);
 }
 // Shared paths and loops need at most one protected patch per empty cell.
 for(const {x,y} of segments){
  const key=y*15+x;
  if(occupied.has(key))continue;
  occupied.add(key);
  const a=project(x,y,.78),b=project(x+.5,y,.78);
  const r=Math.max(6,Math.hypot(a.x-b.x,a.y-b.y));
  boxes.push([{left:a.x-r,right:a.x+r,top:a.y-r,bottom:a.y+r},1]);
 }
 const gap=8;
 let best,score=Infinity;
 function consider(x,y){
  const left=Math.round(Math.max(frame.left,Math.min(x,frame.right-width)));
  const top=Math.round(Math.max(frame.top,Math.min(y,frame.bottom-height)));
  const right=left+width,bottom=top+height;
  const dx=left+width/2-cx,dy=top+height/2-cy;
  let cost=Math.hypot(dx,dy)/width;
  const covers=b=>right>b.left-3&&left<b.right+3&&bottom>b.top-3&&top<b.bottom+3;
  if(covers(focus))cost+=10000;
  for(const [box,weight] of boxes){
   if(cost>=score)return;
   if(covers(box))cost+=weight;
  }
  if(cost<score){score=cost;best={left,top}}
 }
 const below=focus.bottom+gap,above=focus.top-gap-height;
 // Check half-cell steps beyond the adjacent row before falling back to
 // screen edges. Account for the height of the roof in the angled view.
 const rise=Math.max(10,(focus.bottom-focus.top)*.625);
 for(let row=0;row<=4;row++){
  const y=row*rise;
  if((below+y+height/2-cy)/width>score)break;
  for(const x of [cx-width/2,focus.left,focus.right-width]){
   consider(x,below+y);consider(x,above-y);
  }
 }
 for(const x of [focus.right+gap,focus.left-width-gap,frame.left,frame.right-width]){
  for(const y of [cy-height/2,below,above,frame.top,frame.bottom-height])consider(x,y);
 }
 return best;
}
