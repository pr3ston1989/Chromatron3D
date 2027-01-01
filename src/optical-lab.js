import {trace,DX,DY} from './optics.js';
import {CLASSIC_TYPE_NAMES} from './classic-pieces.js';

export const labTypes=['mirror','filter','splitter','prism','spectralSwitch','linkedMirror',
 ...CLASSIC_TYPE_NAMES.slice(1).filter(t=>!['mirror','filter','splitter','prism'].includes(t))];
const orientation={mirror:1,splitter:1,bender:1,spectralSwitch:2,logicGate:2,
 primaryLogicGate:2,conduit:2,dualReflector:1,linkedMirror:1};
export function preset(type){
 return {type,rot:orientation[type]??0,color:['doppler','complementor','tangler'].includes(type)?1:7,second:1};
}

// Independent IDs and measurements. Even if the real board is mid-move,
// none of its pieces, receiver readings or solution data are accessed.
export function experiment({type,rot,color,second},game){
 const pieces=[];
 function add(kind,x,y,angle,c=0){
  pieces.push({id:pieces.length+1,type:kind,x,y,rot:angle,color:c,inTray:false,sourceGame:game});
 }
 const pair=type==='linkedMirror',gate=type==='logicGate'||type==='primaryLogicGate';
 const model=pair?'mirror':type;
 const adjustable=['filter','target','logicGate','primaryLogicGate','spectralSwitch'].includes(type);
 if(pair){
  add('mirror',5,5,rot);
  add('mirror',9,9,(12-rot)%8);
  add('laser',1,5,2,color);
  add('laser',13,9,6,color);
 }else{
  add(model,7,7,rot,type==='laser'?color:['filter','target'].includes(type)?second:0);
  if(gate){
   add('laser',2,12,1,color);
   add('laser',2,2,3,second);
  }else if(type!=='laser')add('laser',1,7,2,color);
  if(type==='spectralSwitch')add('laser',7,13,0,second);
  if(model==='teleporter'||model==='mobileTeleporter')add('teleporter',11,7,0);
 }
 const result=trace(pieces),rays=new Map();
 for(const s of result.segments){
  const origin=pieces.find(p=>p.x===s.x&&p.y===s.y);
  if(!origin||(origin.type==='laser'&&model!=='laser'))continue;
  const dir=DX.findIndex((x,i)=>x===s.nx-s.x&&DY[i]===s.ny-s.y);
  const k=origin.id*8+dir;
  rays.set(k,{dir,color:(rays.get(k)?.color??0)|s.color});
 }
 return {saved:pieces,result,adjustable,model,outputs:[...rays.values()]};
}
