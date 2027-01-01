import {labTypes,experiment,preset} from './optical-lab.js';
import {createLabPortrait} from './lab-portrait.js';
import {lessons,completed} from './lab-lessons.js';
import {drawLightChart} from './light-chart.js';
import {opticDescription} from './optic-help.js';
import {colorName,channels} from './analysis.js';
import {colors} from './variant-map.js';
import {t} from './i18n.js';
import './lab-panel.css';

export function createLabPanel({$,THREE,renderer,models,pieceColor,close,sound}){
 const canvas=$('lab-model'),chart=$('lab-chart'),type=$('lab-instrument');
 const portrait=createLabPortrait(THREE,renderer,models,canvas);
 let language,game,deck,state,record,drag,pending=0;
 let lesson=-1;
 function practice(index){
  lesson=index;
  $('lab-exercise').hidden=index<0;
  $('lab-start').setAttribute('aria-pressed',String(index>=0));
  $('lab-start').textContent=index<0?text('Ćwiczenia','Exercises'):text('Swobodny test','Free play');
  $('lab-body').classList.toggle('practice',index>=0);
  if(index>=0)change(lessons[index][0]);
 }
 function grade(){
  if(lesson<0)return;
  const task=lessons[lesson],done=completed(task,state,record);
  $('lab-task').textContent=(lesson+1)+' / '+lessons.length+'   ·   '+text(task[1],task[2]);
  $('lab-coach').textContent=done?text('✓ Cel osiągnięty','✓ Goal reached'):text(task[3],task[4]);
  $('lab-exercise').classList.toggle('done',done);
  $('lab-next').textContent=lesson===lessons.length-1?text('Zakończ','Finish'):text('Dalej →','Next →');
  $('lab-next').disabled=!done;
 }
 $('lab-start').onclick=()=>practice(lesson<0?0:-1);
 $('lab-next').onclick=()=>practice(lesson===lessons.length-1?-1:lesson+1);
 const name=id=>t(language,id==='linkedMirror'?id:'type'+id[0].toUpperCase()+id.slice(1));
 const text=(pl,en)=>language==='pl'?pl:en;
 function showModel(){
  const p=record.saved[0];
  portrait.update(record.model,pieceColor(p),deck,p.rot,record.result.won);
 }
 function marker(){
  const p=record.saved[0],ctx=chart.getContext('2d');
  ctx.save();
  if(p.type==='target'){
   ctx.beginPath();ctx.arc(7,7,.38,0,Math.PI*2);
   ctx.fillStyle=colors[p.color];ctx.fill();
   ctx.lineWidth=.09;ctx.strokeStyle=record.result.won?'white':'#294960';ctx.stroke();
  }
  ctx.strokeStyle='#ffcb6e';ctx.lineWidth=.055;
  for(const item of state.type==='linkedMirror'?record.saved.slice(0,2):[p]){
   ctx.beginPath();ctx.roundRect(item.x-.57,item.y-.57,1.14,1.14,.2);ctx.stroke();
  }
  ctx.restore();
 }
 function draw(){
  record=experiment(state,game);
  const {outputs,result,model,adjustable}=record;
  drawLightChart(chart,record,7);
  marker();
  const linked=state.type==='linkedMirror';
  $('lab-description').textContent=linked?text(
   'Lustra obracają się w przeciwnych kierunkach. Śledź jednocześnie oba odbicia.',
   'Mirrors turn in opposite directions. Watch both reflections at once.'):opticDescription(model,language);
  $('lab-angle').textContent=state.rot*45+'°'+(linked?'  /  '+record.saved[1].rot*45+'°':'');
  $('lab-secondary').hidden=!adjustable;
  const labels={
   filter:text('Barwa filtra','Filter colour'),target:text('Wymagany kolor','Required colour'),
   spectralSwitch:text('Klucz','Key')
  };
  $('lab-second-label').textContent=labels[model]??text('Drugi laser','Second laser');
  for(const k of ['color','second'])for(const b of $('lab-'+k).children)
   b.setAttribute('aria-pressed',String(Number(b.value)===state[k]));
  const output=$('lab-output');
  output.replaceChildren();
  if(model==='target'){
   output.textContent=result.won?text('Rezonator aktywny','Receiver lit'):text('Inna barwa','Colour mismatch');
  }else if(!outputs.length)output.textContent=text('Brak wiązki na wyjściu','No outgoing light');
  else for(const {color,dir} of outputs){
   const b=document.createElement('b');
   b.style.color=colors[color];
   b.textContent='↑↗→↘↓↙←↖'[dir]+' '+channels(color).join('');
   output.append(b);
  }
  chart.setAttribute('aria-label',name(state.type)+' · '+output.innerText);
  grade();showModel();
 }
 function change(next){
  state=preset(next);type.value=next;
  portrait.reset();draw();
 }
 function rotate(by){
  state.rot=(state.rot+by+8)%8;draw();sound('rotate',record.model);
 }
 function open(lang,first,region,sourceGame){
  language=lang;deck=region;game=sourceGame;
  practice(-1);
  type.replaceChildren(...labTypes.map(id=>new Option(name(id),id)));
  for(const k of ['color','second']){
   $('lab-'+k).replaceChildren(...[1,2,4,3,5,6,7].map(c=>{
    const b=document.createElement('button');
    b.type='button';b.value=c;b.style.setProperty('--beam',colors[c]);
    b.textContent=channels(c).join('');b.title=colorName(c,language);
    b.setAttribute('aria-label',b.title+' · '+b.textContent);
    b.onclick=()=>{state[k]=c;draw()};
    return b;
   }));
  }
  change(labTypes.includes(first)?first:'spectralSwitch');
 }
 type.onchange=()=>{practice(-1);change(type.value)};
 $('lab-reset').onclick=()=>change(type.value);
 $('lab-left').onclick=()=>rotate(-1);
 $('lab-right').onclick=()=>rotate(1);
 $('lab-close').onclick=close;
 $('lab-overlay').onclick=e=>{if(e.target===$('lab-overlay'))close()};
 canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,id:e.pointerId};
 };
 canvas.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId||pending)return;
  pending=requestAnimationFrame(()=>{
   pending=0;
   if(!drag||drag.id!==e.pointerId)return;
   portrait.orbit((drag.x-e.clientX)*.013,(e.clientY-drag.y)*.012);
   drag.x=e.clientX;drag.y=e.clientY;
  });
 };
 canvas.onlostpointercapture=()=>{drag=null};
 canvas.onkeydown=e=>{
  const dx={ArrowLeft:-1,ArrowRight:1}[e.code]??0,dy={ArrowUp:1,ArrowDown:-1}[e.code]??0;
  if(dx||dy){e.preventDefault();portrait.orbit(dx*.22,dy*.12)}
 };
 function key(e){
  if(e.ctrlKey||e.altKey||e.metaKey||!['KeyQ','KeyE'].includes(e.code))return false;
  e.preventDefault();
  if(!e.repeat)rotate(e.code==='KeyQ'?-1:1);
  return true;
 }
 function release(){
  cancelAnimationFrame(pending);pending=0;
  drag=state=record=null;
  portrait.release();
 }
 return {open,key,release,ready(id){if(record?.model===id)showModel()}};
}
