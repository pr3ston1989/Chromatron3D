import {trace,movable,DX,DY} from './optics.js';
import {colorName,inspectLight} from './analysis.js';
import {createPuzzlePieces,verifyPuzzleSolution} from './puzzle-solver.js';
import {loc,t} from './i18n.js';
import {PROTOTYPE_LEVELS} from './levels.js';
import {PARADOX_LEVELS} from './paradox.js';
import {MASTER_LEVELS,masterClue} from './master-trials.js';
import {opticDescription} from './optic-help.js';
import {classicStrategy} from './classic-strategies.js';
import {classicTechnique} from './classic-techniques.js';
import {lessonForMove,preserveWork} from './route-coach.js';
import {cellAddress,turnSteps,turnLabel} from './hint-controls.js';
import {moveForecast,receiverChanges} from './move-preview.js';
import {lockPairs} from './mirror-links.js';
import {archiveStory,archiveAdvice} from './archive.js';

const cell=(x,y)=>x+','+y;
const samePart=(one,two)=>one.type===two.type&&(one.type!=='filter'||one.color===two.color);
const directionNames={
 pl:['w górę','ukośnie w prawo i w górę','w prawo','ukośnie w prawo i w dół',
  'w dół','ukośnie w lewo i w dół','w lewo','ukośnie w lewo i w górę'],
 en:['up','up and right','right','down and right','down','down and left','left','up and left']
};
function heading(ray,lang){
 const dir=DX.findIndex((dx,i)=>dx===ray.nx-ray.x&&DY[i]===ray.ny-ray.y);
 return directionNames[lang][dir];
}
function label(piece,lang){
 const name=t(lang,'type'+piece.type[0].toUpperCase()+piece.type.slice(1));
 return piece.type==='filter'?name+' · '+colorName(piece.color,lang):name;
}

// Only use introductory prose on the board it was written for. In
// particular, a draft with a working first bend needs the next bend.
function openingClue(level,pieces,step,lang){
 if(step>2)return null;
 if(level.sourceGame){
  if(step===1&&pieces.every(p=>!movable.has(p.type)||p.inTray))return classicStrategy(level,lang);
  return null;
 }
 if(!level.hints?.length)return null;
 const tutorial=PROTOTYPE_LEVELS.find(l=>l.pieces.length===pieces.length&&
  l.pieces.every((row,i)=>row.every((value,j)=>level.pieces[i]?.[j]===value))&&
  l.pieces.every(([type,x,y,rot,color],i)=>{
   const p=pieces[i];
   return p.type===type&&p.color===color&&p.x===x&&p.y===y&&p.rot===rot&&
    p.inTray===Boolean(l.startMovablesInTray&&movable.has(type));
  }));
 return tutorial?loc(tutorial.hints[step-1],lang):null;
}

// A two-mirror detour can often slide along the incident beam. Keep the
// player's first bend if a single translated pair is a verified win. This
// is one bounded check, never a search over possible cells or rotations.
function shiftedBends(level,pieces,solution,actual,solved){
 if(solution.length!==2||!solution.every(m=>pieces[m.index].type==='mirror'))return null;
 const firstHit=solved.segments.find(r=>solution.some(m=>m.x===r.nx&&m.y===r.ny));
 if(!firstHit)return null;
 const entry=solution.find(m=>m.x===firstHit.nx&&m.y===firstHit.ny);
 const first=pieces.find(p=>p.type==='mirror'&&!p.inTray&&p.rot===entry.rot&&
  actual.segments.some(r=>r.nx===p.x&&r.ny===p.y&&r.color===firstHit.color&&
   r.nx-r.x===firstHit.nx-firstHit.x&&r.ny-r.y===firstHit.ny-firstHit.y));
 if(!first||(first.x===entry.x&&first.y===entry.y))return null;
 const moves=solution.map(m=>({...m,x:m.x+first.x-entry.x,y:m.y+first.y-entry.y}));
 const candidate=verifyPuzzleSolution(level,moves);
 return candidate.valid?{moves,result:candidate.result}:null;
}

