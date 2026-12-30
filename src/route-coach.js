import {colorName,receiverInputs,lightField,beamDirection,switchSignals} from './analysis.js';
import {linkedLegs} from './incident-light.js';
import {trace,DX,DY} from './optics.js';
import {verifyPuzzleSolution} from './puzzle-solver.js';
import {routeLesson} from './classic-lessons.js';
import {t} from './i18n.js';
import {cellAddress} from './hint-controls.js';
import {receiverChanges,moveForecast} from './move-preview.js';

const sameCell=(a,b)=>a.x===b.x&&a.y===b.y;
const directions={
 pl:['w górę','w prawo i w górę','w prawo','w prawo i w dół','w dół','w lewo i w dół','w lewo','w lewo i w górę'],
 en:['up','up-right','right','down-right','down','down-left','left','up-left']
};
const heading=(r,lang)=>directions[lang][DX.findIndex((dx,i)=>dx===r.nx-r.x&&DY[i]===r.ny-r.y)];
const sectors={
 pl:['u góry po lewej','przy górnym brzegu','u góry po prawej','po lewej','w środku','po prawej','na dole po lewej','przy dolnym brzegu','na dole po prawej'],
 en:['at the top left','near the top','at the top right','on the left','in the centre','on the right','at the bottom left','near the bottom','at the bottom right']
};
const region=(p,lang)=>sectors[lang][Math.floor(p.x/5)+3*Math.floor(p.y/5)];

// Only adopt a substitution when the complete resulting plan still wins.
// Match by function, not by inventory id. Bound off-route checks even for
// large imported boards. This runs on a hint request or move, never per frame.
export function preserveWork(level,pieces,moves,result,samePart){
 const live=pieces.filter(p=>!p.inTray);
 const matched=moves.map(m=>live.find(p=>sameCell(m,p)&&samePart(p,pieces[m.index])));
 // A pair of bends may work only together. Reserve same-cell matches,
 // then offer the rest of the live setup as one joint substitution.
 // Use the reference inventory slots so interchangeable copies are safe.
 const joint=matched.slice();
 for(const p of live){
  if(joint.includes(p))continue;
  const slot=moves.findIndex((m,i)=>!joint[i]&&samePart(p,pieces[m.index])&&p.rot===m.rot);
  if(slot!==-1)joint[slot]=p;
 }
 if(joint.filter((p,i)=>p&&(!sameCell(p,moves[i])||p.rot!==moves[i].rot)).length>=2){
  const next=moves.map((m,i)=>{
   const p=joint[i];
   return p?{index:m.index,x:p.x,y:p.y,rot:p.rot}:m;
  });
  const check=verifyPuzzleSolution(level,next);
  if(check.valid)return {moves:next,result:check.result,remaining:joint.filter(p=>!p).length};
 }
 let attempts=0;
 function accept(i,p){
  const next=moves.slice();
  next[i]={index:moves[i].index,x:p.x,y:p.y,rot:p.rot};
  const check=verifyPuzzleSolution(level,next);
  if(!check.valid)return false;
  moves=next;result=check.result;matched[i]=p;
  return true;
 }
 for(const [i,p] of matched.entries()){
  if(p&&moves[i].rot!==p.rot&&attempts++<24)accept(i,p);
 }
 // Also retain useful relocated optics such as a filter anywhere along
 // the same uninterrupted run. Unmatched copies are never used twice.
 for(const p of live){
  if(attempts>=24)break;
  if(matched.includes(p)||moves.some(m=>sameCell(m,p)))continue;
  for(let i=0;i<moves.length&&attempts<24;i++){
   if(matched[i]||!samePart(p,pieces[moves[i].index]))continue;
   attempts++;
   if(accept(i,p))break;
  }
 }
 const remaining=moves.filter((m,i)=>matched[i]?.rot!==m.rot).length;
 return {moves,result,remaining};
}

