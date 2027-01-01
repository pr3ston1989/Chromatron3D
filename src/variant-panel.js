import {slots,variantKey,readVariant,compareLayouts,saveableLayout,writeVariant} from './board-variants.js';
import {layoutMap} from './variant-map.js';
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
  try{any=slots.some(slot=>storage().getItem(variantKey(base,slot))!==null)}catch{}
  $('variants').classList.toggle('has-layout',any);
 }
 function readLayouts(){
  const {level,pieces,result,base}=state();
  let unavailable=false;
  const records=slots.map(slot=>{
   try{return readVariant(level,pieces,storage().getItem(variantKey(base,slot)))}
   catch{unavailable=true;return null}
  });
  return {unavailable,layouts:[{saved:pieces,result},...records]};
 }
 function display(message='',focusSlot=null){
  cancelAction=null;
  const {level,pieces,result,language,base}=state();
  const tr=(key,values)=>t(language,key,values);
  const draft=saveableLayout(level,pieces,result);
  const {layouts,unavailable}=readLayouts(),records=layouts.slice(1);
  const duplicate=records.some(r=>r?.saved&&compareLayouts(pieces,r.saved).changed===0);
  const canWrite=Boolean(draft&&!unavailable&&!duplicate);
  $('variant-level').textContent=$('level-title').textContent;
  status.textContent=message||tr(unavailable?'variantStorage':result.truncated?'variantsTruncated':
   !draft&&!records.some(Boolean)?'variantsStart':'variantsLocal');
  container.replaceChildren();
  for(const [i,record] of layouts.entries()){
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