function consequence(pieces,actual,projected,lang){
 if(projected.truncated||projected.unsupported.length)return '';
 const en=lang==='en';
 const targets=pieces.filter(p=>p.type==='target'&&!p.inTray);
 const lit=(result,p)=>(result.received.get(p.id)??0)===p.color;
 const gained=targets.find(p=>!lit(actual,p)&&lit(projected,p));
 const lost=targets.find(p=>lit(actual,p)&&!lit(projected,p));
 if(lost)return en?' This step temporarily breaks a connection.':' Ten krok chwilowo przerwie jedno z połączeń.';
 if(gained){
  const color=colorName(gained.color,lang);
  return en?' The '+color.toLowerCase()+' crystal should light up.':' Sprawdź, czy na krysztale „'+color+'” pojawi się gwiazdka.';
 }
 return '';
}

// Compare occupied cells by optical function. Two interchangeable mirrors may
// have different inventory IDs even when the player has built the right path.
function nextAction(pieces,solution,actual,solved){
 const live=new Map(pieces.filter(p=>!p.inTray).map(p=>[cell(p.x,p.y),p]));
 const plan=new Map(solution.map(move=>[cell(move.x,move.y),move]));
 function at(key){
  const move=plan.get(key),here=live.get(key);
  if(!move)return here&&movable.has(here.type)?{kind:'remove',part:here,x:here.x,y:here.y}:null;
  const part=pieces[move.index];
  if(here&&!samePart(here,part))return {kind:'remove',part:here,x:move.x,y:move.y};
  if(here&&(here.rot===move.rot||part.type==='mobileTeleporter'))return null;
  if(here)return {kind:'turn',part:here,...move};
  const available=pieces.find(p=>p.inTray&&samePart(p,part));
  const misplaced=available||pieces.find(p=>{
   if(!samePart(p,part))return false;
   const expected=plan.get(cell(p.x,p.y));
   return !expected||!samePart(p,pieces[expected.index]);
  });
  return {kind:available?'place':'move',part:misplaced||part,...move};
 }
 const segmentKey=r=>[r.x,r.y,r.nx,r.ny,r.color].join(',');
 const actualEdges=new Set(actual.segments.map(segmentKey));
 for(const ray of solved.segments){
  if(!actualEdges.has(segmentKey(ray)))continue;
  const action=at(cell(ray.nx,ray.ny));
  // A splitter one cell early should slide to its intended seat in one
  // move. Follow only the same straight run through empty solved cells.
  if(action?.kind==='remove'){
   const dx=ray.nx-ray.x,dy=ray.ny-ray.y;
   let x=ray.nx,y=ray.ny;
   for(let i=0;i<14;i++){
    x+=dx;y+=dy;
    const key=cell(x,y),dest=plan.get(key);
    if(live.has(key))break;
    if(dest){
     if(samePart(action.part,pieces[dest.index]))return {action:{kind:'move',part:action.part,...dest},ray};
     break;
    }
   }
  }
  if(action)return {action,ray};
 }
 // An exit emits at a distance and has no incident edge. Finish the live
 // jump before placing tools on the still dark route beyond the exit.
 for(const out of solved.segments){
  const action=at(cell(out.x,out.y));
  if(action?.part.type!=='mobileTeleporter')continue;
  const dx=out.nx-out.x,dy=out.ny-out.y;
  for(let i=1;i<=14;i++){
   const x=out.x-i*dx,y=out.y-i*dy;
   const source=live.get(cell(x,y));
   if(!source||!['mobileTeleporter','teleporter'].includes(source.type))continue;
   const ray=actual.segments.find(r=>r.nx===x&&r.ny===y&&r.x===x-dx&&r.y===y-dy&&r.color===out.color);
   if(ray)return {action,ray,exit:true};
   break;
  }
 }
 // Some reference boards park spare tools in dark corners. A lit, wrong
 // route (including feedback into a complementor) takes priority over them.
 for(const ray of actual.segments){
  const action=at(cell(ray.nx,ray.ny));
  if(action)return {action,ray};
 }
 for(const ray of solved.segments){
  const action=at(cell(ray.nx,ray.ny));
  if(action)return {action};
 }
 for(const key of [...plan.keys(),...live.keys()]){
  const action=at(key);
  if(action)return {action};
 }
 return {};
}

