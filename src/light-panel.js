import {beamDirection,channels,colorName} from './analysis.js';
import {cellAddress} from './hint-controls.js';
import {t} from './i18n.js';
import {slots} from './board-variants.js';
import {colors} from './variant-map.js';
import {mapReceivers,mapArrivals,stepReceiver} from './light-map.js';
import {drawLightChart,mapPercent} from './light-chart.js';
import {replayFrame} from './solution-archive.js';

const keys={KeyR:1,KeyG:2,KeyB:4,Digit0:7,Numpad0:7};
const signal=mask=>mask?colors[mask]:'#809cb0';

export function createLightPanel({$,close,compare,locate}){
 const surface=$('light-overlay'),pins=$('light-pins');
 const tabs=[...$('light-layouts').children],filters=[...$('light-filters').children];
 const groups={missingHere:$('light-missing'),extraHere:$('light-extra')};
 let layouts,active,language,mask,items,focus;
 const marker=$('light-source'),feed=$('light-feed');
 let rays=[],rayIndex=0;
 let replay,frameId=0;
 const slider=$('replay-time'),toggle=$('replay-toggle'),choices=$('replay-list');
 function label(){
  toggle.textContent=tr(frameId?'solutionPause':slider.value===slider.max||slider.value==='0'?'solutionPlay':'solutionResume');
 }
 function stop(){
  if(frameId)cancelAnimationFrame(frameId);
  frameId=0;
  if(replay)label();
 }
 function seek(position){
  slider.value=String(position);
  const frame=replayFrame(layouts[active],position);
  drawLightChart($('light-chart').querySelector('canvas'),frame,mask);
  for(let i=0;i<items.length;i++)pins.children[i].classList.toggle('waiting',!frame.lit.has(items[i].id));
  $('replay-count').textContent=position+' / '+slider.max;
  $('light-score').textContent=tr('variantLit',{active:frame.lit.size,total:items.length});
  label();
 }
 function play(){
  stop();
  const max=Number(slider.max);
  if(!max)return;
  if(slider.value===slider.max)seek(0);
  const from=Number(slider.value),start=performance.now();
  const duration=Math.min(16000,Math.max(3000,max*72));
  function tick(now){
   const next=Math.min(max,from+Math.floor(Math.max(now-start,0)*max/duration));
   if(next!==Number(slider.value))seek(next);
   if(next<max)frameId=requestAnimationFrame(tick);
   else stop();
  }
  frameId=requestAnimationFrame(tick);
  label();
 }
 function review(index){
  stop();
  active=index;
  slider.max=String(layouts[active].result.segments.length);
  slider.value=slider.max;
  for(const [i,choice] of [...choices.children].entries())choice.setAttribute('aria-pressed',String(i===index));
  draw();
  if(!replay.still)play();
 }
 toggle.onclick=()=>frameId?stop():play();
 slider.oninput=()=>{stop();seek(Number(slider.value))};
 $('replay-finish').onclick=()=>{stop();seek(Number(slider.max))};
 const tr=(key,values)=>t(language,key,values);
 const name=value=>colorName(value,language)+(value?' · '+channels(value).join(''):'');
 const spectrum=(node,value)=>{
  node.textContent=value===undefined?'—':name(value);
  node.style.setProperty('--beam',signal(value));
 };
 function showArrival(){
  const ray=rays[rayIndex];
  feed.hidden=marker.hidden=!ray;
  if(!ray){feed.disabled=true;return}
  const {source,color,changes}=ray,target=items.find(p=>p.id===focus);
  marker.style.left=mapPercent(source.x);
  marker.style.top=mapPercent(source.y);
  const dir=beamDirection(target.x-source.x,target.y-source.y);
  const type=tr('type'+source.type[0].toUpperCase()+source.type.slice(1));
  const from=type+' · '+cellAddress(source);
  const sequence=(changes??[color]).map(c=>channels(c).join('')).join(' → ');
  const more=rays.length>1;
  feed.title=tr('lightLast')+' · '+from+' · '+sequence+(more?' · '+tr('lightCycle'):'');
  feed.setAttribute('aria-label',feed.title);
  feed.disabled=!more;
  feed.querySelector('span').textContent=from;
  feed.querySelector('b').textContent='↑↗→↘↓↙←↖'[dir]+' '+channels(color).join('');
  feed.querySelector('b').style.color=signal(color);
  feed.querySelector('small').textContent=more?(rayIndex+1)+'/'+rays.length+' ›':'';
 }
 function select(target){
  focus=target?.id;
  for(const [i,pin] of [...pins.children].entries()){
   const selected=items[i]===target;
   pin.setAttribute('aria-pressed',String(selected));
   pin.tabIndex=selected?0:-1;
  }
  $('light-inspect').disabled=!target;
  $('light-reading').hidden=!target;
  rays=mapArrivals(layouts[active],target,mask);
  rayIndex=0;
  showArrival();
  if(!target)return;
  $('light-address').textContent=tr('spectralTarget')+' · '+cellAddress(target);
  spectrum($('light-required'),target.required);
  spectrum($('light-received'),target.received);
  const difference=$('light-difference');
  difference.classList.toggle('is-correct',Boolean(target.correct));
  difference.textContent=target.status==='unknown'?tr('analysisWarning'):
   target.correct?tr('receiverMatched'):[
    target.missing&&tr('receiverMissing',{channels:channels(target.missing).join(' + ')}),
    target.unexpected&&tr('receiverExtra',{channels:channels(target.unexpected).join(' + ')})
   ].filter(Boolean).join(' · ');
 }
 function next(field,direction){
  const target=stepReceiver(items,focus,field,direction);
  if(!target)return;
  const follow=pins.contains(document.activeElement);
  select(target);
  if(follow)pins.querySelector('[aria-pressed=true]').focus({preventScroll:true});
 }
 function draw(){
  const record=layouts[active],{result,saved}=record;
  const unknown=result.truncated||!!result.unsupported.length;
  items=mapReceivers(saved,result,mask);
  drawLightChart($('light-chart').querySelector('canvas'),record,mask);
  $('light-level').textContent=replay?.title??$('level-title').textContent;
  $('light-tip').textContent=replay?tr('solutionTip'):unknown?tr('analysisWarning'):
   active===slots.length+1?tr('bestPreview'):active?tr('lightPreview',{slot:slots[active-1]}):tr('lightTip');
  $('light-score').textContent=unknown?'—':tr('variantLit',{active:result.active,total:result.total});
  for(const [i,tab] of tabs.entries()){
   tab.disabled=!layouts[i]?.saved;
   tab.setAttribute('aria-pressed',String(i===active));
   if(tab.id==='light-best'){
    tab.hidden=tab.disabled;
    tab.setAttribute('aria-label',tr('bestTitle'));
   }else if(i)tab.setAttribute('aria-label',tr('variantLabel',{slot:slots[i-1]}));
  }
  for(const button of filters){
   const bit=Number(button.dataset.band);
   button.setAttribute('aria-pressed',String(mask===bit));
   button.style.setProperty('--beam',bit===7?'#80eaff':bit===4?'#90aeff':colors[bit]);
   button.title=bit===7?tr('lightAll'):colorName(bit,language)+' ('+button.textContent+')';
   button.setAttribute('aria-label',button.title);
  }
  for(const [field,button] of Object.entries(groups)){
   const count=items.filter(p=>p[field]).length;
   button.querySelector('b').textContent=unknown?'—':String(count);
   button.disabled=!count;
  }
  $('light-prev').disabled=$('light-next').disabled=items.length<2;
  pins.replaceChildren();
  for(const p of items){
   const button=document.createElement('button');
   button.type='button';
   button.style.left=mapPercent(p.x);
   button.style.top=mapPercent(p.y);
   button.style.setProperty('--beam',signal(p.required));
   button.dataset.status=p.status;
   button.title=tr('spectralTarget')+' '+cellAddress(p)+' · '+name(p.required);
   button.setAttribute('aria-label',button.title);
   button.onclick=()=>select(p);
   pins.append(button);
  }
  select(items.find(p=>p.id===focus)??items.find(p=>p.extraHere)??items.find(p=>p.missingHere)??items[0]);
  if(replay)seek(Number(slider.value));
 }
 function filter(value){
  if(value===mask)return;
  const follow=pins.contains(document.activeElement);
  mask=value;
  draw();
  if(follow)pins.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
 }
 function display(records,index,lang,id,options=null){
  layouts=records;active=index;language=lang;focus=id;mask=7;
  replay=options;
  surface.classList.toggle('replaying',!!replay);
  $('light-title').textContent=tr(replay?'solutionTitle':'lightMap');
  $('replay-tools').hidden=!replay;
  choices.hidden=!replay||records.length<2;
  if(replay){
   choices.replaceChildren(...records.map((_,i)=>{
    const b=document.createElement('button');
    b.type='button';
    b.textContent=tr('solutionTab')+' · '+(i+1);
    b.onclick=()=>review(i);
    return b;
   }));
   review(index);
   return;
  }
  draw();
 }
 function key(e){
  if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.isComposing)return false;
  if(replay&&e.target===slider&&e.code.startsWith('Arrow'))return false;
  if(replay&&e.code==='KeyK')return false;
  if(keys[e.code])filter(keys[e.code]);
  else if(e.code==='ArrowLeft'||e.code==='ArrowRight')next(null,e.code==='ArrowLeft'?-1:1);
  else if(e.code==='KeyK'||e.code==='KeyT'){
   if(!e.repeat)(e.code==='KeyK'?compare:close)();
  }else return false;
  e.preventDefault();return true;
 }
 for(const [i,tab] of tabs.entries())tab.onclick=()=>{active=i;draw()};
 for(const button of filters)button.onclick=()=>filter(Number(button.dataset.band));
 for(const [field,button] of Object.entries(groups))button.onclick=()=>next(field);
 $('light-close').onclick=close;
 $('light-variants').onclick=compare;
 $('light-prev').onclick=()=>next(null,-1);
 $('light-next').onclick=()=>next(null,1);
 feed.onclick=()=>{rayIndex=(rayIndex+1)%rays.length;showArrival()};
 $('light-inspect').onclick=()=>locate(focus);
 surface.addEventListener('click',e=>{if(e.target===surface)close()});
 return {display,key,release(){
  stop();replay=layouts=items=null;rays=[];pins.replaceChildren();choices.replaceChildren();
  surface.classList.remove('replaying');
 }};
}
