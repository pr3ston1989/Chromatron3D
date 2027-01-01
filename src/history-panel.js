import {t} from './i18n.js';
import {cellAddress} from './hint-controls.js';
import {colorName} from './analysis.js';
import {trace} from './optics.js';
import {colors,layoutMap} from './variant-map.js';
import {compareLayouts} from './board-variants.js';
import {findHit,reached,stepChanges,targetChanges} from './move-history.js';
import {describeExchange} from './optic-exchange.js';
import './history-panel.css';

export function createHistoryPanel({$,close,jump}){
 const track=$('history-track'),apply=$('history-apply'),hit=$('history-hit');
 const maps=[$('history-present'),$('history-preview')];
 const tr=(key,values)=>t(language,key,values);
 const text=(key,value)=>$('history-'+key).textContent=value;
 let data,language,receivers,target,index,marks,liveResult,dragId,request;
 const offset=i=>i===data.now?tr('historyCurrent'):(i>data.now?'+':'−')+Math.abs(i-data.now);
 const score=i=>(data.frames[i].active??'—')+' / '+receivers.length;
 function spectrum(key,mask){
  const node=$('history-'+key);
  node.textContent=mask===null?'—':colorName(mask,language);
  node.style.setProperty('--beam',colors[mask]&&mask?colors[mask]:'#7792ac');
 }
 function select(r){
  target=r;
  text('address',tr('historyCrystal',{pos:cellAddress(r)}));
  spectrum('want',r.color);
  const moment=findHit(data,r);
  hit.disabled=moment===null||moment===data.now;
  hit.textContent=tr(moment===null?'historyMiss':moment===data.now?'historyLit':
   moment>data.now?'historyRedo':'historyHit',{step:offset(moment)});
  for(const [i,bar] of [...track.children].entries()){
   bar.classList.toggle('match',reached(data.frames[i],r));
  }
  for(const map of maps){
   for(const marker of map.querySelectorAll('button')){
    marker.setAttribute('aria-pressed',String(marker.dataset.target===String(r.id)));
   }
  }
  readings();
 }
 function readings(){
  const value=frame=>frame.received?(frame.received.get(target.id)??0):null;
  spectrum('live',value(data.frames[data.now]));
  spectrum('then',value(data.frames[index]));
 }
 function pick(dir){
  if(target)select(receivers[(receivers.indexOf(target)+dir+receivers.length)%receivers.length]);
 }
 function marker(r){
  const button=document.createElement('button');
  button.type='button';
  button.tabIndex=-1;
  button.dataset.target=r.id;
  button.setAttribute('aria-label',tr('historyCrystal',{pos:cellAddress(r)}));
  // layoutMap uses sixteen grid units and an origin one unit in.
  button.style.left=(r.x+1)*6.25+'%';
  button.style.top=(r.y+1)*6.25+'%';
  button.onclick=()=>{select(r);track.focus({preventScroll:true})};
  return button;
 }
 function summary(changes){
  const details=$('history-diff');
  details.replaceChildren();
  if(!changes){details.textContent=tr('analysisWarning');return}
  for(const [ids,label,sign] of [[changes.gained,'historyGained','+'],[changes.lost,'historyLost','−']]){
   const item=document.createElement('span');
   item.textContent=tr(label);
   const count=document.createElement('b');
   count.textContent=ids.length?sign+ids.length:'0';
   item.append(count);
   details.append(item);
  }
 }
 function describeStep(i){
  if(!i)return tr('historyFirst');
  const changes=stepChanges(data.frames[i-1],data.frames[i]);
  const pair=describeExchange(changes);
  if(pair)return pair.map(p=>{
   const type=tr('type'+p.type[0].toUpperCase()+p.type.slice(1));
   const optic=p.type==='filter'?type+' '+colorName(p.color,language):type;
   return optic+' · '+(p.inTray?tr('historyTray'):cellAddress(p));
  }).join('   ⇄   ');
  if(changes.length===2&&changes[0].to.coupling&&changes[0].to.coupling.letter===changes[1].to.coupling?.letter){
   return tr('linkedMirror')+' '+changes[0].to.coupling.letter+' · '+
    changes.map(({to})=>cellAddress(to)+'  '+to.rot*45+'°').join('   /   ');
  }
  if(changes.length!==1)return tr('historyBatch',{count:changes.length});
  const {from,to}=changes[0],{type}=to;
  const name=tr('type'+type[0].toUpperCase()+type.slice(1));
  const where=p=>p.inTray?tr('historyTray'):'('+cellAddress(p)+')';
  const angle=p=>p.rot*45+'°';
  const detail=where(from)===where(to)?where(to)+' · '+angle(from)+' → '+angle(to):
   where(from)+' → '+where(to)+(to.inTray?'':' · '+angle(to));
  return name+' · '+detail;
 }
 function preview(next){
  if(request)cancelAnimationFrame(request);
  request=null;
  const {frames,now}=data;
  const i=Math.max(0,Math.min(frames.length-1,next));
  if(i===index)return;
  track.children[index]?.classList.remove('preview');
  index=i;
  const live=frames[now],frame=frames[i];
  const {delta}=compareLayouts(live.pieces,frame.pieces);
  // Only the chosen position needs ray segments. No scene refresh, solution
  // search or complete-history trace is needed to move the playhead.
  const result=i===now?liveResult:trace(frame.pieces);
  layoutMap(live.pieces,liveResult,delta,maps[0].firstChild);
  layoutMap(frame.pieces,result,delta,maps[1].firstChild);
  const changes=targetChanges(receivers,live,frame);
  summary(changes);
  for(const [id,pair] of marks){
   const kind=changes?.gained.includes(id)?'gain':changes?.lost.includes(id)?'loss':'';
   for(const button of pair)button.dataset.diff=kind;
  }
  if(target)readings();
  track.children[i].classList.add('preview');
  track.setAttribute('aria-valuenow',String(i));
  const turn=tr('historyTurn',{i,n:frames.length-1});
  const action=describeStep(i);
  text('position',turn);
  text('action',action);
  track.setAttribute('aria-valuetext',turn+' · '+score(i)+' · '+action);
  text('step',tr('historyPreview')+' · '+offset(i));
  text('score',score(i));
  $('history-earlier').disabled=i===0;
  $('history-later').disabled=i===frames.length-1;
  $('history-current').disabled=apply.disabled=i===now;
  apply.textContent=tr(i===now?'historyApply':i<now?'historyBack':'historyForward',{count:Math.abs(i-now)});
 }
 function display(sequence,result,lang,inspected){
  release();
  data=sequence;
  liveResult=result;
  language=lang;
  const {now,peak,frames}=data;
  const live=frames[now];
  receivers=live.pieces.filter(p=>p.type==='target');
  text('name',$('level-title').textContent);
  text('now',score(now));
  text('note',tr(frames.length===1?'historyStart':'historyNote'));
  $('history-peak').disabled=peak===null;
  text('peak',tr('historyPeak',{score:peak===null?'—':score(peak)}));
  track.setAttribute('aria-valuemax',String(frames.length-1));
  for(const [i,frame] of frames.entries()){
   const bar=document.createElement('span');
   if(i===now)bar.classList.add('now');
   bar.style.setProperty('--lit',(frame.active??0)*100/Math.max(1,receivers.length)+'%');
   bar.title=tr('historyTurn',{i,n:frames.length-1})+' · '+offset(i)+' · '+score(i);
   track.append(bar);
  }
  marks=new Map();
  for(const map of maps)map.append(document.createElement('canvas'));
  for(const r of receivers){
   const pair=maps.map(map=>{
    const button=marker(r);
    map.append(button);
    return button;
   });
   marks.set(r.id,pair);
  }
  preview(peak!==null&&peak!==now?peak:now>0?now-1:Math.min(1,frames.length-1));
  const preferred=receivers.find(r=>r.id===inspected)??
   receivers.find(r=>!reached(live,r)&&reached(frames[index],r))??
   receivers.find(r=>!reached(live,r)&&findHit(sequence,r)!==null)??receivers[0];
  if(preferred)select(preferred);
 }
 function release(){
  if(request)cancelAnimationFrame(request);
  request=dragId=null;
  data=target=receivers=marks=index=liveResult=null;
  track.replaceChildren();
  for(const map of maps)map.replaceChildren();
 }
 function key(e){
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return false;
  const step={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:data.frames.length-1,PageDown:index+10,PageUp:index-10}[e.key];
  if(Number.isInteger(step))preview(step);
  else if(e.key==='ArrowUp'||e.key==='ArrowDown')pick(e.key==='ArrowUp'?-1:1);
  else if(e.key==='Enter'&&e.target===track){if(!e.repeat&&!apply.disabled)apply.click()}
  else return false;
  e.preventDefault();
  if(data)track.focus({preventScroll:true});
  return true;
 }
 function scrub(e,immediate=false){
  const box=track.getBoundingClientRect();
  const next=Math.floor((e.clientX-box.left)*data.frames.length/box.width);
  if(immediate){preview(next);return}
  if(request)cancelAnimationFrame(request);
  request=requestAnimationFrame(()=>{request=null;preview(next)});
 }
 track.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  dragId=e.pointerId;
  track.setPointerCapture(dragId);
  track.focus({preventScroll:true});
  scrub(e,true);
 };
 track.onpointermove=e=>{if(dragId===e.pointerId)scrub(e)};
 track.onpointerup=e=>{if(dragId===e.pointerId)scrub(e,true)};
 track.onlostpointercapture=()=>{dragId=null};
 $('history-prev').onclick=()=>pick(-1);
 $('history-next').onclick=()=>pick(1);
 $('history-earlier').onclick=()=>preview(index-1);
 $('history-later').onclick=()=>preview(index+1);
 $('history-peak').onclick=()=>preview(data.peak);
 $('history-current').onclick=()=>preview(data.now);
 hit.onclick=()=>preview(findHit(data,target));
 apply.onclick=()=>{if(index!==data.now)jump(index-data.now)};
 $('history-close').onclick=close;
 $('history-overlay').onclick=e=>{if(e.target===$('history-overlay'))close()};
 return {display,release,key};
}
