// Independent, hand-routed boards. The solution uses zero-based cells
// and clockwise eighth-turns. Never seed the tray with solved poses.
import {validateLevels} from './levels.js';
import {challengeRoute} from './challenge-route.js';
import {packFingerprint} from './hint-economy.js';
import {COUPLED_LEVELS,COUPLED_PROGRESS_ID} from './coupling.js';
import {PARADOX_LEVELS,PARADOX_PROGRESS_ID} from './paradox.js';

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
       'Three lasers, one white crystal. Keep the lower route pure red.'),'japan',4,[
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
       'Make every pair of colours from one source and reconstruct white.'),'greece',4,[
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
       'Each source emits a pair of colours. Extract three pure channels.'),'rome',5,[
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
       'Synchronise two colour shifts. Both beams must meet at the cyan crystal.'),'nordic',5,[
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
       'One red laser must power four white crystals and the palette on the right.'),'japan-dusk',5,[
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
  ]),
 trial(text('Jedna przesłona','One aperture'),
  text('Wyprowadź z bieli trzy czyste barwy. Na obrzeżach mają się spotkać parami.',
       'Draw three pure colours from white. Bring them together in pairs along the edges.'),'greece-dusk',5,[
   laser(14,2,6,7),goal(10,2,7),goal(12,5,7),
   goal(5,7,4),goal(7,9,1),goal(9,9,2),goal(2,10,4),
   goal(7,12,5),goal(11,12,6),goal(11,13,3),goal(13,13,1)
  ],[
   ['splitter',12,2,1],['splitter',7,2,1],['mirror',12,7,1],['bender',2,2,5],
   ['multiFilter',7,7,2],['mirror',2,7,5],['mirror',2,12,3],['bender',11,11,0],['mirror',7,13,3]
  ],[
   text('Cofnij się od magenty i turkusu. Który kolor może przejść przez oba kryształy wzdłuż jednego rzędu?',
        'Trace back from magenta and cyan. Which colour can pass through both crystals along one row?'),
   text('Podziel biel dwukrotnie, zanim ją przefiltrujesz. Przez to samo pole muszą przejść trzy białe wiązki — z góry, z prawej i po przekątnej.',
        'Split white twice before filtering it. Send three white rays through the same cell from above, from the right and diagonally.'),
   text('Niebieski musi zejść po lewej i wrócić w prawo. Czerwień zawróć w prawo dopiero o jeden rząd niżej, pod magentą.',
        'Bring blue down on the left and back to the right. Turn red to the right one row lower, below magenta.')
  ]),
 trial(text('Port tranzytowy','Transit hub'),
  text('Przekrocz przegrodę trzema kolorami i odeślij czerwień na zachód.',
       'Get three colours past the partition and send red back west.'),'rome-dusk',5,[
   laser(0,7,2,1),laser(13,0,6,2),laser(0,0,2,4),
   fixed('teleporter',3,7),fixed('teleporter',8,2),fixed('teleporter',4,3),fixed('teleporter',8,13),
   ...[4,5,6,7,8].map(y=>fixed('wall',6,y)),...[7,8,9].map(x=>fixed('wall',x,5)),
   fixed('wall',5,13),fixed('wall',4,13),
   goal(10,7,1),goal(8,9,2),goal(9,8,4),goal(11,10,6),goal(12,10,3),
   goal(12,11,5),goal(14,4,2),goal(7,12,4),goal(1,10,4),goal(0,13,1)
  ],[
   ['mirror',8,0,5],['bender',1,0,7],['mobileTeleporter',8,7,0],
   ['mirror',8,10,3],['mirror',12,7,7],['mirror',14,10,1],
   ['bender',13,12,1],['bender',3,12,3],['mirror',12,13,1],['mobileTeleporter',2,13,0]
  ],[
   text('Dwa ruchome portale na cztery wejścia. Przedłuż w myślach osie wejść za ścianę. Ile z nich się przecina?',
        'Two portable exits for four entrances. Extend the entrance lines through the wall. How many intersect?'),
   text('Trzy kolory mają wyjść z jednego portalu. Niebieski wchodzi ukośnie z lewego górnego rogu i przecina najpierw zieleń, potem czerwień.',
        'Three colours share an exit. Blue enters diagonally from the upper left and crosses green first, then red.'),
   text('Poniżej magenty zostaw czerwony tor pionowo. Do dolnego portalu trzeba wejść od prawej, a wyjść już za obiema ścianami.',
        'Keep red vertical below magenta. Enter the lower portal from the right and emerge beyond both walls.')
  ]),
 trial(text('Negatyw','Negative'),
  text('Na jednej osi uzyskaj magentę i biel. Niebieskie światło przyda się po obu stronach planszy.',
       'Make magenta and white on one axis. Blue light belongs on both sides of the board.'),'nordic-dusk',5,[
   laser(0,4,2,1),laser(4,0,4,2),laser(9,0,4,4),
   goal(6,4,3),goal(4,6,3),goal(11,4,4),goal(9,2,5),goal(9,6,7),
   fixed('twister',9,11),goal(6,11,6),goal(13,6,4),goal(4,8,7),goal(1,4,5),goal(1,2,4),goal(12,1,4)
  ],[
   ['splitter',4,4,3],['complementor',9,4,0],['doppler',4,10,2],
   ['mirror',4,11,3],['mirror',13,4,7],['mirror',13,8,1],['mirror',1,8,3],['mirror',1,1,5]
  ],[
   text('Żółte kryształy leżą na dwóch prostopadłych torach. Czy da się na każdym z nich puścić razem czerwone i zielone światło?',
        'The yellow crystals lie on perpendicular paths. Can you send red and green together along both?'),
   text('Na przecięciu żółtego toru z niebieskim postaw dopełniacz. Sprawdź, co wyśle w prawo, a co w dół. Z dołu musi jeszcze dostać turkus.',
        'Place the complementor where yellow crosses blue. Check what leaves to the right and down. It still needs cyan from below.'),
   text('Odbite z prawej niebieskie światło musi spotkać żółte przed Dopplerem. Przesuń Dopplera poniżej białego kryształu, a turkus skieruj z powrotem w górę.',
        'Blue returning from the right must meet yellow before the Doppler. Put the Doppler below the white crystal and send cyan back up.')
  ]),
 trial(text('Róża wiatrów','Compass rose'),
  text('Osiem ramion jednego rozbłysku. Złóż z nich biel i dwie magenty.',
       'One burst, eight spokes. Weave them into white and two magentas.'),'rome',5,[
   fixed('starburst',7,7),laser(1,14,0,1),laser(0,1,2,4),
   goal(9,3,4),goal(13,5,4),goal(11,5,1),goal(13,9,1),goal(9,9,5),
   goal(11,13,1),goal(3,11,5),goal(5,11,4),goal(3,7,7),goal(4,8,2),goal(4,13,4)
  ],[
   ['bender',1,1,7],['mirror',1,7,5],['mirror',7,3,5],['quadBender',11,3,3],
   ['quadBender',11,7,0],['doppler',7,9,6],['quadBender',7,11,2],['mirror',12,12,0],
   ['quadBender',2,11,1]
  ],[
   text('Rozbłysk odpowiada na promień poziomy czterema przekątnymi. Co wyśle po trafieniu po skosie? Zacznij od rozdzielenia kolorów między te dwie rodziny torów.',
        'A horizontal hit produces four diagonal spokes. What does a diagonal hit produce? First assign a colour to each family of spokes.'),
   text('Skręć górne ramię w prawo. Na spotkaniu z czerwoną przekątną załam obie wiązki naraz. Zachowaj drugi wspólny zakręt na wysokości rozbłysku.',
        'Turn the top spoke right. Bend both beams at once where it meets the red diagonal. Save another shared bend for the row of the burst.'),
   text('Zieleń musi dotrzeć do białego kryształu z dołu po skosie. Zmień kolor dolnego ramienia przed spotkaniem z niebieską wiązką z prawej.',
        'Green must reach white diagonally from below. Shift the lower spoke before it meets the blue beam from the right.')
  ]),
 trial(text('Podwójny splot','Double helix'),
  text('Żółty laser zasila dwa układy. Zdobądź brakujący błękit i przywróć biel po obu stronach.',
       'One yellow laser powers two circuits. Recover the missing blue and restore white on both sides.'),'nordic',5,[
   laser(7,0,4,3),goal(4,3,5),goal(10,3,6),goal(3,5,7),goal(11,5,7),
   goal(7,5,7),goal(4,2,6),goal(10,2,5),goal(7,10,4),
   goal(4,12,2),goal(10,12,1),goal(3,3,7),goal(11,3,7)
  ],[
   ['tangler',7,3,2],['doppler',8,3,0],['bender',1,3,5],['bender',13,3,0],
   ['splitter',5,7,2],['splitter',9,7,2],['primaryLogicGate',7,9,4],
   ['tangler',7,12,2],['doppler',9,12,0],['mirror',3,12,3],['mirror',11,12,1]
  ],[
   text('Żółć składa się z czerwieni i zieleni. Przesuń te dwie barwy razem w jedną stronę, a ich splątane kopie w drugą. Który kolor pojawi się w obu parach?',
        'Yellow contains red and green. Shift both one way and their entangled twins the other way. Which colour appears in both pairs?'),
   text('Zagnij magentę i turkus ku sobie. Po drodze odbij kopię każdej wiązki na przeciwległą górną stronę. Tylko oryginały powinny wejść do bramki.',
        'Bend magenta and cyan towards each other. Reflect a copy of each to the opposite upper side. Only the originals should enter the gate.'),
   text('Pod bramką powtórz splot, tym razem na błękicie. Skieruj zieleń w górę przez magentę, a czerwień przez turkus. Każdy powrót dopełni dwa kryształy.',
        'Repeat the entanglement below the gate, this time with blue. Send green up through magenta and red through cyan. Each return completes two crystals.')
  ]),
 trial(text('Biały most','White bridge'),
  text('Trzy lasery muszą wspólnie przejść przez wąskie gardło. Odzyskaj każdą barwę po drugiej stronie.',
       'Carry three lasers through the same bottleneck. Recover each colour on the other side.'),'japan-dusk',5,[
   laser(0,13,2,1),laser(13,14,0,2),laser(14,1,4,4),
   fixed('wall',7,6),fixed('wall',7,7),fixed('wall',7,9),fixed('wall',7,10),
   goal(9,11,1),goal(12,8,4),goal(11,10,6),goal(7,8,7),
   goal(3,8,4),goal(4,7,2),goal(5,5,3),goal(1,6,4),
   goal(8,3,4),goal(11,4,5),goal(11,5,6),goal(13,4,1),goal(13,5,2)
  ],[
   ['mirror',9,13,1],['mirror',14,8,1],['bender',13,12,0],['prism',9,8,0],
   ['prism',5,8,4],['mirror',1,8,3],['mirror',1,3,5],['mirror',11,3,7],
   ['bender',2,5,5],['mirror',5,4,5]
  ],[
   text('Pomyśl o pryzmacie od strony jego wyjść. Z których trzech stron musiałyby do niego wejść barwy, żeby opuścić go w lewo?',
        'Think of a prism in reverse. From which three directions would the colours need to enter to leave together to the left?'),
   text('Poprowadź błękit w lewo, czerwień od dołu i zieleń po skosie. Drugi pryzmat ma rozłożyć biel na te same trzy osie po przeciwnej stronie.',
        'Feed blue from the right, red from below and green diagonally. Use the other prism to unfold white along the same three axes on the far side.'),
   text('Zawieś niebieski tor nad czerwonym i zielonym. W drodze w dół powinien przeciąć oba, a na końcu również zieleń sprzed pierwszego pryzmatu.',
        'Loop blue above red and green. On the way down it must cross both and then meet green again before the first prism.')
  ]),
 trial(text('Dwa echa','Twin echoes'),
  text('Z jednego czerwonego lasera uzyskaj biel i wyprowadź z niej cztery różne barwy.',
       'Create white from one red beam and draw four different colours from it.'),'greece-dusk',5,[
   laser(0,7,2,1),fixed('starburst',4,7),fixed('starburst',10,7),
   goal(5,7,7),goal(9,6,7),goal(2,5,7),goal(11,7,7),goal(5,8,7),goal(7,10,7),
   goal(10,3,4),goal(6,1,4),goal(2,1,3),goal(1,4,7),goal(1,11,3),
   goal(10,10,1),goal(8,12,1),goal(6,12,6),goal(3,12,6),goal(2,14,6),goal(12,3,7)
  ],[
   ['dualReflector',7,4,2],['doppler',7,7,4],
   ['multiFilter',10,5,0],['mirror',10,1,7],['complementor',3,1,0],
   ['mirror',1,1,5],['multiFilter',10,9,2],['mirror',10,12,1],['complementor',7,12,0],
   ['mirror',2,12,5],['mirror',12,7,1]
  ],[
   text('Co wyśle rozbłysk, jeśli oprócz poziomej wiązki otrzyma też ukośną?',
        'What will a burst emit if a diagonal beam joins the horizontal one?'),
   text('Połącz oba rozbłyski przez to samo dwustronne lustro. Wtedy między nimi pojawi się drugi, prosty tor.',
        'Link both bursts through the same two-sided mirror. A second, straight route will appear between them.'),
   text('Z prawego rozbłysku wyślij górą błękit, a dołem czerwień. Dopełniacze powinny zmienić je w żółć i turkus dopiero po skręcie w lewo.',
        'Filter the right burst to blue above and red below. Change them to yellow and cyan with the complementors only after turning left.')
  ]),
 trial(text('Powrót czerwieni','Red returns'),
  text('Rozdziel czerwień na dwa inne kolory. Odzyskaj ją za przegrodą i wróć do obu torów.',
       'Turn red into two different colours. Recover it beyond the barrier and return to both paths.'),'rome-dusk',5,[
   laser(0,7,2,1),fixed('wall',7,7),fixed('wall',7,6),fixed('wall',7,8),
   goal(4,6,1),goal(4,8,1),goal(4,2,4),goal(4,12,2),
   goal(4,3,5),goal(6,3,5),goal(8,5,3),goal(8,9,5),
   goal(6,11,6),goal(4,11,6),goal(11,7,1),goal(12,5,1),
   goal(1,3,1),goal(14,8,1),goal(10,11,4),goal(1,11,4)
  ],[
   ['tangler',4,7,0],['doppler',4,5,2],['bender',4,1,6],['bender',4,13,3],
   ['complementor',7,4,1],['complementor',7,10,1],['primaryLogicGate',10,7,2],
   ['splitter',12,7,1],['mirror',12,3,7],['mirror',14,7,7],['doppler',14,9,6],['mirror',14,11,1]
  ],[
   text('Za przegrodą bramka potrzebuje pary barw o jednej wspólnej składowej. Który kolor łączy żółć z magentą?',
        'The gate beyond the barrier needs two colours with just one component in common. Which channel do yellow and magenta share?'),
   text('Ustaw splątane ramiona pionowo. Poczekaj ze zmianą koloru, aż oba miną pierwsze czerwone kryształy. Jeden Doppler wystarczy na obie strony.',
        'Send the linked arms vertically. Wait until both have crossed the first red crystals. One Doppler can shift both arms.'),
   text('Po wyjściu z bramki wyślij czerwień z powrotem górą. Drugą kopię zmień w błękit i poprowadź w lewo przez oba turkusowe cele.',
        'Return red across the upper row after the gate. Shift the second copy to blue and carry it left through both cyan targets.')
  ]),
 trial(text('Cztery przeloty','Four passes'),
  text('Jedna wiązka i cztery różne wyjścia z tego samego pola. Każdy powrót zmienia dalszą drogę.',
       'One beam takes four different exits from the same tile. Each return changes the route ahead.'),'nordic-dusk',5,[
   laser(0,7,2,1),goal(3,7,1),goal(5,5,1),goal(2,2,1),goal(3,1,1),
   goal(6,1,2),goal(7,4,2),goal(6,8,2),goal(4,10,2),goal(4,11,2),
   goal(6,11,4),goal(7,9,4),goal(9,5,4),goal(11,3,4),goal(12,3,4),
   goal(12,6,3),goal(10,7,3),goal(9,9,3),goal(13,13,3)
  ],[
   ['quadBender',7,7,1],['bender',1,1,5],['doppler',4,1,0],['mirror',7,1,7],
   ['bender',3,11,4],['doppler',5,11,0],['mirror',7,11,1],
   ['bender',12,2,7],['complementor',12,4,0],['mirror',12,7,1]
  ],[
   text('Znajdź pole, z którego widać wszystkie cztery przekątne z kryształami. Który przyrząd może obsłużyć je bez dzielenia wiązki?',
        'Find the tile shared by all four crystal diagonals. Which device can serve them without splitting the beam?'),
   text('Wyślij czerwień w lewy górny róg. Zmień ją w zieleń na poziomym odcinku i wróć do środka od góry. Kolejna pętla wraca od dołu.',
        'Send red to the upper left. Shift to green on the horizontal stretch and return to the centre from above. The next loop returns from below.'),
   text('Na prawej krawędzi błękit ma zmienić się w żółć. Użyj brakujących składowych bieli i wróć do środka poziomo, bez kolejnego obrotu urządzenia w centrum.',
        'Blue must turn yellow on the right. Use the missing components of white and return horizontally without rotating the centre again.')
  ]),
 trial(text('Rozeta widmowa','Spectral rosette'),
  text('Dwa białe lasery świecą sobie w oczy. Uzyskaj turkus, biel i magentę na wspólnej osi.',
       'Two white beams face each other. Make cyan, white and magenta along their shared axis.'),'japan',5,[
   laser(0,7,2,7),laser(14,7,6,7),
   goal(5,7,6),goal(8,7,7),goal(9,7,5),goal(7,10,2),goal(4,12,3),
   goal(4,9,3),goal(8,2,3),goal(10,3,3),goal(6,4,1),goal(1,9,1),
   goal(11,4,2),goal(2,13,2),goal(5,14,1),goal(9,14,4),goal(12,9,4),
   goal(12,2,6),goal(7,6,2),goal(10,6,1)
  ],[
   ['prism',4,7,0],['prism',10,7,4],['doppler',7,7,0],
   ['bender',9,12,1],['bender',5,2,5],['bender',1,12,4],
   ['bender',13,2,0],['mirror',4,14,3],['bender',10,0,7],
   ['doppler',7,14,4],['mirror',12,14,1]
  ],[
   text('Turkus i magenta mają wspólny błękit. Którą składową pryzmat przepuszcza bez skręcania?',
        'Cyan and magenta share blue. Which channel goes straight through a prism?'),
   text('Skieruj błękit z obu pryzmatów na ten sam moduł Dopplera. Z przeciwnych stron zmieni on błękit w dwa różne kolory. Do bieli wciąż zabraknie jednej składowej.',
        'Aim both blue rays at one Doppler. Opposite directions shift blue to different colours. The white crystal will still need one more channel.'),
   text('Zieleń z prawego pryzmatu poprowadź najpierw po skosie w górę, potem w prawo. Z prawego górnego zakrętu wróć nią po skosie przez biały kryształ.',
        'Send green from the right prism diagonally upwards, then turn right. From the upper right bend bring it diagonally back through the white crystal.')
  ]),
 trial(text('Skok w ciszy','Silent crossing'),
  text('Ciemny kryształ musi pozostać wygaszony. Zsynchronizuj kolory na obu brzegach szczeliny.',
       'Keep the dark crystal unlit. Synchronise the colours on opposite sides of the rift.'),'greece',5,[
   laser(0,7,2,1),fixed('teleporter',3,1),fixed('twister',14,6),
   goal(3,6,1),goal(3,3,0),goal(4,0,1),goal(5,0,4),goal(3,10,1),
   goal(3,12,2),goal(5,13,2),goal(7,13,4),goal(10,0,2),goal(11,3,2),
   goal(11,6,7),goal(11,13,5),goal(14,12,4),goal(14,8,3),goal(9,6,3),
   goal(6,13,7),goal(6,9,3),goal(12,13,4)
  ],[
   ['tangler',3,7,0],['mobileTeleporter',3,5,0],['mirror',3,0,5],
   ['doppler',3,11,2],['mirror',3,13,3],['doppler',8,0,4],
   ['mirror',11,0,7],['complementor',11,4,0],['mirror',14,13,1],
   ['complementor',14,10,0],['mirror',6,6,5]
  ],[
   text('Na górze czerwień przechodzi w błękit między sąsiednimi kryształami. Nie ma tam miejsca na przyrząd. Poszukaj zmiany na drugiej wiązce.',
        'At the top, red turns blue between adjacent crystals. No device fits in the gap. Look for a change on the other ray.'),
   text('Splątywaczem skieruj czerwień w górę i w dół. Górą omiń ciemny kryształ przez teleporter. Dolna wiązka musi dotrzeć do Dopplera w chwili, gdy górna trafia w czerwony kryształ na górnej krawędzi.',
        'Entangle red. Use a portal to skip the dark crystal on the upper arm. As the lower arm passes its Doppler, the upper one must just have reached the first red crystal on the top edge.'),
   text('Zieleń z góry zamień w magentę, a błękit z dołu w żółć. Wirnik wyśle żółć w lewo. Za pierwszym białym kryształem odbij ją w dół do drugiego.',
        'Complement green above into magenta and blue below into yellow. Turn yellow left with the twister, then send it down to complete both whites.')
  ]),
 trial(text('Drugi wytop','Second smelt'),
  text('Dwie bramki, trzy źródła i dwa białe przecięcia. Wykorzystaj ponownie światło z drugiej bramki.',
       'Two gates, three sources and two white crossings. Reuse the light from the second gate.'),'japan-dusk',5,[
   laser(0,1,3,7),laser(0,9,1,4),laser(6,14,1,6),
   goal(2,3,7),goal(1,8,4),goal(3,6,3),goal(5,5,7),goal(6,5,3),
   goal(9,7,3),goal(10,10,6),goal(12,9,2),goal(14,9,2),goal(13,4,2),
   goal(11,1,2),goal(7,1,4),goal(5,3,4),goal(5,10,3),goal(8,12,7),
   goal(12,12,3)
  ],[
   ['complementor',2,7,1],['logicGate',4,5,2],['bender',7,5,7],
   ['primaryLogicGate',11,9,2],['splitter',13,9,1],['mirror',13,1,7],
   ['doppler',9,1,4],['mirror',5,1,5],['complementor',5,7,0],
   ['mirror',5,12,3]
  ],[
   text('Pierwsze złącze ma przepuścić dwie składowe naraz. Których kolorów brakuje w błękicie, a które zawiera biel?',
        'The first junction needs to pass two channels at once. Which colours are absent from blue but present in white?'),
   text('Przed spotkaniem z bielą zamień błękit w żółć. Żółte wyjście zwykłej bramki skieruj po skosie ku turkusowi. Druga bramka wybierze ich wspólną zieleń.',
        'Complement blue to yellow before it meets white. Bend the ordinary gate’s yellow output diagonally towards cyan. The second gate extracts their common green.'),
   text('Jedną kopię zieleni zostaw na prawym skraju. Drugą zawróć górą jako błękit. Po pierwszym białym przecięciu zamień go w żółć i przetnij nią turkus.',
        'Keep one copy of green on the right edge. Loop the other across the top as blue. After the first white crossing, turn blue into yellow and cross the cyan ray.')
  ]),
 trial(text('Bliźniacze orbity','Twin orbits'),
  text('Dwie magenty przy środku, cztery białe przecięcia na obrzeżach. Połącz obie orbity.',
       'Two magentas near the centre, four white crossings farther out. Link the two orbits.'),'greece-dusk',5,[
   laser(0,7,2,1),laser(7,14,0,4),
   goal(1,7,1),goal(7,9,4),goal(7,6,5),goal(9,7,5),goal(7,3,3),
   goal(5,2,3),goal(2,6,3),goal(11,7,6),goal(12,9,6),goal(9,13,6),
   goal(12,11,7),goal(7,11,7),goal(4,11,7),goal(4,7,7),goal(4,5,6),
   goal(4,0,1),goal(14,11,3)
  ],[
   ['splitter',7,7,1],['doppler',7,5,6],['mirror',7,2,7],
   ['mirror',2,2,5],['dualReflector',2,11,3],['doppler',10,7,4],
   ['mirror',12,7,7],['mirror',12,13,1],['mirror',4,13,3],
   ['complementor',4,4,0]
  ],[
   text('Obie magenty potrzebują i czerwieni, i błękitu. Jaki przyrząd może pracować dla obu laserów jednocześnie?',
        'Both magentas need both red and blue. Which instrument could serve both lasers at once?'),
   text('W miejscu spotkania wiązek odbij każdą wzdłuż drugiej. Zmień magentę w żółć na górnej trasie, a w turkus na prawej.',
        'At the meeting point, reflect each ray along the other. Shift magenta to yellow on the upper route and to cyan on the right.'),
   text('Poprowadź żółć lewym brzegiem pod środek. Przetnij ją turkusem dwukrotnie. Dopiero po spotkaniu z czerwonym laserem odwróć barwę turkusu.',
        'Loop yellow around the left side and under the centre. Cross it twice with cyan. Complement cyan only after crossing the red laser.')
  ]),
 trial(text('Cień gnomonu','Gnomon’s shadow'),
  text('Wydobądź z czterech przekątnych dwa żółte przecięcia i długi pas magenty.',
       'Turn four diagonals into two yellow crossings and a long band of magenta.'),'rome-dusk',5,[
   laser(7,14,0,7),fixed('starburst',7,7),
   goal(4,4,4),goal(10,4,1),goal(10,10,2),goal(5,9,2),goal(12,2,4),
   goal(6,2,4),goal(3,6,5),goal(3,9,5),goal(6,1,5),goal(13,1,5),
   goal(11,7,1),goal(11,11,3),goal(11,13,3),goal(11,14,1),goal(4,13,2),
   goal(0,13,2)
  ],[
   ['multiFilter',5,5,3],['multiFilter',8,6,3],['multiFilter',9,9,2],
   ['multiFilter',6,8,0],['complementor',4,10,1],['bender',2,2,5],
   ['bender',11,3,7],['bender',13,13,1],['bender',3,11,3],
   ['mirror',3,1,5]
  ],[
   text('Co trzeba odjąć od bieli, żeby została magenta? Poszukaj dwóch ramion, na których przyda się ten sam kolor filtra.',
        'What must you subtract from white to leave magenta? Look for two arms that need the same filter colour.'),
   text('Na obu dolnych przekątnych wydziel zieleń. Odwróć tylko tę z lewej. Górne przekątne mają dać błękit z lewej i czerwień z prawej.',
        'Isolate green on both lower diagonals. Complement only the left one. The upper diagonals should give blue on the left and red on the right.'),
   text('Przedłuż czerwień pionowo przez oba żółte kryształy. Zieleń ma przeciąć ją w drodze na dół i jeszcze raz w drodze powrotnej w lewo.',
        'Extend red vertically through both yellow crystals. Green crosses it on the way down and again on its way back to the left.')
  ]),
 trial(text('Pod lodem','Under the ice'),
  text('Dwa ciemne kryształy, dwa wejścia i tylko jedno ruchome wyjście. Zachowaj kolory po obu stronach lodu.',
       'Two dark crystals, two entrances and just one movable exit. Preserve the colours on both sides of the ice.'),'nordic-dusk',5,[
   laser(0,3,2,7),fixed('teleporter',5,3),fixed('teleporter',9,8),
   goal(4,3,4),goal(3,5,1),goal(6,6,2),goal(6,3,0),goal(9,6,0),
   goal(8,3,2),goal(8,1,3),goal(2,1,1),goal(9,2,1),goal(6,11,1),
   goal(9,9,1),goal(11,3,4),goal(13,4,4),goal(13,8,2),goal(11,12,2),
   goal(5,11,3),goal(5,7,2)
  ],[
   ['prism',3,3,0],['mirror',3,11,3],['mirror',9,11,1],
   ['mobileTeleporter',9,3,0],['mirror',9,1,7],['mirror',13,3,7],
   ['doppler',13,5,6],['quadBender',8,8,2],['dualReflector',13,12,1],
   ['mirror',5,12,3]
  ],[
   text('Od każdego stałego portalu poprowadź w myślach linię przez ciemny kryształ. Co łączy te linie?',
        'Trace a line through the dark crystal from each fixed portal. What do the two lines have in common?'),
   text('Rozszczep biel przed pierwszym wejściem. Błękit niech leci prosto, a czerwień wprowadź do dolnego portalu od dołu. Oba promienie wyjdą w tym samym miejscu.',
        'Split white before the first entrance. Keep blue straight and feed red into the lower portal from below. Both rays emerge at the same spot.'),
   text('Do górnej żółci dodaj zieleń z przekątnej. Drugą zieloną wiązkę uzyskaj z błękitu za wyjściem i zawróć ją do dolnej żółci.',
        'Use diagonal green for the upper yellow. Shift blue to green beyond the exit and loop it back to the lower yellow.')
  ]),
 trial(text('Lustrzany kanon','Mirror canon'),
  text('Dwie splecione wiązki zmieniają barwy trzy razy. Odtwórz rytm zmian na przeciwnych brzegach.',
       'Two linked rays change colour three times. Match the rhythm on opposite edges.'),'japan',5,[
   laser(0,7,2,1),
   goal(7,4,2),goal(9,2,2),goal(12,2,4),goal(7,10,4),goal(4,11,4),
   goal(4,9,2),goal(7,6,3),goal(6,7,3),goal(7,8,5),goal(9,6,4),
   goal(9,4,2),goal(2,3,1),goal(5,12,4),goal(11,12,1),goal(14,12,1),
   goal(8,3,2)
  ],[
   ['tangler',7,7,0],['doppler',7,5,6],['mirror',7,2,5],
   ['mirror',7,11,1],['quadBender',2,11,0],['doppler',11,2,0],
   ['quadBender',13,2,0],['quadBender',10,3,0],['quadBender',3,12,0],
   ['doppler',6,12,0]
  ],[
   text('Porównuj kolory w jednakowej odległości od splątania, licząc kroki wiązki także na skosach.',
        'Compare colours at equal distances from the entangler. Count diagonal steps too.'),
   text('Rozdziel czerwień w pionie. Na górnej drodze zmień ją w zieleń, a po skręcie w prawo w błękit. Dolna wiązka wykona odwrotne zmiany.',
        'Send the linked red rays up and down. Shift the upper one to green, then to blue after its right turn. The lower ray makes the inverse shifts.'),
   text('Zagnij obie trasy po skosie przez środek. Ostatnie przesunięcie wykonaj na dole, gdy górna wiązka minie już zielony kryształ, ale jeszcze nie dotrze do czerwonego.',
        'Bend both paths diagonally through the centre. Make the last shift below, after the upper ray passes green but before it reaches red.')
  ]),
 trial(text('Suchy dok','Dry dock'),
  text('Z dwóch widm zbuduj zieloną przekątną i odzyskaj błękit po drugiej stronie doku.',
       'Build a green diagonal from two spectra and recover blue across the dock.'),'greece',5,[
   laser(0,2,2,7),
   goal(6,2,7),goal(3,4,7),goal(12,2,4),goal(9,3,1),goal(12,5,2),
   goal(2,7,2),goal(0,6,1),goal(3,8,4),goal(9,7,6),goal(7,9,3),
   goal(11,11,2),goal(8,13,2),goal(3,13,2),goal(1,10,2),goal(1,6,5),
   goal(1,1,4)
  ],[
   ['splitter',3,2,3],['prism',9,2,0],['prism',3,6,2],
   ['complementor',9,5,0],['mirror',3,9,3],['complementor',5,9,0],
   ['primaryLogicGate',9,9,3],['bender',13,13,1],['mirror',1,13,3],
   ['doppler',1,8,6]
  ],[
   text('Zielone promienie z pryzmatów są zajęte na obrzeżach. Które dwa inne kolory mają wspólną wyłącznie zieleń?',
        'The green rays from the prisms are needed at the edges. Which two other colours share only green?'),
   text('Skopiuj biel przed pryzmatami. Odwróć czerwień z górnego widma i błękit z dolnego. Doprowadź turkus i żółć prostopadle do bramki.',
        'Copy white before the prisms. Complement red from the upper spectrum and blue from the lower. Bring cyan and yellow into the gate at right angles.'),
   text('Wyjście bramki skieruj w dolny prawy róg, następnie wzdłuż dołu w lewo. Zamień zieleń w błękit tuż przed przecięciem z czerwienią.',
        'Aim the gate towards the bottom right, then bend left along the bottom. Shift green to blue just before it crosses red.')
  ]),
 trial(text('Trzy pieczęcie','Three seals'),
  text('Trzy lasery, trzy pary barw. Z każdej pary odzyskaj inny czysty kolor i zapal trzy białe kryształy.',
       'Three lasers, three pairs of colours. Recover a different primary from each pair and light three white crystals.'),'rome',5,[
   laser(0,4,2,3),laser(10,0,4,6),laser(14,10,6,5),
   goal(2,2,1),goal(2,8,1),goal(3,11,1),goal(4,6,3),goal(4,9,3),
   goal(6,4,3),goal(7,4,7),goal(8,4,7),goal(12,2,6),goal(14,5,6),
   goal(11,5,2),goal(10,6,4),goal(7,8,4),goal(7,13,6),goal(2,13,2),
   goal(12,10,7),goal(11,9,5),goal(9,10,5)
  ],[
   ['splitter',4,4,3],['splitter',10,2,3],['splitter',11,10,3],
   ['mirror',14,2,7],['mirror',14,7,1],['primaryLogicGate',10,4,3],
   ['primaryLogicGate',4,10,5],['primaryLogicGate',11,7,7],['bender',12,6,0],
   ['bender',2,12,3],['bender',7,3,6],['mirror',12,13,1]
  ],[
   text('Każdy laser zawiera dwa kolory. Zapisz, który kolor dzieli z każdym z pozostałych. Ile razy musisz użyć każdego źródła?',
        'Each laser contains two colours. Which one does it share with each of the others? How many times must you use each source?'),
   text('Przygotuj po dwie drogi dla każdego lasera. Żółć z magentą mają dać czerwień, żółć z turkusem zieleń. Druga kopia turkusu musi obejść prawy górny róg.',
        'Give each laser two routes. Yellow and magenta make red at a gate, yellow and cyan make green. Send the second copy of cyan around the upper right corner.'),
   text('Dwa sąsiednie białe kryształy leżą na żółtej linii. Skieruj błękit ukośnie przez jeden z nich i zagnij go z powrotem przez drugi. Przedłuż go aż do dolnego turkusu.',
        'Two adjacent whites lie on the yellow line. Aim blue diagonally through one, then bend it back through the other. Extend it to cyan near the bottom.')
  ]),
 trial(text('Przeciwprąd','Countercurrent'),
  text('Dwa czerwone źródła i jeden Doppler. Przeprowadź przez szczelinę dwa różne sygnały, zostawiając dwa kryształy w ciemności.',
       'Two red sources and one Doppler. Carry two different signals across the rift, leaving two crystals dark.'),'nordic',5,[
   laser(2,0,4,1),laser(12,14,0,1),
   goal(2,2,5),goal(2,6,5),goal(0,7,4),goal(3,7,5),goal(6,7,0),
   goal(7,7,0),goal(8,7,6),goal(10,7,3),goal(14,7,2),goal(12,10,7),
   goal(12,11,7),goal(12,13,3),goal(9,12,6),goal(5,12,1),goal(2,10,1),
   goal(5,2,6),goal(9,2,1),goal(6,5,6)
  ],[
   ['splitter',2,7,3],['splitter',12,7,3],['doppler',4,7,0],
   ['mobileTeleporter',5,7,0],['mobileTeleporter',9,7,0],['mirror',2,12,3],
   ['mirror',12,2,7],['complementor',7,2,0],['complementor',8,12,0],
   ['bender',3,2,5],['quadBender',10,12,2]
  ],[
   text('Spójrz na czysty błękit i zieleń przy przeciwległych krawędziach. Co zrobi jeden Doppler, jeśli czerwień przejdzie przez niego z obu stron?',
        'Look at pure blue and green on opposite edges. What does one Doppler do when red passes through it from both sides?'),
   text('Ustaw rozdzielacze tak, by każdy wysłał kopię czerwieni w stronę drugiego. Umieść wspólny Doppler na lewo od pary portali omijających ciemne cele.',
        'Make each splitter send a copy of red towards the other splitter. Place the shared Doppler to the left of the portal pair bypassing the dark targets.'),
   text('Proste czerwone odnogi zamień w turkus przy górnym i dolnym brzegu. Poprowadź je po różnych przekątnych przez żółty powrót. Górna musi trafić między portal a ciemny kryształ.',
        'Turn the straight red branches cyan near the top and bottom. Send them diagonally across the yellow return at different heights. The upper one must pass between a portal and a dark crystal.')
  ]),
 trial(text('Drugi obieg','Second circuit'),
  text('Wróć do tego samego pryzmatu pod dwoma kątami. Zbuduj biel na linii magenty i żółć na dwóch odnogach.',
       'Revisit the same prism at two angles. Make white on the magenta line and yellow on two branches.'),'rome-dusk',5,[
   laser(0,7,2,5),
   goal(2,7,7),goal(6,7,7),goal(4,4,2),goal(2,2,2),goal(1,11,2),
   goal(4,8,5),goal(4,11,2),goal(9,13,2),goal(7,8,5),goal(7,11,3),
   goal(10,12,3),goal(10,10,3),goal(8,8,3),goal(9,7,4),goal(12,4,1),
   goal(10,4,1),goal(8,6,1)
  ],[
   ['prism',7,7,0],['doppler',10,7,0],['mirror',12,7,1],
   ['bender',12,2,7],['doppler',7,10,2],['mirror',7,12,3],
   ['bender',12,12,1],['splitter',4,7,3],['mirror',4,2,7],
   ['complementor',4,9,0],['mirror',4,13,3],['mirror',1,2,5]
  ],[
   text('Magenta nie zawiera zieleni. Poszukaj drogi, którą brakująca składowa mogłaby wrócić prosto do lasera.',
        'Magenta lacks green. Find a path that could send the missing channel straight back to the laser.'),
   text('Z pryzmatu wyślij błękit w prawo i czerwień w dół. Zmień pierwszy w czerwień, a drugą w zieleń. Zawróć oba kolory do pryzmatu po przekątnych z prawej strony.',
        'Send blue right and red down from the prism. Shift blue to red and red to green. Return both diagonally to the prism from the right.'),
   text('Dolny zakrzywiacz obsłuży dwie wiązki. Niech czerwień wracająca z góry przejdzie przez dolny Doppler wstecz. Z powrotnej zieleni odbij kopię do góry jeszcze przed laserem.',
        'The lower bender handles two rays. Send red returning from above backwards through the lower Doppler. Reflect a copy of returning green upwards before it reaches the laser.')
  ]),
 trial(text('Zerwana więź','Broken bond'),
  text('Z jednego żółtego źródła uzyskaj białą pętlę. Wybierz moment, w którym splecione wiązki przestaną działać na siebie.',
       'Build a white loop from one yellow source. Choose when the linked rays should stop affecting each other.'),'nordic-dusk',5,[
   laser(0,7,2,3),
   goal(6,6,7),goal(6,4,7),goal(6,2,6),goal(4,1,6),goal(2,3,7),
   goal(2,6,4),goal(2,7,7),goal(4,9,4),goal(6,8,3),goal(6,10,7),
   goal(6,13,7),goal(8,14,7),goal(12,11,7),goal(12,6,7),goal(9,3,7),
   goal(3,3,3),goal(2,10,4)
  ],[
   ['tangler',6,7,0],['doppler',6,5,6],['splitter',6,3,1],
   ['doppler',6,12,2],['mirror',6,14,3],['mirror',12,14,1],
   ['mirror',12,3,7],['mirror',6,1,7],['mirror',2,1,5],
   ['multiFilter',2,5,0],['quadBender',2,11,3]
  ],[
   text('Pierwsze przesunięcie powinno zmienić oba ramiona, drugie już tylko jedno. Co stanie się ze splątaniem przy ukośnym trafieniu w rozdzielacz?',
        'The first shift should affect both arms, the second just one. What happens to the link when a ray hits a splitter obliquely?'),
   text('Rozdziel żółć w pionie. Na górze uzyskaj turkus, a na dole magentę. Skopiuj turkus w prawo, zanim dolny Doppler zamieni magentę z powrotem w żółć.',
        'Send linked yellow rays up and down. Obtain cyan above and magenta below. Copy cyan to the right before the lower Doppler shifts magenta back to yellow.'),
   text('Domknij prawy prostokąt tak, by turkus i żółć obiegły go w przeciwnych kierunkach. Z turkusu nad rozdzielaczem wyodrębnij błękit po lewej i zawróć go po skosie.',
        'Close the right rectangle so cyan and yellow circle it in opposite directions. Take cyan above the splitter around to the left, isolate blue and bend it back diagonally.')
  ]),
 trial(text('Katedra światła','Cathedral of light'),
  text('Dwa boczne chóry mają dać jedną zieloną wiązkę. Przeprowadź ją przez białe promienie i dopełnij turkus.',
       'Two side choirs must yield a single green beam. Carry it across white rays to complete cyan.'),'japan',5,[
   laser(0,12,2,7),fixed('twister',7,12),fixed('starburst',7,7),
   fixed('twister',5,5),fixed('twister',9,9),fixed('twister',12,7),
   fixed('twister',7,6),
   goal(2,6,1),goal(2,3,6),goal(4,2,6),goal(6,4,6),goal(4,6,1),
   goal(4,8,7),goal(6,8,7),goal(7,10,7),goal(10,8,4),goal(10,6,7),
   goal(8,6,7),goal(8,4,3),goal(10,2,3),goal(12,3,3),goal(12,6,6),
   goal(9,6,2),goal(14,6,2)
  ],[
   ['mirror',5,9,2],['mirror',9,5,6],['multiFilter',6,6,1],
   ['multiFilter',8,8,3],['primaryLogicGate',3,7,6],['primaryLogicGate',11,7,2],
   ['mirror',2,7,3],['complementor',2,4,0],['complementor',12,5,0],
   ['bender',2,0,6],['bender',12,0,7],['logicGate',7,5,4]
  ],[
   text('Zacznij od końca. Jakie dwa kolory mają wspólną tylko zieleń? Jakie barwy musisz w takim razie odwrócić na bocznych trasach?',
        'Work backwards. Which two colours share only green? Which colours must you complement on the side routes?'),
   text('Złóż cztery ramiona rozbłysku w dwie pary. Zostaw w każdej parze jedną białą wiązkę. Drugą przefiltruj na czerwono z lewej i niebiesko z prawej, zanim trafią do bocznych bramek.',
        'Fold the four spokes of the burst into two pairs. Keep one white ray in each pair. Filter the other to red on the left and blue on the right before the side gates.'),
   text('Zamień czerwień w turkus i błękit w żółć. Zagnij obie wiązki przy górnej krawędzi ku osi symetrii. Ostatnia bramka powinna zasilić skręt tuż nad rozbłyskiem.',
        'Complement red to cyan and blue to yellow. Bend both towards the axis of symmetry at the top edge. The final gate feeds the turn just above the burst.')
  ]),
 trial(text('Czwarta oś','Fourth axis'),
  text('Z jednego źródła uzyskaj trzy czyste barwy. Znajdź dla turkusu powrotną drogę przez środek.',
       'Draw three primaries from a single source. Find a return path for cyan through the centre.'),'greece',5,[
   laser(0,7,2,7),
   goal(1,4,4),goal(1,10,4),goal(3,12,4),goal(6,12,4),goal(7,10,4),
   goal(7,4,7),goal(7,2,7),goal(5,1,7),goal(9,7,1),goal(12,9,1),
   goal(12,11,6),goal(9,9,6),goal(3,3,6),goal(0,0,6),goal(1,2,5),
   goal(5,2,5),goal(11,2,2),goal(9,5,2),goal(5,9,7),goal(6,7,7)
  ],[
   ['splitter',2,7,1],['mirror',2,1,5],['mirror',7,1,7],
   ['splitter',4,7,3],['bender',4,10,3],['multiFilter',7,7,0],
   ['bender',12,2,0],['complementor',10,2,0],['mirror',12,7,7],
   ['complementor',12,10,0],['bender',12,12,2],['mirror',7,12,1],
   ['mirror',1,12,3]
  ],[
   text('Która przekątna łączy turkusowe kryształy? Filtr wielobarwny ma jedną oś, na której nie usuwa żadnego koloru. Zachowaj ją na powrót.',
        'Which diagonal connects the cyan crystals? Reserve the one axis of the multi-filter that passes all colours for the return trip.'),
   text('Rozdziel biel dwa razy przed środkiem. Jedną kopię wprowadź do filtra od góry, drugą po skosie od dołu z lewej. Z zieleni na górnym torze uzyskasz magentę.',
        'Split white twice before the centre. Feed one copy in from above and one diagonally from the lower left. Turn green on the upper path into magenta.'),
   text('Skieruj czerwień w dół po prawej. Zmień ją w turkus przed dolnym zakrętem i odeślij przez filtr aż do przeciwległego rogu. Błękit poprowadź dołem w lewo i w górę.',
        'Turn red down the right side. Complement it before the lower bend and send cyan through the filter to the opposite corner. Run blue left along the bottom, then up.')
  ]),
 trial(text('Linia opóźnienia','Delay line'),
  text('Dwie nagłe zmiany barwy po prawej, jeden ciemny kryształ na górze. Uzgodnij czas przejścia obu wiązek.',
       'Two sudden colour changes on the right, one dark crystal at the top. Match the travel times of two beams.'),'rome',5,[
   laser(0,7,2,1),
   goal(6,1,0),goal(10,1,1),goal(12,1,2),goal(13,3,2),goal(13,6,2),
   goal(13,7,4),goal(12,8,4),goal(11,7,6),goal(11,12,4),goal(11,10,2),
   goal(9,4,2),goal(8,6,4),goal(8,9,4),goal(8,13,7),goal(8,14,3),
   goal(5,7,2),goal(3,9,3),goal(1,11,2),goal(6,13,1),goal(7,13,4)
  ],[
   ['tangler',3,7,0],['mirror',3,1,5],['mirror',3,13,3],
   ['mobileTeleporter',4,1,0],['mobileTeleporter',9,1,0],['doppler',11,1,0],
   ['mirror',13,1,7],['mirror',11,13,1],['doppler',11,11,2],
   ['bender',13,9,2],['mirror',11,4,7],['quadBender',8,4,2],
   ['complementor',8,10,0]
  ],[
   text('Na dolnej prostej czerwień ma się zmienić w błękit między sąsiednimi kryształami. Która wiązka może w tym momencie przejść przez Doppler?',
        'Along the bottom, red must turn blue between neighbouring crystals. Which beam can pass a Doppler at that instant?'),
   text('Rozdziel czerwień splątywaczem na górną i dolną trasę. Górna ma przeskoczyć ciemny kryształ i dotrzeć do Dopplera, kiedy dolna minie ostatni czerwony kryształ. Dopasuj odległość portali.',
        'Send linked red beams along the top and bottom. Jump the dark crystal above. Tune the portal gap until the upper beam reaches its Doppler as the lower one clears the last red crystal.'),
   text('Po drugiej zmianie koloru skieruj błękit w lewo po skosie, a zieleń poziomo w lewo. Wspólny zakrzywiacz ma posłać błękit w dół. Zmień go w żółć przed przecięciem z dolną wiązką.',
        'After the second shift, send blue diagonally up-left and green due west. A shared bender turns blue downward. Complement it before the bottom crossing.')
  ]),
 trial(text('Martwe pola','Blind spots'),
  text('Osłoń dwa ciemne kryształy. Na dole poprowadź dwa kolory po tym samym torze w przeciwnych kierunkach.',
       'Shield two dark crystals. Send two colours in opposite directions along the same lower track.'),'nordic',5,[
   laser(0,4,2,1),laser(14,4,6,4),laser(7,14,0,1),
   fixed('starburst',7,7),
   goal(3,3,0),goal(11,3,0),goal(4,1,6),goal(9,1,3),goal(4,3,1),
   goal(10,3,4),goal(7,5,2),goal(5,5,3),goal(9,5,3),goal(0,8,1),
   goal(2,10,1),goal(4,10,3),goal(10,10,3),goal(11,12,6),goal(0,12,6),
   goal(1,11,6),goal(3,13,7),goal(5,13,6),goal(7,13,7),goal(9,13,7),
   goal(3,14,1)
  ],[
   ['mirror',4,4,1],['mirror',10,4,3],['complementor',4,2,0],
   ['complementor',10,2,0],['bender',4,0,6],['bender',10,0,7],
   ['logicGate',7,3,4],['prism',3,11,3],['prism',11,11,1],
   ['doppler',2,11,4],['mirror',0,11,5],['mirror',0,13,3],
   ['mirror',11,13,1]
  ],[
   text('Który przyrząd jedną stroną odbije boczny laser, a drugą zatrzyma przekątną z rozbłysku? Poszukaj dwóch takich skrzyżowań.',
        'Which optic can reflect a side laser and stop a diagonal from the burst with its back? Find two such crossings.'),
   text('Odbij boczne lasery w górę. Dopełnij oba kolory, zanim zagniesz je ku bramce nad rozbłyskiem. Jej zieleń razem z czerwienią z dołu powinna dać żółte przekątne.',
        'Reflect both side lasers upward. Complement both before bending them into a gate above the burst. Its green joins red from below to make yellow diagonals.'),
   text('Z lewego pryzmatu wyślij zieleń przez Doppler na zachód, z prawego w dół. Połącz te tory trzema lustrami. Światło wracające przez Doppler zmieni kolor w przeciwną stronę.',
        'Send green west through the Doppler from the left prism and down from the right one. Link the tracks with three mirrors. The return through the Doppler reverses the shift.')
  ]),
 trial(text('Przypływ','Flood tide'),
  text('Rozświetl dolną czerwień, a potem wróć do działającej bramki z brakującym kolorem.',
       'Light the red crystal at the bottom, then bring the missing colour back to a live gate.'),'japan-dusk',5,[
   laser(14,1,6,7),laser(0,13,2,3),
   goal(1,6,4),goal(3,4,4),goal(2,8,4),goal(6,4,4),goal(10,4,4),
   goal(12,4,2),goal(13,7,6),goal(13,9,2),goal(14,7,4),goal(11,8,2),
   goal(10,9,1),goal(9,11,1),goal(7,14,1),goal(6,12,7),goal(5,11,7),
   goal(6,8,7),goal(9,7,7),goal(2,12,3),goal(4,4,7),goal(8,1,7)
  ],[
   ['bender',1,1,5],['bender',1,13,2],['logicGate',7,7,2],
   ['prism',10,7,0],['splitter',4,10,2],['bender',10,10,1],
   ['primaryLogicGate',7,13,4],['bender',13,10,2],['mirror',13,4,7],
   ['doppler',11,4,4],['mirror',1,4,5],['bender',1,7,4]
  ],[
   text('Zacznij od żółtego światła w miejscu przyszłej bieli. Która bramka przepuści dwa wspólne kolory, a później także trzeci?',
        'Aim for yellow where white will eventually appear. Which gate can pass two shared channels now and a third later?'),
   text('Zagnij biel i żółć ku środkowi z lewej. Skieruj wyjście zwykłej bramki w pryzmat. Na dole połącz kopię żółci z czerwienią z pryzmatu w bramce barw podstawowych.',
        'Bend white and yellow in from the left. Aim the ordinary gate into a prism. Below, combine a copy of yellow and red from the prism at the primary gate.'),
   text('Błękit wracający znad pryzmatu skieruj po lewej w dół, potem po skosie w prawo do rozdzielacza na żółtym torze. Ma trafić do obu bramek.',
        'Turn blue down on the left, then diagonally down-right into the splitter on the yellow path. It must reach both gates.')
  ]),
 trial(text('Ósmy promień','Eighth ray'),
  text('Jeden czerwony laser, osiem kierunków rozbłysku. Zbuduj obieg zasilający także własne wejście.',
       'One red laser, eight directions of light. Build a circuit that lights its own input.'),'greece-dusk',5,[
   laser(2,14,0,1),fixed('starburst',7,7),
   goal(2,9,7),goal(4,7,7),goal(7,2,7),goal(5,2,3),goal(11,2,3),
   goal(3,3,3),goal(5,5,3),goal(9,5,5),goal(11,3,3),goal(7,0,6),
   goal(7,4,6),goal(12,7,6),goal(10,10,7),goal(8,10,3),goal(9,12,2),
   goal(13,13,7),goal(14,14,5),goal(11,13,2),goal(9,14,6),goal(4,13,6),
   goal(4,10,6),goal(2,13,7)
  ],[
   ['dualReflector',2,7,1],['doppler',10,4,7],['bender',12,2,0],
   ['bender',2,2,5],['bender',13,7,0],['doppler',7,8,6],
   ['bender',7,9,4],['primaryLogicGate',9,11,4],['bender',1,13,4],
   ['dualReflector',9,13,3],['complementor',5,9,1],['doppler',11,11,1],
   ['complementor',12,12,1]
  ],[
   text('Gdy światło wpada do rozbłysku poziomo, wychodzi po przekątnych. Jak uruchomić pozostałe cztery kierunki i wrócić turkusem aż do źródła?',
        'A horizontal ray makes the burst emit diagonals. How can you activate the other four directions and send cyan all the way back to the source?'),
   text('Lustrem dwustronnym skieruj czerwień w prawo do rozbłysku. Połącz dwie górne przekątne dwoma zakrzywiaczami. W prawej przekątnej umieść Doppler, przez który światło przejdzie w obie strony.',
        'Use a dual reflector to send red right into the burst. Join its upper diagonals with two benders. Put a Doppler on the right diagonal so light traverses it in both directions.'),
   text('Wyślij zieleń z bramki w prawo drugim lustrem dwustronnym. To samo lustro ma zagiąć w dół turkus z lewego dolnego rogu. Na prawej przekątnej zmień czerwień w zieleń i dopiero potem w magentę.',
        'Use the second dual reflector to send the green output right and turn cyan from the lower left downward. On the right diagonal shift red to green before complementing it to magenta.')
  ]),
 trial(text('Trzy pryzmaty','Three prisms'),
  text('Poprowadź trzy barwy osobnymi drogami. Za zakrętem znów potrzebujesz bieli.',
       'Take three colours along separate paths. Around the bend you need white again.'),'japan',5,[
   laser(0,7,2,7),
   goal(4,2,6),goal(4,3,6),goal(5,4,6),goal(6,3,5),goal(6,4,5),
   goal(2,5,4),goal(5,5,4),goal(8,5,7),goal(12,5,7),goal(13,6,7),
   goal(12,7,7),goal(9,7,4),goal(5,7,4),goal(11,8,1),goal(10,8,2),
   goal(5,9,2),goal(7,13,1),goal(11,12,1),goal(3,12,1),goal(9,10,2),
   goal(8,11,2)
  ],[
   ['prism',3,7,0],['mirror',3,13,3],['mirror',11,13,1],
   ['bender',7,11,3],['mirror',9,11,1],['bender',9,9,5],
   ['prism',11,7,1],['mirror',13,7,1],['mirror',13,5,7],
   ['prism',6,5,4],['bender',3,2,5],['dualReflector',6,2,3],
   ['doppler',5,2,0]
  ],[
   text('Od prawego białego kryształu spójrz w lewo. Jak musiałyby wpadać trzy barwy do pryzmatu, gdyby światło biegło wstecz?',
        'Look left from the white crystal on the right. Imagine running the prism in reverse. Where should its three colours enter?'),
   text('Niebieski biegnie prosto. Czerwony ma wrócić z dołu, a zielony wejść skosem między nimi. Zostaw dla zieleni dwa zakręty po 45°.',
        'Keep blue straight. Bring red up from below and green in diagonally between them. Save two 45° bends for green.'),
   text('Na górze cyjanowi i magencie brakuje niebieskiego. Zawróć ku sobie zieleń i czerwień z trzeciego pryzmatu. Niech miną się w jednym dopplerze.',
        'Cyan and magenta both need blue at the top. Turn green and red from the third prism towards each other and let them cross in one Doppler.')
  ]),
 trial(text('Cztery śluzy','Four locks'),
  text('Sześć ciemnych kryształów przecina drogę czterem laserom. Zachowaj ciemność w środku.',
       'Six dark crystals block four lasers. Keep the centre dark.'),'greece',5,[
   laser(0,3,2,1),laser(11,0,4,4),laser(14,11,6,2),
   laser(3,14,0,1),
   goal(1,6,5),goal(1,8,6),goal(2,2,5),goal(2,3,5),goal(2,11,6),
   goal(2,12,5),goal(3,12,5),goal(5,13,5),goal(10,13,5),goal(11,12,5),
   goal(12,12,5),goal(13,11,7),goal(13,6,5),goal(12,3,5),goal(12,2,5),
   goal(11,2,5),goal(8,1,5),goal(3,2,5),goal(7,3,0),goal(7,11,0),
   goal(3,7,0),goal(11,7,0),goal(6,6,0),goal(9,5,0)
  ],[
   ['mobileTeleporter',3,3,0],['mobileTeleporter',11,3,0],['mobileTeleporter',3,11,0],
   ['mobileTeleporter',11,11,0],['mirror',13,3,7],['mirror',11,13,1],
   ['mirror',1,11,3],['mirror',3,1,5],['bender',13,13,2],
   ['bender',1,13,4],['quadBender',1,1,2],['quadBender',13,1,0],
   ['doppler',1,7,6]
  ],[
   text('Wyobraź sobie kwadrat. Ciemne kryształy leżą na jego bokach i przekątnych. Jak przeskoczyć wszystkie sześć odcinków czterema portalami?',
        'Imagine a square. Dark crystals mark its sides and diagonals. How can four portals bypass all six spans?'),
   text('Przy każdym wierzchołku potrzebne są trzy kierunki. Na zewnątrz kwadratu lustra zawracają światło na boki, a zakrzywiacze na przekątne.',
        'Each corner needs three directions. Outside the square use mirrors to return light to the sides and benders to feed the diagonals.'),
   text('Porównaj cyjan i magentę po lewej. Oba potrzebują niebieskiego. Przesuń ku niemu czerwień i zieleń z przeciwnych stron tego samego dopplera.',
        'Compare cyan and magenta on the left. Both need blue. Shift red and green towards blue from opposite ends of the same Doppler.')
  ]),
 trial(text('Splątane pary','Tangled pairs'),
  text('Z jednego źródła utwórz trzy pary wiązek. Każda para ma własny rytm zmian.',
       'Build three pairs of beams from a single source. Each pair has its own rhythm of colour changes.'),'rome',5,[
   laser(0,7,2,1),
   goal(7,4,2),goal(7,6,5),goal(7,8,7),goal(7,9,1),goal(7,10,4),
   goal(4,3,4),goal(6,3,2),goal(9,3,2),goal(10,3,5),goal(12,7,1),
   goal(10,5,1),goal(11,2,5),goal(13,0,5),goal(2,7,5),goal(3,7,7),
   goal(3,3,6),goal(3,11,6),goal(4,9,2),goal(6,7,5),goal(4,11,6),
   goal(6,12,4),goal(13,12,4),goal(9,11,4),goal(11,11,1)
  ],[
   ['tangler',7,7,0],['doppler',7,5,6],['tangler',7,3,6],
   ['tangler',7,11,2],['doppler',5,3,4],['doppler',10,11,0],
   ['mirror',2,3,5],['mirror',12,11,1],['bender',12,3,0],
   ['bender',2,11,4],['complementor',5,8,1],['complementor',9,6,1],
   ['quadBender',3,12,3]
  ],[
   text('Zacznij na środkowej kolumnie. Zmień kolor tylko nad źródłem rozgałęzienia i obserwuj, gdzie zmienia się dolna wiązka.',
        'Start on the middle column. Shift only the upper branch and watch where the lower beam changes too.'),
   text('Rozdziel zieleń i błękit w dwóch kolejnych splątaniach. Sprawdź zmianę barwy na lewym ramieniu górnej pary i prawym dolnej.',
        'Split green and blue into two new pairs. Shift the left arm of the upper pair and the right arm of the lower one.'),
   text('Zachowaj zewnętrzne piony. Zagnij ich końce na przecinające się przekątne. Dopełnienie zieleni da magentę, a czerwieni cyjan.',
        'Keep the outer verticals. Bend their ends onto crossing diagonals. Complement green for magenta and red for cyan.')
  ]),
 trial(text('Wspólny ton','Common tone'),
  text('Na dole zostaw tylko wspólną barwę obu wiązek. U góry oba lasery mają świecić na żółto.',
       'Keep only the shared colour below. Both laser paths must turn yellow above.'),'nordic',5,[
   laser(0,1,2,1),laser(14,1,6,2),
   goal(1,1,3),goal(4,2,3),goal(6,4,7),goal(8,4,7),goal(10,2,3),
   goal(13,1,3),goal(3,4,6),goal(11,4,5),goal(6,6,3),goal(8,6,3),
   goal(0,4,2),goal(14,4,1),goal(2,8,6),goal(12,8,5),goal(5,9,6),
   goal(9,9,5),goal(6,10,6),goal(8,10,5),goal(3,9,6),goal(11,9,5),
   goal(7,13,4)
  ],[
   ['bender',3,1,7],['bender',11,1,6],['splitter',7,5,0],
   ['splitter',4,8,0],['splitter',10,8,0],['logicGate',7,11,4],
   ['doppler',5,7,3],['doppler',9,7,5],['bender',2,10,3],
   ['bender',12,10,2],['mirror',2,4,5],['mirror',12,4,7],
   ['complementor',7,4,0]
  ],[
   text('Zacznij od niebieskiego kryształu na dole. Którą składową mają wspólną cyjan i magenta? To zadanie dla bramki.',
        'Start at the blue crystal below. Which channel do cyan and magenta share? Use a gate to isolate it.'),
   text('Nie rozdzielaj źródeł od razu. Spotkaj je na jednym rozdzielaczu. Dwie kopie żółci przesuń w przeciwnych kierunkach.',
        'Bring the sources to a single splitter first. Shift the two copies of yellow in opposite directions.'),
   text('Bramka ma już błękit. Zewnętrznymi torami skieruj pozostałe kopie na jeden dopełniacz nad rozdzielaczem. Wrócą jako czerwień i zieleń.',
        'The gate has blue. Route the spare copies up the outer paths to one complementor above the splitter. They return as red and green.')
  ]),
 trial(text('Dwa serca','Two hearts'),
  text('Połącz dwa rozbłyski bez zapalania środka. Każdy z nich ma zasilić drugi.',
       'Link two starbursts without lighting the centre. Each must power the other.'),'japan-dusk',5,[
   laser(3,14,0,1),fixed('starburst',3,7),fixed('starburst',11,7),
   goal(7,7,0),goal(3,1,1),goal(0,7,1),goal(1,5,3),goal(2,8,3),
   goal(4,6,3),goal(4,8,3),goal(3,4,3),goal(6,4,6),goal(8,4,6),
   goal(10,4,6),goal(11,5,6),goal(10,6,7),goal(12,7,2),goal(13,5,7),
   goal(14,10,7),goal(4,7,3),goal(10,7,3),goal(9,9,7),goal(7,11,7),
   goal(9,11,5),goal(8,14,4),goal(1,9,3),goal(5,13,7)
  ],[
   ['doppler',5,5,7],['mirror',7,3,6],['multiFilter',9,5,2],
   ['mobileTeleporter',9,7,0],['mobileTeleporter',5,7,0],['complementor',6,10,1],
   ['complementor',11,8,0],['bender',11,9,1],['primaryLogicGate',8,12,4],
   ['bender',0,4,5],['mirror',11,4,7],['doppler',4,4,0]
  ],[
   text('Przyjrzyj się osiom i przekątnym obu rozbłysków. Wejście po skosie zasila osie, a wejście z boku zasila przekątne.',
        'Compare the axes and diagonals of each starburst. A diagonal input feeds the axes. An axial input feeds the diagonals.'),
   text('Z lewej przekątnej doprowadź do prawego rozbłysku tylko zieleń. Wróć z nią poziomo przez dwa portale po obu stronach ciemnego kryształu.',
        'From the left diagonal feed only green into the right starburst. Return horizontally through two portals flanking the dark crystal.'),
   text('Teraz górną lewą przekątną biegnie żółć. Przesuń ją do cyjanu i skieruj z góry w prawy rozbłysk. Na dole dopełnij żółć i zieleń przed bramką.',
        'Yellow now leaves on the upper left diagonal. Shift it to cyan and feed the right starburst from above. Below, complement yellow and green before the gate.')
  ]),
 trial(text('Trzy klucze','Three keys'),
  text('Z trzech barw złożonych wydobądź biel. Trzy czarne kryształy muszą pozostać ciemne.',
       'Recover white from three mixed colours. Keep all three black crystals dark.'),'greece-dusk',5,[
   laser(0,2,2,6),laser(14,2,6,5),laser(0,13,2,3),
   goal(2,2,6),goal(5,3,6),goal(6,4,6),goal(8,4,5),goal(12,2,5),
   goal(1,5,6),goal(2,7,6),goal(13,4,5),goal(12,7,5),goal(7,7,4),
   goal(7,9,7),goal(7,10,4),goal(4,13,3),goal(9,13,3),goal(2,12,3),
   goal(3,10,3),goal(11,10,3),goal(13,12,3),goal(6,9,3),goal(9,9,3),
   goal(7,14,1),goal(7,2,0),goal(4,5,0),goal(10,5,0)
  ],[
   ['splitter',1,2,3],['splitter',13,2,1],['bender',4,2,7],
   ['bender',10,2,6],['logicGate',7,5,4],['splitter',2,13,1],
   ['bender',2,11,5],['bender',14,13,1],['bender',1,6,4],
   ['bender',13,6,1],['primaryLogicGate',4,9,2],['primaryLogicGate',10,9,6],
   ['doppler',7,11,2]
  ],[
   text('Która barwa należy jednocześnie do cyjanu i magenty? Sprawdź tak samo dwie pozostałe pary. Każda daje inny klucz do bieli.',
        'Which colour belongs to both cyan and magenta? Check the other two pairs too. Each gives a different key to white.'),
   text('Rozdziel każde źródło na dwie drogi. Górna bramka ma porównać cyjan z magentą. Do każdej z bocznych doprowadź po jednej kopii żółci.',
        'Split each source in two. Compare cyan and magenta at the upper gate. Send a copy of yellow to each side gate.'),
   text('Zachowaj niebieski pion aż za biały kryształ. Skieruj zieleń z lewej i czerwień z prawej na siebie. Dopiero pod tym spotkaniem zmień błękit w czerwień.',
        'Keep the vertical blue path past the white crystal. Aim green from the left and red from the right at each other. Shift blue to red below that meeting.')
  ]),
 trial(text('Echo fali','Wave echo'),
  text('Dwie splątane wiązki mają pokonać tę samą przekątną w przeciwnych kierunkach. Liczy się długość drogi.',
       'Two entangled beams must travel the same diagonal in opposite directions. Path length matters.'),'rome-dusk',5,[
   laser(0,7,2,1),
   goal(7,3,4),goal(7,11,2),goal(4,2,4),goal(6,2,4),goal(2,4,0),
   goal(2,5,0),goal(2,7,5),goal(2,8,6),goal(2,9,2),goal(3,10,2),
   goal(4,9,2),goal(6,7,3),goal(7,6,3),goal(8,5,2),goal(10,3,5),
   goal(11,2,4),goal(12,3,4),goal(12,8,4),goal(12,10,2),goal(12,11,2),
   goal(9,12,2),goal(11,12,2),goal(7,9,5),goal(7,4,6)
  ],[
   ['tangler',7,7,0],['doppler',7,5,6],['doppler',7,10,6],
   ['mirror',7,2,7],['mirror',7,12,3],['mirror',2,2,5],
   ['mirror',12,12,1],['mobileTeleporter',2,3,0],['mobileTeleporter',2,6,0],
   ['doppler',12,9,6],['bender',2,11,3],['bender',12,1,7],
   ['doppler',9,4,3]
  ],[
   text('Śledź obie połówki naraz, po jednym polu. Zmiana barwy u góry zmienia także dół w tym samym kroku. Przesunięcia powinny nastąpić kolejno.',
        'Follow both halves one cell at a time. A shift above also changes the lower beam in the same step. Stagger the shifts.'),
   text('Najpierw zmień kolor u góry, krok później na dole. Wyprowadź górną wiązkę w lewo i dolną w prawo. Portal skróci drogę przy dwóch ciemnych celach.',
        'Shift above first, then below one step later. Turn the upper ray left and the lower ray right. Shorten the path past both dark targets with portals.'),
   text('Przyjrzyj się lewej krawędzi. Magenta ma przejść w cyjan, potem w zieleń. Moment pierwszej zmiany ustala doppler po prawej. Drugi pracuje w obie strony na przekątnej.',
        'Read down the left edge. Magenta should give way to cyan, then green. The right Doppler sets the first transition. Another works both ways on the diagonal.')
  ]),
 trial(text('Powrót widma','Spectrum return'),
  text('Jeden biały laser i dwa pryzmaty. Znajdź drogę powrotną przez już użyte szkło.',
       'One white laser and two prisms. Find a return path through glass you have already used.'),'nordic-dusk',5,[
   laser(0,7,2,7),
   goal(7,3,1),goal(8,4,5),goal(12,0,5),goal(4,2,1),goal(3,5,1),
   goal(3,9,3),goal(3,11,5),goal(2,12,6),goal(2,13,4),goal(5,13,7),
   goal(5,9,4),goal(7,10,7),goal(7,8,7),goal(7,14,7),goal(11,13,6),
   goal(13,9,7),goal(13,12,6),goal(13,8,6),goal(10,7,4),goal(9,9,6),
   goal(10,10,6),goal(11,5,6),goal(8,6,6),goal(9,5,7)
  ],[
   ['prism',7,7,0],['bender',11,11,2],['splitter',11,7,1],
   ['bender',11,3,7],['mirror',13,7,7],['mirror',13,13,1],
   ['splitter',7,13,1],['prism',3,13,4],['quadBender',1,13,0],
   ['mirror',1,11,4],['mirror',3,2,5],['bender',6,2,7],
   ['complementor',6,6,1]
  ],[
   text('Spójrz na dwa cyjanowe ramiona po prawej. Jak skierować do jednego rozdzielacza błękit ze środka i zieleń z przekątnej?',
        'Look at the two cyan arms on the right. How could one splitter take blue from the centre and green from the diagonal?'),
   text('Jedną kopię cyjanu wyślij górą z powrotem w pierwszy pryzmat. Drugą poprowadź dołem w lewo. Na dole trzeba znowu zebrać trzy składowe.',
        'Return one copy of cyan to the first prism from above. Send the other left along the bottom. Bring all three components together again there.'),
   text('Przy drugim pryzmacie wyślij zieleń po skosie w górę i w lewo. Na drodze powrotnej dopełnij ją dopiero za białym promieniem źródła. Czerwień zawróć nad nim.',
        'Send green up and left from the second prism. On its way back, complement it only after crossing the white source beam. Fold red over the source beam.')
  ]),
 trial(text('Ciemny port','Dark port'),
  text('Zatrzymaj biel przed ciemnym kryształem. W tym samym miejscu światło ma płynąć pionowo.',
       'Stop white short of the dark crystal. Vertical traffic must still pass through the same cell.'),'rome',5,[
   laser(0,5,2,1),laser(3,0,4,2),laser(8,0,4,4),
   laser(11,0,4,6),
   goal(3,1,6),goal(9,2,6),goal(13,2,6),goal(8,4,4),goal(1,4,6),
   goal(2,5,7),goal(5,5,3),goal(7,5,3),goal(9,5,7),goal(13,5,0),
   goal(3,6,7),goal(8,7,7),goal(11,7,7),goal(11,3,7),goal(2,9,6),
   goal(7,9,6),goal(10,9,6),goal(8,11,3),goal(4,12,7),goal(6,12,5),
   goal(10,12,7),goal(8,13,6),goal(11,14,6),goal(13,11,6)
  ],[
   ['splitter',3,5,3],['splitter',8,5,3],['complementor',11,5,0],
   ['multiFilter',8,9,3],['mirror',3,12,3],['complementor',5,12,0],
   ['splitter',8,12,3],['dualReflector',11,12,1],['mirror',8,14,3],
   ['mirror',13,14,1],['mirror',13,9,7],['mirror',1,9,3],
   ['mirror',1,2,5]
  ],[
   text('Jaki kolor pozostaje po odjęciu wszystkich trzech składowych od bieli? Ten sam przyrząd na drugim torze ma zamienić cyjan w czerwień.',
        'What remains after subtracting all three channels from white? The same instrument must turn cyan into red on the other axis.'),
   text('Dodaj zieleń do czerwieni i dopiero potem niebieski. Użyj dwóch rozdzielaczy. Druga kopia bieli powinna trafić w dół na filtr, który wydzieli zieleń.',
        'Add green to red, then add blue. Use two splitters. Send the spare copy of white down to a filter that extracts green.'),
   text('Zostaw filtr na miejscu. Zawiń dolny cyjan wokół prawego rogu i przejdź przez ten filtr od prawej. W poziomie potrzebujesz obu składowych.',
        'Keep the filter in place. Wrap the lower cyan around the right corner and pass through the filter from the right. Both channels must survive horizontally.')
  ]),
 trial(text('Kontrapunkt','Counterpoint'),
  text('Cztery skręty, dwie bramki i jeden czerwony laser. Zbuduj wspólny tor dla powracających barw.',
       'Four turns, two gates and one red source. Build a shared path for the returning colours.'),'nordic',5,[
   laser(0,7,2,1),fixed('twister',3,3),fixed('twister',3,11),
   fixed('twister',11,3),fixed('twister',11,11),fixed('starburst',7,7),
   goal(4,4,1),goal(5,5,1),goal(6,4,6),goal(7,4,6),goal(8,1,1),
   goal(9,1,1),goal(8,3,2),goal(10,4,1),goal(9,5,7),goal(3,6,6),
   goal(6,6,7),goal(8,6,7),goal(3,7,7),goal(4,8,6),goal(5,9,7),
   goal(4,10,1),goal(6,12,1),goal(5,13,1),goal(11,10,1),goal(10,10,1),
   goal(7,10,5),goal(8,8,1),goal(10,2,1),goal(4,12,1)
  ],[
   ['bender',2,4,4],['bender',8,0,6],['complementor',5,4,0],
   ['doppler',8,2,2],['primaryLogicGate',8,4,3],['bender',12,10,0],
   ['bender',6,14,2],['doppler',9,10,4],['complementor',8,10,0],
   ['complementor',6,11,0],['primaryLogicGate',6,10,7],['bender',10,6,1],
   ['bender',2,6,5]
  ],[
   text('Każdy z czterech skrętów oddala światło od środka. Połącz górne ramiona w jednej bramce, a dolne w drugiej. Obie powinny świecić po skosie.',
        'Each of the four turns takes light away from the centre. Pair the upper arms at one gate and the lower arms at another. Both should emit diagonally.'),
   text('U góry porównaj cyjan z zielenią. Na dole porównaj cyjan z magentą. Aby otrzymać magentę, najpierw zmień czerwień w zieleń, a potem ją dopełnij.',
        'Compare cyan with green above and cyan with magenta below. For magenta, first shift red to green, then complement it.'),
   text('Poprowadź wyjścia bramek ku sobie poziomo tuż nad rozbłyskiem. Każdy z dwóch ostatnich zakrzywiaczy musi też odbić promień nadchodzący z drugiej strony.',
        'Aim the gate outputs at one another horizontally just above the starburst. Each of the last two benders must also turn the beam from the opposite side.')
  ]),
 trial(text('Cztery sita','Four sieves'),
  text('Z czterech pojedynczych barw zbuduj dwie dwubarwne przekątne.',
       'Build two dual-colour diagonals from four single-colour outputs.'),'japan-dusk',5,[
   laser(0,4,2,5),laser(10,0,4,3),laser(14,10,6,5),laser(4,14,0,6),
   goal(10,1,3),goal(6,2,3),goal(9,2,3),goal(4,3,3),goal(3,4,5),
   goal(11,4,5),goal(2,5,5),goal(12,5,5),goal(2,9,3),goal(12,8,5),
   goal(3,10,3),goal(11,10,5),goal(4,11,6),goal(10,11,6),goal(5,12,6),
   goal(8,12,6),goal(5,5,5),goal(6,6,5),goal(8,8,5),goal(9,9,5),
   goal(5,9,6),goal(6,8,6),goal(8,6,6),goal(9,5,6),goal(7,7,7),
   goal(7,4,0)
  ],[
   ['splitter',2,4,3],['mirror',2,10,3],['splitter',10,2,1],['mirror',4,2,5],
   ['splitter',12,10,3],['mirror',12,4,7],['splitter',4,12,1],['mirror',10,12,1],
   ['primaryLogicGate',4,4,3],['doppler',10,3,2],['primaryLogicGate',10,4,5],['primaryLogicGate',10,10,7],
   ['doppler',2,7,2],['primaryLogicGate',4,10,1]
  ],[
   text('Każdy laser powinien zasilić dwie sąsiednie bramki. Rozdziel go przed pierwszą i zawróć drugie ramię na przeciwległy koniec boku.',
        'Feed two adjacent gates with each laser. Split before the first gate, then fold the other branch back at the far end of that side.'),
   text('Bramki w przeciwległych rogach celują w siebie. Na jednej przekątnej połącz czerwień z błękitem, na drugiej zieleń z błękitem. Żółć po prawej zmień w cyjan przed bramką.',
        'Aim opposite gates at one another. Pair red with blue on one diagonal and green with blue on the other. Shift the yellow on the right to cyan before the gate.'),
   text('Brakuje zieleni z dołu po lewej. Na lewym boku zmień magentę w żółć dopiero po rozdzieleniu. Bramka wybierze zieleń, bo jest wspólna dla żółci i cyjanu.',
        'Supply green from the lower left. Shift the left branch from magenta to yellow only after the split. Yellow shares green with cyan.')
  ]),
 trial(text('Drugi brzeg','Far shore'),
  text('Przenieś jedną z dwóch splątanych wiązek za ścianę. Ich kolory wciąż są ze sobą powiązane.',
       'Send one entangled beam past the wall. Their colours are still linked.'),'greece-dusk',5,[
   laser(0,7,2,1),fixed('teleporter',3,5),fixed('wall',3,3),
   goal(3,6,5),goal(3,2,0),goal(4,0,5),goal(6,0,4),goal(9,0,1),
   goal(11,2,1),goal(14,5,1),goal(14,7,7),goal(14,8,6),goal(13,7,1),
   goal(10,7,1),goal(4,7,6),goal(7,4,1),goal(12,4,1),goal(2,4,1),
   goal(3,9,5),goal(3,10,7),goal(3,13,3),goal(4,14,3),goal(5,14,1),
   goal(9,14,1),goal(11,12,1),goal(11,10,7),goal(7,10,6),goal(13,10,6),
   goal(11,6,1)
  ],[
   ['tangler',3,7,0],['mobileTeleporter',3,1,0],['mirror',3,0,5],['doppler',3,12,2],
   ['mirror',3,14,3],['mirror',11,14,1],['doppler',8,0,0],['mirror',11,0,7],
   ['splitter',11,7,1],['complementor',6,7,0],['splitter',11,4,3],['mirror',14,4,7],
   ['complementor',14,6,0],['mirror',14,10,1]
  ],[
   text('Ustaw splątywacz pod portalem, żeby rozdzielić czerwień w pionie. Wyjście ustaw tuż nad ciemnym kryształem, żeby ominąć go w całości.',
        'Entangle red vertically below the portal. Put the exit just above the dark crystal so the beam skips it entirely.'),
   text('Śledź oba ramiona po jednym kroku. Kiedy dolne zmienia kolor na zielony, górne musi już biec w prawo. Drugą zmianę koloru wykonaj na górnym odcinku.',
        'Follow both arms one step at a time. When the lower one shifts to green, the upper one should already be heading right. Make the second shift on the top edge.'),
   text('Na prawym skraju zmień czerwień w cyjan dopełniaczem i zawróć wiązkę w lewo. Powinien przeciąć pionowe tory dokładnie na wysokości dwóch brakujących białych kryształów.',
        'At the far right, invert red to cyan and send it left. Cross the vertical paths at the height of the two remaining white crystals.')
  ]),
 trial(text('Wiatrak','Pinwheel'),
  text('Cztery promienie wpadają do środka. Każdy narożnik ma obsłużyć dwa kierunki.',
       'Four rays converge. Each corner has to serve two directions.'),'rome-dusk',5,[
   laser(0,7,2,1),laser(7,0,4,2),laser(14,7,6,4),laser(7,14,0,3),
   goal(7,2,6),goal(9,2,6),goal(10,2,4),goal(3,3,3),goal(2,5,7),
   goal(5,5,7),goal(7,5,7),goal(9,5,6),goal(11,5,2),goal(6,6,3),
   goal(8,6,4),goal(2,7,3),goal(5,7,3),goal(9,7,6),goal(12,7,6),
   goal(6,8,1),goal(8,8,2),goal(5,9,3),goal(7,9,7),goal(9,9,7),
   goal(12,9,6),goal(4,10,1),goal(10,10,2),goal(5,12,3),goal(7,12,3),
   goal(12,11,2)
  ],[
   ['quadBender',7,7,0],['bender',2,12,4],['bender',12,12,2],['bender',12,2,0],
   ['bender',2,2,6],['splitter',9,12,1],['splitter',12,5,3],['splitter',5,2,1],
   ['splitter',2,9,3],['complementor',9,8,0],['complementor',8,5,0],['complementor',5,6,0],
   ['complementor',6,9,0]
  ],[
   text('Ustaw zakrzywiacz czterostronny na przecięciu osi. Z przekątnych wyprowadź cztery boki kwadratu, obchodząc środek w jednym kierunku.',
        'Put the four-way bender where the axes cross. Turn the diagonals into four sides of a square winding in the same direction.'),
   text('Na każdym boku odgałęź światło do wnętrza. Każde odgałęzienie musi dolecieć aż na przeciwległy bok i zmienić tam kolor kryształu.',
        'Branch inward from each side. Each branch has to reach the opposite side and change a crystal’s colour there.'),
   text('Biel nad środkiem wymaga magenty. Odwróć zieleń lecącą z prawej przed przecięciem osi. Pozostałe trzy dopełnienia rozmieść obrotowo wokół środka.',
        'White above the centre needs magenta. Invert green coming from the right before it crosses the axis. Repeat the pattern around the centre for the other three complements.')
  ]),
 trial(text('Kontrafala','Counterwave'),
  text('Dwie białe wiązki spotykają się na jednej linii. Zachowaj między nimi czysty błękit.',
       'Two white beams meet on one line. Keep the span between them pure blue.'),'nordic-dusk',5,[
   laser(0,7,2,7),laser(14,7,6,7),
   goal(7,1,5),goal(3,2,2),goal(5,2,5),goal(6,2,5),goal(9,2,1),
   goal(1,3,2),goal(5,3,2),goal(7,4,6),goal(10,4,1),goal(8,5,2),
   goal(12,5,2),goal(7,6,4),goal(5,7,4),goal(8,7,4),goal(12,7,7),
   goal(2,8,2),goal(5,8,2),goal(4,9,1),goal(6,9,2),goal(7,10,6),
   goal(9,11,2),goal(13,11,2),goal(6,12,1),goal(8,12,5),goal(11,12,2),
   goal(7,14,5)
  ],[
   ['prism',4,7,0],['prism',10,7,4],['splitter',7,7,3],['mirror',4,12,3],
   ['mirror',10,2,7],['splitter',7,2,3],['splitter',7,12,3],['complementor',4,2,0],
   ['complementor',10,12,0],['mirror',2,2,5],['mirror',12,12,1],['bender',6,3,7],
   ['bender',8,11,3]
  ],[
   text('Obróć pryzmaty o pół obrotu względem siebie. Niebieskie wiązki powinny mijać się na osi laserów, a czerwone odejść pionowo.',
        'Set the prisms half a turn apart. Blue rays should pass each other on the laser axis while red leaves vertically.'),
   text('Jeden rozdzielacz w środku odsyła błękit w górę i w dół. Tam, gdzie spotyka czerwień, użyj kolejnych rozdzielaczy, by wysłać magentę w dwóch kierunkach.',
        'One central splitter sends blue both up and down. Where it meets red, use the other splitters to send magenta in two directions.'),
   text('Zieleń na bokach uzyskasz z dopełnienia magenty. Dwie ukośne zielone wiązki z pryzmatów skręć na zewnątrz, zanim dotrą do magentowych kryształów.',
        'Complement magenta to supply green at the sides. Bend the two diagonal green rays from the prisms outward before they reach the magenta crystals.')
  ]),
 trial(text('Wspólny wylot','Shared outlet'),
  text('Znajdź jedno wyjście dla trzech białych wiązek. Dwa dodatkowe lasery pracują pod prąd.',
       'Find one exit for three white beams. Two more lasers run against the flow.'),'japan',5,[
   laser(0,5,2,7),laser(5,0,4,7),laser(0,0,3,7),fixed('teleporter',2,5),
   fixed('teleporter',5,2),fixed('teleporter',2,2),fixed('wall',3,5),fixed('wall',5,3),
   fixed('wall',3,3),laser(12,14,0,4),laser(14,12,6,1),
   goal(1,2,6),goal(2,1,3),goal(6,2,6),goal(7,2,6),goal(9,2,1),
   goal(12,3,1),goal(4,4,0),goal(6,5,7),goal(9,5,1),goal(13,5,4),
   goal(2,6,3),goal(6,6,7),goal(12,7,4),goal(5,8,4),goal(8,8,6),
   goal(9,9,6),goal(11,10,6),goal(14,10,2),goal(2,10,4),goal(5,11,4),
   goal(10,11,1),goal(12,11,6),goal(4,12,4),goal(8,12,1),goal(12,12,7),
   goal(5,14,1)
  ],[
   ['mobileTeleporter',5,5,0],['multiFilter',7,5,0],['multiFilter',5,7,0],['multiFilter',7,7,2],
   ['dualReflector',12,5,1],['dualReflector',5,12,1],['bender',10,10,3],['splitter',12,10,3],
   ['splitter',10,12,3],['mirror',12,2,7],['mirror',2,12,3],['complementor',8,2,0],
   ['complementor',2,8,0]
  ],[
   text('Przedłuż w myślach trzy białe promienie za przeszkody. Ich wspólny punkt za ciemnym kryształem to miejsce na ruchomy portal.',
        'Extend all three white rays past the obstacles. Their common point beyond the dark crystal is the mobile portal site.'),
   text('Za wyjściem wybierz po jednej barwie na kierunek. Skieruj czerwień w prawo, błękit w dół i zieleń po skosie. Zewnętrzne lasery wprowadź na te same lustra dwustronne.',
        'Choose one colour per exit direction. Send red right, blue down and green diagonally. Bring the outer lasers onto those same double-sided mirrors.'),
   text('Zawróć czerwień wzdłuż górnego rzędu portali, a błękit wzdłuż lewej kolumny. Dopełnij oba kolory przed portalami, żeby zapalić skrajne kryształy.',
        'Return red along the upper row of portals and blue along the left column. Complement both before the portals to light the outer crystals.')
  ]),
 trial(text('Piece widma','Spectral kilns'),
  text('Zrób biel w dwóch zamkniętych obiegach. Pomiędzy nimi musi pozostać ciemno.',
       'Build white in two closed loops. Keep the space between them dark.'),'greece',5,[
   laser(0,5,2,1),laser(14,9,6,2),laser(0,7,2,5),laser(14,7,6,6),
   goal(4,1,7),goal(9,1,7),goal(12,1,7),goal(3,2,7),goal(1,3,6),
   goal(5,3,6),goal(13,3,7),goal(8,4,6),goal(4,5,7),goal(12,5,7),
   goal(3,6,7),goal(10,6,6),goal(6,7,0),goal(1,7,5),goal(13,7,6),
   goal(4,8,5),goal(11,8,7),goal(2,9,7),goal(10,9,7),goal(6,10,5),
   goal(1,11,7),goal(9,11,5),goal(13,11,5),goal(11,12,7),goal(8,13,7),
   goal(10,13,7)
  ],[
   ['splitter',3,5,3],['mirror',13,5,1],['mirror',13,1,7],['mirror',3,1,5],
   ['doppler',7,1,4],['splitter',11,9,3],['mirror',1,9,5],['mirror',1,13,3],
   ['mirror',11,13,1],['doppler',7,13,0],['logicGate',3,7,3],['logicGate',11,7,7],
   ['bender',7,11,3],['bender',7,3,7]
  ],[
   text('Na czerwonym i zielonym torze rozdzielacz ma przepuścić światło prosto i jednocześnie zawrócić je do własnego obiegu. Zamknij każdy prostokąt trzema lustrami.',
        'Use a splitter on each red and green path to pass light straight and feed it back into its own loop. Close each rectangle with three mirrors.'),
   text('W każdym obiegu kolejne okrążenie musi zmienić kolor. Gdy zgromadzisz wszystkie trzy barwy, wyślij biel ku środkowi przez rozdzielacz.',
        'Change colour on every lap of each loop. Once all three colours circulate, let the splitter send white toward the centre.'),
   text('Bramki zatrzymają tylko część wspólną z bielą. Wyprowadź magentę ukośnie w dół, cyjan ukośnie w górę. Dopiero na osi środkowej skręć oba promienie ku bokom.',
        'Each gate keeps the channels shared with white. Send magenta diagonally down and cyan diagonally up. Turn both toward the sides on the central axis.')
  ]),
 trial(text('Podwójne halo','Twin halos'),
  text('Dwa rozbłyski mają wspólną zieleń. Wydobądź ją nad i pod ciemnym środkiem.',
       'Two starbursts share green. Extract it above and below the dark centre.'),'rome',5,[
   laser(3,0,4,3),laser(11,14,0,6),fixed('starburst',3,7),fixed('starburst',11,7),
   goal(7,2,2),goal(7,12,2),goal(6,4,3),goal(8,4,6),goal(6,10,3),
   goal(8,10,6),goal(3,1,7),goal(5,1,2),goal(9,13,2),goal(11,13,7),
   goal(1,3,5),goal(13,11,5),goal(1,6,3),goal(13,8,6),goal(1,8,1),
   goal(13,6,4),goal(5,5,7),goal(9,9,7),goal(10,5,6),goal(4,9,3),
   goal(4,12,1),goal(10,2,4),goal(6,14,1),goal(8,0,4),goal(7,7,0),
   goal(0,6,6)
  ],[
   ['primaryLogicGate',7,3,0],['primaryLogicGate',7,11,4],['mirror',7,1,7],['mirror',7,13,3],
   ['complementor',4,1,0],['complementor',10,13,0],['bender',1,5,6],['bender',13,9,2],
   ['bender',1,9,4],['bender',13,5,0],['dualReflector',1,1,1],['dualReflector',13,13,1],
   ['multiFilter',1,7,2],['multiFilter',13,7,0]
  ],[
   text('Znajdź dwa przecięcia żółtych i cyjanowych przekątnych na środkowej kolumnie. Ustaw tam bramki skierowane od siebie.',
        'Find the two intersections of yellow and cyan diagonals on the centre column. Aim the gates away from each other there.'),
   text('Zieleń z górnej bramki poprowadź w lewo, a z dolnej w prawo. Zamień obie w magentę przed przecięciem z torami laserów.',
        'Route the upper green output left and the lower one right. Turn both into magenta before they cross the laser paths.'),
   text('Zakrzywiacze na bokach muszą pracować w dwóch kierunkach. Pomiędzy nimi odfiltruj czerwień z żółci po lewej i błękit z cyjanu po prawej. Drugi skręt wyśle te barwy po skosie.',
        'Each side bender works in two directions. Between them, extract red from yellow on the left and blue from cyan on the right. The next turn sends these colours diagonally.')
  ]),
 trial(text('Echo gwiazdy','Stellar echo'),
  text('Uruchom rozbłysk z dwóch różnych kierunków, mając tylko jedno źródło światła.',
       'Trigger the starburst from two different directions with just one light source.'),'nordic',5,[
   laser(0,7,2,7),fixed('starburst',7,7),fixed('teleporter',4,4),fixed('teleporter',10,10),
   fixed('teleporter',4,10),fixed('teleporter',10,4),
   goal(3,0,4),goal(7,0,4),goal(11,0,1),goal(2,1,7),goal(9,1,7),
   goal(7,2,5),goal(3,3,4),goal(11,3,7),goal(3,5,4),goal(5,5,7),
   goal(7,5,5),goal(9,5,7),goal(11,6,4),goal(3,7,7),goal(11,7,5),
   goal(5,9,7),goal(7,9,5),goal(9,9,7),goal(3,10,7),goal(3,11,7),
   goal(11,11,4),goal(6,13,7),goal(12,13,7),goal(3,14,4),goal(7,14,1),
   goal(11,14,4)
  ],[
   ['mobileTeleporter',2,2,0],['mobileTeleporter',12,12,0],['mobileTeleporter',2,12,0],['mobileTeleporter',12,2,0],
   ['bender',1,1,5],['bender',13,1,0],['bender',13,13,1],['bender',1,13,4],
   ['multiFilter',7,1,0],['multiFilter',7,13,2],['splitter',11,1,1],['splitter',3,13,1],
   ['multiFilter',11,5,0],['multiFilter',3,9,0]
  ],[
   text('Niech białe przekątne przeskoczą skrajne kryształy i dotrą do narożników. U góry oraz u dołu skieruj pary wiązek wprost na siebie.',
        'Jump the white diagonals over the outer crystals to reach the corners. Send the two upper rays straight at one another and do the same below.'),
   text('W połowie górnego toru przepuść poziomo czerwień, w połowie dolnego błękit. Niech wrócą przez zakrzywiacze i portale do rozbłysku. W ten sposób zasilisz również osie.',
        'Pass red horizontally halfway across the upper path and blue halfway across the lower one. Return both through the benders and portals to the starburst. This powers the axes too.'),
   text('Białe odgałęzienia od rozdzielaczy niosą za dużo zieleni. Przepuść tylko błękit za ostatnim białym kryształem na każdej z dwóch pionowych tras.',
        'The white splitter branches carry too much green. Pass only blue just beyond the last white crystal on each of the two vertical paths.')
  ])
];

