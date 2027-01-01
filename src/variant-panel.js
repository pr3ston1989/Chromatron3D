import {slots,variantKey,readVariant,compareLayouts,saveableLayout,writeVariant} from './board-variants.js';
import {layoutMap} from './variant-map.js';
import {bestKey,readBest} from './best-attempt.js';
import {targetChanges} from './move-history.js';
import {t} from './i18n.js';

function node(tag,cls,label){
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(label)el.textContent=label;
 return el;
}

export function createVariantPanel({$,state,storage,restore,close,sound,openMap}){
 const container=$('variant-list'),status=$('variant-status');
 let cancelAction=null;
 function mark(){
  const {base}=state();
  let any=false;
  try{any=slots.some(slot=>storage().getItem(variantKey(base,slot))!==null)||!!storage().getItem(bestKey(base))}catch{}
  $('variants').classList.toggle('has-layout',any);
 }
 function readLayouts(){
  const {level,pieces,result,base}=state();
  let unavailable=false;
  const records=slots.map(slot=>{
   try{return readVariant(level,pieces,storage().getItem(variantKey(base,slot)))}
   catch{unavailable=true;return null}
  });
  let best=null;
  try{best=readBest(level,pieces,storage().getItem(bestKey(base)))}
  catch{unavailable=true}
  return {unavailable,layouts:[{saved:pieces,result},...records,best]};
 }
 function showBest(layouts,tr,base){
  const best=layouts.at(-1),{saved:pieces,result}=layouts[0];
  const load=$('best-load'),map=$('best-map');
  $('variant-best').hidden=!best;
  load.onclick=map.onclick=null;
  if(!best)return;
  const {active,total}=best.result;
  $('best-score').textContent=tr('variantLit',{active,total});
  $('best-bar').style.setProperty('--lit',100*active/total+'%');
  const {changed}=compareLayouts(pieces,best.saved);
  const diff=$('best-diff');
  diff.textContent=changed?tr('variantDiff',{count:changed}):tr('variantMatch');
  if(changed&&!result.truncated&&!result.unsupported.length){
   const {gained,lost}=targetChanges(pieces.filter(p=>p.type==='target'),result,best.result);
   if(gained.length||lost.length){
    diff.replaceChildren();
    if(gained.length)diff.append(node('span','best-gain',tr('historyGained')+' +'+gained.length));
    if(lost.length)diff.append(node('span','best-loss',tr('historyLost')+' −'+lost.length));
   }
  }
  map.onclick=()=>{cancelAction?.();map.focus();openMap(layouts.length-1,layouts)};
  load.disabled=!changed;
  load.onclick=()=>{
   try{
    if(storage().getItem(bestKey(base))!==best.raw){
     display(tr('variantConflict'));$('variant-close').focus();return;
    }
   }catch{status.textContent=tr('variantStorage');return}
   restore(best.saved,'best');
  };
 }
 function display(message='',focusSlot=null){
  cancelAction=null;
  const {level,pieces,result,language,base}=state();
  const tr=(key,values)=>t(language,key,values);
  const draft=saveableLayout(level,pieces,result);
  const {layouts,unavailable}=readLayouts(),records=layouts.slice(1,-1);
  showBest(layouts,tr,base);
  const duplicate=records.some(r=>r?.saved&&compareLayouts(pieces,r.saved).changed===0);
  const canWrite=Boolean(draft&&!unavailable&&!duplicate);
  $('variant-level').textContent=$('level-title').textContent;
  status.textContent=message||tr(unavailable?'variantStorage':result.truncated?'variantsTruncated':
   !draft&&!records.some(Boolean)?'variantsStart':'variantsLocal');
  container.replaceChildren();
  for(const [i,record] of layouts.slice(0,-1).entries()){
   const slot=slots[i-1];
   const card=node('section','layout-card');
   card.dataset.slot=slot??'current';
   const title=node('h3',null,slot?tr('variantLabel',{slot}):tr('variantCurrent'));
   const bar=node('div','layout-actions');
   const stats=node('div','layout-stats');
   const comparison=record?.saved&&compareLayouts(pieces,record.saved);
   const matches=comparison?.changed===0;
   const position=node(record?.saved?'button':'div','layout-position');
   if(record?.saved){
    position.type='button';
    position.title=tr('lightView',{layout:title.textContent})+' (T)';
    position.setAttribute('aria-label',position.title);
    position.setAttribute('aria-haspopup','dialog');
    position.onclick=()=>{cancelAction?.();position.focus();openMap(i,layouts)};
    const {active,total,truncated}=record.result;
    position.append(layoutMap(record.saved,record.result,comparison.delta));
    if(comparison.changed)stats.classList.add('layout-delta');
    const score=node('span','layout-score',truncated?'—':tr('variantLit',{active,total}));
    title.append(score);
    stats.textContent=slot?matches?tr('variantMatch'):tr('variantDiff',{count:comparison.changed}):
     tr('variantPlaced',{count:comparison.placed});
   }else{
    position.append(node('span',null,record?'!':slot));
    stats.textContent=tr(record?'variantInvalid':'variantEmpty');
   }
   card.append(title,position,stats,bar);
   container.append(card);
   if(!slot){
    bar.append(node('span','layout-live',tr('variantLegend')));
    continue;
   }
   const key=variantKey(base,slot);
   function button(action,label,click,disabled=false){
    const el=node('button','layout-'+action,label);
    el.type='button';el.disabled=disabled;
    el.addEventListener('click',click);bar.append(el);
    return el;
   }
   function change(value){
    try{
     if(!writeVariant(storage(),key,record?.raw??null,value)){
      display(tr('variantConflict'),slot);return;
     }
    }catch{status.textContent=tr('variantStorage');return}
    mark();
    sound(value?'place':'undo');
    display(tr(value?'variantSaved':'variantDeleted',{slot}),slot);
   }
   function ask(remove){
    cancelAction?.();
    const text=stats.textContent,buttons=[...bar.children];
    stats.classList.remove('layout-delta');
    stats.textContent=tr(remove?'variantAskDelete':'variantAskReplace',{slot});
    const cancel=node('button','layout-cancel',tr('variantCancel'));
    const confirm=node('button','layout-confirm',tr(remove?'variantDelete':'variantReplace'));
    cancelAction=()=>{
     stats.textContent=text;
     if(comparison?.changed)stats.classList.add('layout-delta');
     bar.replaceChildren(...buttons);cancelAction=null;
     bar.querySelector(remove?'.layout-remove':'.layout-replace').focus();
    };
    cancel.onclick=cancelAction;
    confirm.onclick=()=>change(remove?null:draft);
    bar.replaceChildren(cancel,confirm);
    cancel.focus();
   }
   if(!record)button('save',tr('variantSave'),()=>change(draft),!canWrite);
   else{
    if(record.saved)button('load',tr('variantLoad'),()=>{
     try{
      if(storage().getItem(key)!==record.raw){display(tr('variantConflict'),slot);return}
     }catch{status.textContent=tr('variantStorage');return}
     restore(record.saved,slot);
    },matches);
    button('replace',tr('variantReplace'),()=>ask(false),!canWrite);
    const remove=button('remove','×',()=>ask(true));
    remove.title=tr('variantRemove',{slot});remove.setAttribute('aria-label',remove.title);
   }
  }
  if(focusSlot){
   const card=container.querySelector('[data-slot="'+focusSlot+'"]');
   (card.querySelector('.layout-actions button:enabled:not(.layout-remove)')??$('variant-close')).focus();
  }
 }
 $('variant-close').onclick=close;
 $('variant-overlay').addEventListener('click',e=>{if(e.target===$('variant-overlay'))close()});
 return {display,mark,readLayouts,cancel(){
  if(!cancelAction)return false;
  cancelAction();return true;
 }};
}
