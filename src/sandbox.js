import {validateLevels} from './levels.js';
import {trace} from './optics.js';
import {attachment,otherAngle} from './mirror-links.js';

const key=(x,y)=>15*y+x;
const at=(p,x,y)=>p.x===x&&p.y===y;
export const sandboxKey='chromatron-workbench-v1';
export function encodeScene(pieces){
 const pairs=[];
 const rows=pieces.map(({type,x,y,rot,color,link})=>{
  if(link!==undefined&&key(x,y)<link)pairs.push([key(x,y),link]);
  return [type,x,y,rot,color];
 });
 return JSON.stringify([{title:'Chromatron · Lab',pieces:rows,pairs}]);
}
export function decodeScene(text){
 if(typeof text!=='string'||text.length>64000)throw Error('Size');
 const pack=JSON.parse(text);
 if(!Array.isArray(pack)||pack.length!==1||!Array.isArray(pack[0]?.pieces)||pack[0].pieces.length>225)throw Error('Board');
 const [{pieces:rows}]=validateLevels([{pieces:pack[0].pieces}]);
 const pieces=rows.map(([type,x,y,rot,color])=>({type,x,y,rot,color}));
 const pairs=pack[0].pairs??[];
 if(!Array.isArray(pairs)||pairs.length>112)throw Error('Pairs');
 for(const pair of pairs){
  if(!Array.isArray(pair)||pair.length!==2)throw Error('Pair');
  const [a,b]=pair.map(k=>pieces.find(p=>key(p.x,p.y)===k));
  if(a===b||[a,b].some(p=>p?.type!=='mirror'||p.link!==undefined))throw Error('Mirror');
  a.link=pair[1];b.link=pair[0];
 }
 return pieces;
}

export function simulateScene(pieces){
 const couplings=[];
 for(const [a,p] of pieces.entries())if(p.link>key(p.x,p.y)){
  const b=pieces.findIndex(o=>key(o.x,o.y)===p.link);
  couplings.push({a,b,letter:String.fromCharCode(65+couplings.length%26),phase:(p.rot+pieces[b].rot)%8});
 }
 const saved=pieces.map((p,i)=>({...p,id:i+1,inTray:false,...attachment({couplings},i)}));
 return {saved,result:trace(saved)};
}

function remove(pieces,x,y){
 const k=key(x,y);
 return pieces.filter(p=>!at(p,x,y)&&p.link!==k);
}
export function editScene(pieces,x,y,action){
 const current=pieces.find(p=>at(p,x,y));
 if(action==='erase')return current?remove(pieces,x,y):pieces;
 if(typeof action==='number'){
  if(!current)return pieces;
  const rot=(current.rot+action+8)%8;
  const next=pieces.slice();
  next[pieces.indexOf(current)]={...current,rot};
  if(current.link!==undefined){
   const b=pieces.findIndex(p=>key(p.x,p.y)===current.link);
   const coupling={phase:(pieces[b].rot+current.rot)%8};
   next[b]={...pieces[b],rot:otherAngle({coupling},rot)};
  }
  return next;
 }
 const {type,rot,color,anchor}=action;
 if(type==='linkedMirror'){
  if(!anchor||at(anchor,x,y)||current||pieces.some(p=>at(p,anchor.x,anchor.y)))return pieces;
  return [...pieces,{type:'mirror',x:anchor.x,y:anchor.y,rot:anchor.rot,color:0,link:key(x,y)},
   {type:'mirror',x,y,rot,color:0,link:key(anchor.x,anchor.y)}];
 }
 return [...remove(pieces,x,y),{type,x,y,rot,color}];
}

export function workbench(){
 let board=[],undo=[],redo=[];
 return {
  get board(){return board},
  get canUndo(){return !!undo.length},get canRedo(){return !!redo.length},
  start(pieces){board=pieces;undo=[];redo=[]},
  edit(next){
   if(next===board||encodeScene(next)===encodeScene(board))return;
   undo.push(board);if(undo.length>100)undo.shift();
   board=next;redo=[];
  },
  back(){if(undo.length){redo.push(board);board=undo.pop()}},
  forward(){if(redo.length){undo.push(board);board=redo.pop()}}
 };
}
