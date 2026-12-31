import {createPuzzlePieces} from '../src/puzzle-solver.js';
import {createHintBook,preparedRoutes} from '../src/hint-book.js';
import {contextualHint} from '../src/hint-assistant.js';
import {trace} from '../src/optics.js';
import {MASTER_LEVELS} from '../src/master-trials.js';
import {PARADOX_LEVELS} from '../src/paradox.js';
import {COUPLED_LEVELS} from '../src/coupling.js';

const prepare=[],update=[];
// Measure one exact hint at a time, never an aggregate "freeze". Exclude
// board physics shared with normal play, WebGL drawing and DOM updates.
// Run with node scripts/measure-hint-times.mjs on an otherwise idle machine.
let skipped=0;
function sample(hist,fn){
 const t=performance.now();
 const value=fn();
 hist.push(performance.now()-t);
 return value;
}
for(const [id,pack] of Object.entries({master:MASTER_LEVELS,paradox:PARADOX_LEVELS,coupling:COUPLED_LEVELS})){
 for(const [index,level] of pack.entries()){
  const routes=preparedRoutes(level,id,index);
  for(const [k,moves] of routes.entries()){
   for(const count of [1,3]){
    const pieces=createPuzzlePieces(level);
    const skip=new Set(moves.filter(m=>!pieces[m.index].coupling).slice(-count));
    for(const m of moves)if(!skip.has(m))Object.assign(pieces[m.index],m,{inTray:false});
    const result=trace(pieces);
    if(result.won){skipped++;continue}
    const attempt=createHintBook(level,id,index);
    const hint=sample(prepare,()=>{
      const r=attempt.select(pieces);
      return contextualHint(level,pieces,3,'pl',r.moves,result,r.alternative,r.check);
    });
    if(!hint.verified||!hint.instruction)throw Error([id,index,k,count]);
    // Place a withheld instrument one turn from its goal. The pinned guide
    // must keep its route even if this turn changes the entire beam path.
    const step=[...skip].find(t=>pieces[t.index].type!=='mobileTeleporter');
    if(!step)continue;
    const adjusted=pieces.map(p=>({...p}));
    Object.assign(adjusted[step.index],step,{inTray:false,rot:(step.rot+1)%8});
    const changed=trace(adjusted);
    if(changed.won)continue;
    const follow=sample(update,()=>{
      const route=attempt.current();
      return contextualHint(level,adjusted,3,'pl',route.moves,changed,route.alternative,route.check);
    });
    if(!follow.verified||!follow.instruction)throw Error([id,index,k,count,'update']);
   }
  }
 }
}
console.log('Already solved before asking:',skipped);
for(const [mode,times] of Object.entries({prepare,update})){
 times.sort((a,b)=>a-b);
 if(!times.length)throw Error('Missing samples for '+mode);
 const percentile=f=>times[Math.ceil(f*times.length)-1].toFixed(3);
 console.log(mode+' · '+times.length+' samples in ms',
  {median:percentile(.5),p95:percentile(.95),p99:percentile(.99),max:percentile(1)});
}
