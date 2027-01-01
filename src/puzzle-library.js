import {stageKey} from './hint-economy.js';
import {buildLevelAtlas} from './level-atlas.js';
import {slots,variantKey} from './board-variants.js';
import {bestKey} from './best-attempt.js';
import {solutionKey} from './solution-archive.js';
import {movable} from './optics.js';
import {loc,t} from './i18n.js';
import {archiveStories} from './archive-stories.js';

// Keep a favourite when an authored puzzle receives a new optical revision.
// Drafts and A/B/C still use their own, revision-specific keys.
export const pinKey=(pack,index)=>'chromatron-reborn-pin-v1-'+stageKey(pack,index);
export function togglePin(storage,key){
 const enabled=storage.getItem(key)!=='1';
 if(enabled)storage.setItem(key,'1');
 else storage.removeItem(key);
 return enabled;
}

const fold=text=>text.toLowerCase().replaceAll('ł','l').normalize('NFD')
 .replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();

// Build only on opening the library. Don't run a trace, read solutions,
// load scenery or expose locked levels in search results.
export function catalog(sources,{read,baseKey,stage,language}){
 const entries=[];
 for(const {campaign,pack,packId,caption,progress,current} of sources){
  const {solved,skipped,access}=progress;
  const atlas=buildLevelAtlas(pack.length,solved,skipped,access);
  for(const {index,unlocked,status} of atlas.entries){
   if(!unlocked)continue;
   const level=pack[index],art=stage(index,campaign);
   const title=(campaign==='archive'&&archiveStories[index]?.title[language])||loc(level.title,language);
   const key=pinKey(packId,index),base=baseKey(packId,index);
   const tools=new Set();
   for(const [type] of level.pieces){
    if(movable.has(type))tools.add(t(language,'type'+type[0].toUpperCase()+type.slice(1)));
   }
   if(level.couplings?.length)tools.add(t(language,'linkedMirror'));
   const names=language==='en'?level.pieces.map(([type])=>type):[];
   const terms=fold([caption,title,loc(level.title,language),art.biomeLabel,...tools,...names].join(' '));
   const variants=slots.filter(s=>read(variantKey(base,s)));
   entries.push({campaign,caption,title,art,key,base,index,status,terms,level,
    solution:status==='solved'&&!!read(solutionKey(base)),
    current:current===index,pinned:read(key)==='1',draft:!!read(base),variants,best:!!read(bestKey(base))});
  }
 }
 return entries;
}

export const filters={
 all:()=>true,pinned:entry=>entry.pinned,draft:entry=>entry.draft,
 variants:entry=>entry.variants.length>0||!!entry.best,skipped:entry=>entry.status==='skipped',
 solved:entry=>entry.status==='solved',solutions:entry=>!!entry.solution
};
const priority=e=>e.current?0:e.pinned?1:e.draft?2:filters.variants(e)?3:
 e.status==='skipped'?4:e.status==='solved'?6:5;

export function searchLibrary(entries,query){
 // "2-15" is a particular classic puzzle. "015" can belong to any pack.
 const text=fold(query).replace(/^chromatron\s*([1-4])(?= |$)/,'classic$1')
  .replace(/^([1-4]) (?=\d+\b)/,'classic$1 ');
 const terms=text.split(' ');
 return entries.filter(entry=>terms.every(term=>{
  if(/^\d+$/.test(term))return entry.index+1===Number(term);
  if(/^classic[1-4]$/.test(term))return entry.campaign===term;
  return entry.terms.includes(term);
 })).sort((a,b)=>priority(a)-priority(b));
}
