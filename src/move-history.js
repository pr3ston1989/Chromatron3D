// A trace owns its received map. Keep that small result with the regular
// undo snapshot, never the segment list or any WebGL resources.
export function captureFrame(pieces,result){
 const complete=!result.truncated&&!result.unsupported.length;
 return {
  pieces:pieces.map(p=>({...p})),
  active:complete?result.active:null,
  received:complete?result.received:null
 };
}

// Transfer the intervening snapshots intact. Only the destination is
// installed on the actual board, even for a jump across a hundred moves.
export function takeSteps(source,destination,live,steps=1){
 if(!Number.isInteger(steps)||steps<1||steps>source.length)return null;
 destination.push(live);
 for(let i=1;i<steps;i++)destination.push(source.pop());
 return source.pop().pieces;
}

export function reached(frame,receiver){
 return frame.received!==null&&(frame.received.get(receiver.id)??0)===receiver.color;
}

export function timeline(past,live,future){
 const frames=[...past,live,...future.slice().reverse()];
 const now=past.length;
 let peak=null;
 for(const [i,frame] of frames.entries()){
  if(frame.active===null)continue;
  if(peak===null||frame.active>frames[peak].active||
    (frame.active===frames[peak].active&&Math.abs(i-now)<Math.abs(peak-now)))peak=i;
 }
 return {frames,now,peak};
}

// Look back first. When a player has undone a move, the next match may
// still be reachable by redo. Never infer a hit from an incomplete trace.
export function findHit({frames,now},receiver){
 for(let i=now;i>=0;i--)if(reached(frames[i],receiver))return i;
 for(let i=now+1;i<frames.length;i++)if(reached(frames[i],receiver))return i;
 return null;
}

export function targetChanges(receivers,from,to){
 if(!from.received||!to.received)return null;
 const gained=[],lost=[];
 for(const r of receivers){
  const before=reached(from,r),after=reached(to,r);
  if(before!==after)(after?gained:lost).push(r.id);
 }
 return {gained,lost};
}

// Rotating a tool while it is still in the tray is also an undoable edit.
// Such a step has no visible delta on the map, so describe it explicitly.
export function stepChanges(before,after){
 const changed=[];
 for(const [i,p] of after.pieces.entries()){
  const q=before.pieces[i];
  if(p.inTray!==q.inTray||p.x!==q.x||p.y!==q.y||p.rot!==q.rot)
   changed.push({from:q,to:p});
 }
 return changed;
}
