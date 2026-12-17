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

export function createHintControls($,onPick){
 const pick=document.createElement('button');
 pick.id='hint-pick';
 pick.type='button';
 pick.hidden=true;
 $('hint-dismiss-guide').before(pick);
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
 return {sync,show(hint,selected,relocating,lang,reveal){
  const changed=hint?.action?.pieceId!==current?.action?.pieceId||hint?.action?.kind!==current?.action?.kind;
  current=hint?.action?hint:null;
  sync(selected,relocating,lang,reveal||changed);
 }};
}
