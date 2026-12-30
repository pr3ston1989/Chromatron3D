// The sum of the two dial angles is invariant, including across 0°.
export function attachment(level,index){
 const pair=level.couplings?.find(p=>p.a===index||p.b===index);
 if(!pair)return {};
 const {letter,a,b,phase}=pair;
 return {inTray:false,coupling:{letter,phase,peer:index===a?b:a}};
}
export function otherAngle(part,rot){
 return (part.coupling.phase+8-rot)%8;
}
export function validPairs(level,parts){
 return !level.couplings||level.couplings.every(({a,b,phase})=>
  [a,b].every(i=>parts[i]&&!parts[i].inTray&&parts[i].x===level.pieces[i][1]&&parts[i].y===level.pieces[i][2])&&
  (parts[a].rot+parts[b].rot)%8===phase);
}

// For a chosen pair setting, hand the existing route planner only the
// loose optics. Preserve all IDs, so it can still follow real ray segments.
export function lockPairs(level,route){
 const fixed=new Set(level.couplings.flatMap(p=>[p.a,p.b]));
 const loose=moves=>moves.filter(m=>!fixed.has(m.index));
 const pieces=level.pieces.map(([type,x,y,rot,c],i)=>fixed.has(i)
  ?['mountedMirror',x,y,route.find(m=>m.index===i)?.rot??rot,c]:level.pieces[i]);
 return {...level,couplings:null,linkedStudy:true,pieces,solution:loose(level.solution)};
}
