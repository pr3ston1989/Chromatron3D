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
 ["Wąskie gardło","Bottleneck",
  "Oba lustra B mają odsyłać światło w tę samą stronę.","Both B mirrors must send light the same way.",
  "Czerwień zawróć w prawo. Zieleń poprowadź dołem w lewo i zmień dopiero po nawrocie.","Take red right. Loop green left across the bottom and shift it on the way back."],
 // 6
 ["Czerwony klucz","Red key",
  "Z bieli usuń jeden kanał, zanim zaczniesz korygować kolor.","Separate one channel from white before shifting colours.",
  "Czerwień skieruj w lewo do Dopplera. Cyjan ma minąć zwrotnicę na wprost.","Turn red left towards a Doppler. Send cyan straight through."],
 // 7
 ["Zanik żółci","Yellow eclipse",
  "Poszukaj dwóch kolejnych zmian barwy na jednej trasie.","Find two consecutive colour changes on one route.",
  "Między lustrami A uzyskaj błękit przez dopełnienie. Nad B zmień go w czerwień.","Invert to blue between the A mirrors. Shift it to red along the top."],
 // 8
 ["Druga przemiana","Second shift",
  "Czerwień powinna wrócić po dwóch różnych przesunięciach widma.","Recover red using two opposite frequency shifts.",
  "Na dolnym odcinku uzyskaj zieleń. Cofnij zmianę po odbiciu od B.","Make green on the lower run. Undo the shift after B."],
 // 9
 ["Negatyw","Negative",
  "Czy magenta i błękit mogą powstać z tej samej zieleni?","Can the same green supply both magenta and blue?",
  "Filtruj przed rozwidleniem. Użyj dopełnienia pod nim i Dopplera na lewej pionowej trasie.","Filter before splitting. Invert below the fork and shift on the left vertical run."],
 // 10
 ["Granica","Border crossing",
  "Jeden filtr może przepuścić różne kolory zależnie od strony wejścia.","A single filter can pass different colours depending on the direction of entry.",
  "Najpierw zmień żółć na cyjan. Na przecięciu ustaw multifiltr tak, aby przepuszczał błękit w dół i czerwień w lewo.","Shift yellow to cyan first. At the crossing use the multi-filter to pass blue down and red left."],
 // 11
 ["Czerwony most","Red bridge",
  "Potraktuj dwa lustra A jak końce przerwanej drogi.","Think of the A mirrors as the ends of a broken road.",
  "Przerzuć czerwień poziomo przez mur. Zmień ją w zieleń dopiero po obu odbiciach B.","Tunnel red horizontally. Shift to green only after both B reflections."],
 // 12
 ["Czysty przelot","Clean passage",
  "Biel może przejść przez ścianę w całości.","White can pass the wall intact.",
  "Za wyjściem wybierz błękit. Dopiero na odcinku powrotnym za B uzyskaj czerwień.","Filter out blue at the exit. Make red only on the return past B."],
 // 13
 ["Dwie śluzy","Double airlock",
  "Cztery portale muszą utworzyć dwa niezależne przejścia.","The four portals must form two independent passages.",
  "Rozdziel zieleń na wprost i w górę. Przeskocz jeden mur w poziomie, drugi między B.","Split green straight and up. Jump one wall horizontally and the other between B mirrors."],
 // 14
 ["Tranzyt","Transit",
  "Która barwa potrzebuje portali, a która może przejść bokiem?","Which colour needs the portals, and which can skirt the wall?",
  "Połącz żółte A przez mur. Zawróć błękit po lewej i zmień go na odcinku w prawo.","Link yellow through the wall between A mirrors. Turn blue around on the left and shift it heading right."],
 // 15
 ["Czerwona winda","Red lift",
  "Zostaw dolną drogę dla błękitu. Czerwień potrzebuje własnego pionu.","Reserve the bottom path for blue. Red needs its own vertical lane.",
  "Odbij czerwień w górę przed dolną trasą B. Ukryj przeszkodę między portalami.","Turn red upwards before the bottom B route. Straddle the obstacle with portals."],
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
 ["Podwójna orbita","Double orbit",
  "Znajdź dwa wyjścia pryzmatu, które uda się doprowadzić do jednej barwy.","Find two prism outputs that can converge on a single colour.",
  "Na lewej krawędzi zmień błękit w czerwień. Dolne B powinny już obsługiwać czerwień.","Shift blue to red on the left edge. Both lower B mirrors carry red."],
 // 20
 ["Dwa wachlarze","Twin fans",
  "Rozszczepiając dwie białe wiązki, zachowaj przejście dla skosów.","When dispersing two white beams, leave room for the diagonals.",
  "Prawy pryzmat zasila czerwoną trasę A–B. Lewy wyznacza początek dolnej pętli błękitu.","The right prism feeds the red A–B path. The left one starts the bottom blue loop."],
 // 21
 ["Dwa negatywy","Double negative",
  "Jeden przyrząd może wykonać odwrotną operację na powrocie.","One optic can undo its own work on the return.",
  "Dopełnij żółć przed podziałem. Wróć przez ten sam element z błękitem od góry.","Invert yellow before splitting. Return through the same optic with blue from above."],
 // 22
 ["Biały narożnik","White corner",
  "Jedna para musi obsłużyć biel i wybraną z niej zieleń.","One pair must serve white and its extracted green.",
  "Najpierw rozdziel biel, potem odfiltruj zieleń w lewo i rozdziel ją jeszcze raz wyżej.","Split white first. Extract green to the left and split it again higher up."],
 // 23
 ["Dwa piętra","Two storeys",
  "Dolna pętla ma zachować kolor emitera.","The lower loop must keep the original colour.",
  "Odbij część błękitu w dół. Druga część wymaga Dopplera przed prawym A.","Split some blue downward. Shift the rest before the right A."],
 // 24
 ["Szkarłatny pion","Scarlet ascent",
  "Oba lustra B muszą wysłać światło ku górze, ale w różnych kolorach.","Both B mirrors must send light up in different colours.",
  "Zmień niebieską wiązkę między B. Zostaw rozdzielacz na torze czerwonego źródła.","Shift blue between B mirrors. Reserve the splitter for the red source."],
 // 25
 ["Druga odnoga","Second fork",
  "Potrzebujesz kopii żółci także na odcinku powrotnym.","You also need a copy of yellow on the return leg.",
  "Pierwszy podział zasila górę. Drugi zawraca część żółci w dół. Cyjan wytwórz osobno.","Split up first. On the return split some yellow down. Make cyan separately."],
 // 26
 ["Zielony obwód","Green circuit",
  "Użyj zieleni jako klucza i jednocześnie jako celu obu dróg.","Use green as the key and as the goal on both paths.",
  "Odłącz zieleń od bieli w dół. Dopełnienie magenty przywróci zieleń na wprost.","Peel green down from white. Invert magenta to recover green straight ahead."],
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
 ["Wspólny kanał","Common channel",
  "Co łączy żółć i cyjan? Zacznij w miejscu spotkania skosów.","What do yellow and cyan share? Start where their diagonals meet.",
  "Wyprowadź z bramki zieleń w prawo. Przed pierwszym A przesuń ją do błękitu.","Send green right from the gate. Shift it to blue before the first A."],
 // 32
 ["Błękit za murem","Beyond the wall",
  "Brama barw podstawowych powinna przepuścić jeden kanał z obu mieszanek.","The primary gate must extract one channel common to both mixtures.",
  "Przerzuć błękit nad murem. Zmień kolor między wyjściem portalu a lustrem A.","Tunnel blue past the wall. Shift it between the exit and A."],
 // 33
 ["Czerwony iloczyn","Red intersection",
  "Brakujący kolor powstaje dopiero po dwóch odbiciach od B.","The missing colour appears only after two B reflections.",
  "Wyślij wspólną czerwień z bramki w górę. Doppler umieść na lewym powrocie w dół.","Send common red upward from the gate. Use the Doppler on the left descent."],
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
  "Zmiana w jednej splątanej wiązce może wystarczyć obu stronom.","Shifting one entangled ray can affect both sides.",
  "Rozdziel czerwień na boki. Zmień prawą kopię na błękit i sprawdź kolor lewej.","Entangle red sideways. Shift the right twin to blue and check the left."],
 // 37
 ["Asymetria","Asymmetry",
  "Dwa różne kolory na dole pochodzą z jednego błękitnego źródła.","Two different colours below come from a single blue source.",
  "Na lewo od splątania uzyskaj czerwień. Prawe B powinno dostać zieleń.","Shift to red left of the entangler. The right B should receive green."],
 // 38
 ["Przez ścianę","Remote reaction",
  "Dwa Dopplery wpływają na oba ramiona. Obserwuj też to za ścianą.","Both Dopplers affect the pair. Watch the arm behind the wall too.",
  "Wyślij górną odnogę przez tunel za B. Przesunięcia wykonaj na dolnej odnodze przed i po B.","Tunnel the upper arm after B. Shift the lower arm both before and after B."],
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
  "Pary potrafią prowadzić światło po skosie, ale na końcu potrzebujesz poziomu.","Pairs can keep light diagonal, but both exits must be horizontal.",
  "Zakrzywiacze wyrównają obie trasy po prawej. Zmień kolory dopiero za nimi.","Use benders to level both routes on the right. Shift the colours afterwards."],
 // 42
 ["Zmiana skosu","Change of slope",
  "Oddziel zakręty o 45° od odbić lustrzanych.","Separate the 45° turns from mirror reflections.",
  "Przesuń czerwień jeszcze na skosie. Zieleń zmień dopiero po zakrzywieniu w dół.","Shift red while it is diagonal. Shift green only after bending it down."],
 // 43
 ["Cztery ćwiartki","Four quadrants",
  "Każda z dwóch bramek potrzebuje zgodnego koloru na obu wejściach. Zmieniaj barwy po odbiciu.","Each gate needs matching colours at its two inputs. Shift colours after the reflections.",
  "Wyślij czerwień na przeciwległe skosy. Zmień górne odnogi po odbiciu od A tak, aby po lewej spotkały się dwa błękity, po prawej dwie czerwienie.","Send red along opposite diagonals. Shift the upper arms after A so that blue meets blue on the left and red meets red on the right."],
 // 44
 ["Biała przekątna","White diagonal",
  "Który skos powinien ominąć przeszkodę bez utraty choćby jednego kanału?","Which diagonal must bypass an obstacle without losing any channel?",
  "Przenieś biel portalami na prawy górny skos. Pozostałe trzy odnogi przefiltruj osobno.","Tunnel white along the upper right diagonal. Filter the other three arms individually."],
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
