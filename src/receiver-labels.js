import {channels} from './analysis.js';
import {COLORS} from './optics.js';

// A row can run almost directly away from the camera. Split the smallest
// overlap equally, so neither end of the row is anchored to the wrong gem.
// Only run while labels are visible and the projection or layout changes.
export function separateLabels(items){
 for(let pass=0;pass<12;pass++){
  let clear=true;
  for(let i=0;i<items.length;i++)for(let j=0;j<i;j++){
   const a=items[i],b=items[j];
   const dx=a.x-b.x,dy=a.y-b.y;
   const w=(a.width+b.width)*.5-Math.abs(dx),h=(a.height+b.height)*.5-Math.abs(dy);
   if(w<=0||h<=0)continue;
   clear=false;
   const axis=w<h?'x':'y';
   const shift=(a[axis]<b[axis]?-1:1)*(.5*Math.min(w,h)+.25);
   a[axis]+=shift;
   b[axis]-=shift;
  }
  if(clear)return;
 }
}

// The letters describe required light. Only a committed match adds the check.
// Keep this separate from the plus/minus badges for a hypothetical move.
export function createReceiverLabels({button,layer,desktop,inGame,refresh}){
 let pinned=false,held=false;
 const labels=new Map();
 function sync(){
  layer.hidden=!desktop.matches||!(pinned||held);
  button.setAttribute('aria-pressed',String(pinned));
  refresh();
 }
 function release(){
  if(!held)return;
  held=false;
  sync();
 }
 function reset(){
  pinned=false;
  held=false;
  sync();
 }
 button.addEventListener('click',()=>{
  pinned=!pinned;
  sync();
 });
 document.addEventListener('keydown',e=>{
  if(e.code!=='KeyX'||e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||
     !desktop.matches||!inGame()||e.target.isContentEditable||
     e.target.matches?.('input,textarea,select'))return;
  held=true;
  sync();
 });
 document.addEventListener('keyup',e=>{if(e.code==='KeyX')release()});
 window.addEventListener('blur',release);
 document.addEventListener('visibilitychange',release);
 desktop.addEventListener('change',reset);
 function update(pieces,result,project){
  if(layer.hidden||!result)return;
  const items=[];
  for(const piece of pieces){
   if(piece.type!=='target'||piece.inTray)continue;
   let label=labels.get(piece.id);
   if(!label){
    label=document.createElement('span');
    label.textContent=channels(piece.color).join('')||'Ø';
    label.style.setProperty('--spectrum',piece.color?COLORS[piece.color]:'#a8b7cc');
    layer.append(label);
    labels.set(piece.id,label);
   }
   label.classList.toggle('matched',(result.received.get(piece.id)??0)===piece.color);
   items.push({...project(piece.x,piece.y,.91),label});
  }
  // Read sizes together, after any changes of font, zoom and check marks.
  for(const item of items){
   item.width=item.label.offsetWidth+6;
   item.height=item.label.offsetHeight+5;
  }
  separateLabels(items);
  for(const {x,y,label} of items){
   label.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-50%)';
  }
 }
 function newBoard(){
  reset();
  layer.replaceChildren();
  labels.clear();
 }
 return {update,newBoard,release};
}
