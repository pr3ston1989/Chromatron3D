import {movable,trace} from './optics.js';
import {encodePuzzleDraft,restorePuzzleDraft} from './puzzle-drafts.js';

// Keep A compatible with the original long Archive puzzles. The base key
// already includes the campaign, level and revision of the optical layout.
export const slots=['A','B','C'];
export function variantKey(base,slot){
 if(!slots.includes(slot))throw new RangeError('Unknown layout slot');
 return base+'-checkpoint'+(slot==='A'?'':'-'+slot);
}

// Only called when the player opens a comparison or requests a restore.
// No scene objects, wallet data or solution are kept in a saved layout.
export function readVariant(level,pieces,raw){
 if(raw===null)return null;
 const saved=restorePuzzleDraft(level,pieces,raw,movable);
 if(saved){
  const result=trace(saved);
  if(!result.won&&!result.truncated)return {saved,result,raw};
 }
 return {invalid:true,raw};
}

export function compareLayouts(pieces,other){
 // Two interchangeable mirrors can trade IDs without changing a ray.
 // Highlight occupied and vacated cells, including in-place rotations.
 function cells(layout){
  const map=new Map();
  for(const p of layout)if(!p.inTray&&movable.has(p.type)){
   map.set(p.y*15+p.x,p.type+':'+p.rot+':'+p.color);
  }
  return map;
 }
 const a=cells(pieces),b=cells(other);
 const delta=new Set([...a.keys(),...b.keys()]);
 for(const cell of delta)if(a.get(cell)===b.get(cell))delta.delete(cell);
 return {changed:delta.size,placed:b.size,delta};
}

export function saveableLayout(level,pieces,result){
 if(!result||result.won||result.truncated)return null;
 return encodePuzzleDraft(level,pieces,movable);
}

// Do not clobber a checkpoint changed by a second window since the
// comparison opened. Quota errors must leave the previous version intact.
export function writeVariant(storage,key,expected,value){
 if(storage.getItem(key)!==expected)return false;
 if(value===null)storage.removeItem(key);
 else storage.setItem(key,value);
 return true;
}
