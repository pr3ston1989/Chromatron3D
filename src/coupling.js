import {validateLevels} from './levels.js';
import {movable} from './optics.js';
import {circuits} from './coupling-circuits.js';
import {lessons} from './coupling-lessons.js';

const codes={L:'laser',m:'mirror',d:'doppler',s:'splitter',f:'filter',c:'complementor',
 p:'prism',j:'mobileTeleporter',v:'spectralSwitch',h:'tangler',w:'wall',g:'logicGate',
 q:'primaryLogicGate',k:'starburst',b:'bender',u:'multiFilter'};
const hex=digit=>parseInt(digit,16);
const text=(pl,en)=>({pl,en});
const rule=text('Lustra z tą samą literą obracają się w przeciwnych kierunkach. Możesz obracać dowolne z nich, ale nie możesz ich przenieść.',
 'Mirrors with the same letter turn in opposite directions. Turn either one. Their bases stay fixed.');
const worlds=['observatory','heliostat','grotto','frost','forge','abyss','shipyard','sanctuary'];
export const COUPLED_WORLDS=circuits.map((_,i)=>worlds[(i+2*Math.floor(i/8))%8]);

function circuit([layout,targets,start],number){
 const [pl,en,look,observe,tryIt,experiment]=lessons[number];
 const pieces=[],solution=[],pairs={},stock=[];
 for(const [code,a,b,d='0',c='0'] of layout.split(' ')){
  const linked=/^[A-C]$/.test(code),type=linked?'mirror':codes[code];
  const x=hex(a),y=hex(b),rot=Number(d),color=Number(c);
  if(linked){
   (pairs[code]??=[]).push(pieces.length);
   solution.push({index:pieces.length,x,y,rot});
  }else if(movable.has(type)){
   stock.push({type,x,y,rot,color});
   continue;
  }
  pieces.push([type,x,y,rot,color]);
 }
 const couplings=Object.keys(pairs).sort().map((letter,i)=>{
  const [a,b]=pairs[letter],phase=(pieces[a][3]+pieces[b][3])%8;
  pieces[a][3]=Number(start[i]);
  pieces[b][3]=(phase+8-pieces[a][3])%8;
  return {letter,a,b,phase};
 });
 for(const [x,y,c] of targets.split(' '))pieces.push(['target',hex(x),hex(y),0,Number(c)]);
 // Inventory order and unused coordinates must not reveal the solution.
 let slot=0;
 for(const {type,x,y,rot,color} of stock.sort((l,r)=>l.type.localeCompare(r.type))){
  while(pieces.some(row=>row[1]===slot%15&&row[2]===Math.floor(slot/15)))slot++;
  solution.push({index:pieces.length,x,y,rot});
  pieces.push([type,slot%15,Math.floor(slot/15),0,color]);
 }
 const [level]=validateLevels([{title:text(pl,en),description:rule,difficulty:5,pieces,solution,
  hints:[text(look,observe),text(tryIt,experiment)],startMovablesInTray:true,
  mechanics:[...new Set(['mirror',...stock.map(p=>p.type)])]}]);
 return {...level,couplings};
}
export const COUPLED_LEVELS=circuits.map(circuit);
