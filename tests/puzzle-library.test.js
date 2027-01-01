import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,filters,pinKey,searchLibrary,togglePin} from '../src/puzzle-library.js';
import {MASTER_LEVELS,campaignProgressId} from '../src/master-trials.js';
import {PARADOX_LEVELS,draftPackId} from '../src/paradox.js';
import {COUPLED_LEVELS} from '../src/coupling.js';
import {stagePresentation} from '../src/stage-presentation.js';
import {campaignWorld} from '../src/campaign-worlds.js';
import {draftKey} from '../src/puzzle-drafts.js';
import {variantKey} from '../src/board-variants.js';
import {bestKey} from '../src/best-attempt.js';

const sources=[
 ['paradox','Paradoks',PARADOX_LEVELS],
 ['coupling','Sprzężenie',COUPLED_LEVELS],
 ['master','Ekspercka',MASTER_LEVELS]
].map(([campaign,caption,pack])=>({
 campaign,caption,pack,packId:campaignProgressId(pack),progress:{access:49}
}));
const options={
 language:'pl',stage:(i,c)=>stagePresentation(campaignWorld(c,i)),
 baseKey:(id,n)=>draftKey(draftPackId(id,n),n),read:()=>null
};

test('search combines campaign, exact number, Polish names, biome and device terms',()=>{
 const entries=catalog(sources,options);
 assert.equal(entries.length,150);
 assert.equal(searchLibrary(entries,'001').length,3);
 assert.equal(searchLibrary(entries,'Sprzezenie 2').length,1);
 assert.equal(searchLibrary(entries,'sprzezenie lustro sprzezone').length,50);
 const ten=searchLibrary(entries,'ParADoks 010');
 assert.equal(ten.length,1);
 assert.equal(ten[0].index,9);
 assert.equal(searchLibrary(entries,'ogrod szoguna sygnal zwrotny 10')[0],ten[0]);
 assert.equal(searchLibrary(entries,'ParadoKs 051').length,0);
 assert.equal(searchLibrary(entries,'  ').length,150);
});

test('compact classic addresses select the right part and never expose locked puzzles',()=>{
 const packs=[1,2,3,4].map(n=>({campaign:'classic'+n,caption:'Chromatron '+n,packId:'c'+n,
  pack:Array.from({length:50},(_,i)=>({pieces:[],title:'Chromatron '+n+' – '+(i+1)})),
  progress:{access:n===3?0:49}}));
 const entries=catalog(packs,{...options,read:key=>{assert(!key.includes('c3:14'));return null}});
 assert.equal(entries.length,151);
 for(const query of ['2-15','Chromatron 2 — 15','2 015']){
  const found=searchLibrary(entries,query);
  assert.equal(found.length,1);
  assert.equal(found[0].key,pinKey('c2',14));
 }
 assert.equal(searchLibrary(entries,'chromatron 2').length,50);
 assert.equal(searchLibrary(entries,'3-15').length,0);
});

test('a best attempt can be found after a reset even without any manual layouts',()=>{
 const key=bestKey(options.baseKey(sources[0].packId,12));
 const entries=catalog(sources,{...options,read:k=>k===key?'automatic':null});
 const saved=entries.filter(filters.variants);
 assert.equal(saved.length,1);
 assert.equal(saved[0].index,12);
 assert.equal(saved[0].best,true);
 assert.equal(saved[0].draft,false);
 assert.deepEqual(saved[0].variants,[]);
});

test('archive entries use the same localised titles as the atlas',()=>{
 const pack=[{title:'Archive I',pieces:[]}];
 const sources=[{campaign:'archive',caption:'Archiwum I',pack,packId:'archive',progress:{}}];
 const entries=catalog(sources,options);
 assert.equal(searchLibrary(entries,'powrot blekitu')[0].title,'Powrót błękitu');
 assert.equal(catalog(sources,{...options,language:'en'})[0].title,'Blue on the return');
});

test('favourites are pack-scoped. A draft can also have layouts or be a replay',()=>{
 const data=new Map(),storage={
  getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)
 };
 const packId=sources[0].packId;
 const key=pinKey(packId,12),base=options.baseKey(packId,12);
 assert.equal(togglePin(storage,key),true);
 assert.equal(togglePin(storage,pinKey(sources[1].packId,12)),true);
 storage.setItem(base,'draft');
 storage.setItem(variantKey(base,'B'),'checkpoint');
 const entries=catalog([{...sources[0],current:4,progress:{solved:[12],skipped:[12,8]}},sources[1]],
  {...options,read:storage.getItem});
 const sorted=searchLibrary(entries,'');
 assert.equal(sorted[0].index,4);
 assert.equal(sorted[1].key,key);
 assert.equal(sorted.filter(filters.pinned).length,2);
 for(const f of [filters.solved,filters.variants,filters.draft]){
  assert.deepEqual(sorted.filter(f),[sorted[1]]);
 }
 assert.equal(sorted.filter(filters.skipped).length,1);
 assert.equal(togglePin(storage,key),false);
 assert.equal(storage.getItem(base),'draft');
 assert.equal(storage.getItem(variantKey(base,'B')),'checkpoint');
 assert.throws(()=>togglePin({...storage,setItem(){throw Error('quota')}},key),/quota/);
 assert.equal(storage.getItem(key),null);
});
