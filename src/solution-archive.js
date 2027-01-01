import {compareLayouts} from './board-variants.js';
import {encodePuzzleDraft,restorePuzzleDraft} from './puzzle-drafts.js';
import {trace,movable} from './optics.js';

export const solutionKey=base=>base+'-solutions';
export const solutionLimit=3;

// Only the player's movable pieces. Rebuild fixed equipment and all beam
// paths from the matching revision of the level, never from a save file.
export function readSolutions(level,pieces,text){
 if(typeof text!=='string'||text.length>120000)return [];
 let raws;
 try{raws=JSON.parse(text)}catch{return []}
 if(!Array.isArray(raws)||raws.length>solutionLimit)return [];
 const records=[];
 for(const raw of raws){
  const saved=restorePuzzleDraft(level,pieces,raw,movable);
  if(!saved||encodePuzzleDraft(level,saved,movable)!==raw)continue;
  const result=trace(saved);
  if(result.won&&!result.truncated&&!result.unsupported.length)records.push({saved,result,raw});
 }
 return distinct(records);
}

function distinct(records){
 const unique=[];
 for(const r of records){
  if(unique.every(u=>compareLayouts(u.saved,r.saved).changed))unique.push(r);
 }
 return unique;
}
export function solutionText(records){
 return JSON.stringify(distinct(records).slice(0,solutionLimit).map(r=>r.raw));
}

export function archiveWin(storage,base,level,pieces,result){
 if(!result.won||result.truncated||result.unsupported.length)return false;
 const raw=encodePuzzleDraft(level,pieces,movable);
 if(!raw)return false;
 const key=solutionKey(base);
 const prior=readSolutions(level,pieces,storage.getItem(key));
 storage.setItem(key,solutionText([{saved:pieces,raw},...prior]));
 return true;
}

// Playback follows the solver's actual propagation order. Keep the final
// receiver analysis intact while scrubbing through a prefix of the trace.
export function replayFrame(record,count){
 const {result,saved}=record;
 const end=count>=result.segments.length;
 const segments=end?result.segments:result.segments.slice(0,count);
 const at=new Map();
 for(const {nx,ny,color} of segments){
  const k=ny*15+nx;
  at.set(k,(at.get(k)||0)|color);
 }
 const lit=new Set();
 for(const p of saved)if(p.type==='target'&&(at.get(p.y*15+p.x)??0)===p.color)lit.add(p.id);
 return {saved,lit,result:{...result,segments,boundaryHits:end?result.boundaryHits:[]}};
}
