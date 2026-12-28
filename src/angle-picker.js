// Choose one of the eight detents as a single turn. Keep the existing
// angle readout and its translated accessible label on small displays.
export function createAnglePicker(readout,{desktop,current,preview,clear,commit}){
 const trigger=document.createElement('button');
 trigger.type='button';
 trigger.id='choose-angle';
 trigger.setAttribute('aria-controls','angle-options');
 trigger.setAttribute('aria-expanded','false');
 const options=document.createElement('div');
 options.id='angle-options';
 options.setAttribute('role','group');
 options.hidden=true;
 const buttons=[];
 let hovered=-1;
 const inside=node=>trigger.contains(node)||options.contains(node);
 function close(restore=false){
  if(options.hidden)return;
  clear();
  hovered=-1;
  options.hidden=true;
  trigger.setAttribute('aria-expanded','false');
  if(restore)trigger.focus({preventScroll:true});
 }
 function sync(){
  close();
  if(desktop.matches){
   readout.before(trigger,options);
   trigger.append(readout);
  }else if(trigger.contains(readout)){
   trigger.replaceWith(readout);
   options.remove();
  }
 }
 function delta(i){
  const steps=(i-current().rot+8)%8;
  return steps>4?steps-8:steps;
 }
 function show(i){
  clear();
  // Zero is reserved for the return-to-tray preview in the workbench.
  if(!options.hidden&&current()&&delta(i))preview(delta(i));
 }
 for(let i=0;i<8;i++){
  const button=document.createElement('button');
  button.type='button';
  button.textContent=i*45+'°';
  // Opening under a stationary mouse fires pointerenter in Chrome. Only
  // actual movement should override a preview selected with the keyboard.
  button.addEventListener('pointermove',e=>{
   if(e.pointerType!=='mouse'||hovered===i)return;
   hovered=i;
   show(i);
  });
  button.addEventListener('pointerleave',()=>{
   if(hovered!==i)return;
   hovered=-1;
   clear();
  });
  button.addEventListener('focus',()=>show(i));
  button.addEventListener('blur',clear);
  button.addEventListener('click',()=>{
   if(!current())return close();
   const steps=delta(i);
   close(true);
   if(steps)commit(steps);
  });
  buttons.push(button);
  options.append(button);
 }
 trigger.addEventListener('click',event=>{
  if(!options.hidden||!current())return close();
  options.setAttribute('aria-label',readout.getAttribute('aria-label'));
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===current().rot)));
  trigger.setAttribute('aria-expanded','true');
  options.hidden=false;
  if(!event.detail)buttons[current().rot].focus({preventScroll:true});
 });
 document.addEventListener('keydown',event=>{
  if(options.hidden)return;
  hovered=-1;
  if(event.key==='Escape'){
   event.preventDefault();
   event.stopPropagation();
   close(true);
   return;
  }
  if(!inside(event.target))return;
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}[event.key];
  if(!step)return;
  event.preventDefault();
  event.stopPropagation();
  const index=buttons.indexOf(event.target);
  buttons[((index<0?current().rot:index)+step+8)%8].focus({preventScroll:true});
 },true);
 for(const type of ['pointerdown','focusin'])document.addEventListener(type,event=>{
  if(!options.hidden&&!inside(event.target))close();
 },true);
 window.addEventListener('blur',()=>close());
 desktop.addEventListener('change',sync);
 sync();
 return {close};
}