function nextTool(action,solved,lang){
 const {part,x,y}=action;
 const tool=label(part,lang);
 if(!['mirror','bender','dualReflector','quadBender'].includes(part.type))return tool;
 const input=solved.segments.filter(s=>s.nx===x&&s.ny===y);
 const output=solved.segments.filter(s=>s.x===x&&s.y===y);
 if(input.length!==1||output.length!==1)return tool;
 const a=input[0],b=output[0];
 const cross=(x-a.x)*(b.ny-y)-(y-a.y)*(b.nx-x);
 if(!cross)return tool;
 const right=lang==='en'?'right':'w prawo',left=lang==='en'?'left':'w lewo';
 return tool+' ('+(cross>0?right:left)+')';
}

// A correct placement may leave the counter unchanged for several turns.
// Forecast a short prefix of the verified guide on copies with the player's
// actual IDs. A later gain on a different branch is not evidence that these
// steps belong together: omit each step and re-trace the same receiver.
function linkedGain(pieces,actual,plan,first,lang){
 if(plan.remaining<3||actual.truncated||actual.unsupported.length)return;
 const goals=pieces.filter(p=>p.type==='target'&&p.color&&!p.inTray&&actual.received.get(p.id)!==p.color);
 if(!goals.length)return;
 const changed=new Map(),sequence=[];
 let state=pieces,action=first;
 for(let i=0;i<4;i++){
  if(!action||!['place','turn'].includes(action.kind))return;
  const {part,x,y,rot}=action;
  if(changed.has(part.id)||state.some(p=>!p.inTray&&p!==part&&p.x===x&&p.y===y))return;
  changed.set(part.id,part);
  if(i)sequence.push(nextTool(action,plan.result,lang));
  state=state.map(p=>p===part?{...p,x,y,rot,inTray:false}:p);
  const after=trace(state);
  if(after.truncated||after.unsupported.length)return;
  let lit=goals.filter(p=>after.received.get(p.id)===p.color);
  if(lit.length){
   // The existing one- and two-bend lessons already cover short paths.
   if(i<2)return;
   for(const old of changed.values()){
    const without=trace(state.map(p=>p.id===old.id?old:p));
    if(without.truncated||without.unsupported.length)return;
    lit=lit.filter(p=>without.received.get(p.id)!==p.color);
    if(!lit.length)return;
   }
   const goal=lit[0],parts=sequence.join(' → ');
   const hue=colorName(goal.color,lang);
   const detail=lang==='en'
    ?'Looking along the beam, follow with '+parts+'. This lights the '+hue.toLowerCase()+' crystal at ('+cellAddress(goal)+').'
    :'Kolejne kroki względem wiązki — '+parts+'. Wtedy zadziała kryształ „'+hue+'” na polu ('+cellAddress(goal)+').';
   const idea=lang==='en'
    ?'Work back from the '+hue.toLowerCase()+' crystal. Plan '+(i+1)+' moves together. The first leaves the counter unchanged.'
    :'Prześledź tor od kryształu „'+hue+'” wstecz. Zaplanuj od razu '+(i+1)+' ruchy. Pierwszy nie zmieni licznika.';
   return {crystal:{x:goal.x,y:goal.y},idea,detail};
  }
  if(after.won||i===3)return;
  action=nextAction(state,plan.moves,after,plan.result).action;
 }
}

// The destination of one shaft can carry several colours in different
// directions. Merge channels only when they leave on the same ray.
function pairedPath(part,solved,lang){
 const exits=new Map();
 for(const r of solved.segments){
  if(r.x!==part.x||r.y!==part.y)continue;
  const dir=heading(r,lang);
  exits.set(dir,(exits.get(dir)??0)|r.color);
 }
 const paths=[...exits].map(([dir,color])=>colorName(color,lang)+' '+dir);
 return '('+cellAddress(part)+') '+(paths.join(', ')||(lang==='en'?'no outgoing beam':'bez wyjścia'));
}

