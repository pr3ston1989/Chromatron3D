import {catalog,filters,searchLibrary,togglePin} from './puzzle-library.js';
import {layoutMap} from './variant-map.js';
import {readVariant} from './board-variants.js';
import {trace} from './optics.js';
import {solutionKey,readSolutions} from './solution-archive.js';
import {t} from './i18n.js';

const pageSize=6;
const number=entry=>String(entry.index+1).padStart(3,'0');
const caption=entry=>entry.caption+'  ·  '+number(entry);
const savedLabels=entry=>entry.best?['★',...entry.variants]:entry.variants;
function node(tag,text){
 const result=document.createElement(tag);
 if(text)result.textContent=text;
 return result;
}

export function createPuzzleShelf({$,storage,baseKey,stage,initial,live,launch,replay,stats,close,sound}){
 const search=$('shelf-search'),list=$('shelf-list'),pin=$('shelf-pin');
 const tabs=[...$('shelf-filters').children],notice=$('shelf-notice');
 let language,entries,results,filter,index;
 let charts=new Map();
 const tr=(key,values)=>t(language,key,values);
 function read(key){
  try{return storage().getItem(key)}catch{return null}
 }
 function openingBoard(entry){
  if(filter==='solutions'){
   const start=initial(entry.level,entry.level.pieces.map((_,id)=>({id:id+1})));
   const records=readSolutions(entry.level,start,read(solutionKey(entry.base)));
   return {...records[0],records,kind:'solutionTitle'};
  }
  if(entry.current){
   const state=live();
   if(!state.result.won)return {...state,kind:'shelfLive'};
  }
  // Use temporary IDs. Previews never increment the live board's ID
  // sequence, install models, spend hints, or persist an empty draft.
  const saved=initial(entry.level,entry.level.pieces.map((_,id)=>({id:id+1})));
  if(entry.draft){
   const draft=readVariant(entry.level,saved,read(entry.base));
   if(draft?.saved)return {...draft,kind:'shelfTry'};
  }
  return {saved,result:trace(saved),kind:'shelfBeginning'};
 }
 function preview(entry){
  const {pinned,title,art,status}=entry,variants=savedLabels(entry);
  $('shelf-detail').style.setProperty('--region',art.accent);
  $('shelf-hero').style.setProperty('--cover',art.image);
  $('shelf-label').textContent=caption(entry);
  $('shelf-name').textContent=title;
  $('shelf-name').title=title;
  $('shelf-biome').textContent=art.biomeLabel;
  pin.setAttribute('aria-pressed',String(pinned));
  pin.querySelector('span').textContent=tr(pinned?'shelfUnpin':'shelfPin');
  // Only draw the highlighted row, never the entire collection.
  let chart=charts.get(entry);
  if(!chart){
   const {saved,result,kind,records}=openingBoard(entry);
   if(!result){
    $('shelf-play').disabled=true;
    $('shelf-map').replaceChildren();
    $('shelf-score').textContent=tr('solutionInvalid');
    $('shelf-kind').textContent='';
    $('shelf-variants').hidden=true;
    $('shelf-play').firstElementChild.textContent=tr('solutionWatch');
    return;
   }
   const score=result.truncated||result.unsupported.length?'analysisWarning':'variantLit';
   chart={canvas:layoutMap(saved,result,[]),score:tr(score,result),kind,records};
   if(charts.size>=pageSize)charts.delete(charts.keys().next().value);
   charts.set(entry,chart);
  }
  $('shelf-map').replaceChildren(chart.canvas);
  $('shelf-score').textContent=chart.score;
  $('shelf-kind').textContent=tr(chart.kind);
  $('shelf-play').disabled=false;
  $('shelf-variants').hidden=!variants.length||!!chart.records;
  $('shelf-variants').textContent=tr('shelfSavedButton')+'  ·  '+variants.join('  ');
  const action=chart.kind==='shelfBeginning'?(status==='solved'?'shelfReplay':'shelfStart'):'shelfResume';
  $('shelf-play').firstElementChild.textContent=chart.records?tr('solutionWatch')+'  ·  '+chart.records.length:tr(action);
 }
 function activate(entry){
  if(filter!=='solutions')return launch(entry);
  const records=charts.get(entry)?.records;
  if(records)replay(records,caption(entry)+' · '+entry.title);
 }
 function row(entry,i){
  const item=node('div');
  item.setAttribute('role','option');
  item.setAttribute('aria-posinset',String(i+1));
  item.setAttribute('aria-setsize',String(results.length));
  item.id='puzzle-option-'+i;
  item.style.setProperty('--region',entry.art.accent);
  const image=node('i');
  image.style.backgroundImage=entry.art.image;
  const body=node('div'),flags=node('span');
  body.append(node('small',caption(entry)),node('strong',entry.title));
  if(entry.pinned){
   const mark=node('i');
   mark.setAttribute('role','img');
   mark.setAttribute('aria-label',tr('shelfPinned'));
   flags.append(mark);
  }
  if(filters.variants(entry)){
   const label=node('b',savedLabels(entry).join(' '));
   label.title=tr(entry.best?'bestTitle':'variantsTitle');
   flags.append(label);
  }
  const badge=entry.current?'shelfCurrent':entry.draft?'shelfDraft':
   entry.status==='solved'?'shelfSolved':entry.status==='skipped'?'shelfSkipped':null;
  if(badge){
   const mark=node('em',tr(badge));
   mark.dataset.badge=badge;
   flags.append(mark);
  }
  item.append(image,body,flags);
  item.onmousedown=e=>e.preventDefault();
  item.onclick=()=>{search.focus({preventScroll:true});choose(i)};
  item.ondblclick=()=>activate(entry);
  return item;
 }
 function choose(next,refresh=false){
  const old=index;
  index=Math.max(0,Math.min(results.length-1,next));
  const current=results[index],start=index-index%pageSize;
  if(refresh||old<start||old>=start+pageSize){
   list.replaceChildren(...results.slice(start,start+pageSize).map((e,j)=>row(e,start+j)));
  }
  if(!current){
   search.removeAttribute('aria-activedescendant');
   $('shelf-count').textContent='';
   return;
  }
  for(const item of list.children)item.setAttribute('aria-selected',String(item.id==='puzzle-option-'+index));
  search.setAttribute('aria-activedescendant','puzzle-option-'+index);
  $('shelf-prev').disabled=start===0;
  $('shelf-next').disabled=start+pageSize>=results.length;
  $('shelf-count').textContent=tr('shelfPage',{
   first:start+1,last:Math.min(start+pageSize,results.length),count:results.length
  });
  preview(current);
 }
 function update(keep){
  const matches=searchLibrary(entries,search.value);
  for(const tab of tabs){
   const key=tab.dataset.filter;
   tab.setAttribute('aria-pressed',String(filter===key));
   tab.lastElementChild.textContent=String(matches.filter(filters[key]).length);
  }
  results=matches.filter(filters[filter]);
  $('shelf-empty').hidden=!!results.length;
  $('shelf-content').hidden=!results.length;
  $('shelf-clear').hidden=!search.value;
  notice.textContent=tr(filter==='solutions'?'solutionHint':'shelfHint');
  choose(keep?(results.includes(keep)?results.indexOf(keep):index):0,true);
 }
 function open(sources,lang,preferred){
  language=lang;
  entries=catalog(sources,{read,baseKey,stage,language});
  const demo=entries.filter(entry=>entry.campaign==='demo').length;
  $('shelf-total').textContent=tr('shelfTotal',{count:entries.length-demo,demo});
  filter='all';
  search.placeholder=tr('shelfSearch');
  search.value='';
  index=0;
  update(entries.find(e=>e.campaign===preferred?.campaign&&e.index===preferred?.index));
 }
 function release(){
  entries=results=[];
  list.replaceChildren();
  $('shelf-map').replaceChildren();
  charts.clear();
 }
 function key(e){
  if(e.altKey||e.metaKey||e.isComposing)return false;
  if(e.ctrlKey){
   if(e.code!=='KeyF')return false;
   search.focus();search.select();
  }else if(e.key==='Escape'&&search.value){
   search.value='';update();search.focus();
  }else if(e.key==='Enter'&&e.target===search){
   if(!e.repeat&&results[index])activate(results[index]);
  }else{
   const offset={ArrowUp:-1,ArrowDown:1,PageUp:-pageSize,PageDown:pageSize}[e.key];
   if(!offset||!results.length)return false;
   choose(index+offset);search.focus({preventScroll:true});
  }
  e.preventDefault();
  return true;
 }
 $('shelf-clear').onclick=()=>{search.value='';update();search.focus()};
 $('shelf-reset').onclick=()=>{charts.clear();filter='all';$('shelf-clear').click()};
 $('shelf-prev').onclick=()=>choose(index-index%pageSize-pageSize);
 $('shelf-next').onclick=()=>choose(index-index%pageSize+pageSize);
 $('shelf-play').onclick=()=>activate(results[index]);
 $('records-open').onclick=()=>stats(entries,results[index]);
 $('shelf-variants').onclick=()=>launch(results[index],true);
 $('shelf-close').onclick=close;
 $('shelf-overlay').onclick=e=>{if(e.target===$('shelf-overlay'))close()};
 search.oninput=()=>update();
 for(const button of tabs)button.onclick=()=>{
  charts.clear();
  filter=button.dataset.filter;update();search.focus({preventScroll:true});sound('tab');
 };
 pin.onclick=()=>{
  const entry=results[index];
  if(!entry)return;
  try{entry.pinned=togglePin(storage(),entry.key)}
  catch{notice.textContent=tr('variantStorage');return}
  update(entry);
  if(!results.length)search.focus();
  notice.textContent=tr(entry.pinned?'shelfPinOn':'shelfPinOff');
  sound('tab');
 };
 return {key,open,release};
}
