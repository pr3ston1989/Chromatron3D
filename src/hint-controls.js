// The cursor, optical inspector and verified guide all refer to the same grid.
export const cellAddress=({x,y})=>x+', '+y;
export const slotKey=part=>part.type==='filter'?'filter:'+part.color:part.type;

export function turnSteps(from,to){
 const clockwise=(to-from+8)%8;
 return clockwise<=4?clockwise:clockwise-8;
}

export function turnLabel(steps,lang){
 const direction=lang==='en'?(steps>0?'right':'left'):(steps>0?'w prawo':'w lewo');
 return Math.abs(steps)+' × '+direction;
}

// A tray slot represents interchangeable instruments, but a board action
// always refers to one particular piece, even if several look identical.
export function guideCue(hint,selected,relocating){
 if(!hint?.action)return {};
 const {kind,pieceId}=hint.action;
 const place=kind==='place';
 const slot=place?slotKey(hint.preview):null;
 if(!selected||(place?(!selected.inTray||slotKey(selected)!==slot):selected.inTray||selected.id!==pieceId))
  return {pick:pieceId,slot};
 if(kind==='remove')return {control:'return-tray'};
 if(kind==='move')return relocating?{}:{control:'relocate'};
 const steps=turnSteps(selected.rot,hint.preview.rot);
 return steps?{control:steps>0?'turn-right':'turn-left',trayTurns:place?steps:0}:{};
}

// Preserve the angle of a matching tray copy. A mounted mirror or a
// board move, on the other hand, is tied to one exact ID.
export function guideTarget(hint,pieces,selected){
 if(!hint?.verified||!hint.action||!hint.focus)return null;
 const {pieceId,kind}=hint.action;
 const {x,y}=hint.focus;
 if(![x,y].every(n=>Number.isInteger(n)&&n>=0&&n<15))return null;
 let part=pieces.find(p=>p.id===pieceId);
 if(!part||Boolean(part.inTray)!==(kind==='place'))return null;
 if(kind==='place'||kind==='move'){
  if(part.coupling||pieces.some(p=>!p.inTray&&p.x===x&&p.y===y))return null;
  if(kind==='place'&&selected?.inTray&&pieces.includes(selected)&&slotKey(selected)===slotKey(part))part=selected;
 }else if(!['turn','remove'].includes(kind)||part.x!==x||part.y!==y)return null;
 return {part,x,y};
}

export function createHintControls($,onPick,onAim){
 const aim=$('hint-aim'),why=$('hint-why'),reason=$('hint-reason'),outcome=$('hint-outcome');
 function expand(open){
  why.setAttribute('aria-expanded',String(open));
  reason.hidden=!open;
  reason.tabIndex=open?0:-1;
  if(open)reason.scrollTop=0;
 }
 why.onclick=()=>expand(reason.hidden);
 const locate=()=>!aim.hidden&&current&&onAim(current);
 aim.onclick=locate;
 const pick=document.createElement('button');
 pick.id='hint-pick';
 pick.type='button';
 pick.hidden=true;
 aim.before(pick);
 const turns=document.createElement('span');
 turns.id='hint-turns';
 turns.setAttribute('role','status');
 $('hint-guide-title').after(turns);
 let current=null,marked=null;
 pick.onclick=()=>{
  if(!current)return;
  onPick(current.action,current.focus);
  if(pick.hidden)(marked||$('hint-dismiss-guide')).focus({preventScroll:true});
 };

 function sync(selected,relocating,lang,reveal=false){
  const cue=guideCue(current,selected,relocating);
  const slots=$('equipment-slots');
  const next=cue.control?$(cue.control):cue.slot?slots?.querySelector('[data-slot="'+cue.slot+'"]'):null;
  if(marked!==next){
   marked?.classList.remove('hint-cue');
   marked?.removeAttribute('aria-describedby');
   marked=next;
   marked?.classList.add('hint-cue');
   marked?.setAttribute('aria-describedby','hint-guide-copy');
  }
  if(reveal&&marked&&cue.slot){
   const item=marked.getBoundingClientRect(),tray=slots.getBoundingClientRect();
   if(item.left<tray.left||item.right>tray.right)
    slots.scrollLeft+=item.left-tray.left+(item.width-tray.width)/2;
  }
  pick.hidden=cue.pick==null;
  if(!pick.hidden){
   pick.textContent=lang==='en'?'Select':'Wybierz';
   pick.setAttribute('aria-describedby','hint-guide-copy');
  }
  const label=cue.trayTurns?turnLabel(cue.trayTurns,lang):'';
  if(turns.textContent!==label)turns.textContent=label;
 }
 return {sync,aim:locate,show(hint,selected,relocating,lang,reveal,compact,label){
  const changed=hint?.action?.pieceId!==current?.action?.pieceId||hint?.action?.kind!==current?.action?.kind||
   hint?.focus?.x!==current?.focus?.x||hint?.focus?.y!==current?.focus?.y;
  current=hint?.action?hint:null;
  aim.hidden=!compact||!current;
  why.hidden=!compact||!hint?.reason;
  if(changed||why.hidden||reveal)expand(false);
  if(compact){
   const en=lang==='en';
   aim.firstElementChild.textContent=en?'Locate':'Namierz';
   aim.title=en?'Select the optic and point to its tile without playing the move (J)':
    'Wybierz przyrząd i wskaż pole bez wykonywania ruchu (J)';
   why.textContent=en?'Why?':'Dlaczego?';
  }
  const explanation=compact&&hint?.reason||'';
  if(reason.textContent!==explanation){
   reason.textContent=explanation;
   reason.scrollTop=0;
  }
  const forecast=compact&&label||'';
  if(outcome.textContent!==forecast)outcome.textContent=forecast;
  outcome.classList.toggle('has-loss',!!hint?.forecast?.lost);
  sync(selected,relocating,lang,reveal||changed);
 }};
}
