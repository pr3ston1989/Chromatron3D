import {trace} from './optics.js';
import {isFreeCell} from './interaction-model.js';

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
 if(!result?.changes.length)return '';
 const {active,total,gained,lost}=result;
 return (lang==='en'?'After move':'Po ruchu')+' '+active+'/'+total+'  ('+
  [gained&&'+'+gained,lost&&'−'+lost].filter(Boolean).join(', ')+')';
}

// Pointer events are often more frequent than frames. trace() returns a
// new result after every committed board edit, including undo and redo.
export function createMovePreview(){
 let last;
 return function preview(pieces,actual,piece,x,y){
  if(last&&actual===last.actual&&piece===last.piece&&x===last.x&&y===last.y&&piece.rot===last.rot)
   return last.result;
  if(!actual||!pieces.includes(piece)||!isFreeCell(pieces,piece,x,y))return null;
  const result=receiverChanges(pieces,actual,trace(pieces.map(p=>p===piece?{...p,x,y,inTray:false}:p)));
  last={actual,piece,x,y,rot:piece.rot,result};
  return result;
 };
}
