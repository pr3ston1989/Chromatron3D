import {trace} from './optics.js';
import {isFreeCell} from './interaction-model.js';
import {changedPath} from './beam-forecast.js';
import {exchangePositions} from './optic-exchange.js';

// Only transitions across the exact required spectrum count. A dark target
// gaining any light is a loss, even though its received mask increases.
export function receiverChanges(pieces,before,after){
 if(!before||before.truncated||after.truncated||before.unsupported.length||after.unsupported.length)return null;
 const changes=[];
 let gained=0;
 for(const p of pieces){
  if(p.inTray||p.type!=='target')continue;
  const from=before.received.get(p.id)??0,to=after.received.get(p.id)??0;
  if((from===p.color)===(to===p.color))continue;
  const gain=to===p.color;
  if(gain)gained++;
  changes.push({id:p.id,x:p.x,y:p.y,color:p.color,from,to,gain});
 }
 return {changes,gained,lost:changes.length-gained,active:after.active,total:after.total};
}

export function previewLabel(result,lang){
 if(result?.scoreOnly)return (lang==='en'?'After move':'Po ruchu')+' '+result.active+'/'+result.total;
 if(!result?.changes.length){
  if(result?.blocked)return lang==='en'?'Beam stops here':'Wiązka zatrzyma się tutaj';
  if(result?.returns)return lang==='en'?'Beam reflects straight back':'Wiązka wróci po tym samym torze';
  return '';
 }
 const {active,total,gained,lost}=result;
 return (lang==='en'?'After move':'Po ruchu')+' '+active+'/'+total+'  ('+
  [gained&&'+'+gained,lost&&'−'+lost].filter(Boolean).join(', ')+')';
}

export function moveForecast(pieces,before,after,placed){
 const result=receiverChanges(pieces,before,after);
 if(!result)return null;
 result.path=changedPath(before,after);
 if(placed?.type==='mobileTeleporter')result.portalSegments=after.segments;
 if(result.path){
  // The lens and perimeter shaders must follow the same projected rays.
  result.path.segments=after.segments;
  result.path.boundaryHits=after.boundaryHits;
 }
 if(placed&&placed.type!=='mobileTeleporter'){
  const outgoing=s=>s.x===placed.x&&s.y===placed.y;
  const incoming=after.segments.filter(s=>s.nx===placed.x&&s.ny===placed.y);
  result.blocked=!!incoming.length&&!after.segments.some(outgoing)&&!after.boundaryHits.some(outgoing);
  if(placed.type==='mirror'||placed.type==='dualReflector'){
   result.returns=incoming.length===1&&after.segments.some(s=>outgoing(s)&&
    s.nx===incoming[0].x&&s.ny===incoming[0].y&&s.color===incoming[0].color);
  }
 }
 return result;
}

// Pointer events are often more frequent than frames. trace() returns a
// new result after every committed board edit, including undo and redo.
import {otherAngle} from './mirror-links.js';
export function createMovePreview(){
 let last;
 return function preview(pieces,actual,piece,x,y,rot=piece.rot,partner=null){
  if(last&&actual===last.actual&&piece===last.piece&&x===last.x&&y===last.y&&rot===last.rot&&partner===last.partner)
   return last.result;
  if(!actual||!pieces.includes(piece))return null;
  const swap=partner&&exchangePositions(piece,partner);
  if(partner?(!swap||partner.x!==x||partner.y!==y||!pieces.includes(partner)):!isFreeCell(pieces,piece,x,y))return null;
  const placed={...piece,...(swap?swap[0]:{x,y,inTray:false}),rot};
  if(piece.coupling&&(x!==piece.x||y!==piece.y))return null;
  const layout=pieces.map((p,i)=>p===piece?placed:
   p===partner?{...p,...swap[1]}:
   i===piece.coupling?.peer?{...p,rot:otherAngle(piece,rot)}:p);
  const after=trace(layout);
  // A swap can break a loop in a switch network. Trust the complete new
  // trace alone in this case, never compare it with a partial receiver map.
  const result=partner&&actual.truncated&&!after.truncated&&!after.unsupported.length?
   {scoreOnly:true,active:after.active,total:after.total,changes:[],path:null}:
   moveForecast(pieces,actual,after,placed);
  last={actual,piece,x,y,rot,partner,result};
  return result;
 };
}
