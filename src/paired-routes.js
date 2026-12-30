// A corner can slide to the opposite side of the rectangle spanned by
// two loose mirrors. The old incident arms can then exchange destinations.
// Do not assume it works: obstructions, mirror backs, filter colours and
// control signals are all rechecked in the full optical engine.
const sameCell=(p,m)=>p.x===m.x&&p.y===m.y;

export function changedDial(level,draft){
 return level.couplings.some(({a})=>{
  const dial=draft.find(m=>m.index===a);
  return dial&&dial.rot!==level.pieces[a][3]&&dial.rot!==level.solution.find(m=>m.index===a).rot;
 });
}

export function* swappedCorners(level,loose,reference,allowDialOnly){
 const elbows=reference.filter(m=>level.pieces[m.index][0]==='mirror'&&m.rot%2===1);
 const live=loose.filter(m=>level.pieces[m.index][0]==='mirror');
 const pinned=elbows.filter(m=>live.some(p=>sameCell(p,m)&&p.rot===m.rot));
 const choices=[];
 for(const [i,l] of elbows.entries()){
  if(pinned.includes(l))continue;
  for(const r of elbows.slice(i+1)){
   if(pinned.includes(r)||l.x===r.x||l.y===r.y)continue;
   for(const axis of ['x','y']){
    const flip=(a,b)=>({...a,[axis]:b[axis],rot:((axis==='x'?12:8)-a.rot)%8});
    const p=flip(l,r),q=flip(r,l);
    const matches=live.filter(m=>sameCell(m,p)||sameCell(m,q));
    if(!matches.length&&!allowDialOnly)continue;
    if(matches.some(m=>m.rot!==(sameCell(m,p)?p:q).rot))continue;
    const route=reference.map(m=>m===l?p:m===r?q:m);
    if(new Set(route.map(m=>m.y*15+m.x)).size<route.length)continue;
    choices.push({route,matched:matches.length});
   }
  }
 }
 yield* choices.sort((a,b)=>b.matched-a.matched);
}

// A 180° change in a reflected path corresponds to two detents of a
// mirror. Consider independent quarter turns on each shaft, preferring
// settings the player has already reached. The two end angles are never
// guessed independently, including for nonzero initial phase offsets.
export function nearbyDials(level,live,reference){
 const options=level.couplings.map(({a,b,phase})=>{
  const base=reference.find(m=>m.index===a);
  const peer=reference.find(m=>m.index===b);
  const current=live.find(m=>m.index===a);
  return [0,2,6].map(delta=>{
   const rot=(base.rot+delta)%8;
   const keep=rot===current.rot;
   return {
    cost:keep?0:delta?3:2,
    preserved:!!delta&&keep&&rot!==level.pieces[a][3],
    pair:[{...base,rot},{...peer,rot:(8+phase-rot)%8}]
   };
  });
 });
 let layouts=[{cost:0,preserved:false,mounts:[]}];
 for(const choices of options){
  layouts=layouts.flatMap(({cost,mounts,preserved})=>choices.map(opt=>({
   mounts:[...mounts,...opt.pair],cost:cost+opt.cost,preserved:preserved||opt.preserved
  })));
 }
 return layouts.sort((a,b)=>a.cost-b.cost);
}
