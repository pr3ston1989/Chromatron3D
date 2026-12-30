import {COUPLED_LEVELS as levels} from '../src/coupling.js';
import {trace} from '../src/optics.js';
import {distinctTurns} from '../src/bend-routes.js';
import {createPuzzlePieces,verifyPuzzleSolution} from '../src/puzzle-solver.js';
import {boardDraft} from '../src/continuation.js';
import {otherAngle} from '../src/mirror-links.js';
import {writeFileSync} from 'node:fs';

// Offline adversarial playtest. Remove two pieces, then try to recover
// by moving only one. Also test a free relocation and one linked turn.
// Recheck witnesses with the runtime verifier before reporting them.
function audit(level){
 if(!verifyPuzzleSolution(level,level.solution).valid)throw Error('Unverified route: '+level.title.en);
 const ps=createPuzzlePieces(level);
 const stock=level.solution.filter(m=>ps[m.index].inTray);
 const mounts=level.couplings.map(({a,b})=>[ps[a],ps[b]]);
 const targets=ps.filter(p=>p.type==='target'&&p.color);
 const reset=()=>{for(const m of level.solution)Object.assign(ps[m.index],m,{inTray:false})};
 const hits=r=>targets.filter(t=>r.received.get(t.id)===t.color).length;
 const initial=hits(trace(ps));
 let dialMax=initial,checks=0;
 function probe(){checks++;return trace(ps)}
 for(let n=0;n<8**mounts.length;n++){
  mounts.forEach(([a,b],i)=>{a.rot=(n>>3*i)&7;b.rot=otherAngle(a,a.rot)});
  dialMax=Math.max(dialMax,hits(probe()));
 }
 reset();
 const missing=stock.map(m=>{
  ps[m.index].inTray=true;
  const lost=targets.length-hits(probe());
  ps[m.index].inTray=false;
  return lost;
 });
 const res={checks,active:targets.length,initial,dialMax,missing,bypass:[],detours:[],alternatives:0};
 for(const omit of [null,...stock]){
  for(const src of stock){
   if(omit===src)continue;
   reset();
   if(omit)ps[omit.index].inTray=true;
   const candidate=ps[src.index];
   candidate.inTray=true;
   const occupied=new Set(ps.filter(p=>!p.inTray).map(p=>p.x+p.y*15));
   for(const pair of omit?[null]:[null,...mounts]){
    const base=pair?.[0].rot;
    for(let d=pair?1:0;d<(pair?8:1);d++){
     if(pair){pair[0].rot=(base+d)%8;pair[1].rot=otherAngle(pair[0],pair[0].rot)}
     const light=probe();
     const spaces=new Set(light.segments.map(s=>s.nx+15*s.ny));
     if(candidate.type==='mobileTeleporter'){
      for(const s of light.segments)if(ps.some(p=>!p.inTray&&p.type===candidate.type&&p.x===s.nx&&p.y===s.ny)){
       const dx=s.nx-s.x,dy=s.ny-s.y;
       for(let x=s.nx+dx,y=s.ny+dy;x>=0&&y>=0&&x<15&&y<15;x+=dx,y+=dy)spaces.add(x+15*y);
      }
     }
     candidate.inTray=false;
     for(const pos of spaces){
      if(occupied.has(pos))continue;
      candidate.x=pos%15;candidate.y=Math.floor(pos/15);
      for(let r=0;r<distinctTurns(candidate.type);r++){
       if(candidate.x===src.x&&candidate.y===src.y&&src.rot%distinctTurns(candidate.type)===r)continue;
       candidate.rot=r;
       if(!probe().won)continue;
       const route=boardDraft(ps);
       if(!verifyPuzzleSolution(level,route).valid)throw Error('invalid route');
       const step=route.find(p=>p.index===src.index);
       if(omit)res.bypass.push({omit:omit.index,step});
       else if(pair)res.detours.push({step,pair:pair[0].coupling.letter,rot:pair[0].rot});
       else res.alternatives++;
      }
     }
     candidate.inTray=true;
    }
    if(pair){pair[0].rot=base;pair[1].rot=otherAngle(pair[0],base)}
   }
  }
 }
 res.checks=checks;
 return res;
}
console.log('Level · initial/best with dials/light targets · losses per omission · bypasses · reroutes · relocations · checks');
const entries=levels.map((level,i)=>{
 const r=audit(level);
 console.log(i+1,level.title.pl,r.initial+'/'+r.dialMax+'/'+r.active,r.missing.join(','),r.bypass.length,r.detours.length,r.alternatives,r.checks);
 return r;
});
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(entries),{flag:'wx'});
const bypasses=entries.reduce((n,r)=>n+r.bypass.length,0);
console.log('Shortcuts',bypasses);
if(bypasses)process.exitCode=1;
console.log('Total checks',entries.reduce((n,r)=>n+r.checks,0));
