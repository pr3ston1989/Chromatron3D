import {movable} from './optics.js';

const loose=p=>p&&movable.has(p.type)&&!p.coupling;

// A swap only combines legal moves. No mounted or linked instrument
// may be lifted, even when it is on the receiving end of a tray drop.
export function canExchange(a,b){
 return !!(loose(a)&&loose(b)&&a!==b&&!b.inTray&&
  (a.type!==b.type||a.color!==b.color||a.rot!==b.rot));
}

// Return the same two position changes for a preview and the atomic edit.
// In particular, keep the displaced optic's own angle when stowing it.
export function exchangePositions(a,b){
 if(!canExchange(a,b))return null;
 return [{x:b.x,y:b.y,inTray:false},a.inTray?{inTray:true}:{x:a.x,y:a.y,inTray:false}];
}

export function describeExchange(changes){
 if(changes.length!==2)return null;
 const [a,b]=changes;
 const same=(p,q)=>!p.inTray&&!q.inTray&&p.x===q.x&&p.y===q.y;
 const pair=(enter,leave)=>enter.from.inTray&&leave.to.inTray&&same(enter.to,leave.from);
 if(pair(a,b))return [a.to,b.to];
 if(pair(b,a))return [b.to,a.to];
 if(same(a.to,b.from)&&same(b.to,a.from))return [a.to,b.to];
 return null;
}