export const MASTER_WORLDS=challengeRoute(trials.map(level=>level.world),0);
export const MASTER_LEVELS=validateLevels(trials);

// Keep the first release's save namespace as new trials are appended.
// Imported collections still use their full content, even with a matching prefix.
export function campaignProgressId(levels){
 if(levels===COUPLED_LEVELS)return COUPLED_PROGRESS_ID;
 if(levels===PARADOX_LEVELS)return PARADOX_PROGRESS_ID;
 return packFingerprint(levels===MASTER_LEVELS?levels.slice(0,5):levels);
}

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
  ()=>light(6,10)===7&&light(9,7)===7&&light(12,11)!==2,
  ()=>light(5,7)===4&&light(7,9)===1&&light(9,9)===2&&(light(7,12)!==5||light(11,13)!==3),
  ()=>light(11,10)===6&&light(12,11)===5&&light(0,13)!==1,
  ()=>light(11,4)===4&&light(6,4)===3&&(light(4,8)!==7||light(6,11)!==6),
  ()=>light(9,9)===5&&light(11,5)===1&&light(3,7)!==7,
  ()=>light(7,10)===4&&(light(3,5)!==7||light(11,5)!==7),
  ()=>light(7,8)===7&&light(3,8)===4&&(light(11,4)!==5||light(11,5)!==6),
  ()=>light(5,7)===7&&light(9,6)===7&&(light(2,1)!==3||light(3,12)!==6),
  ()=>light(11,7)===1&&light(8,5)===3&&light(8,9)===5&&(light(4,3)!==5||light(4,11)!==6),
  ()=>light(7,4)===2&&light(7,9)===4&&light(9,5)===4&&light(13,13)!==3,
  ()=>light(5,7)===6&&light(9,7)===5&&light(8,7)===5,
  ()=>light(5,0)===4&&light(10,0)===2&&light(7,13)===4&&(light(11,6)!==7||light(6,13)!==7),
  ()=>light(6,5)===3&&light(12,9)===2&&(light(5,5)!==7||light(8,12)!==7),
  ()=>light(7,3)===3&&light(11,7)===6&&(light(4,11)!==7||light(4,0)!==1),
  ()=>light(3,6)===5&&light(10,4)===1&&(light(11,11)!==3||light(11,13)!==3),
  ()=>light(9,2)===1&&light(11,3)===4&&(light(8,1)!==3||light(5,11)!==3),
  ()=>light(12,2)===4&&light(4,11)===4&&(light(11,12)!==1||light(2,3)!==1),
  ()=>light(11,11)===2&&light(9,7)===6&&light(1,6)!==5,
  ()=>light(3,11)===1&&light(11,5)===2&&(light(7,4)!==7||light(7,13)!==6),
  ()=>light(0,7)===4&&light(14,7)===2&&!light(6,7)&&!light(7,7)&&(light(12,10)!==7||light(12,11)!==7),
  ()=>light(9,7)===4&&light(10,4)===1&&light(7,11)===2,
  ()=>light(6,2)===6&&light(6,13)===3&&(light(9,3)!==7||light(4,9)!==4),
  ()=>light(4,6)===1&&light(10,8)===4&&light(2,6)===1&&light(14,6)!==2,
  ()=>light(1,2)===5&&light(7,10)===4&&light(9,7)===1&&(light(0,0)!==6||light(1,10)!==4),
  ()=>light(13,6)===2&&light(13,7)===4&&light(11,10)===2&&light(8,13)!==7,
  ()=>light(7,5)===2&&light(2,10)===1&&light(11,12)===2&&light(1,11)===4,
  ()=>light(7,14)===1&&light(3,4)===4&&light(9,7)===3,
  ()=>light(7,0)===6&&light(4,7)===7&&light(9,12)===2&&(light(13,13)!==7||light(9,14)!==6),
  ()=>light(12,7)===7&&light(9,7)===4&&light(10,8)===2&&(light(4,3)!==6||light(6,3)!==5),
  ()=>light(8,1)===5&&light(5,13)===5&&light(3,12)===5&&(light(1,6)!==5||light(1,8)!==6),
  ()=>light(4,3)===4&&light(11,11)===1&&light(2,7)===5&&(light(11,2)!==5||light(3,3)!==6),
  ()=>light(7,13)===4&&light(5,9)===6&&light(9,9)===5&&(light(1,1)!==3||light(13,1)!==3),
  ()=>light(1,5)===3&&light(12,7)===2&&!light(7,7)&&(light(13,5)!==7||light(8,14)!==4),
  ()=>light(7,7)===4&&light(7,10)===4&&light(3,10)===3&&(light(7,9)!==7||light(7,14)!==1),
  ()=>light(7,3)===4&&light(7,11)===2&&light(2,7)===5&&(light(2,8)!==6||light(10,3)!==5),
  ()=>light(5,13)===7&&light(3,11)===5&&light(3,9)===3&&(light(12,0)!==5||light(13,9)!==7),
  ()=>light(11,7)===7&&light(8,11)===3&&light(8,13)===6&&(light(2,9)!==6||light(9,2)!==6),
  ()=>light(8,3)===2&&light(7,10)===5&&(light(9,5)&2)&&(light(5,9)&4)&&(light(3,6)!==6||light(6,6)!==7),
  ()=>light(5,5)===5&&light(9,5)===4&&light(7,7)!==7,
  ()=>light(3,6)===5&&light(3,13)===3&&light(3,10)!==7,
  ()=>light(6,6)===3&&light(8,8)===2&&light(7,5)!==7,
  ()=>light(7,1)===5&&light(7,14)===5&&light(1,3)!==2,
  ()=>light(12,12)===7&&light(8,8)===6&&light(1,2)!==6,
  ()=>light(3,6)===7&&light(11,8)===7&&light(5,3)!==6,
  ()=>light(3,1)===7&&light(11,13)===7&&light(1,8)!==1,
  ()=>light(7,5)===5&&light(7,9)===5&&light(11,7)===7
 ];
 return ready[index]()?level.hints[2]:null;
}
