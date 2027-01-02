import {clockLabel,readRecord,totals} from './player-records.js';

export function renderRecords($,storage,entries,selected,language){
 const say=(pl,en)=>language==='pl'?pl:en;
 const data=totals(entries.map(e=>readRecord(storage,e.base)));
 const level=selected&&readRecord(storage,selected.base);
 function row(title,value){
  const line=document.createElement('div'),label=document.createElement('span'),count=document.createElement('strong');
  label.textContent=title;count.textContent=value;
  line.append(label,count);
  return line;
 }
 $('records-data').replaceChildren(
  row(say('Rozwiązane zagadki','Puzzles solved'),data.levels),
  row(say('Bez podpowiedzi','Without hints'),data.clean),
  row(say('Ruchy w ukończonych próbach','Moves in completed runs'),data.moves),
  row(say('Czas ukończonych prób','Time in completed runs'),clockLabel(data.ms))
 );
 $('records-badges').replaceChildren(...[
  [say('Pierwsze światło','First light'),data.levels,1],
  [say('Samodzielny optyk','Independent optician'),data.clean,10],
  [say('Mistrz wiązek','Beam master'),data.levels,50]
 ].map(([label,score,goal],i)=>{
  const unit=i===1?say('bez podpowiedzi','without hints'):say('zagadek','puzzles');
  const badge=row(label,Math.min(goal,score)+' / '+goal+' '+unit);
  if(score>=goal)badge.className='earned';
  return badge;
 }));
 $('records-stage').textContent=selected?.title??'';
 $('records-personal').replaceChildren();
 if(level?.best)$('records-personal').append(
  row(say('Najmniej ruchów','Fewest moves'),level.best),
  row(say('Najkrótszy czas','Fastest time'),clockLabel(level.fastest)));
 else $('records-personal').textContent=say('Brak rekordu dla tej zagadki.','No record for this puzzle yet.');
}
