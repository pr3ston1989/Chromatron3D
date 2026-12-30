import {DX,DY,trace} from './optics.js';

// Measure isolated ports with the same tracer used in play. In the lookup,
// each output band maps back to potential input bands and a physical angle.
// This is an ordering heuristic. Coupled rays and multi-input devices can
// only be certified by verifying the entire board in the forward direction.
const simple=new Set(['mirror','bender','dualReflector','quadBender','splitter','tangler','conduit','twister','starburst']);
const dispersive=new Set(['doppler','prism','filter','multiFilter','complementor']);
const laws=new Map();
// Only new placements may use a canonical orientation. Existing pieces
// always retain the actual angle chosen by the player.
const periods={dualReflector:4,quadBender:4,splitter:4,multiFilter:4,filter:4,complementor:2,mobileTeleporter:1};
export const distinctTurns=type=>periods[type]??8;
const kind=p=>p.type==='filter'?'filter'+p.color:p.type;
// The key does not supply energy. Both exits can only carry bands
// present on the main input. A left turn also requires the same band
// on the perpendicular key. Recheck the coupled inputs in trace().
const spectrum=Uint8Array.from([0,1,2,3,4,5,6,7]);
const switchPaths=[{back:2,turn:2,channels:spectrum},{back:0,turn:0,channels:spectrum}];
function incoming(p,game){
 if(p.type==='spectralSwitch')return switchPaths;
 if(!simple.has(p.type)&&!dispersive.has(p.type))return [];
 const key=kind(p)+':'+game;
 if(!laws.has(key)){
  const turns=new Map();
  for(const color of simple.has(p.type)?[7]:[1,2,4]){
   const laser={id:1,type:'laser',x:7,y:8,rot:0,color,sourceGame:game};
   for(let rot=0;rot<8;rot++){
    for(const s of trace([laser,{id:2,type:p.type,color:p.color,x:7,y:7,rot}]).segments){
     if(s.x!==7||s.y!==7)continue;
     const out=DX.findIndex((dx,d)=>dx===s.nx-7&&DY[d]===s.ny-7);
     const id=rot*8+out;
     if(!turns.has(id))turns.set(id,{back:(8-out)%8,turn:(rot+8-out)%8,channels:new Uint8Array(8)});
     const law=turns.get(id);
     for(let mask=1;mask<8;mask++)if(s.color&mask)law.channels[mask]|=color===7?mask:color;
    }
   }
  }
  laws.set(key,[...turns.values()]);
 }
 return laws.get(key);
}

// A receiver flooded with white light may have no missing channels.
// Follow the actual offending segment back to the first optic. Try a
// selective stop on that run before diverting a working upstream beam.
function* isolateSpectrum(pieces,layout,stock,cells,live,game,result){
 const filters=[...stock.values()].map(ids=>ids[0]).filter(i=>['filter','multiFilter'].includes(pieces[i].type));
 if(!filters.length)return;
 for(const p of pieces){
  if(p.type!=='target'||!((result.received.get(p.id)??0)&~p.color))continue;
  for(let d=0;d<8;d++){
   const mask=live[(p.y*15+p.x)*8+d];
   if(!(mask&~p.color)||!(mask&p.color))continue;
   for(let x=p.x-DX[d],y=p.y-DY[d];x>=0&&y>=0&&x<15&&y<15;x-=DX[d],y-=DY[d]){
    const cell=y*15+x;
    if(live[cell*8+d]!==mask)break;
    const piece=cells[cell];
    if(piece?.type==='target'||piece?.type==='occupiedSquare')continue;
    if(piece)break;
    for(const index of filters){
     for(const {turn,channels} of incoming(pieces[index],game)){
      const rot=(d+turn)%8;
      if(rot<distinctTurns(pieces[index].type)&&channels[p.color]&mask)
       yield [...layout,{index,x,y,rot}];
     }
    }
   }
  }
 }
}

function incidentLight(result){
 const live=new Uint8Array(225*8);
 for(const {x,y,nx,ny,color} of result.segments){
  const d=DX.findIndex((dx,i)=>dx===nx-x&&DY[i]===ny-y);
  if(d>=0)live[8*(nx+ny*15)+d]|=color;
 }
 return live;
}