function coupledHint(level,pieces,solution,solved,actual,step,lang,alternative,reply,prepared){
 const en=lang==='en';
 const cold=pieces.every((p,i)=>p.coupling?p.rot===level.pieces[i][3]:p.inTray||!movable.has(p.type));
 if(cold&&step<=2&&!alternative)return reply(loc(level.hints[step-1],lang),true);
 const free=solution.filter(m=>!pieces[m.index].coupling);
 const mounted=pieces.map(p=>p.coupling?{...p,type:'mountedMirror'}:p);
 // Locking the paired mirrors at their prepared angles preserves the solved
 // light paths. The free instruments can use the same validated trace.
 const looseAdvice=()=>contextualHint(lockPairs(level,solution),mounted,step,lang,free,actual,alternative,prepared);
 const goals=new Map(solution.map(m=>[m.index,m]));
 const options=[];
 for(const {a,b} of level.couplings){
  if(!goals.has(a)||pieces[a].rot===goals.get(a).rot)continue;
  // Simulate both ends in a single frame, using the player's actual IDs.
  const projected=trace(pieces.map((p,i)=>i===a||i===b?{...p,rot:goals.get(i).rot}:p));
  const delta=receiverChanges(pieces,actual,projected);
  for(const index of [a,b]){
   const part=pieces[index],{x,y}=part;
   const needed=solved.segments.filter(s=>s.nx===x&&s.ny===y);
   const now=actual.segments.filter(s=>s.nx===x&&s.ny===y);
   const ready=needed.find(s=>now.some(r=>r.x===s.x&&r.y===s.y&&r.color===s.color));
   options.push({part,goal:goals.get(index),projected,delta,ready,incoming:ready??needed[0]});
  }
 }
 if(!options.length)return looseAdvice();
 // Do not lead with a dark mount when the next verified instrument can
 // already work on a live ray, e.g. the missing exit of a tunnel.
 if(!options.some(o=>o.ready)){
  const {action,ray}=nextAction(mounted,free,actual,solved);
  if(ray&&action&&action.kind!=='remove')return looseAdvice();
 }
 const rank=({delta,ready})=>!delta?-1000:(ready?100:0)+(delta.lost?-40:0)+delta.gained-delta.lost;
 const {part,goal,projected,delta,ready,incoming}=options.sort((a,b)=>rank(b)-rank(a))[0];
 const {letter,peer}=part.coupling,twin=pieces[peer];
 const {x,y,rot}=goal,focus={x,y};
 const paths=(en?'Final paths for ':'Docelowe tory pary ')+letter+' · '+
  pairedPath(part,solved,lang)+' / '+pairedPath(twin,solved,lang)+'.';
 const gain=delta?.changes.find(c=>c.gain),loss=delta?.changes.find(c=>!c.gain);
 const crystal=gain&&{x:gain.x,y:gain.y};
 if(step===1){
  const clue=incoming?(en?'Follow the '+colorName(incoming.color,lang).toLowerCase()+' beam travelling '+heading(incoming,lang)+'. ':
   'Śledź promień o barwie „'+colorName(incoming.color,lang)+'”, biegnący '+heading(incoming,lang)+'. '):'';
  const ask=ready?(en?'It reaches '+letter+'. Which way should the other mirror reflect when it turns in reverse?':
   'Dociera już do lustra '+letter+'. Dokąd powinno odbić światło drugie lustro po przeciwnym obrocie?'):
   (en?'Plan both reflections on '+letter+' before feeding the pair.':'Zaplanuj oba odbicia pary '+letter+' przed doprowadzeniem światła.');
  return reply(clue+ask,true,focus);
 }
 const warning=loss?(en?' The target at (':' Cel na polu (')+cellAddress(loss)+
  (en?') will temporarily lose its match.':') chwilowo straci właściwy kolor.'):'';
 const reason=paths+warning;
 if(step===2)return {...reply(reason,true,focus),crystal};
 const instruction=(en?'Turn ':'Obróć ')+letter+' ('+cellAddress(part)+') '+(en?'to ':'do ')+rot*45+
  '° ('+turnLabel(turnSteps(part.rot,rot),lang)+').';
 return {...reply(instruction+' '+reason,true,focus),instruction,reason,crystal,
  forecast:moveForecast(pieces,actual,projected),
  preview:{type:'mirror',color:0,x,y,rot},action:{kind:'turn',pieceId:part.id}};
}