const tactics={
 mirror:['Skieruj jasną stronę ku padającej wiązce.','Face the reflective side into the incoming light.'],
 bender:['Połącz skos z pionem lub poziomem.','Link a diagonal with a row or column.'],
 splitter:['Sprawdź osobno bieg prosty i odbicie.','Check transmission and reflection separately.'],
 filter:['Ustaw filtr w poprzek wiązki zawierającej jego barwę.','Face the filter across a beam containing its colour.'],
 multiFilter:['Porównaj kąt każdego wejścia z barwą przepuszczaną na tej osi.','Match each input angle to the channel passed on that axis.'],
 prism:['Przy obrocie porównaj wyjścia poszczególnych składowych.','Compare where each component exits as you turn the prism.'],
 tangler:['Celuj prostopadle do linii łączącej obie odnogi.','Aim perpendicular to the line joining the two branches.'],
 doppler:['Odwrócenie przyrządu odwraca kolejność przemian barwy.','Reversing the device reverses the colour cycle.'],
 dualReflector:['Możesz użyć obu stron tego lustra.','Both faces of this mirror reflect.'],
 quadBender:['Porównaj skosy z prostymi po drugiej stronie zakrętu.','Match diagonals to straight paths on the other side.'],
 complementor:['Wyjście zawiera składowe brakujące do bieli na danym wejściu.','Each output supplies the colours missing from white on its input.'],
 mobileTeleporter:['Sprawdź najbliższy portal na przedłużeniu wiązki. Po skoku kierunek się nie zmieni.','Check the next portal on the same line. The jump preserves direction.'],
 spectralSwitch:['Podaj klucz na złoty port. Tylko wspólne składowe skręcą w lewo.','Feed the key into the gold port. Only shared components turn left.'],
 logicGate:['Sprawdź, co jest wspólne dla obu ukośnych wejść.','Check what the two angled inputs share.'],
 primaryLogicGate:['Oba wejścia muszą mieć dokładnie jedną wspólną składową.','The two inputs must share exactly one primary colour.']
};

// Walk back along a real ray only. Stop at a change of colour, a bend,
// or an optic, even if a different ray crosses the same tile.
function incidentRun(pieces,actual,ray){
 if(!ray)return null;
 const dx=ray.nx-ray.x,dy=ray.ny-ray.y;
 let {x,y}=ray;
 for(let i=0;i<14;i++){
  if(pieces.some(p=>!p.inTray&&p.x===x&&p.y===y))break;
  if(!actual.segments.some(r=>r.x===x-dx&&r.y===y-dy&&r.nx===x&&r.ny===y&&r.color===ray.color))break;
  x-=dx;y-=dy;
 }
 // Do not leak the next tile by ending the first highlight there.
 let {nx,ny}=ray;
 for(let i=0;i<14;i++){
  if(pieces.some(p=>!p.inTray&&p.x===nx&&p.y===ny))break;
  if(!actual.segments.some(r=>r.x===nx&&r.y===ny&&r.nx===nx+dx&&r.ny===ny+dy&&r.color===ray.color))break;
  nx+=dx;ny+=dy;
 }
 return {x,y,nx,ny,color:ray.color};
}

function switchClue(action,solved,projected,lang){
 const {part,rot,kind}=action;
 if(kind==='remove'||part.type!=='spectralSwitch'||solved.truncated)return;
 const signals=switchSignals(action,solved);
 const now=projected&&switchSignals(action,projected);
 const en=lang==='en',name=c=>colorName(c,lang).toLowerCase();
 const [main,key,straight,turn]=[signals.main,signals.key,signals.straight,signals.turn].map(name);
 const straightDir=directions[lang][rot],sideDir=directions[lang][signals.side];
 if(!signals.turn||!signals.straight){
  const diverted=!!signals.turn;
  const dir=diverted?sideDir:straightDir;
  const why=diverted
   ?(en?'Every component is in the key. Leave the straight exit dark.':'Klucz obejmuje wszystkie składowe. Proste wyjście ma zostać ciemne.')
   :(en?'No components overlap. The side exit must stay dark.':'Nie ma wspólnych składowych. Boczne wyjście ma zostać ciemne.');
  if(!signals.main)return;
  return {observe:why,experiment:en?'Route the whole '+main+' beam '+dir+'.':'Skieruj całą wiązkę „'+main+'” '+dir+'.',reason:why};
 }
 let reason=en
  ?'With a '+key+' key, '+turn+' goes '+sideDir+' and '+straight+' continues '+straightDir+'.'
  :'Przy kluczu „'+key+'” kolor „'+turn+'” biegnie '+sideDir+', a „'+straight+'” '+straightDir+'.';
 // The verified split describes the finished circuit. Never promise
 // that it already appears when only one lens receives the right light.
 let check;
 if(now&&(now.turn!==signals.turn||now.straight!==signals.straight)){
  if(now.main===signals.main){
   check=en?'Keep this angle. Next bring '+key+' '+sideDir+' into the gold port.'
    :'Zachowaj ten kąt. Do złotego portu doprowadź jeszcze światło o barwie „'+key+'” biegnące '+sideDir+'.';
  }else if(now.key===signals.key){
   check=en?'The control is ready. Feed '+main+' through the large lens next.'
    :'Klucz jest gotowy. Do dużej soczewki doprowadź jeszcze światło o barwie „'+main+'”.';
  }else{
   check=en?'Both inputs still need work. Aim '+main+' through the large lens and '+key+' through the gold one.'
    :'Oba wejścia wymagają jeszcze ustawienia. Duża soczewka ma dostać kolor „'+main+'”, a złota „'+key+'”.';
  }
  reason=check;
 }
 return en?{
  observe:'The straight path needs '+straight+' and the side path needs '+turn+'. Which colour do you need before they split?',
  experiment:'Point the large inlet into the '+main+' beam. Bring '+key+' into the gold lens from the right of that beam.',
  reason,check
 }:{
  observe:'Na wprost ma wyjść kolor „'+straight+'”, a z boku „'+turn+'”. Jaki kolor trzeba doprowadzić przed podziałem?',
  experiment:'Duża soczewka ma przyjąć kolor „'+main+'”. Patrząc wzdłuż tej wiązki, podaj z prawej klucz „'+key+'”.',
  reason,check
 };
}