// Order the last pair by the ports which see light now. Try a single
// absorbing orientation per cell as well: removing light is often useful.
// Coupled beams can reopen other ports; the general search remains below.
export function* litTurns(pieces,result,placements){
 const light=incidentLight(result);
 const game=Math.min(2,pieces[0]?.sourceGame||0);
 const dark=[];
 let blocked=false;
 for(const a of placements){
  const p=pieces[a.index],cell=(a.y*15+a.x)*8;
  if(!a.rot)blocked=false;
  let open;
  if(p.type==='mobileTeleporter')open=true;
  else if(p.type==='spectralSwitch'){
   open=light[cell+a.rot]&light[cell+(a.rot+6)%8];
  }else if(p.type==='logicGate'||p.type==='primaryLogicGate'){
   const shared=light[cell+(a.rot+7)%8]&light[cell+(a.rot+1)%8];
   open=shared&&(p.type==='logicGate'||!(shared&(shared-1)));
  }else{
   open=incoming(p,game).some(({turn,back,channels})=>{
    const d=(a.rot+8-turn+back)%8;
    return light[cell+d]&channels[7];
   });
  }
  if(open)yield a;
  else if(!blocked){dark.push(a);blocked=true}
 }
 yield*dark;
}

// Try positions which wake a dormant device, including a return to a
// splitter that is already lit from another direction. A single port may
// be feeding a control without illuminating any receiver on that leg.
export function* inletRoutes(pieces,layout,result){
 const live=incidentLight(result);
 const cells=new Array(225),stock=new Map();
 const used=new Set(layout.map(p=>p.index));
 const game=Math.min(2,pieces[0]?.sourceGame||0);
 for(const [index,p] of pieces.entries()){
  if(!p.inTray){cells[p.x+15*p.y]=p;continue}
  if(!used.has(index)&&!stock.has(kind(p)))stock.set(kind(p),index);
 }
 for(const m of layout)cells[m.x+15*m.y]={...pieces[m.index],...m};
 const scored=new Map();
 const partner=stock.get('mobileTeleporter');
 const ports=new Map();
 for(const {x,y,nx,ny} of result.segments){
  const cell=ny*15+nx;
  if(cells[cell])continue;
  const dir=DX.findIndex((v,d)=>v===nx-x&&DY[d]===ny-y);
  ports.set(cell*8+dir,{x:nx,y:ny,dir,cell});
  if(ports.size>=225)break;
 }
 const portal=t=>t?.type==='mobileTeleporter'||t?.type==='teleporter';
 for(const index of stock.values()){
  const p=pieces[index],laws=incoming(p,game);
  for(const {x,y,dir,cell} of ports.values()){
   const mask=live[cell*8+dir];
   if(p.type.endsWith('Gate')){
    // A gate with both inputs can drive a switch several bends away.
    // Test the live converging rays before speculative mirror placements.
    const rot=(dir+1)%8;
    if(mask&live[cell*8+(dir+2)%8]){
     scored.set((cell*8+rot)*pieces.length+index,{score:10,step:{index,x,y,rot}});
    }
    continue;
   }
   if(index===partner){
    // Light can enter on this tile even if a wall hides the other end.
    for(let a=x+DX[dir],b=y+DY[dir];a>=0&&a<15&&b>=0&&b<15;a+=DX[dir],b+=DY[dir]){
     if(!portal(cells[a+15*b]))continue;
     scored.set((cell*8)*pieces.length+index,{score:8,step:{index,x,y,rot:0}});
     break;
    }
   }
   for(const {turn,back,channels} of laws){
    const d=(dir+8-back)%8,rot=(d+turn)%8;
    if(rot>=distinctTurns(p.type)||!(channels[7]&mask))continue;
    const key=(cell*8+rot)*pieces.length+index;
    if(scored.has(key))continue;
    const split=p.type==='spectralSwitch';
    const control=split&&live[cell*8+(rot+6)%8];
    if(split&&!(control&mask))continue;
    let blocked=false;
    for(let a=x+DX[d],b=y+DY[d];a>=0&&a<15&&b>=0&&b<15;a+=DX[d],b+=DY[d]){
     const n=a+15*b,t=cells[n];
     if(!t||t.type==='target'||t.type==='occupiedSquare')continue;
     if(t.type==='wall'&&partner!==undefined&&Math.max(Math.abs(x-a),Math.abs(y-b))>1){blocked=true;continue}
     if(blocked&&!portal(t))break;
     const open=t.type==='spectralSwitch'?t.rot===d||(t.rot+6)%8===d:
      t.type.endsWith('Gate')?[1,7].includes((d+8-t.rot)%8):
      portal(t)||incoming(t,game).some(r=>(t.rot+r.back+8-r.turn)%8===d);
     if(open&&(!live[n*8+d]||split||dispersive.has(p.type))){
      const score=(blocked?8:0)+(split?5:0)+(live[n*8+d]?0:3)+(t.type==='spectralSwitch'?2:0);
      scored.set(key,{score,step:{index,x,y,rot}});
     }
     break;
    }
   }
  }
 }
 for(const {step} of [...scored.values()].sort((a,b)=>b.score-a.score))yield [...layout,step];
}

