// PL/EN title, observation, experiment. The next move comes from the live solver.
export const lessons=[
 // 1
 ["W kontrze","Counterturn",
  "Zacznij od białego źródła. Którą barwę musisz wyjąć, zanim światło sięgnie A?","Start at white. Which colour must you extract before A?",
  "Filtr przygotuje czerwień. Przesuń widmo błękitu dopiero za drugim A.","Filter for red. Shift blue only after the other A."],
 // 2
 ["Trzy drogi czerwieni","Three ways from red",
  "Jedna odnoga wymaga dopełnienia, druga zmiany częstotliwości.","One branch needs inversion, the other a frequency shift.",
  "Rozdziel czerwień przed A. Dopełnij tor pionowy, Doppler zostaw na powrót z B.","Split red before A. Invert the vertical path and shift the return from B."],
 // 3
 ["Wyspa błękitu","Island of blue",
  "Żółte źródło może obsłużyć niebieską pętlę bez Dopplera.","Yellow can feed a blue loop without a Doppler.",
  "Odwróć żółć przed A. B ma podnieść obie wiązki na różne wysokości.","Invert yellow before A. Use B to lift both beams to different heights."],
 // 4
 ["Wspólny start","Shared start",
  "Obie trasy korzystają z żółci. Która może ją stracić wcześniej?","Both paths start yellow. Which can give it up early?",
  "Wyślij kopię w dół. Zmień kolor odnogi biegnącej w lewo przed A.","Send a copy down. Shift the leftbound branch before A."],
 // 5
 ["Zamiana torów","Trading places",
  "Obie białe wiązki mogą zamienić się rolami. Które lustro z każdej pary zawsze musi prowadzić do tego samego filtra?","The two white beams can swap roles. Which mirror in each pair always has to feed the same filter?",
  "Po obu stronach skieruj biel w przeciwnych kierunkach. Wolnymi lustrami połącz różne pary albo końce tej samej pary. Górne lustro A ma odbić biel w górę, dolne B w dół.","Turn white in opposite directions. Loose mirrors can link two ends of the same pair or cross-connect them. Aim the upper A up and lower B down."],
 // 6
 ["Czerwony klucz","Red key",
  "Z bieli trzeba wydzielić czerwony klucz. Zastanów się, jak z jednej odnogi uzyskać błękit i jego dopełnienie.","Separate red from white. How can one branch supply both blue and its complement?",
  "Po skręcie zmień czerwień w błękit. Za dolnym B odgałęź kopię w górę i dopełnij ją do żółci przed pierwszym białym przecięciem.","Shift the diverted red to blue. After the lower B, split a copy upwards and invert it to yellow before the first white crossing."],
 // 7
 ["Podwójny negatyw","Cross inversion",
  "Żółć ma stać się błękitem, a cyjan czerwienią. Jak wykonać obie przemiany jednym przyrządem?","Yellow must become blue and cyan must become red. How can one device do both jobs?",
  "Ustaw dopełniacz na przecięciu żółci z cyjanem między A. Wcześniej oddziel z cyjanu kopię, z której odfiltrujesz zieleń.","Invert the two beams at their crossing between the A mirrors. First split a copy of cyan and take green from it."],
 // 8
 ["Druga przemiana","Second shift",
  "Czerwień powinna wrócić po dwóch różnych przesunięciach widma.","Recover red using two opposite frequency shifts.",
  "Na dolnym odcinku uzyskaj zieleń. Cofnij zmianę po odbiciu od B.","Make green on the lower run. Undo the shift after B."],
 // 9
 ["Negatyw","Negative",
  "Czy magenta i błękit mogą powstać z tej samej zieleni?","Can the same green supply both magenta and blue?",
  "Filtruj przed rozwidleniem. Użyj dopełnienia pod nim i Dopplera na lewej pionowej trasie.","Filter before splitting. Invert below the fork and shift on the left vertical run."],
 // 10
 ["Trzy osie","Three axes",
  "Jeden multifiltr ma obsłużyć dwa proste tory i skos. Od którego wejścia zależy zieleń?","A multi-filter must serve two axes and a diagonal. Which input supplies green?",
  "Przed skrzyżowaniem zmień żółć na cyjan. Z bieli na skosie wybierz zieleń i zakrzyw ją w prawo. Na pozostałych osiach wyjdą błękit i czerwień.","Shift yellow to cyan before the junction. Extract green from diagonal white and bend it right. The other axes carry blue and red."],
 // 11
 ["Wspólne wyjście","Shared exit",
  "Masz dwa mury i tylko trzy portale. Które pole leży na przedłużeniu obu wiązek za murami?","Two walls, only three portals. Where do both beams cross beyond the walls?",
  "Ustaw wspólne wyjście między A. Biel ma z niego wyjść w dół, a czerwień w prawo. Dopiero za wyjściem wybierz błękit.","Put a shared exit between the A mirrors. Send white down and red right from it. Extract blue only beyond the exit."],
 // 12
 ["Biały węzeł","White junction",
  "Biały kryształ za murem wymaga spotkania czerwieni z cyjanem. Nie filtruj całego strumienia przed skokiem.","The white crystal beyond the wall needs red and cyan together. Keep the beam intact for the jump.",
  "Tuż za wyjściem rozdziel biel. W dół wyślij błękit, w prawo czerwień. Dopełnij tę drugą i zawróć ją ku górze.","Split white just after the exit. Send blue down and red right. Invert that red and take it upwards."],
 // 13
 ["Dwie śluzy","Double airlock",
  "Cztery portale muszą utworzyć dwa niezależne przejścia.","The four portals must form two independent passages.",
  "Rozdziel zieleń na wprost i w górę. Przeskocz jeden mur w poziomie, drugi między B.","Split green straight and up. Jump one wall horizontally and the other between B mirrors."],
 // 14
 ["Tranzyt","Transit",
  "Żółć nie może zmienić koloru w tunelu. Które dwa kryształy na lewo od muru wymuszają nawrót błękitu?","Yellow must keep its colour through the tunnel. Which two crystals left of the wall force a blue return loop?",
  "Przeprowadź żółć między A. Błękit poprowadź w lewo i z powrotem. Dopiero za niebieskimi kryształami zmień go w czerwień i skieruj po skosie w dół.","Tunnel yellow between the A mirrors. Loop blue out to the left and back. Shift it to red only after the blue crystals, then bend it diagonally down."],
 // 15
 ["W obie strony","Two-way traffic",
  "Magenta po obu stronach muru wymaga, żeby ta sama para portali przepuściła dwa przeciwbieżne promienie.","Magenta on both sides of the wall requires two opposing beams through the same portal pair.",
  "Wyceluj oba A w tunel. Między każdym źródłem a jego lustrem wstaw rozdzielacz. B powinny dostać odnogi wracające z przeciwnego źródła.","Aim both A mirrors into the tunnel. Put a splitter between each source and its mirror. Feed B with the returning light from the opposite source."],
 // 16
 ["Drugi podział","Second dispersion",
  "Światło może wejść do tego samego pryzmatu więcej niż raz.","Light can enter one prism more than once.",
  "Poprowadź błękit przez oba A i B. Na górnym powrocie zmień go w czerwień.","Route blue through both A and B pairs. Shift it to red on the upper return."],
 // 17
 ["Dwie czerwienie","Double red",
  "Potrzebujesz czerwieni z dwóch różnych kanałów pryzmatu.","Two different prism outputs must supply red.",
  "Pierwszą czerwień skieruj do B. Druga powstanie z błękitu na dolnej prostej.","Aim the first red at B. Convert blue to the second red on the lower straight."],
 // 18
 ["Krótkie spięcie","Short circuit",
  "Czerwona odnoga ma dwukrotnie zmienić kolor. Gdzie może wrócić jako błękit?","The red branch must shift twice. Where can it return as blue?",
  "Czerwień poprowadź przez B. Po zmianie w zieleń dotrzyj do prawego A. Zawróć górą i przesuń zieleń do błękitu.","Route red through B. Shift to green and reach the right A. Loop back at the top and shift to blue."],
 // 19
 ["Powrót do źródła","Back to the source",
  "Na trasie błękitu znajdź skrzyżowanie z jego własnym powrotem. Który przyrząd może zmienić barwę obu wiązek?","Look for a crossing where blue meets its own return. Which instrument could change both beams there?",
  "Dopełnij błękit do żółci przed lewym A. Dopplerem uzyskaj cyjan dla B i skieruj go w górę przez ten sam dopełniacz.","Invert blue to yellow before the left A. Shift it to cyan for B and send it back up through the same inverter."],
 // 20
 ["Dwa wachlarze","Twin fans",
  "Z jednego z pryzmatów wyjdzie zielony skos, który musi zasilić obie strony planszy.","One prism emits a green diagonal that needs to serve both sides of the board.",
  "Zieloną odnogę prawego pryzmatu rozdziel pod czerwoną trasą. Prawą kopię zmień na błękit dopiero po przecięciu dolnej pętli.","Split the right prism’s green branch below the red path. Shift the right copy to blue only after it crosses the lower loop."],
 // 21
 ["Dwa negatywy","Double negative",
  "Jeden przyrząd może wykonać odwrotną operację na powrocie.","One optic can undo its own work on the return.",
  "Dopełnij żółć przed podziałem. Wróć przez ten sam element z błękitem od góry.","Invert yellow before splitting. Return through the same optic with blue from above."],
 // 22
 ["Biały narożnik","White corner",
  "Zieleń na końcu skosu i zieleń na prostej powstają różnymi sposobami. Zostaw biel na trasie B.","The diagonal and straight green paths use different conversions. Keep the B path white.",
  "Po pierwszym podziale przepuść zieleń w lewo. Powrót od B zakrzyw w dół i w prawo. Na skosie wybierz czerwień i przesuń ją do zieleni.","After the first split, filter green to the left. Bend the return from B down and right. Extract red on the diagonal and shift it to green."],
 // 23
 ["Dwie strony","Both faces",
  "Tam, gdzie spotkają się czerwień i błękit, każda ma skręcić w inną stronę. Zwykłe lustro pochłonęłoby jedną z nich.","Where red meets blue both must turn. An ordinary mirror would absorb one of them.",
  "Dolną niebieską odnogę skieruj w górę, a czerwoną od prawego B w lewo. Wstaw lustro dwustronne na ich przecięciu.","Take the lower blue branch up and send red left from the right B. Use the two-sided mirror at their crossing."],
 // 24
 ["Szkarłatny pion","Scarlet ascent",
  "Na przecięciu w dole potrzebna jest magenta. Który tor ma tam pozostać niebieski?","The lower crossing needs magenta. Which path must stay blue there?",
  "Dopiero między B zmień błękit na czerwień. Druga czerwona trasa powinna zawrócić z góry przez ślad pierwszej i wyjść po skosie.","Shift blue to red only between the B mirrors. Bring the other red branch down through the first path, then bend it diagonally."],
 // 25
 ["Druga odnoga","Second fork",
  "Potrzebujesz kopii żółci także na odcinku powrotnym.","You also need a copy of yellow on the return leg.",
  "Pierwszy podział zasila górę. Drugi zawraca część żółci w dół. Cyjan wytwórz osobno.","Split up first. On the return split some yellow down. Make cyan separately."],
 // 26
 ["Zielony obwód","Green circuit",
  "Cyjan pojawia się na dwóch zielonych pionach. Skąd wziąć wspólny dla nich błękit?","Cyan appears on two vertical green paths. Where could a single blue beam cross both?",
  "Dopełnij magentę ze zwrotnicy. Pod lewym A splątaj uzyskaną zieleń i zmień prawą odnogę w błękit, zanim przetnie piony.","Invert magenta from the switch. Entangle the resulting green below the left A and shift the right branch to blue before the vertical crossings."],
 // 27
 ["Żółta korona","Yellow crown",
  "Błękit jest kluczem, ale zaraz po skręcie przestaje być potrzebny.","Blue is the key, but it is expendable just after the turn.",
  "Dopełnij odłączony błękit do żółci. Na powrocie z pary B uzyskaj cyjan.","Invert diverted blue to yellow. Shift to cyan on the return from B."],
 // 28
 ["Klucz z kopii","Copied key",
  "Biel musi sama przygotować sygnał sterujący.","White must supply its own control signal.",
  "Odgałęź kopię w lewo i odfiltruj czerwień. Przez B i A wróć z nią do zwrotnicy.","Branch left and extract red. Loop it back through B and A to the switch."],
 // 29
 ["Kaskada kluczy","Key cascade",
  "Pierwsza zwrotnica może przygotować klucz do drugiej.","The first switch can feed the key of the second.",
  "Górną biel pozbaw czerwieni. Użyj pozostałego cyjanu do rozdzielenia drugiej bieli.","Strip red from the upper white. Use the remaining cyan to divide the other white."],
 // 30
 ["Dwa prostokąty","Two rectangles",
  "Kolory z jednego skrzyżowania muszą obejść różne strony planszy.","The two colours at one junction must circle opposite sides.",
  "Puść magentę w dół do A i przez oba B. Zieleń zawróć ku górze po prawej. Oddziel jej kopię i dopełnij ją pod zwrotnicą.","Send magenta down to A and through both B mirrors. Take green up the right side. Branch a copy down and invert it below the switch."],
 // 31
 ["Sztafeta","Relay",
  "Dwie bramki nie muszą korzystać z czterech źródeł. Jak doprowadzić wynik pierwszej do wejścia drugiej?","Two gates need not have four sources. How can the output of one feed the other?",
  "Wydziel zieleń z dwóch lewych skosów. Przesuń ją do błękitu i po przejściu przez obie pary zakrzyw ukośnie w lewo i w dół, ku cyjanowi.","Extract green from the left diagonals. Shift it to blue, pass both pairs and bend it down and left to meet cyan."],
 // 32
 ["Klucz za murem","Hidden key",
  "Wyjście bramki nie jest końcem drogi. Która składowa bieli musi skręcić, by u góry pozostał cyjan?","The gate output is only a start. Which part of white needs to turn to leave cyan at the top?",
  "Przeprowadź błękit przez mur, zmień w czerwień i odeślij od górnego B w lewo. Użyj jej jako klucza. Dopiero za C odzyskaj zieleń.","Tunnel blue, shift it to red and send it left from the top B. Use it as the key. Recover green only after C."],
 // 33
 ["Czerwony iloczyn","Red intersection",
  "Biel zawiera czerwień, ale czy pryzmat wyśle ją w kierunku bramki? Śledź skos do magenty.","White contains red, but will the prism send it towards the gate? Follow the diagonal towards magenta.",
  "Za pryzmatem przesuń skośny błękit do czerwieni przed spotkaniem z magentą. Drugi Doppler zachowaj na pion między B i A.","Shift diagonal blue from the prism to red before it meets magenta. Save the second Doppler for the vertical between B and A."],
 // 34
 ["Podział wyniku","Split verdict",
  "Rozdziel dopiero to, co obie wiązki mają wspólne.","Split only the part the two beams share.",
  "Za bramką wyślij zieleń w lewo i w górę. Błękit uzyskaj na wznoszącym się torze B.","Split green left and up after the gate. Make blue on the rising B path."],
 // 35
 ["Klucz do bramy","Gate key",
  "Wynik bramki jest jeszcze mieszanką. Rozdziel go innym źródłem.","The gate still outputs a mixture. Separate it using another source.",
  "Z bramki skieruj cyjan w górę. Zieleń ma przejść prosto, a błękit skręcić w lewo.","Send cyan up from the gate. Keep green straight and turn blue left."],
 // 36
 ["Odległy skutek","Distant effect",
  "Brama na dole potrzebuje błękitu na obu wejściach. Z której kopii splątanej czerwieni warto najpierw uzyskać zieleń?","The lower gate needs blue on both inputs. Which entangled copy of red should turn green first?",
  "Na prawej odnodze uzyskaj błękit. Zieloną poprowadź przez B, zakrzyw po skosie w górę i dopełnij. Magenta ma z błękitem wspólny kanał.","Shift the right twin to blue. Take green through B, bend it diagonally up and invert it. Magenta now shares a channel with blue."],
 // 37
 ["Drugie splątanie","Entangled again",
  "Jedna z bliźniaczych wiązek ma stać się źródłem kolejnej pary. Z której strony potrzebujesz czerwieni?","One twin must become the source of a new pair. Which side needs red?",
  "Zmień lewą kopię błękitu w czerwień. Po obu A rozdziel ją na dwie splątane wiązki w pionie. Na górnej uzyskaj błękit.","Shift the left twin to red. After both A mirrors entangle it vertically. Shift the rising twin to blue."],
 // 38
 ["Skok splątany","Linked jump",
  "Ściana rozdziela nie tylko parę portali. Prześledź, gdzie splątana wiązka zmienia barwę po ruchu na drugim torze.","Trace the entangled branch through the wall. Where does a change on the other path alter its colour?",
  "Ustaw wspólne wejście dla bieli z góry i odnogi od B. Wyjście w dole ma wysłać biel do multifiltra. Na skrzyżowaniu zachowaj czerwone zasilanie poziome.","Give white from above and the branch from B a shared entrance. The lower exit feeds white to the multi-filter. Keep the red horizontal supply intact."],
 // 39
 ["Dwa widma","Twin spectra",
  "Żółć tworzy dwie splątane pary jednocześnie.","Yellow creates two entangled pairs at once.",
  "Przesuń górną odnogę do cyjanu. Dolna ma dojść do B jako magenta.","Shift the upper branch to cyan. The lower one should reach B as magenta."],
 // 40
 ["Utracona zieleń","Lost green",
  "Najpierw zdecyduj, której barwy nie chcesz splątywać.","Choose which colour to keep out of the entangler first.",
  "Odłącz zieleń w prawo. Splątaj magentę na boki i przesuń tylko lewą kopię.","Divert green right. Entangle magenta sideways and shift only the left copy."],
 // 41
 ["Skośne echo","Diagonal echo",
  "Po zmianie kolorów obie wiązki muszą dwukrotnie dać żółć. Czy jedno skrzyżowanie wystarczy?","After the colour shifts both beams must yield yellow twice. Can one crossing do it?",
  "Zakrzyw oba skosy w prawo. Zawróć dolną wiązkę ku górze i ustaw rozdzielacz na przecięciu czerwieni z zielenią. Filtr zostaw na górny powrót.","Bend both diagonals right. Turn the lower beam up and split at the crossing of red and green. Save the filter for the top return."],
 // 42
 ["Zmiana skosu","Change of slope",
  "Prześledź dodatkowy biały skos. Jak wydzielić z niego czerwień, nie psując zielonego pionu?","Trace the extra white diagonal. How can you extract red without breaking the green vertical?",
  "Pod B zakrzyw zieleń w dół. Na przecięciu z bielą ustaw multifiltr tak, by po skosie wyszła czerwień. Skieruj ją ku górze na spotkanie z błękitem.","Bend green down below B. Use the multi-filter where white crosses it, passing red diagonally. Bend red up to meet blue."],
 // 43
 ["Cztery ćwiartki","Four quadrants",
  "Każda z dwóch bramek potrzebuje zgodnego koloru na obu wejściach. Zmieniaj barwy po odbiciu.","Each gate needs matching colours at its two inputs. Shift colours after the reflections.",
  "Wyślij czerwień na przeciwległe skosy. Zmień górne odnogi po odbiciu od A tak, aby po lewej spotkały się dwa błękity, po prawej dwie czerwienie.","Send red along opposite diagonals. Shift the upper arms after A so that blue meets blue on the left and red meets red on the right."],
 // 44
 ["Biała przekątna","White diagonal",
  "Na dole bramka potrzebuje wspólnego błękitu. Jak uzyskać go z zieleni i czerwieni bez dwóch Dopplerów?","The bottom gate needs blue in common. How could green and red supply it without two Dopplers?",
  "Przerzuć biel przez mur. Na przecięciu za A dopełnij obie wiązki jednym przyrządem. Skieruj magentę i cyjan na skośne wejścia bramki.","Tunnel white through the wall. Invert both beams at their crossing past A. Feed magenta and cyan to the angled gate inputs."],
 // 45
 ["Dwa zakręty","Double bend",
  "Najpierw zrób dwie białe kopie, dopiero potem skieruj je po skosach.","Make two white copies before steering them diagonally.",
  "Zakrzyw oba tory w lewo. Górny skos ma dostarczyć błękit do A, dolny czerwień.","Bend both paths left. The upper diagonal brings blue to A and the lower one red."],
 // 46
 ["Obieg sterujący","Control loop",
  "Jedna odnoga bieli steruje zwrotnicą, druga zasila splątanie.","One white branch controls the switch. The other feeds entanglement.",
  "Przeprowadź czerwony klucz przez tunel do A. Pozostały cyjan rozdziel ku obu C.","Tunnel the red key back to A. Entangle the remaining cyan towards both C mirrors."],
 // 47
 ["Ukryty wachlarz","Hidden fan",
  "Pryzmat zasila trzy układy. Nie wydawaj rozdzielacza na błękit.","The prism feeds three circuits. Save the splitter for a colour other than blue.",
  "Rozdziel czerwień pod B. Zmień jej pionową część na zieleń i przerzuć powrót przez ścianę.","Split red below B. Shift its vertical part to green and tunnel the return past the wall."],
 // 48
 ["Ostatni klucz","Last component",
  "Na przecięciu skosów powstaje klucz dla białej wiązki z dołu.","The intersecting diagonals produce a key for white from below.",
  "Wprowadź zieleń z prawej do zwrotnicy. Jej zielone wyjście połącz z dolnym tunelem przez A i B.","Feed green into the switch from the right. Route its green output via A and B to the lower tunnel."],
 // 49
 ["Trzecia para","Third pair",
  "Dolna zwrotnica potrzebuje zielonego klucza. Jak go uzyskać, jeśli na wejściu masz tylko cyjan i błękit?","The lower switch needs a green key. How can you make it with only cyan and blue?",
  "Odłącz błękit od cyjanu i splątaj go w pionie. Zmień dolną kopię w czerwień. Przez tunel między B i C przeprowadź zieleń.","Divert blue from cyan and entangle it vertically. Shift the lower twin to red. Tunnel green between B and C."],
 // 50
 ["Pełne sprzężenie","Full coupling",
  "Każda kolejna zwrotnica potrzebuje klucza z poprzedniej pętli. Zacznij od czerwonego źródła.","Each switch needs a key from the previous loop. Start at the red emitter.",
  "Odgałęź czerwony klucz w górę. Po przejściu przez parę B zmień czerwień na zieleń. Użyj jej dwukrotnie po prawej.","Branch a red key upwards. Shift red to green after both B mirrors. Use green twice on the right."]
];