// Explain the effect of this move on a switch the player has already
// placed. Only give credit for a split present in the next trace as
// well as the verified finish. Other rays crossing the tile do not count.
function completedSplit(pieces,moves,actual,projected,solved,lang){
 if(actual.truncated||solved.truncated)return;
 for(const p of pieces){
  if(p.inTray||p.type!=='spectralSwitch'||
    !moves.some(m=>sameCell(m,p)&&m.rot===p.rot&&pieces[m.index].type===p.type))continue;
  const next=switchSignals(p,projected);
  if(!next.turn||!next.straight)continue;
  const goal=switchSignals(p,solved);
  if(next.main!==goal.main||next.key!==goal.key)continue;
  const old=switchSignals(p,actual);
  const control=old.main===goal.main&&old.turn!==goal.turn;
  const payload=old.key===goal.key&&old.main!==goal.main;
  if(!control&&!payload)continue;
  const hue=c=>colorName(c,lang).toLowerCase(),name=hue(control?goal.key:goal.main);
  const [a,b]=[hue(next.turn),hue(next.straight)];
  const toward=directions[lang][control?goal.side:p.rot],where=region(p,lang);
  const socket=lang==='en'?(control?'gold port':'main lens'):(control?'złoty port':'dużą soczewkę');
  return lang==='en'?{
   observe:'Keep the switch '+where+'. Its '+(control?'main beam':'control beam')+' is ready. Which colour should enter the '+socket+'?',
   check:'Send '+name+' '+toward+' into the '+socket+'.',
   reason:'The switch at ('+cellAddress(p)+') will send '+a+' '+directions.en[next.side]+' and '+b+' '+directions.en[p.rot]+'.'
  }:{
   observe:'Zostaw zwrotnicę '+where+'. '+(control?'Główna wiązka jest gotowa.':'Klucz jest gotowy.')+' Jaki kolor trzeba teraz podać na '+socket+'?',
   check:'Skieruj światło o barwie „'+name+'” '+toward+' na '+socket+'.',
   reason:'Zwrotnica na polu ('+cellAddress(p)+') wyśle kolor „'+a+'” '+directions.pl[next.side]+', a „'+b+'” '+directions.pl[p.rot]+'.'
  };
 }
}