// In play the final argument is always a validated book entry or null.
// Offline analysis tools can omit it to inspect other possible routes.
export function contextualHint(level,pieces,step,lang='pl',solution=null,liveTrace=null,alternative=false,prepared){
 const en=lang==='en';
 const reply=(body,verified=false,focus=null)=>({body,verified,focus,...(alternative?{alternative:true}:{})});
 const actual=liveTrace??trace(pieces);
 if(actual.won)return reply(en?'Every receiver is lit.':'Wszystkie rezonatory są zasilane.',true);
 const fixed=prepared!==undefined;
 const check=fixed?prepared:Array.isArray(solution)&&verifyPuzzleSolution(level,solution);
 if(check?.valid){
  if(level.couplings)return coupledHint(level,pieces,solution,check.result,actual,step,lang,alternative,reply,prepared);
  const paradox=PARADOX_LEVELS.includes(level);
  const master=level.linkedStudy||paradox||MASTER_LEVELS.includes(level);
  const shifted=!fixed&&shiftedBends(level,pieces,solution,actual,check.result);
  const plan=fixed?{
   moves:solution,result:check.result,
   remaining:solution.filter(m=>!pieces.some(p=>!p.inTray&&p.x===m.x&&p.y===m.y&&
    samePart(p,pieces[m.index])&&(p.rot===m.rot||p.type==='mobileTeleporter'))).length
  }:preserveWork(level,pieces,shifted?.moves??solution,shifted?.result??check.result,samePart);
  alternative=alternative||plan.moves!==solution;
  const clue=!alternative&&master&&!level.linkedStudy&&(paradox
   ?step<=2&&level.solution.every(m=>pieces[m.index].inTray)&&level.hints[step-1]
   :masterClue(level,pieces,actual,step));
  if(clue)return reply(loc(clue,lang),true);
  const authored=alternative||master?null:openingClue(level,pieces,step,lang);
  let solved=plan.result;
  let {action,ray,exit}=nextAction(pieces,plan.moves,actual,solved);
  // Don't spend a clue on a spare stowed in a live lane. Drop only
  // pending tray placements, and only if the entire shorter plan wins.
  if(alternative&&!fixed){
   for(let i=0;i<4&&action?.kind==='place';i++){
    const moves=plan.moves.filter(m=>m.x!==action.x||m.y!==action.y);
    if(moves.length===plan.moves.length)break;
    const shorter=verifyPuzzleSolution(level,moves);
    if(!shorter.valid)break;
    plan.moves=moves;
    plan.remaining--;
    plan.result=solved=shorter.result;
    ({action,ray,exit}=nextAction(pieces,moves,actual,solved));
   }
  }
  if(action){
   const archive=!alternative&&archiveStory(level,solution);
   const advice=archive&&archiveAdvice(archive,plan,pieces,actual,action,lang);
   if(advice?.prepare){action=advice.prepare;ray=null}
   const {part,x,y,rot,kind}=action,focus={x,y},name=label(part,lang);
   const entry=!alternative&&level.sourceGame&&classicTechnique(level,solution);
   const lesson=lessonForMove({pieces,actual,solved,action,ray,lang,exit,entry,
    remaining:plan.remaining,moves:plan.moves,showPath:step===3});
   const chain=!fixed&&alternative&&lesson.forecast?.changes.length===0
    ?linkedGain(pieces,actual,plan,action,lang):null;
   const visual={beam:lesson.beam,crystal:chain?.crystal??lesson.crystal};
   const preview=kind==='remove'?null:{type:part.type,color:part.color,rot,x,y};
   if(archive&&step<3&&pieces.every(p=>p.inTray||!movable.has(p.type))){
    const clue=step===1?archive.look:archive.try;
    return {...reply(clue[lang],true),...visual};
   }
   if(step===1&&advice?.look)return {...reply(advice.look,true),...visual};
   if(authored)return {...reply(authored,true,step===1?null:focus),...visual};
   let editorial=null;
   if(!alternative&&!en&&step>1&&kind==='place'&&ray&&pieces.every(p=>!movable.has(p.type)||p.inTray)){
    const technique=classicTechnique(level,solution);
    if(technique){
     const start=createPuzzlePieces(level);
     const first=nextAction(start,solution,trace(start),check.result).action;
     if(first?.x===x&&first.y===y&&first.rot===rot)editorial=technique;
    }
   }
   // Editorial technique is tied to the verified opening and leaves the tile
   // for the player to discover. As the board changes, use the live beam path.
   if(step===2&&editorial)return {...reply(editorial.technique,true),...visual,area:focus};
   if(chain&&step===1)return {...reply(chain.idea,true),...visual};
   if((level.sourceGame||master)&&!shifted&&step===1)return {...reply(lesson.observe,true),...visual};
   if((level.sourceGame||master)&&step===2&&kind!=='remove'){
    const verb=kind==='turn'?(en?'Turn':'Obróć'):kind==='move'?(en?'Move':'Przenieś'):(en?'Place':'Ustaw');
    const where=en?' at the marked spot.':' w zaznaczonym miejscu.';
    const tactic=advice?.reason||lesson.experiment;
    const body=[verb+' „'+name+'”'+where,tactic,lesson.check].filter(Boolean).join(' ');
    return {...reply(body,true,focus),...visual};
   }
   function exact(instruction){
    const reason=chain?.detail||advice?.reason||editorial?.confirmation||((level.sourceGame||master)?lesson.reason:'');
    return {...reply(reason?instruction+' '+reason:instruction,true,focus),...visual,instruction,preview,reason,
     forecast:lesson.forecast,action:{kind,pieceId:part.id}};
   }
   const pos='('+cellAddress(focus)+')';
   const lead=ray?(en?'Follow the '+colorName(ray.color,lang).toLowerCase()+' beam travelling '+heading(ray,lang)+'. ':
    'Śledź promień o barwie „'+colorName(ray.color,lang)+'”, biegnący '+heading(ray,lang)+'. '):'';
   if(kind==='remove'){
    if(step===1)return reply(lead+(en?'One of your optics interrupts this route. Check whether the beam should pass straight through.':
     'Jeden z przyrządów zmienia ten tor. Sprawdź, czy promień powinien tu biec prosto.'),true);
    const body=step===3?(en?'Return '+name+' at '+pos+' to the tray.':'Odłóż do zasobnika element '+name+' z pola '+pos+'.'):
     (en?'Clear '+name+' from this part of the light path.':'Zwolnij tę część toru wiązki. Odłóż element '+name+' do zasobnika.');
    return step===3?exact(body):{...reply(lead+body,true,focus),...visual};
   }
   if(step===3){
    const from='('+cellAddress(part)+')';
    const angle=rot*45+'°';
    const item=part.type==='spectralSwitch'?'zwrotnicę widmową':name;
    if(kind==='turn'){
     const suffix=turnLabel(turnSteps(part.rot,rot),lang);
     const instruction=en?'Rotate '+name+' at '+pos+' to '+angle+' ('+suffix+').':
      'Obróć '+item+' na polu '+pos+' do '+angle+' ('+suffix+').';
     return exact(instruction);
    }
    const verbs=en?{
     move:'Move '+name+' from '+from+' to '+pos,
     place:'Take '+name+' from the tray and put it at '+pos
    }:{
     move:'Przenieś '+item+' z pola '+from+' na '+pos,
     place:'Weź '+item+' z zasobnika i ustaw na polu '+pos
    };
    if(part.type==='mobileTeleporter')return exact(verbs[kind]+(en?'. Orientation does not matter.':'. Obrót nie ma znaczenia.'));
    const instruction=verbs[kind]+(en?' and set it to ':' pod kątem ')+angle+'.';
    return exact(instruction);
   }
   const exits=solved.segments.filter(r=>r.x===x&&r.y===y);
   const outputs=[...new Set(exits.map(r=>colorName(r.color,lang)+' '+heading(r,lang)))];
   const motion=kind==='turn'?(en?'Keep the optic in place and change its angle.':'Zostaw przyrząd na miejscu i zmień jego kąt.'):
    (en?'Find the point where the light should change course or colour.':'Poszukaj miejsca, w którym wiązka powinna zmienić kierunek lub barwę.');
   if(step===1&&shifted&&kind!=='turn')return reply(en?'Keep the first reflection. Follow its beam to the line that crosses the receiver.':
     'Zostaw pierwsze odbicie. Znajdź miejsce, z którego drugi promień może trafić prosto w kryształ.',true);
   if(step===1&&solution.length===1&&kind==='move'&&part.type==='splitter'&&part.rot===rot&&ray){
    const straight=(x-part.x)*(ray.ny-ray.y)===(y-part.y)*(ray.nx-ray.x);
    if(straight)return reply(en?'Keep the splitter angle. Slide it along the incoming beam until the branch lines up with its crystal.':
     'Zachowaj kąt rozdzielacza. Przesuń go wzdłuż padającej wiązki, aż odgałęzienie trafi w kryształ.',true);
   }
   if(step===1)return reply(lead+motion+' '+(outputs.length?
    (en?'Aim for ':'Potrzebny kierunek i kolor to ')+outputs.join(' · ')+'.':
    opticDescription(part.type,lang)),true);
   const instruction=kind==='turn'?
    (en?'Turn the '+name+' on the highlighted tile. ':'Obróć „'+name+'” na zaznaczonym polu. '):
    (en?'Use '+name+' on the highlighted tile. ':'Ustaw „'+name+'” na zaznaczonym polu. ');
   const projected=trace(pieces.map(p=>p===part?{...p,x,y,rot,inTray:false}:p));
   const liveOutputs=projected.segments.filter(r=>r.x===x&&r.y===y);
   const signal=outputs.filter(s=>liveOutputs.some(r=>s===colorName(r.color,lang)+' '+heading(r,lang)));
   if(signal.length&&!projected.truncated&&!projected.unsupported.length){
    return reply(instruction+(en?'Check for ':'W widoku z góry sprawdź, dokąd biegnie promień — ')+
     signal.join(' · ')+'.'+consequence(pieces,actual,projected,lang),true,focus);
   }
   // A portal exit or multi-input optic may need a later connection.
   const required=solved.segments.filter(r=>r.nx===x&&r.ny===y);
   const unseen=required.find(r=>!actual.segments.some(live=>
    live.x===r.x&&live.y===r.y&&live.nx===x&&live.ny===y&&live.color===r.color));
   const expectation=unseen?(en?'This point also needs '+colorName(unseen.color,lang).toLowerCase()+
    ' travelling '+heading(unseen,lang)+'.':
    'Do tego punktu trzeba doprowadzić też wiązkę o barwie „'+colorName(unseen.color,lang)+'”, biegnącą '+heading(unseen,lang)+'.'):
    opticDescription(part.type,lang);
   return reply(lead+instruction+expectation,true,focus);
  }
 }
 if(step===3)return reply(en?'No verified solution is available. Run solution analysis first.':
  'Ten układ nie ma jeszcze potwierdzonego rozwiązania. Uruchom analizę planszy.');
 const report=inspectLight(pieces,actual);
 const stop=report.collisions.find(c=>movable.has(c.type))||report.collisions[0];
 if(stop){
  const obstacle=pieces.find(p=>!p.inTray&&p.x===stop.x&&p.y===stop.y);
  if(stop.type==='filter'&&obstacle&&!(stop.color&obstacle.color)){
   if(step===1)return reply(en?'Compare the incoming light with the filter. Does the beam contain any of the colour it lets through?':
    'Porównaj kolor wiązki z filtrem. Czy w padającym świetle jest choć trochę barwy, którą przepuszcza filtr?');
   return reply(en?'Rotating this filter cannot help. The incoming beam lacks the channel it passes. Try clearing the path or supplying that channel first.':
    'Obrót tego filtra nic nie da. W padającej wiązce brakuje barwy, którą przepuszcza. Spróbuj usunąć filtr z toru albo wcześniej domieszać tę barwę.');
  }
  if(step===2){
   if(movable.has(stop.type))return reply(opticDescription(stop.type,lang));
   return reply(en?'Look for two bends. Turn before the obstacle, then turn again where the detour crosses the receiver’s row or column.':
    'Poszukaj dwóch zakrętów. Pierwszy zrób przed przeszkodą, a drugi tam, gdzie objazd przecina rząd lub kolumnę rezonatora.');
  }
  const name=label(stop,lang);
  return reply(en?'Follow the '+colorName(stop.color,lang).toLowerCase()+' ray to '+name+
   '. It stops there. Try redirecting it before impact, or changing the entry angle.':
   'Prześledź promień o barwie „'+colorName(stop.color,lang)+'” aż do elementu '+name+
   '. Tam promień gaśnie. Spróbuj przekierować go wcześniej lub zmienić kąt wejścia.');
 }
 const target=report.targets.find(p=>!p.correct);
 if(target){
  const excess=target.unexpected,mask=excess||target.missing;
  const color=colorName(mask,lang);
  if(step===2){
   const needed=colorName(target.required,lang);
   const arriving=actual.segments.find(r=>r.nx===target.x&&r.ny===target.y&&(r.color&excess));
   if(arriving)return reply(en?
    'The '+needed.toLowerCase()+' crystal gets unwanted light travelling '+heading(arriving,lang)+'. Follow that branch backwards to the last optic and try separating it there.':
    'Do kryształu o barwie „'+needed+'” dociera zbędny sygnał „'+colorName(arriving.color&excess,lang)+'” biegnący '+heading(arriving,lang)+'. Prześledź tę odnogę wstecz do ostatniego przyrządu i spróbuj ją tam oddzielić.');
   const carrier=actual.segments.find(r=>r.color&mask);
   if(carrier)return reply(en?
    'The '+colorName(carrier.color,lang).toLowerCase()+' beam travelling '+heading(carrier,lang)+' carries a missing channel. Try branching it so the original path stays lit.':
    'Promień o barwie „'+colorName(carrier.color,lang)+'” biegnący '+heading(carrier,lang)+' zawiera brakującą składową. Sprawdź, czy da się wydzielić z niego odnogę do celu.');
   return reply(en?'Look for a way to change the spectrum before the receiver. A mirror only changes direction.':
    'Poszukaj sposobu na zmianę barwy przed rezonatorem. Samo lustro zmienia tylko kierunek.');
  }
  if(excess)return reply(en?'Trace the '+color+' channel upstream from the receiver. Try diverting that channel before it enters, while keeping the required channels on course.':
   'Rezonator odbiera zbędny sygnał „'+color+'”. Idź po tej wiązce wstecz i spróbuj odprowadzić ten kanał przed celem, zachowując potrzebne składowe.');
  return reply(en?'Work backwards from the receiver along an open row, column or diagonal. Look for an intersection with a beam carrying '+color+'.':
   'Rezonator potrzebuje sygnału „'+color+'”. Idź od niego wstecz wolnym rzędem, kolumną lub przekątną i poszukaj przecięcia z wiązką niosącą tę barwę.');
 }
 return reply(en?'Follow a ray out of its emitter to the first optic.':'Prześledź wiązkę od emitera do pierwszego przyrządu.');
}
