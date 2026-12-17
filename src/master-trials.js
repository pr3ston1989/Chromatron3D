// Five independent, hand-routed boards. The solution uses zero-based cells
// and clockwise eighth-turns. Never seed the tray with solved poses.
import {validateLevels} from './levels.js';

const text=(pl,en)=>({pl,en});
const laser=(x,y,d,c)=>['laser',x,y,d,c];
const goal=(x,y,c)=>['target',x,y,0,c];
const fixed=(type,x,y)=>[type,x,y,0,0];
function trial(title,description,world,difficulty,board,route,hints){
 const pieces=board.slice();
 const solution=route.map(([type,x,y,rot])=>{
  const index=pieces.length;
  let slot=0;
  while(pieces.some(row=>row[1]===slot%15&&row[2]===Math.floor(slot/15)))slot++;
  pieces.push([type,slot%15,Math.floor(slot/15),0,0]);
  return {index,x,y,rot};
 });
 return {title,description,world,difficulty,pieces,solution,hints,startMovablesInTray:true,
  mechanics:[...new Set(route.map(row=>row[0]))]};
}

const trials=[
 trial(text('Wspólny zawias','Shared hinge'),
  text('Trzy lasery, jeden biały kryształ. Zachowaj czystą czerwień na dolnym torze.',
       'Three lasers, one white crystal. Keep the lower route pure red.'),'shipyard',4,[
   laser(0,1,2,4),laser(0,3,2,1),laser(14,9,6,2),
   goal(2,1,7),goal(4,2,6),goal(7,3,6),goal(9,6,6),goal(12,9,6),
   goal(4,7,1),goal(6,9,1),goal(9,11,1),goal(5,12,1),goal(2,6,1)
  ],[
   ['dualReflector',4,1,3],['dualReflector',4,3,3],['dualReflector',9,3,3],
   ['dualReflector',9,9,3],['mirror',4,9,3],['mirror',9,12,1],['mirror',2,12,3]
  ],[
   text('Każdy turkusowy kryształ potrzebuje zieleni i błękitu. Spróbuj przejść przez wszystkie cztery jednym szlakiem w przeciwnych kierunkach.',
        'Each cyan crystal needs green and blue. Try passing through all four on one route in opposite directions.'),
   text('Zejdź błękitem z górnego rzędu do wysokości czerwonego lasera. W tym samym zakręcie druga strona lustra musi skierować czerwień w dół.',
        'Bring blue down to the level of the red laser. At that bend the other face of the mirror must send red downwards.'),
   text('Zamknij dolny objazd czerwieni tak, aby wróciła pionowo do białego kryształu.',
        'Finish the lower red detour by sending red straight up into the white crystal.')
  ]),
 trial(text('Trzy sumy','Three sums'),
  text('Z jednego źródła uzyskaj każdą parę kolorów i odtwórz biel.',
       'Make every pair of colours from one source and reconstruct white.'),'grotto',4,[
   laser(6,1,6,7),fixed('wall',6,2),fixed('wall',4,2),fixed('wall',7,5),
   goal(7,4,4),goal(5,7,1),goal(7,6,2),goal(5,10,3),
   goal(10,9,6),goal(10,12,5),goal(13,12,7),goal(2,13,2)
  ],[
   ['mirror',1,1,5],['mirror',1,4,3],['prism',5,4,0],
   ['splitter',8,7,0],['splitter',10,4,3],['mirror',13,4,7],['mirror',5,12,3]
  ],[
   text('Biały kryształ ma dostać trzy osobne kolory. Cofnij się od niego po przekątnej do zielonego kryształu i przedłuż tę linię.',
        'White needs three separate colours. Trace the diagonal back from white through green and extend it.'),
   text('Wprowadź biel do pryzmatu z lewej. Skopiuj zieloną przekątną w stronę żółtego kryształu, a błękit rozdziel między dwie kolumny.',
        'Feed the prism from the left. Branch the green diagonal towards yellow and share blue between two columns.'),
   text('Czerwień ma przeciąć odnogę zieleni przed skrętem, a odnogę błękitu po skręcie.',
        'Red must cross the green branch before turning and the blue branch after turning.')
  ]),
 trial(text('Potrójne weto','Triple veto'),
  text('Trzy źródła świecą parami barw. Wydobądź z nich trzy czyste składowe.',
       'Each source emits a pair of colours. Extract three pure channels.'),'forge',5,[
   laser(0,11,2,5),laser(14,10,6,3),laser(6,14,1,6),
   fixed('starburst',7,13),fixed('wall',7,12),
   goal(5,5,1),goal(5,9,4),goal(10,8,2),goal(7,7,5),goal(8,6,6),
   goal(3,12,6),goal(12,11,6),goal(1,7,5),goal(13,6,3),goal(7,1,3)
  ],[
   ['splitter',1,11,1],['splitter',13,10,3],['mirror',1,3,5],
   ['mirror',13,1,7],['mirror',3,1,5],['mirror',3,13,3],['mirror',12,13,1],
   ['logicGate',3,3,3],['logicGate',3,11,1],['logicGate',12,10,7]
  ],[
   text('Do każdej bramki muszą dotrzeć dwie różne pary barw. Które dwie pary mają wspólną tylko czerwień?',
        'Each gate needs two different colour pairs. Which two pairs share only red?'),
   text('Skieruj oba poziome promienie z rozbłysku w górę. Spotkają tam wiązki laserów. Ich kopie poprowadź na górę do trzeciej bramki.',
        'Turn both horizontal starburst outputs upwards to meet the original laser beams. Route copies of those lasers to a third gate at the top.'),
   text('Niebieska przekątna musi przeciąć zarówno czerwoną, jak i zieloną. Te dwa skrzyżowania dają magentę i turkus.',
        'The blue diagonal must cross both red and green. These intersections produce magenta and cyan.')
  ]),
 trial(text('Zegar pływów','Tidal clock'),
  text('Zgraj dwie zmiany barwy. Na końcu obie wiązki mają wspólnie zasilić turkusowy kryształ.',
       'Synchronise two colour shifts. Both beams must meet at the cyan crystal.'),'abyss',5,[
   laser(0,8,2,1),fixed('teleporter',7,5),fixed('teleporter',7,2),fixed('twister',7,1),
   goal(7,6,1),goal(7,10,1),goal(5,1,2),goal(4,1,2),goal(9,12,4),goal(10,12,4),
   goal(2,3,4),goal(7,4,4),goal(12,8,2),goal(12,4,6)
  ],[
   ['tangler',7,8,0],['mirror',7,12,3],['doppler',6,1,4],['doppler',11,12,4],
   ['mirror',2,1,5],['mirror',12,12,1],['mirror',2,4,3]
  ],[
   text('Licz kroki obu promieni od chwili splątania. Przeskok między portalami nie zużywa kroków na pola pomiędzy nimi.',
        'Count steps on both rays from the moment they become linked. A portal jump spends no steps crossing the intervening cells.'),
   text('Gdy górny promień opuszcza wirnik, dolny powinien właśnie skręcać w prawo. Jeden Doppler wystarczy, by nadać im dwie różne barwy.',
        'When the upper ray leaves the twister, the lower one should be turning right. One Doppler shift is enough to give them two different colours.'),
   text('Po minięciu obu par kryształów zamień miejscami zieleń i błękit drugą zmianą Dopplera.',
        'After both pairs of crystals, exchange green and blue with the second Doppler shift.')
  ]),
 trial(text('Wieczne południe','Perpetual noon'),
  text('Jeden czerwony laser ma zasilić cztery białe kryształy i całą paletę po prawej.',
       'One red laser must power four white crystals and the palette on the right.'),'sanctuary',5,[
   laser(3,0,4,1),goal(1,3,7),goal(3,6,7),goal(6,10,7),goal(9,7,7),
   goal(12,10,4),goal(12,11,2),goal(11,12,1),goal(13,12,6),goal(13,14,5),
   fixed('wall',6,6),fixed('wall',6,7),fixed('wall',7,6)
  ],[
   ['splitter',3,3,1],['doppler',3,8,2],['mirror',3,10,3],['splitter',9,10,1],
   ['mirror',9,3,7],['prism',11,10,0],['mirror',13,10,7],['mirror',11,14,3]
  ],[
   text('Po jednym przejściu przez Dopplera masz tylko jeden kolor. Co się stanie, jeśli ten sam promień przejdzie przez niego jeszcze dwa razy?',
        'One pass through the Doppler gives just one colour. What if the same ray went through it twice more?'),
   text('Pierwszy rozdzielacz musi wpuścić czerwony promień z góry i zawrócić światło wracające z prawej na tę samą trasę. Drugim wyprowadź kopię na prawo.',
        'The first splitter must admit red from above and turn light returning from the right onto the same route. Use the other splitter to tap the circuit on the right.'),
   text('Przepuść wszystkie trzy obiegi przez jeden pryzmat. Zieleń wyjdzie ukośnie, a skrajne kolory spotkają się na dole.',
        'Send all three passes through one prism. Green leaves diagonally and the outer colours meet at the bottom.')
  ])
];

export const MASTER_WORLDS=trials.map(level=>level.world);
export const MASTER_LEVELS=validateLevels(trials);

// Keep the opening riddle separate from the late-game observation.
// Test actual light, so an alternative valid route counts too.
export function masterClue(level,pieces,result,step){
 const index=MASTER_LEVELS.indexOf(level);
 if(index<0||step>2)return null;
 if(level.solution.every(({index})=>pieces[index].inTray))return level.hints[step-1];
 if(step!==1)return null;
 const light=(x,y)=>result.received.get(pieces.find(p=>p.type==='target'&&p.x===x&&p.y===y).id)||0;
 const ready=[
  ()=>light(4,7)===1&&light(6,9)===1&&!(light(2,1)&1),
  ()=>light(5,7)===1&&light(7,6)===2&&(light(5,10)!==3||light(10,12)!==5),
  ()=>light(5,9)===4&&(light(7,7)!==5||light(8,6)!==6),
  ()=>light(4,1)===2&&light(10,12)===4&&(light(2,3)===2||light(12,8)===4),
  ()=>light(6,10)===7&&light(9,7)===7&&light(12,11)!==2
 ];
 return ready[index]()?level.hints[2]:null;
}