// Explain the two signals that actually open a gate in the verified
// layout. A third ray hitting its casing has no bearing on the output.
function gateClue(action,solved,projected,lang){
 const {part,x,y,rot,kind}=action;
 if(kind==='remove'||!['logicGate','primaryLogicGate'].includes(part.type))return;
 const port=d=>solved.segments.filter(s=>s.nx===x&&s.ny===y&&s.x===x-DX[d]&&s.y===y-DY[d])
  .reduce((mask,s)=>mask|s.color,0);
 const a=port((rot+7)%8),b=port((rot+1)%8),shared=a&b;
 const output=r=>r.segments.filter(s=>s.x===x&&s.y===y&&s.nx===x+DX[rot]&&s.ny===y+DY[rot])
  .reduce((mask,s)=>mask|s.color,0);
 if(!shared||output(solved)!==shared)return;
 const [left,right,result]=[a,b,shared].map(c=>colorName(c,lang).toLowerCase());
 const now=projected&&output(projected)===shared;
 const direction=d=>directions[lang][d];
 if(lang==='en')return {
  observe:'Look for two diagonal inputs. Which colour channels do '+left+' and '+right+' share?',
  experiment:'Point the outlet '+direction(rot)+'. The inputs must arrive diagonally, one from each side.',
  reason:(now?'The gate passes ':'Once both inputs are in place, the gate will pass ')+result+
   ', the part shared by '+left+' and '+right+'.'
 };
 return {
  observe:'Odszukaj dwa skośne tory. Które składowe są wspólne dla barw „'+left+'” i „'+right+'”?',
  experiment:'Skieruj wyjście '+direction(rot)+'. Obie wiązki powinny wchodzić po skosie, po jednej z każdej strony.',
  reason:(now?'Bramka przepuszcza':'Po połączeniu obu wejść bramka przepuści')+' wspólne światło obu wiązek ('+
   left+' i '+right+'). Na wyjściu '+direction(rot)+' zobaczysz kolor „'+result+'”.'
 };
}

// Name a two-turn detour only if the second instrument has a unique
// input and its actual exit reaches a deficient receiver uninterrupted.
// A crossing, a portal gap or a second beam at either bend isn't evidence.
const bendTypes=new Set(['mirror','bender','dualReflector','quadBender']);
function foldedPath(link,ray,solved,pieces,moves,actual){
 const at=link.to;
 const inbound=solved.segments.filter(s=>s.nx===at.x&&s.ny===at.y);
 const outbound=solved.segments.filter(s=>sameCell(s,at));
 if(inbound.length!==1||outbound.length!==1)return null;
 const last=outbound[0],middle=link.out;
 const dx=last.nx-last.x,dy=last.ny-last.y;
 if(ray.color!==middle.color||last.color!==ray.color||
    inbound[0].nx-inbound[0].x!==middle.nx-middle.x||
    inbound[0].ny-inbound[0].y!==middle.ny-middle.y)return null;
 const spin=(a,b)=>(a.nx-a.x)*(b.ny-b.y)-(a.ny-a.y)*(b.nx-b.x);
 if(!spin(ray,middle)||!spin(middle,last))return null;
 for(let s=last;s;){
  const x=s.nx,y=s.ny;
  const p=pieces.find(p=>!p.inTray&&p.x===x&&p.y===y);
  if(p?.type==='target'){
   if(!((p.color&~(actual.received.get(p.id)??0))&last.color))return null;
   const dot=dx*(ray.nx-ray.x)+dy*(ray.ny-ray.y);
   const shape=spin(ray,last)?'':dot>0?'Z':'U';
   return {last,shape,goal:p};
  }
  if((p&&p.type!=='occupiedSquare')||moves.some(m=>m.x===x&&m.y===y))return null;
  s=solved.segments.find(r=>r.x===x&&r.y===y&&r.nx===x+dx&&r.ny===y+dy&&r.color===last.color);
 }
 return null;
}