// Back-project missing bands from each receiver to a lit cell. Pockets
// behind a placed mirror are reachable. A wall is not. Enumerate one bend
// before two and three, keeping the player's optics at their exact poses.
// This is a shortlist, never a proof. A crossing beam could change upstream.
export function* bendRoutes(pieces,layout,result,limit=3){
 const game=Math.min(2,pieces[0]?.sourceGame||0);
 const cells=new Array(225),stock=new Map(),needs=[];
 for(const [index,p] of pieces.entries()){
  if(!p.inTray){
   cells[p.x+15*p.y]=p;
   if(p.type==='target'){
    const missing=p.color&~(result.received.get(p.id)??0);
    if(missing)for(let d=0;d<8;d++)needs.push({x:p.x,y:p.y,d,missing,tail:[]});
   }
  }else if((simple.has(p.type)||dispersive.has(p.type)||p.type==='spectralSwitch')&&!layout.some(m=>m.index===index)){
   if(!stock.has(kind(p)))stock.set(kind(p),[]);
   stock.get(kind(p)).push(index);
  }
 }
 if(!stock.size)return;
 for(const p of layout)cells[p.x+15*p.y]={...pieces[p.index],...p};
 const live=incidentLight(result);
 // A working switch can simultaneously remove an excess colour from
 // one target and feed a dark side branch. Prefer live intersections.
 const index=stock.get('spectralSwitch')?.[0];
 if(index!==undefined)for(let cell=0;cell<225;cell++){
  if(cells[cell])continue;
  for(let rot=0;rot<8;rot++){
   const main=live[cell*8+rot],key=live[cell*8+(rot+6)%8];
   if((main&key)&&(main&~key))yield [...layout,{index,x:cell%15,y:Math.floor(cell/15),rot}];
  }
 }
 yield*isolateSpectrum(pieces,layout,stock,cells,live,game,result);
 // Bound the reverse flood independently of the verification budget.
 // At a given depth a port needs to be expanded only once for a given
 // suffix and colour. Two turns using the same part can hit different goals.
 const available=[...stock.values()].reduce((n,list)=>n+list.length,0);
 const maxTurns=Math.min(available,limit);
 let front=needs;
 let visits=0;
 for(let depth=1;depth<=maxTurns&&front.length;depth++){
  const next=[],expanded=new Set();
  for(let i=0;i<front.length;i++){
   const {x,y,d,missing,tail}=front[i];
   const u=x-DX[d],v=y-DY[d],cell=u+15*v;
   if(u<0||u>=15||v<0||v>=15||tail.some(p=>p.x===u&&p.y===v))continue;
   if(++visits>12500)return;
   const key=(cell*8+d)*8+missing+':'+tail.map(p=>(p.index*225+p.x+15*p.y)*8+p.rot).join(',');
   if(expanded.has(key))continue;
   expanded.add(key);
   const p=cells[cell];
   if(!p||p.type==='target'||p.type==='occupiedSquare'){
    front.push({x:u,y:v,d,missing,tail});
   }
   if(p){
    if(p.type==='teleporter'||p.type==='mobileTeleporter'){
     // Invert the nearest portal jump without placing anything inside it.
     for(let a=u-DX[d],b=v-DY[d];a>=0&&b>=0&&a<15&&b<15;a-=DX[d],b-=DY[d]){
      const t=cells[a+b*15]?.type;
      if(t==='teleporter'||t==='mobileTeleporter'){
       front.push({x:a,y:b,d,missing,tail});
       break;
      }
     }
    }
    if(p.type==='spectralSwitch'&&(p.rot+6)%8===d){
     front.push({x:u,y:v,d,missing,tail});
    }
    if((p.type==='logicGate'||p.type==='primaryLogicGate')&&p.rot===d){
     for(const delta of [1,7])front.push({x:u,y:v,d:(d+delta)%8,missing,tail});
    }
    for(const {back,turn,channels} of incoming(p,game)){
     if(channels[missing]&&(turn+d)%8===p.rot)front.push({x:u,y:v,d:(d+back)%8,missing:channels[missing],tail});
    }
    continue;
   }
   for(const ids of stock.values()){
    const index=ids.find(id=>!tail.some(p=>p.index===id));
    if(index===undefined)continue;
    for(const {back,turn,channels} of incoming(pieces[index],game)){
     const dir=(d+back)%8,rot=(d+turn)%8,required=channels[missing];
     if(!required||rot>=distinctTurns(pieces[index].type))continue;
     const connected=live[cell*8+dir]&required;
     if(!connected&&(depth===maxTurns||next.length>=4500))continue;
     const route=[{index,x:u,y:v,rot},...tail];
     if(connected)yield [...layout,...route];
     if(depth<maxTurns&&next.length<4500)next.push({x:u,y:v,d:dir,missing:required,tail:route});
    }
   }
  }
  front=next;
 }
}
