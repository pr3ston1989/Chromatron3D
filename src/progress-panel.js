import {applyProgress,captureProgress,exportProgress,fileLimit,planProgress,progressCounts} from './progress-transfer.js';
import {t} from './i18n.js';
import './progress-panel.css';

const rows={
 solved:'shelfSolved',skipped:'shelfSkipped',pinned:'shelfPinned',drafts:'shelfDraft',
 variants:'transferVariants',bests:'transferBests',solutions:'solutionTab',hints:'transferHints',credits:'transferCredits'
};
const knownErrors=['transferMismatch','transferStale','transferStorage','transferBadCopy'];

export function createProgressPanel({$,context,show,close,getLanguage}){
 const tr=(key,values)=>t(getLanguage(),key,values);
 const report=$('transfer-report'),apply=$('transfer-apply'),input=$('transfer-input');
 const save=$('transfer-export'),choose=$('transfer-import');
 let ticket=0,plan;
 function table(local,file,after){
  const body=$('transfer-stats');
  body.replaceChildren();
  for(const [key,label] of Object.entries(rows)){
   const row=body.insertRow(),th=document.createElement('th');
   row.dataset.metric=key;
   th.scope='row';th.textContent=tr(label);row.append(th);
   for(const values of [local,file,after])row.insertCell().textContent=String(values?.[key]??'—');
   if(after&&local[key]!==after[key])row.dataset.change=after[key]>local[key]?'more':'less';
  }
 }
 function message(key,params,warn=false){
  report.textContent=tr(key,params);
  report.classList.toggle('warning',warn);
 }
 function release(){
  ticket++;
  plan=null;
  delete report.dataset.file;
  input.value='';
  apply.disabled=true;
  $('transfer-note').textContent=tr('transferPrivacy');
 }
 function fail(error){
  release();
  let current;
  try{current=progressCounts(captureProgress(context()))}catch{save.disabled=choose.disabled=true}
  table(current);
  message(knownErrors.includes(error.message)?error.message:'transferInvalid',null,true);
 }
 $('transfer-open').onclick=()=>{
  release();
  save.disabled=choose.disabled=false;
  message('transferWaiting');
  try{table(progressCounts(captureProgress(context())))}
  catch{fail(Error('transferStorage'))}
  show();
  if(save.disabled)$('transfer-close').focus();
 };
 $('transfer-close').onclick=close;
 $('transfer-overlay').onclick=e=>{if(e.target===$('transfer-overlay'))close()};
 save.onclick=()=>{
  try{
   const json=exportProgress(context());
   const blob=new Blob([json],{type:'application/json'});
   if(blob.size>fileLimit)throw Error('transferStorage');
   const link=document.createElement('a');
   link.href=URL.createObjectURL(blob);
   link.download='Chromatron-Reborn-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.json';
   link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }catch(error){fail(Error(error.message==='transferInvalid'?'transferBadCopy':'transferStorage'))}
 };
 choose.onclick=()=>input.click();
 input.onchange=async()=>{
  const file=input.files[0];
  if(!file)return;
  release();
  const request=ticket;
  try{
   if(file.size>fileLimit)throw Error('transferInvalid');
   const text=await file.text();
   if(request!==ticket)return;
   plan=planProgress(context(),text);
   table(plan.local,plan.file,plan.after);
   const full=plan.stats.full>0;
   apply.disabled=!plan.writes.length;
   report.dataset.file=file.name;
   if(full||plan.stats.moved)message('transferCount',plan.stats,full);
   else if(plan.stats.improved)message('transferImproved',plan.stats);
   else message(apply.disabled?'transferSame':'transferReady');
   if(!apply.disabled)$('transfer-note').textContent=tr('transferConfirm');
  }catch(error){if(request===ticket)fail(error)}
 };
 apply.onclick=()=>{
  if(!plan?.writes.length||apply.disabled)return;
  apply.disabled=true;
  try{
   applyProgress(context().storage,plan.writes);
   location.reload();
  }catch(error){fail(error)}
 };
 return {release};
}
