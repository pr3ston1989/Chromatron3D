// A tap still commits immediately. A deliberate hold borrows the button
// for a preview, including on browsers that send a click after pointerup.
export function bindPreviewControl(button,preview,clear,commit){
 let timer,holding=false,suppressClick=false;
 function finish(){
  clearTimeout(timer);
  if(holding)suppressClick=true;
  holding=false;
  clear();
 }
 button.addEventListener('pointerenter',e=>{
  if(e.pointerType==='mouse'&&!e.buttons)preview();
 });
 button.addEventListener('pointerdown',e=>{
  if(!e.isPrimary)return;
  suppressClick=false;
  if(e.pointerType==='mouse')return;
  clearTimeout(timer);
  timer=setTimeout(()=>{
   holding=preview()===true;
  },320);
 });
 button.addEventListener('contextmenu',e=>{
  if(e.pointerType==='touch'||holding)e.preventDefault();
 });
 button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))preview()});
 for(const event of ['pointerleave','pointerup','pointercancel','blur'])button.addEventListener(event,finish);
 window.addEventListener('blur',finish);
 button.addEventListener('click',e=>{
  // Keyboard activation (including assistive technology) has detail zero.
  if(!suppressClick||e.detail===0)commit();
  suppressClick=false;
 });
}