// Restrict colour advice to a single live arrival in the *next* position.
// Along one uninterrupted leg, a band can change between empty cells when
// the entangled twin crosses a Doppler. A crossing at a different heading
// does not contribute to this leg. Reject mixed and multi-shift cases.
function dopplerLesson(board,result,part,ray,goal,lang){
 if(![1,2,4].includes(goal.color))return;
 const [leg,other]=receiverInputs(board,result,goal);
 if(!leg||other||leg.color!==goal.color)return;
 const paired=leg.changes?.length===2&&result.entangledPairs&&leg.source.id===part.id&&bendTypes.has(part.type)&&
  (goal.x-leg.source.x)*(ray.ny-ray.y)!==(goal.y-leg.source.y)*(ray.nx-ray.x);
 let from,peer;
 if(paired){
  // Identify the partner on the projected board, not the nearest
  // Doppler in the current layout. Avoid guessing on overlapping pairs.
  const links=new Map();
  trace(board,links);
  const read=lightField(board,result.segments);
  const input=read(goal,beamDirection(goal.x-leg.source.x,goal.y-leg.source.y));
  const sources=linkedLegs(read,links,input);
  if(sources.length!==1)return;
  peer=sources[0].target;
  from=leg.changes[0];
 }else if(leg.source.type==='doppler'&&!leg.changes){
  const [input,second]=receiverInputs(board,result,leg.source);
  if(!input||second||input.changes||(input.source.id!==part.id&&leg.source.id!==part.id))return;
  from=input.color;
 }else return;
 if(![1,2,4].includes(from)||from!==ray.color||from===goal.color)return;
 const before=colorName(from,lang).toLowerCase(),after=colorName(goal.color,lang).toLowerCase();
 const area=region(goal,lang);
 if(lang==='en')return paired?{
  observe:'Look at the '+after+' crystal '+area+'. Follow both arms of the linked pair. Which arm can reach the Doppler?',
  check:'The beam starts out '+before+'. Its twin crosses the Doppler '+region(peer,lang)+' and this beam turns '+after+' before the crystal.',
  reason:'The beam is '+before+' after the bend. The Doppler at ('+cellAddress(peer)+') on the other arm makes it '+after+' at the crystal.'
 }:{
  observe:'Work back from the '+after+' crystal '+area+' to the Doppler. Which side needs the '+before+' beam?',
  check:'Look for '+before+' light entering the Doppler and '+after+' light leaving it.',
  reason:'The Doppler shifts '+before+' to '+after+' on the way to the crystal '+area+'.'
 };
 return paired?{
  observe:'Spójrz na cel „'+colorName(goal.color,lang)+'” '+area+'. Prześledź obie powiązane wiązki. Która z nich może trafić na Doppler?',
  check:'Za zakrętem zobaczysz kolor '+before+'. Druga wiązka trafi na Doppler '+region(peer,lang)+'. Wtedy pierwsza zmieni kolor na '+after+'.',
  reason:'Za zakrętem kolor jest jeszcze '+before+'. Doppler na drugim torze, na polu ('+cellAddress(peer)+'), zmienia go na '+after+'.'
 }:{
  observe:'Prześledź tor od celu „'+colorName(goal.color,lang)+'” '+area+' do Dopplera. Z której strony powinien do niego trafić kolor '+before+'?',
  check:'Na wejściu Dopplera powinien być kolor '+before+', a na wyjściu '+after+'.',
  reason:'Przed Dopplerem widać kolor '+before+', a za nim '+after+'. Sprawdź kryształ '+area+'.'
 };
}

