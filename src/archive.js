import {archiveStories} from './archive-stories.js';
import {packFingerprint} from './hint-economy.js';
import {verifyPuzzleSolution} from './puzzle-solver.js';
import {trace} from './optics.js';

const byBoard=new Map(archiveStories.map(story=>[story.key.split(':')[0],story]));
const routeKey=plan=>packFingerprint([{pieces:plan.map(m=>[m.index,m.x,m.y,m.rot])}]);

export function archiveStory(level,plan=level.solution){
 if(level.sourceGame!==1||!Array.isArray(plan))return null;
 const board=packFingerprint([level]),story=byBoard.get(board);
 return story&&story.key===board+':'+routeKey(plan)?story:null;
}

// Run on local import and on migration of a previously saved archive.
// Keep the full tray and original pieces. Only the reference guide loses
// dispensable steps, and only when a fresh trace proves the shorter win.
export function prepareArchive(levels){
 if(levels?.length!==archiveStories.length)return null;
 const prepared=[];
 for(const [index,l] of levels.entries()){
  const story=archiveStories[index];
  if(l.sourceGame!==1||!l.startMovablesInTray||!Array.isArray(l.solution)||
     byBoard.get(packFingerprint([l]))!==story||!verifyPuzzleSolution(l,l.solution).valid)return null;
  let plan=l.solution;
  if(!archiveStory(l)){
   for(const step of l.solution){
    const reduced=plan.filter(m=>m!==step);
    if(verifyPuzzleSolution(l,reduced).valid)plan=reduced;
   }
   if(!archiveStory(l,plan))return null;
  }
  const number=String(index+1).padStart(2,'0');
  prepared.push({...l,solution:plan,title:{pl:number+' · '+story.title.pl,en:number+' · '+story.title.en},
   description:story.long?{
    pl:'Buduj po jednym kolorze. W podpowiedziach możesz zapisać punkt powrotu.',
    en:'Build one colour at a time. Save a checkpoint in Hints.'
   }:{pl:'',en:''}});
 }
 return prepared;
}

const key=(x,y)=>15*y+x;
function visits(moves,solved){
 const pending=new Map(moves.map(m=>[key(m.x,m.y),m]));
 const order=[];
 for(const s of solved.segments){
  const cell=key(s.nx,s.ny);
  if(pending.has(cell)){
   order.push(pending.get(cell));
   pending.delete(cell);
  }
 }
 return order;
}

// A partially built portal circuit can feed back through completed colours.
// Look ahead at most five bends. Check every intermediate position as well
// as the final connection, including the identities of the lit receivers.
function prepareExit(pieces,actual,action,order,index){
 if(!action.part.inTray||actual.truncated||index===order.length-1)return null;
 const lit=pieces.filter(p=>p.type==='target'&&actual.received.get(p.id)===p.color);
 if(!lit.length)return null;
 const safe=parts=>{
  const result=trace(parts);
  return !result.truncated&&!result.unsupported.length&&lit.every(p=>result.received.get(p.id)===p.color);
 };
 const place=(parts,part,{x,y,rot})=>parts.map(p=>p===part?{...p,x,y,rot,inTray:false}:p);
 if(safe(place(pieces,action.part,action)))return null;
 // Use the first interchangeable copy just like the tray and guide do.
 const available=type=>prepared.find(p=>p.inTray&&p.type===type);
 let prepared=pieces,first=null,count=0;
 for(const next of order.slice(index+1,index+6)){
  const here=pieces.find(p=>!p.inTray&&p.x===next.x&&p.y===next.y);
  if(here){
   if(here.type!==pieces[next.index].type||here.rot!==next.rot)return null;
   continue;
  }
  const part=available(pieces[next.index].type);
  if(!part)return null;
  first??={kind:'place',part,...next};
  count++;
  prepared=place(prepared,part,next);
  const connector=available(action.part.type);
  if(!connector||!safe(prepared))return null;
  if(safe(place(prepared,connector,action)))return {first,count};
 }
 return null;
}

export function archiveAdvice(story,plan,pieces,actual,action,lang){
 if(!story||action?.kind!=='place')return null;
 const order=visits(plan.moves,plan.result);
 const index=order.findIndex(m=>m.x===action.x&&m.y===action.y);
 if(index<0)return null;
 const exit=story.long&&prepareExit(pieces,actual,action,order,index);
 const staged=exit&&story.beats[order.findIndex(m=>m.index===exit.first.index)+1]?.[lang];
 if(exit?.count>1){
  const left=exit.count-1;
  return {
   prepare:exit.first,
   look:staged??(lang==='pl'?'Przygotuj dalszy odcinek, zanim zmienisz bieg światła. Liczba brakujących elementów to '+exit.count+'.':
    'Build the downstream route before diverting the beam. You still need '+exit.count+' pieces.'),
   reason:lang==='pl'?'Na razie zostaw wejście otwarte. Po tym ruchu '+(left===1?'zostanie jeszcze jeden zakręt.':'zostaną jeszcze '+left+' zakręty.'):
    'Leave the entrance open. After this move you need '+(left===1?'one more bend.':left+' more bends.')
  };
 }
 if(exit)return {
  prepare:exit.first,
  look:staged??(lang==='pl'?'Podłączenie tej wiązki teraz zgasi część kryształów. Najpierw przygotuj wyjście.':
   'Connecting this beam now would darken some crystals. Build the exit first.'),
  reason:lang==='pl'?'Ten element przygotuje wyjście. Następny ruch doprowadzi do niego światło.':
   'This sets up the exit. The next move will connect the light.'
 };
 return {look:story.beats[index+1]?.[lang]};
}

export function colourCounts(pieces,result){
 return [1,2,4].map(color=>{
  const targets=pieces.filter(p=>p.type==='target'&&p.color===color);
  return targets.filter(p=>result.received.get(p.id)===color).length+'/'+targets.length;
 });
}
