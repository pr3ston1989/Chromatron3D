// Witnesses for detours in Paradox. Each replaces two instruments in
// the reference by one or two new poses. Entries are [stage, old slots,
// poses [slot,x,y,rotation], playable pivots as a bit mask]. The unplayed
// partner is never given to the hint worker.
import {PARADOX_LEVELS} from '../src/paradox.js';
import {fitsRoute} from '../src/continuation.js';
import {verifyPuzzleSolution} from '../src/puzzle-solver.js';
import assert from 'node:assert/strict';

const substitutions=[
 [5,7,8,[[8,1,10,4],[7,5,14,2]],3],
 [9,4,5,[[5,11,13,1],[4,11,10,7]],3],
 [9,7,8,[[8,0,10,3],[7,0,5,5]],3],
 [11,5,6,[[6,12,3,1]],1],
 [11,5,7,[[5,10,12,2],[7,12,3,1]],3],
 [11,7,8,[[8,10,12,1],[7,9,12,3]],3],
 [11,4,5,[[4,12,3,1],[5,4,2,5]],3],
 [11,5,8,[[8,12,3,1],[5,10,12,2]],3],
 [12,1,2,[[2,8,3,5],[1,11,3,1]],3],
 [12,0,4,[[4,3,7,7],[0,8,5,6]],3],
 [12,1,5,[[5,7,2,2],[1,7,1,7]],3],
 [15,5,6,[[6,10,14,1],[5,1,14,3]],3],
 [17,3,4,[[4,10,4,0],[3,9,3,6]],3],
 [17,5,6,[[6,4,7,5],[5,13,7,7]],3],
 [20,5,6,[[6,8,12,1],[5,2,12,3]],3],
 [21,4,5,[[5,3,0,5],[4,4,0,7]],3],
 [23,6,7,[[7,4,3,5],[6,4,13,3]],3],
 [25,5,6,[[6,14,7,7],[5,14,10,1]],3],
 [31,1,4,[[1,8,11,0],[4,7,7,0]],3],
 [31,0,4,[[0,8,11,0],[4,3,7,0]],3],
 [32,4,9,[[9,1,7,0],[4,0,8,4]],2],
 [39,7,8,[[8,7,3,1],[7,7,2,7]],3],
 [40,7,8,[[8,4,4,5],[7,8,4,7]],3],
 [40,5,6,[[6,10,8,1],[5,4,8,3]],3],
 [41,7,8,[[8,7,4,7],[7,2,4,5]],3],
 [42,7,8,[[8,6,12,1],[7,3,12,3]],3],
 [43,5,6,[[6,4,12,3],[5,8,12,1]],3],
 [45,11,12,[[11,4,4,1],[12,11,4,1]],3],
 [47,14,15,[[15,5,9,5],[14,8,9,7]],3]
];

export function* paradoxDetours(){
 const options=[];
 for(const [number,left,right,poses,mask] of substitutions){
  const level=PARADOX_LEVELS[number-1],s=level.solution;
  const replace=[s[left],s[right]];
  const spare=s.filter(m=>!replace.includes(m));
  const edits=poses.map(([slot,x,y,rot])=>({index:s[slot].index,x,y,rot}));
  const full=spare.concat(edits);
  assert.ok(verifyPuzzleSolution(level,full).valid,'broken detour '+number);
  const order=m=>(m.index+number-1)*31%67;
  for(const [i,pivot] of edits.entries()){
   if(!(mask&(1<<i)))continue;
   const draft=[pivot,...spare.slice().sort((a,b)=>order(a)-order(b)).slice(4)];
   assert.ok(!fitsRoute(level,draft,s)&&fitsRoute(level,draft,full));
   options.push({number,pivot,edits,replace});
   yield {level,number,draft,solution:full,missing:full.length-draft.length};
  }
 }
 // The player can also start two independent detours before completing
 // either one. Only combine edits after verifying the joint circuit.
 for(const [i,a] of options.entries())for(const b of options.slice(i+1)){
  if(a.number!==b.number||a.replace.some(p=>b.replace.includes(p)))continue;
  const number=a.number,level=PARADOX_LEVELS[number-1];
  const rest=level.solution.filter(p=>!a.replace.includes(p)&&!b.replace.includes(p));
  const full=[...a.edits,...b.edits,...rest];
  if(!verifyPuzzleSolution(level,full).valid)continue;
  const draft=[a.pivot,b.pivot,...rest.slice(2)];
  assert.ok(fitsRoute(level,draft,full));
  yield {level,number,draft,solution:full,missing:full.length-draft.length,double:true};
 }
}