export function lessonForMove({pieces,actual,solved,action,ray,lang,exit,entry,remaining,moves,showPath}){
 const en=lang==='en',say=(pl,eng)=>en?eng:pl;
 const {x,y,part,kind,rot}=action;
 const remove=kind==='remove';
 const board=pieces.map(p=>p===part?{...p,x,y,rot:rot??p.rot,inTray:remove}:p);
 const projected=trace(board);
 const safe=!projected.truncated&&!projected.unsupported.length;
 const here=r=>r.x===x&&r.y===y;
 const incoming=r=>r.nx===x&&r.ny===y;
 const exits=solved.segments.filter(here);
 const liveExits=safe?projected.segments.filter(here):[];
 const outputs=exits.filter(r=>liveExits.some(l=>l.nx===r.nx&&l.ny===r.ny&&l.color===r.color));
 const missing=solved.segments.find(r=>incoming(r)&&!actual.segments.some(l=>incoming(l)&&l.x===r.x&&l.y===r.y&&l.color===r.color));
 const targets=pieces.filter(p=>p.type==='target'&&!p.inTray);
 const received=(result,p)=>result.received.get(p.id)??0;
 const forecast=(showPath?moveForecast:receiverChanges)(pieces,actual,projected);
 const gained=forecast?.changes.find(change=>change.gain);
 const lost=forecast?.changes.find(change=>!change.gain);
 // A future destination is safe to point out only along a continuous
 // straight run in the winning trace. Never attribute a crossing to it.
 let downstream=null,link=null;
 for(const out of exits){
  const dx=out.nx-x,dy=out.ny-y;
  let a=out.nx,b=out.ny;
  while(a>=0&&b>=0&&a<15&&b<15){
   const t=targets.find(p=>p.x===a&&p.y===b&&received(actual,p)!==p.color);
   if(t){downstream=t;break}
   // Crossings aren't junctions. Stop at the next actual device on the
   // winning route instead of following an unrelated ray on its far side.
   const next=moves.find(m=>m.x===a&&m.y===b);
   if(next){
    link??={part:pieces[next.index],to:next,out};
    break;
   }
   const fixed=pieces.find(p=>!p.inTray&&p.x===a&&p.y===b&&!['occupiedSquare','target'].includes(p.type));
   if(fixed){
    if(!['laser','wall'].includes(fixed.type))link??={part:fixed,out};
    break;
   }
   if(!solved.segments.some(r=>r.x===a&&r.y===b&&r.nx===a+dx&&r.ny===b+dy&&r.color===out.color))break;
   a+=dx;b+=dy;
  }
  if(downstream)break;
 }
 const target=gained||downstream;
 const crystal=target?{x:target.x,y:target.y}:null;
 const beam=incidentRun(pieces,actual,ray);
 const color=c=>colorName(c,lang).toLowerCase();
 const landmark=target&&target.color?say('kryształ „'+colorName(target.color,lang)+'”', 'the '+color(target.color)+' crystal'):say('ciemne pole','the dark tile');
 const label=p=>p.coupling?t(lang,'linkedMirror')+' '+p.coupling.letter:t(lang,'type'+p.type[0].toUpperCase()+p.type.slice(1));
 const source=beam&&pieces.find(p=>!p.inTray&&sameCell(p,beam));
 const origin=source?label(source).toLowerCase()+' ':'';
 const follow=ray?say('Śledź światło ('+color(ray.color)+', '+heading(ray,lang)+'). Początek odcinka — '+origin+region(beam,lang)+'.',
  'Follow the '+color(ray.color)+' beam '+heading(ray,lang)+' from the '+(origin||'segment ')+region(beam,lang)+'.'):'';
 let objective='';
 if(target){
  const mask=received(actual,target),extra=mask&~target.color;
  objective=extra?say('Chroń '+landmark+'. Odprowadź nadmiar światła ('+color(extra)+') przed celem.',
    'Protect '+landmark+'. Divert the extra light ('+color(extra)+') before it reaches the target.'):
    mask?say('Do celu „'+colorName(target.color,lang)+'” dociera już '+color(mask)+'. Brakuje światła o barwie „'+colorName(target.color&~mask,lang)+'”.',
     'The '+color(target.color)+' crystal already receives '+color(mask)+'. It needs '+color(target.color&~mask)+' as well.'):
    say('Spójrz na '+landmark+' '+region(target,lang)+'. Z której strony można do niego dotrzeć?',
     'Look at '+landmark+' '+region(target,lang)+'. Which approach is clear?');
 }else objective=follow||say('Prześledź tor od strony wyjścia.','Trace the path back from the exit.');
 let tactic=tactics[part.type]?.[en?1:0]??'';
 // Describe the bend relative to the incident beam. This also works when
 // the camera is rotated. Do not mix in rays coming from a second input.
 if(ray&&!exit&&outputs.length&&solved.segments.filter(incoming).length===1){
  const dx=ray.nx-ray.x,dy=ray.ny-ray.y;
  const cross=r=>dx*(r.ny-y)-dy*(r.nx-x);
  const dot=r=>dx*(r.nx-x)+dy*(r.ny-y);
  const bend=outputs.find(cross);
  if(bend&&['mirror','bender','dualReflector','quadBender','splitter'].includes(part.type)){
   const side=cross(bend)>0?say('w prawo','right'):say('w lewo','left');
   if(part.type==='splitter'&&outputs.some(r=>!cross(r)&&dot(r)>0))
    tactic=say('Zachowaj prosty tor. Patrząc wzdłuż wiązki, wydziel odnogę '+side+'.',
     'Keep the straight path. Looking along the beam, split a branch to the '+side+'.');
   else if(part.type!=='splitter'){
    const turn=dot(bend)===0?say('pod kątem prostym','a quarter turn'):
     dot(bend)>0?say('o niewielki kąt','a small bend'):say('ostro, z powrotem','a sharp bend back');
    tactic=say('Patrząc wzdłuż wiązki, skieruj ją '+turn+' '+side+'.',
     'Looking along the beam, aim for '+turn+' to the '+side+'.');
   }
  }
 }
 const lesson=!en&&entry&&routeLesson(entry.id,remaining*3<=moves.length||remaining===1);
 const next=link?say('Kolejne ogniwo na tej drodze to „'+label(link.part)+'”.',
  'The next device on this route is the '+label(link.part).toLowerCase()+'.'):'';
 const task=remove?say('Sprawdź, co zasłania lub zmienia potrzebną drogę.','Check what is blocking or altering this route.'):
  kind==='turn'?say('Położenie jest dobre. Porównaj stronę wejścia z ustawieniem przyrządu.','Keep the position. Compare the incoming side with the orientation.'):
  lesson||(target?follow:'')||next||say('Sprawdź, co musi się stać z tą wiązką przed następną przeszkodą.',
   'What needs to happen before the beam reaches the next obstacle?');
 const directionsOut=[...new Set(outputs.map(r=>color(r.color)+' '+heading(r,lang)))];
 let check='';
 if(directionsOut.length)check=say('Po ruchu','After the move')+' — '+directionsOut.join(' · ')+'.';
 else if(missing)check=say('Potrzebne będzie jeszcze wejście','An input is still needed')+' — '+color(missing.color)+' '+heading(missing,lang)+'.';
 else if(liveExits.length){
  const first=liveExits[0];
  check=say('Na razie wyjdzie stąd światło','For now this sends light')+' — '+color(first.color)+' '+heading(first,lang)+'.';
 }else if(!exits.length&&ray&&safe)check=say('W tym układzie wiązka nie ma wychodzić z tego pola.','In this route no beam should emerge from this tile.');
 let reason='';
 if(lost){
  // Describe a verified trade-off, even when the active count stays flat.
  const where='('+cellAddress(lost)+')',after=received(projected,lost);
  const recovery=lost.color&~after,excess=after&~lost.color;
  const fix=excess&&recovery?say('trzeba będzie odprowadzić światło „'+colorName(excess,lang)+'” i przywrócić „'+colorName(recovery,lang)+'”',
    'you will need to divert the extra '+color(excess)+' light and restore '+color(recovery)+' light'):
    excess?say('trzeba będzie odprowadzić nadmiar światła „'+colorName(excess,lang)+'”',
    'you will need to divert the extra '+color(excess)+' light'):
    say('trzeba będzie przywrócić światło „'+colorName(recovery,lang)+'”',
     'you will need to restore '+color(recovery)+' light');
  reason=say('To przejściowa zmiana. Na polu '+where+' '+fix+'.',
    'This is temporary. On tile '+where+' '+fix+'.');
  if(gained)reason+=say(' W zamian poprawnie zasilisz cel (',' In return, you will satisfy the target at (')+cellAddress(gained)+').';
 }
 else if(gained)reason=gained.color?say('Sprawdź, czy '+landmark+' ma gwiazdkę.','Check that '+landmark+' lights up.'):
  say('Ciemne pole powinno zgasnąć.','The dark tile should go dark.');
 else if(downstream&&safe&&received(projected,downstream)!==received(actual,downstream)){
  const mask=received(projected,downstream);
  reason=say('Po ruchu na celu „'+colorName(downstream.color,lang)+'” zobaczysz sygnał „'+colorName(mask,lang)+'”.',
   'After the move the '+color(downstream.color)+' crystal receives '+(mask?color(mask):'no light')+'.');
 }else if(link)reason=say('Następny element na tej drodze to „'+label(link.part)+'”. Potrzebne wyjście — '+color(link.out.color)+' '+heading(link.out,lang)+'.',
   'This sets up the path to the '+label(link.part).toLowerCase()+' ('+color(link.out.color)+', '+heading(link.out,lang)+').');
 else reason=check||tactic;
 if(target&&ray&&lesson&&kind==='place'&&target.color&&!received(actual,target))
  objective='Cel „'+colorName(target.color,lang)+'” '+region(target,lang)+'. '+follow;
 else if(target&&ray&&lesson&&kind==='place')objective+=' '+follow;
 if(exit)objective=say('Przedłuż linię za portalem '+heading(ray,lang)+'. Szukaj wyjścia '+region(action,lang)+'.',
  'Extend the beam '+heading(ray,lang)+' past the portal. Look for an exit '+region(action,lang)+'.');
 else if(part.type==='filter'&&kind==='place')objective=say(
  'Która odnoga ma zachować tylko jedną składową ('+color(part.color)+')?',
  'Which branch needs just one component ('+color(part.color)+')?');
 let observe=[objective,task].filter(Boolean).join(' ');
 if(exit&&part.type==='mobileTeleporter'&&ray){
  const dir=heading(ray,lang);
  const blocker=pieces.find(p=>p.type==='wall'&&(p.x-ray.nx)*(ray.ny-ray.y)===(p.y-ray.ny)*(ray.nx-ray.x)&&
   (p.x-ray.nx)*(p.x-x)+(p.y-ray.ny)*(p.y-y)<0);
  observe=say('Śledź światło wpadające do portalu '+region({x:ray.nx,y:ray.ny},lang)+'. '+
    'Po drugiej stronie wiązka nadal pobiegnie '+dir+'.',
    'Look at the portal '+region({x:ray.nx,y:ray.ny},lang)+'. The beam will continue '+dir+' after the jump.');
  tactic=blocker?say('Wybierz pole za ścianą na przedłużeniu tego samego toru.',
    'Use a tile beyond the wall on the same line.'):
   say('Przedłuż tor w myślach. Wyjście może stanąć na nieoświetlonym polu.',
    'Extend the path in your mind. The exit can sit on an unlit tile.');
  const jump=outputs.find(out=>out.nx-x===ray.nx-ray.x&&out.ny-y===ray.ny-ray.y);
  if(!lost&&jump)reason=say('Po skoku światło ('+color(jump.color)+') pobiegnie '+dir+'.',
   'The '+color(jump.color)+' beam will leave the exit heading '+dir+'.');
 }
 if(!entry&&!exit&&!target&&!lost&&ray&&kind!=='remove'&&link?.to&&
    bendTypes.has(part.type)&&bendTypes.has(link.part.type)&&
    solved.segments.filter(incoming).length===1&&exits.length===1&&outputs.length===1){
  const path=foldedPath(link,ray,solved,pieces,moves,actual);
  if(path){
   const {last,shape,goal}=path;
   const where=region(goal,lang),name=colorName(goal.color,lang);
   const from=['','czerwonego','zielonego','żółtego','niebieskiego','w kolorze magenty','cyjanowego','białego'];
   const start=goal.color===5?'kryształu w kolorze magenty':from[goal.color]+' kryształu';
   const pattern=shape==='Z'?say('Po dwóch odbiciach wiązka ma biec równolegle do pierwszego odcinka, w tę samą stronę.',
    'Use two turns to shift the beam sideways, then continue in the original direction.'):
    shape==='U'?say('Zawróć wiązkę dwoma odbiciami. Powinna wracać innym torem.',
     'Use two turns to send the beam back along a different line.'):
    say('Znajdź dwa zakręty, które połączą te tory.','Look for two bends that connect these paths.');
   observe=say('Zacznij od '+start+' '+where+'. Jak połączyć go z zaznaczoną wiązką? ',
    'Work back from the '+name.toLowerCase()+' crystal '+where+' to the '+color(ray.color)+' beam. ')+pattern;
   check=say('Po kolejnym odbiciu światło powinno pobiec '+heading(last,lang)+' do celu.',
    'After the next turn the beam should travel '+heading(last,lang)+' to the receiver.');
   reason=say('To pierwszy z dwóch zakrętów. Drugi wyznacza '+label(link.part).toLowerCase()+'. ',
    'This is the first of two turns. The next one uses the '+label(link.part).toLowerCase()+'. ')+check;
   return {beam,crystal:{x:goal.x,y:goal.y},forecast,observe,experiment:tactic,check,reason};
  }
 }
 if(gained&&!lost&&ray&&!remove&&!exit&&board.some(p=>!p.inTray&&p.type==='doppler')){
  const conversion=dopplerLesson(board,projected,part,ray,gained,lang);
  if(conversion)({observe,check,reason}=conversion);
 }
 const gate=switchClue(action,solved,safe?projected:null,lang)??gateClue(action,solved,safe?projected:null,lang);
 if(gate){
  observe=gate.observe;
  tactic=gate.experiment;
  if(gate.check){
   tactic=say('Skieruj proste wyjście '+directions.pl[rot]+'.','Point the straight exit '+directions.en[rot]+'.');
   check=gate.check;
  }
  if(!lost)reason=gate.reason;
 }else if(safe&&!remove&&part.type!=='spectralSwitch'){
  const ready=completedSplit(pieces,moves,actual,projected,solved,lang);
  if(ready){
   observe=ready.observe;
   check=ready.check;
   if(!lost)reason=ready.reason;
  }
 }
 return {beam,crystal,forecast,observe,experiment:remove?'':tactic,check,reason};
}
