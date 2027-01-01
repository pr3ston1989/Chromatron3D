import {readVariant,writeVariant} from './board-variants.js';
import {movable} from './optics.js';
import {encodePuzzleDraft} from './puzzle-drafts.js';

export const bestKey=base=>base+'-best';

function eligible(level,pieces,result){
 if(!result||result.won||result.truncated||result.unsupported.length||
    result.active<=0||result.active>=result.total)return false;
 // Pre-lit targets and turning an optic in the tray aren't a new attempt.
 return pieces.some((p,i)=>{
  if(!movable.has(p.type))return false;
  const [,x,y,rot]=level.pieces[i];
  const tray=Boolean((level.startMovablesInTray||level.trayIndices?.includes(i))&&!p.coupling);
  return p.inTray!==tray||(!tray&&(p.x!==x||p.y!==y||p.rot!==rot));
 });
}

export function readBest(level,pieces,raw){
 const record=readVariant(level,pieces,raw);
 return record?.saved&&eligible(level,record.saved,record.result)&&
  encodePuzzleDraft(level,record.saved,movable)===raw?record:null;
}

// One cached score, no replay of the current move and no solver. A saved
// score is never trusted across sessions or after another window changes it.
export function createBestAttempt(){
 let key=null,expected=null,score=0;
 return function consider(storage,base,level,pieces,raw,result){
  if(!raw||!eligible(level,pieces,result))return false;
  const next=bestKey(base);
  if(next===key&&result.active<=score)return false;
  const stored=storage.getItem(next);
  if(next!==key||stored!==expected){
   score=stored===raw?result.active:readBest(level,pieces,stored)?.result.active??0;
   key=next;
   expected=stored;
  }
  if(result.active<=score||!writeVariant(storage,next,expected,raw))return false;
  expected=raw;
  score=result.active;
  return true;
 };
}
