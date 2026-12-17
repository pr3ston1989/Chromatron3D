# Światy kampanii

Wybrano osiem odsłon czterech rodzin zaakceptowanych przez właściciela.
Każdy świat jest dostępny na jednej z ośmiu plansz demonstracyjnych i
na przypisanej części lokalnej kampanii.

| Kolejność | Świat | Pokład i światło | Ramowanie i ruch |
| --- | --- | --- | --- |
| 1 | Obserwatorium pryzmatyczne | Szczotkowany stop i oświetlenie Węzła Keplera. | Wspólny dok, prom, antena, planeta i przekaźnik z poziomu wzorcowego. |
| 2 | Ogród heliostatów | Ciepły wapień, patynowany brąz i chłodniejsze dalsze zbocza. | Heliostat, obracające się koło wodne, taras oliwny nad połączonymi misami i szybowiec pomiarowy nad doliną. |
| 3 | Kryształowa grota | Chłodny łupek, liliowy pokład i turkusowe refleksy w jeziorze. | Przejście pod sklepieniem, podłużna żyła i osobny wachlarz ametystu, kaskada, pomost na filarach i przeloty ciem. |
| 4 | Stocznia orbitalna | Satynowy pokład, granatowa emalia, pomarańczowe obejmy i światło planety. | Pierścień serwisowy, montaż frachtowca w suchym doku, suwnica i terminal z baterią słoneczną. |
| 5 | Laboratorium polarne | Oszroniony stop, ciemniejszy lodowiec i ciepłe światła stanowisk. | Stacja na palach, radiometr na łożyskach, pomost nad szczeliną, spękana półka lodowa ze śniegiem niesionym przez wiatr i przelot szybowca. |
| 6 | Kuźnia widmowa | Ciemny bazalt, stal, oksydowana miedź i pękająca skorupa lawy. | Kolejka linowa łączy wyrobisko z torem nad piecem. Niżej leżą formy odlewnicze, osadnik żużla z odciągiem pyłu i dwa kanały lawy. |
| 7 | Optyka głębinowa | Chłodna ceramika, granatowe dno, turkusowe refleksy i ciepłe światła doku. | Stacja ciśnieniowa na skraju skalnego progu, ławica nad rafą, wentylujące kominy i kolonie piór morskich w osadzie. |
| 8 | Sanktuarium soczewek | Jasny łupek, ciemna emalia i mosiądz w świetle zachodu. | Arkadowa galeria z czterema kopułami, kolimator na niższym tarasie, zegar wodny i pryzmat na ruchomej osi. |

## Teren przy podporach i pierścienie pod pokładem

Modele edytowalne i pliki GLB znajdują się w `assets/models/scenery/`.
Skrypt Blendera `tools/blender/assets/footing-landscapes.py` odczytuje
wysokość gruntu z siatki `<biom>-terrain.blend`. Skalny spód każdej półki
wchodzi w zbocze. Po zmianie rzeźby terenu uruchom skrypt ponownie,
przepisz wysokości `anchor` do `src/campaign-worlds.js` i przelicz światło
poleceniem `node tools/bake-<biom>-light.mjs` dla zmienionych biomów.
Budżet pojedynczej grupy wynosi 19 000 trójkątów.

| Model | Trójkąty | Rola w otoczeniu |
| --- | ---: | --- |
| `grotto-foothills` | 14 840 | Tarasy kalcytowe i kwarc na brzegu zalanej szczeliny. Cokół osłabia odbite światło. |
| `frost-foothills` | 12 692 | Spiętrzone kry i nawiany śnieg między rurociągiem i laboratorium. |
| `forge-foothills` | 13 268 | Pękające słupy bazaltu z pasmami żaru przy odlewni. |
| `abyss-foothills` | 18 040 | Wachlarze koralowców, gąbki i półki rafy nad pofalowanym piaskiem. |

Skrypt `tools/blender/assets/orbital-saddles.py` tworzy ćwiartkę
chłodnicy `observatory-radiator` (2740 trójkątów) i rozdzielacza chłodziwa
`shipyard-manifold` (4436 trójkątów). Funkcja `mountServiceRing`
w `src/station-gallery.js` ustawia po cztery instancje segmentu,
z przerwami na narożne podpory. Po zmianach wysokości pokładu
sprawdź styki wszystkich wieszaków i osadzenie skał poleceniem
`node --test --test-name-pattern "foothills|orbital service segments" tests/atelier-assets.test.js`.

## Roślinność, przełomy skał i cienie

Modele `assets/models/scenery/<biom>-relief.{blend,glb}` powstają na
powierzchniach istniejących drzew, skał i raf. Skrypt pobiera transformacje
z `src/campaign-worlds.js` przez Node.js i wczytuje siatki GLB w Blenderze.
Ziarno zależy od biomu. Po zmianie geometrii lub położenia tych obiektów
odtwórz warstwę i mapę światła.

1. Uruchom `blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/surface-relief.py`.
   Aby wybrać biomy, dopisz np. `-- heliostat frost`.
2. Przepisz wartości `ANCHOR` do pozycji Y modeli `-relief` w `src/campaign-worlds.js`.
3. Uruchom `node tools/bake-<biom>-light.mjs` dla każdego zmienionego biomu.
   Dla Ogrodu skrypt nazywa się `tools/bake-garden-light.mjs`.
   Po zmianie galerii pod pokładem również odśwież mapę. Wszystkie cztery boki
   uczestniczą w obliczaniu cienia i osłonięcia gruntu.
4. Sprawdź `node --test --test-name-pattern "surface relief" tests/atelier-assets.test.js`.

| Biom | Warstwa | Trójkąty |
| --- | --- | ---: |
| `heliostat` | Liście oliwek, sosen i żywopłotów | 19 120 |
| `sanctuary` | Pędy mirtu i kwiaty śliw | 19 120 |
| `grotto` | Uskoki łupku i kalcyt przy geodach | 19 332 |
| `frost` | Krawędzie lodu, firn i odłamki na morenach | 19 332 |
| `forge` | Pęknięcia bazaltu i wypukłości żużla | 19 332 |
| `abyss` | Brunatnice i rozgałęzione koralowce | 18 640 |

Budżet warstwy wynosi 21 000 trójkątów i pięć materiałów.
`src/scenic-light.js` współdzieli filtr cieni dla sześciu biomów.
Gdy gra wyłącza mapy cieni Three.js, pozostają cztery próbki z mapy statycznej.
W pozostałych trybach promień czterech dodatkowych próbek zależy od odległości
powierzchni rzucającej cień. W biomach orbitalnych `src/orbital-benchmark.js`
oblicza relief księżyca i cienie chmur na planecie w shaderze nieba.

## Galerie i wnęki pod krawędzią planszy

Polecenie `blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/pier-galleries.py`
zapisuje źródła i modele gry w `assets/models/scenery/<biom>-gallery.{blend,glb}`.
Dodaj np. `-- forge sanctuary`, aby odtworzyć tylko wybrane modele.
Każdy plik zawiera jeden bok z fazami i wypieczonym przyciemnieniem zagłębień.
Funkcja `mountServiceRing` ustawia cztery instancje każdego materiału.
Budżet na bok wynosi 6800 trójkątów i siedem materiałów.

| Biom | Trójkąty na bok | Detale |
| --- | ---: | --- |
| `observatory` | 2904 | Osiem rygli wokół gniazda dokującego i przewody hydrauliczne |
| `heliostat` | 6568 | Metalowe listwy łączące medaliony nad kamiennymi arkadami |
| `grotto` | 6124 | Wachlarz świetlistych kryształów pod gzymsem |
| `shipyard` | 3640 | Zębate prowadnice i rolki na pokrywach serwisowych |
| `frost` | 5036 | Zewnętrzny obieg odladzania i osłony na filarach |
| `forge` | 5336 | Segmentowe osłony termiczne nad kratami pieca |
| `abyss` | 5500 | Wygięte żebra ochronne i lampy nad iluminatorami |
| `sanctuary` | 5836 | Rząd podświetlonych okien z mosiężną kratą nad dachówkami |

Przy zmianie zagłębienia stóp uzgodnij `SOCKET_DEPTH` w skrypcie z `galleryBase`
w `src/station-gallery.js`. Kuźnia i Sanktuarium mają głębsze fundamenty na stokach.
Test `node --test --test-name-pattern "each campaign gallery" tests/atelier-assets.test.js`
sprawdza osadzenie każdej stopy w terenie, prześwit pod planszą i budżet modeli.

Po zmianie elewacji odtwórz mapy w kolejności `node tools/bake-scree.mjs`,
`node tools/bake-<nazwa>-light.mjs` dla garden, grotto, frost, forge, abyss
i sanctuary, a następnie `node tools/bake-scenic-probes.mjs`.

### Rozpraszanie światła i ruch roślin

W trybie Filmowa `lightVolume` w `src/scenic-light.js` całkuje światło
w dziesięciu punktach między widoczną powierzchnią a kamerą. Czerwony
kanał mapy światła wyznacza przesłonięcie promienia. Kierunek projekcji
musi zgadzać się z wypiekiem. Statyczna mapa uwzględnia architekturę
i teren, więc przelatujące obiekty nie rzucają cieni w samej mgle.
Na orbicie `createOrbitalSky` ogranicza osiem próbek do powłoki planety.
Obie ścieżki korzystają z przełącznika jakości w `src/cinematic-pass.js`.

W `src/vegetation-motion.js` nazwa materiału wybiera sposób ugięcia roślin.
Wierzchołki trawy morskiej i drzew korzystają z lokalnej wysokości,
listownice i krokusy z wagi zapisanej w UV.x. Kierunek i opóźnienie
podmuchu wynikają z pozycji w świecie. Przy ograniczonym ruchu wspólny
zegar scenerii ma wartość zero, więc model zachowuje pozę z Blendera.

## Oprawy plansz i przyrządów

Światło kierunkowe wydobywa krawędzie pól. Szerokość odblasku zależy od
chropowatości powierzchni, a jego położenie od kamery i kierunku światła.
Metal i ceramika odbijają kolor wykończenia wybranego dla danego świata.
Biały rezonator po trafieniu zyskuje ciemniejszy szlif wokół jasnej gwiazdy,
żeby znak aktywacji pozostał czytelny na tle wiązki.

Po zmianach geometrii w `assets/models/optical-bench/optical-bench.blend`
przelicz cienie podstaw z katalogu projektu.

```powershell
blender.exe -b --factory-startup --python-exit-code 1 -P tools/blender/assets/optic-occlusion.py
```

Skrypt próbkuje półkulę nad każdym punktem podłoża i zapisuje 22 maski
48 × 48 w `assets/models/optical-bench/floor-visibility.json`.
[Warstwa cieni](../src/optic-contact-shadows.js) korzysta z jednej tekstury
R8 (49,5 KiB) i jednego wywołania rysowania również w trybie wydajności.
Przy obrocie przyrządu zmienia się orientacja maski na planszy.

W siedmiu światach poza Stocznią pole `deck` wybiera zestaw optyczny,
a opcjonalne `platform` wskazuje współdzielony model konstrukcji nośnej.
Skrypt [optical-workshops.py](../tools/blender/assets/optical-workshops.py)
uruchomiony w Blenderze z opcjami `-b -P` zapisuje pliki BLEND i GLB w
[`assets/models/workshops/`](../assets/models/workshops/).

| Zestaw i zbliżenie z gry | Detal obrzeża | Wykończenie optyki |
| --- | --- | --- |
| [kepler](../assets/previews/overhaul/workshops/kepler.jpg) | Światła podejścia na wąskiej szynie | Granat i satynowy tytan |
| [garden](../assets/previews/overhaul/workshops/garden.jpg) | Mosiężne liście i rozety | Patyna i płatki wokół kryształu |
| [grotto](../assets/previews/overhaul/workshops/grotto.jpg) | Szlifowane ametysty | Fioletowa emalia i jasne fasety |
| [polar](../assets/previews/overhaul/workshops/polar.jpg) | Kasety grzejne | Biała ceramika i pomarańczowe obejmy |
| [forge](../assets/previews/overhaul/workshops/forge.jpg) | Żaluzje i odbicia żaru | Ciemna stal i miedziane żebra |
| [abyss](../assets/previews/overhaul/workshops/abyss.jpg) | Włazy i przewody ciśnieniowe | Morskie szkliwo i mosiężne uszczelnienia |
| [sanctuary](../assets/previews/overhaul/workshops/sanctuary.jpg) | Podziałka kątowa | Złocenia i trójdzielna oprawa rezonatora |

[Moduł montażowy](../src/optical-workshops.js) ładuje jeden zestaw na świat.
Cztery instancje boku `Verge` obejmują po jednym narożniku. Limit jednego boku
wynosi 2500 trójkątów. Nakładki na istniejące modele mają budżety 900 dla
emitera, 1100 dla rezonatora, 500 dla lustra, po 420 dla filtra i rozdzielacza
oraz 300 dla uniwersalnej stopki pozostałych przyrządów. Ściany pozostają
w osobnej grupie instancji. Testy w `tests/optical-workshops.test.js`
sprawdzają skrajnię obrotu, prześwit wiązek i sygnalizację odbioru koloru.

### Konstrukcja przyrządów

Wszystkie światy używają tych samych 22 modeli z
[`optical-bench`](../assets/models/optical-bench/). Sylwetka wskazuje funkcję,
a emalia i wykończenie metalu zależą od świata. Dwie pracownie na zrzutach
to lokalne układy testowe służące do oceny czytelności.

| Zrzut z gry | Co można porównać | Budżet i wykonanie |
| --- | --- | --- |
| [Pracownia widma](../assets/previews/overhaul/workshops/dispersion.jpg) | Prosty grzbiet lustra, łuk zakrzywiacza, widełki rozdzielacza, trójkątna oprawa pryzmatu, wymienny filtr | 1760–3548 trójkątów na przyrząd |
| [Przyrządy specjalne](../assets/previews/overhaul/workshops/specialties.jpg) | Cewki obu teleporterów, stożek Dopplera, ramiona bramek i głowice promieniowe | 1364–2724 trójkąty na przyrząd, 700 na zajęte pole i 1004 na ścianę |

[Skrypt Blendera](../tools/blender/assets/orbital-instruments.py) korzysta
z [modułu przyrządów specjalnych](../tools/blender/optical_specialties.py).
Przykładowy eksport dwóch modeli i ich ikon do zasobnika można uruchomić
z katalogu głównego projektu.

```powershell
& 'C:\Tools\blender-5.3.0-windows-x64\blender.exe' -b --factory-startup --python-exit-code 1 -P tools/blender/assets/orbital-instruments.py -- mirror splitter
```

Plik BLEND zawsze zawiera cały zestaw. Limit bazowego modelu to 5500
trójkątów. Współrzędne UV zachowują skalę śladów obróbki, a kolory
wierzchołków przechowują przyciemnienie wnęk. [Oświetlenie](../src/optic-illumination.js)
korzysta z jednej mapy kierunków wiązek. Na szkle daje skupiony refleks,
na metalowych krawędziach szerszą poświatę. Błyski na ścianie łączą kolory
trafiające w tę samą ściankę. [Test trafień](../tests/beam-batching.test.js)
mierzy ich odległość od powierzchni GLB.

Po zmianie kształtu głowicy uruchom `node tools/measure-optic-ports.mjs`.
[Skrypt](../tools/measure-optic-ports.mjs) mierzy odległość od środka pola
do pierwszej powierzchni GLB na wysokości 0,78 m, w ośmiu kierunkach
od północy zgodnie z ruchem wskazówek zegara. Wynik w metrach zapisuje
w [tabeli przyrządów](../src/optic-ports.json). Wartość `null` oznacza
otwarty przelot. Gra uwzględnia obrót i skalę przyrządu. Nakłada refleks
na wiązkę tuż przy powierzchni, a na płycie rozprasza światło obok podstawy.
Każda odnoga zachowuje własną barwę. Pomiary wykonuje się poza grą.

[Podziałka płyt](../src/panel-surface.js) biegnie przy obrzeżu.
Cztery gniazda leżą na skrzyżowaniach linii co pięć pól, poza środkami
komórek. Oba detale powstają w przebiegu materiału podłoża.

### Kiedy rezonator jest aktywny

Na [zrzucie ze Stoczni](../assets/previews/overhaul/workshops/active-receiver.jpg)
oba kryształy wymagają błękitu. Po prawej widać czteroramienną gwiazdę
i pełny świecący pierścień. Lewy pozostaje ciemniejszy. Znaki są stałe
również z góry i przy wyłączonym ruchu. Liczy się zgodność sumy wszystkich
docierających składowych z kolorem celu. Nadmiarowa składowa gasi oznaczenie.

[Modelowanie w Blenderze](../tools/blender/assets/orbital-instruments.py)
obejmuje szlif korony, światłowód w oprawie oraz tylną przesłonę i segmenty
wylotu emitera. Modele `target.glb` i `laser.glb` z
[`optical-bench`](../assets/models/optical-bench/) są wspólne dla ośmiu światów.
[Materiał kryształu](../src/optic-model-loader.js) wyznacza kształt gwiazdy
względem kamery. [Poświaty na płytach](../src/laser-vfx.js) wszystkich
trafionych celów powstają w jednym wywołaniu rysowania, także bez świateł
punktowych. [Profil wiązki](../src/beam-profile.js) uwzględnia szerokość
śladu na ekranie, aby przekątne zachowały jasny rdzeń i barwne krawędzie.

Zobacz też [podpowiedzi i sprawdzanie efektu ruchu](HINTS.md).

## Rozmieszczenie światów

Dwa światy na kampanię, każdy na 25 kolejnych planszach. Numeracja,
układy i zapisy kampanii są niezależne od scenografii.

W sześciu krajobrazach naziemnych i podwodnych teren ciągnie się pod
podporami i poza kadr kamery. Niskie murki ogrodu, półki łupku w grocie,
grzbiety lodowe, bazaltowe kolumny oraz łachy piasku mają podstawy dopasowane
do siatki gruntu. W Sanktuarium zbocza porastają kępy traw i kwiaty,
a przy schodach i na odległym tarasie rosną drzewa o wachlarzowatych liściach.
W Obserwatorium i Stoczni kratowane galerie łączą doki na różnych wysokościach.

Przy przebudowie terenu najpierw uruchom w Blenderze
`tools/blender/assets/biome-terrain.py`, następnie `ground-outcrops.py`
i `sanctuary-verges.py` z tego samego katalogu. Te dwa skrypty rzutują
wierzchołki na zapisaną siatkę terenu i wypisują wysokości do
`src/campaign-worlds.js`. Modele źródłowe BLEND i eksporty GLB są w
`assets/models/scenery/`.

Pionowy widok 3D kadruje charakterystyczne elementy każdego świata wokół
planszy. Pasek „Mapa / 3D” pozwala wrócić do mapy i zachować ręczny obrót
sceny. Kąt startowy poszczególnych światów jest zdefiniowany w
[`src/campaign-worlds.js`](../src/campaign-worlds.js).

| Kampania | Plansze 1–25 | Plansze 26–50 |
| --- | --- | --- |
| Chromatron I | Obserwatorium pryzmatyczne | Ogród heliostatów |
| Chromatron II | Kryształowa grota | Stocznia orbitalna |
| Chromatron III | Laboratorium polarne | Kuźnia widmowa |
| Chromatron IV | Optyka głębinowa | Sanktuarium soczewek |

Scenografia współdzieli siatki i materiały. Dwie główne formy budują
kadr, a siatka przyrządów jest osobną warstwą. Budowle zachowują położenie
względem stóp i dróg. Układ pyłu zależy od numeru planszy.
Przeloty i ruch zwierząt odbywają się z przerwami poniżej poziomu gry.
Tryb ograniczonego ruchu wycisza przeloty i zostawia wagon na torze.
Własne paczki importowane zachowują ogólną scenografię.

Każdy z sześciu światów poza orbitą ma ciągły teren od dwunastu nóg
platformy po dalszy plan. Ogród i Sanktuarium mają ścieżki między budowlami,
Grota leży na łupkowej półce, Laboratorium na lodowcu, a Kuźnia nad bazaltowym
korytem lawy. Rafy i stacja podwodna osadzone są w dnie morskim. Powierzchnie
i trasy tła biegną poniżej płaszczyzny gry.

## Próba Stoczni orbitalnej

Wybór planszy 8 pozwala sprawdzić przy istniejącym układzie demonstracyjnym
nowy rozdzielacz, dwa stany rezonatora oraz widoczność niebieskiej wiązki
w rodzimym interfejsie gry. W trybie developerskim `?debug=1&pilot=0`
pokazuje starszą scenografię mgławicy na tej samej planszy.
Wizualnym punktem odniesienia jest [koncepcja Stoczni](concepts/04-stocznia-orbitalna.png).

[Arkusz ośmiu światów z ujęć 1672 × 941](../assets/previews/overhaul/worlds/desktop.png) ·
[Arkusz ośmiu światów z ujęć 390 × 844](../assets/previews/overhaul/worlds/mobile.png).

## Zabudowa Ogrodu heliostatów

W głównym ujęciu widać kanał od arkad planszy do koła młyńskiego po lewej
i zwierciadło heliostatu po prawej. Po obrocie kamery widać oranżerię na
północnym stoku i akwedukt doprowadzający wodę z przeciwległego zbocza.
Przy kolektorze rozchodzą się dwie aleje. Zachodnia schodzi do starszego sadu,
północna prowadzi na trzy tarasy z cytrusami. Jedna oś schodów łączy tarasy
z drzwiami przeszklonego pawilonu. Na pierwszym planie zachodnia aleja dochodzi
do dwóch ziemnych półek obsadzonych rozłożystymi oliwkami. Podłużne skrzydła, uchylone świetliki
i ośmioboczna latarnia pozwalają rozpoznać oranżerię również po obrocie kamery.
Model powstaje w `tools/blender/assets/heliostat-orangery.py`.

Za oranżerią i na zakrętach alejki rosną pinie z szeroką, spłaszczoną koroną.
Trzy wapienne skarpy oddzielają tarasy uprawne od dzikiego stoku. Pasma szałwii
i lawendy podążają za ich podstawą. Profil skarp dopasowuje się do modelu terenu,
a podstawa każdego pnia sięga powierzchni zbocza. Igliwie porusza się na wietrze
i zatrzymuje się po włączeniu ograniczonego ruchu. Źródło Blendera to
`tools/blender/assets/heliostat-pine-banks.py`.

Pięć dalszych tarasów, szpalery cyprysów, żywopłoty przy kanałach i podstawy
pod skrajnymi misami oraz heliostatem tworzą jeden model o 11 638 trójkątach.
Skrypt `tools/blender/assets/heliostat-belvedere.py` mierzy wysokość zbocza
na siatce terenu. Zapisuje źródło Blendera i model gry w
`assets/models/scenery/heliostat-belvedere.{blend,glb}`.

Kamienne dojście łączy pompę ze studnią. Wzdłuż drogi rosną lawenda
i szałwia, na zboczach oliwki, a na tarasach żywopłoty. Model
`assets/models/scenery/heliostat-plantings.glb` ma 21 896 trójkątów
i cztery materiały. Po zbudowaniu terenu i belwederu uruchom w Blenderze
`tools/blender/assets/court-plantings.py`. Ten sam skrypt tworzy nasadzenia
Sanktuarium. Po zmianie geometrii porównaj wypisane wysokości podstaw
z kotwami obu modeli w `src/campaign-worlds.js`.

Po zmianie modeli lub ich położenia uruchom `node tools/bake-garden-light.mjs`
z katalogu projektu. Mapa `assets/materials/garden-light.png` mieści na
1024 × 1024 pikselach głębokość w kierunku słońca, wysokość powierzchni
i stopień osłonięcia gruntu. Kanał alfa wyznacza piaszczyste obrzeża
kamiennej ścieżki. Ruchome wirniki są pomijane. Kierunek światła
w skrypcie i w `src/garden-lighting.js` odpowiada pozycji słońca (9, 12, −8)
w `src/main.js`. Refleksy na wodzie korzystają ze wspólnego zegara scenerii.
Mgła zależy od głębokości doliny, odległości od kamery i kierunku spojrzenia.
Na samej siatce pozostaje tylko łagodna zmiana temperatury barwowej.

[Widok od strony młyna](../assets/previews/overhaul/worlds/garden-golden.jpg) ·
[Akwedukt i źródło](../assets/previews/overhaul/worlds/garden-golden-arcade.jpg) ·
[Widok z góry](../assets/previews/overhaul/worlds/garden-golden-map.jpg)

## Podłoże w widoku z góry

Ogród ma pasy kwitnącego szafranu, Grota kaskadę wapiennych mis, a Laboratorium
połamane płyty lodu. W Kuźni żar przebija przez szczeliny w skorupie. W Głębinach
ryby mijają kępy wodorostów, a w Sanktuarium liście przesuwają się po popękanej
mozaice. W Obserwatorium panele słoneczne obracają się na wspólnej osi. W Stoczni
wózek ładunkowy kursuje po krótkich szynach przy galerii.

Przy zachodnich i północnych grządkach Ogrodu widać kamienne zbiorniki z zaworem
z brązu. Z każdego zbiornika woda spływa dwoma korytami między rzędy szafranu.
Po włączeniu ograniczonego ruchu nurt zatrzymuje się. Model nawadniania można
odtworzyć skryptem `biome-ground-gardens.py` z argumentem `-- heliostat-irrigation`.

W Sanktuarium soczewek kamienne ścieżki dochodzą do dwóch dziedzińców
z mechanicznymi modelami planet. Obręcze i planety obracają się wokół osi
nad nieruchomą tarczą z podziałką. Zachodni dziedziniec widać na szerokim
ekranie, a północny w pionowym widoku telefonu. Ograniczony ruch zatrzymuje
mechanizm. Model przygotowuje `tools/blender/assets/sanctuary-orrery.py`.

Wokół obu planetariów trzy półkoliste rzędy kamiennych siedzisk wznoszą się
od tarczy ku zboczu. Środkowe schody dzielą rzędy na dwie części. Płócienne
zadaszenia uginają się na wietrze między nieruchomymi podporami z brązu.
Na zboczach widać przekroje różowego wapienia, rumosz i grupy cyprysów.
Ścieżki z łamanych płyt łączą dziedzińce z dojściami do urządzeń optycznych.
Model i skrypt mają nazwę `sanctuary-observation-courts` w katalogach
`assets/models/scenery/` i `tools/blender/assets/`.
[Panorama Sanktuarium z gry](../assets/previews/overhaul/worlds/sanctuary.jpg).

Na dnie Optyki głębinowej dwie kolonie małży rosną przy wodorostach.
Wschodnią widać obok planszy na laptopie, północną nad planszą w pionowym
kadrze telefonu. Prąd kołysze liśćmi, a miękki płaszcz małży porusza się
wewnątrz nieruchomych muszli. Ograniczony ruch zatrzymuje obie animacje.

We wschodniej i południowej części Kryształowej groty woda spływa po
pofałdowanych naciekach kalcytowych do mis trawertynowych. Fale rozchodzą się
od miejsca uderzenia wody. Jaśniejsze obrzeża pokazują płyciznę, a ciemniejszy
turkus wyznacza dno. Ruch korzysta ze wspólnego zegara scenerii.
Po zachodniej stronie pomost pompowni łączy przeciwległe brzegi jeziora.
Przewód ssawny kończy się pod lustrem wody, powyżej dna.

Trzy odsłonięcia geod mają bazaltową skorupę, pasma agatu i kryształy rosnące
do środka szczeliny. Za nimi biegną żebra naciekowe z wymytymi prześwitami.
Krople spadają spod półek na powierzchnię minerału. Model źródłowy i eksport
to `assets/models/scenery/grotto-geode-banks.blend` i plik GLB o tej samej nazwie.

Za sklepieniem widać drugą, chłodniej oświetloną komorę. Dwa pasma bazaltu
otaczają dolinę, a niebieski kwarc wyrasta przy brzegach. Model
`grotto-colonnade` ma 16 272 trójkąty i pięć materiałów. Jego podstawy
dopasowuje do terenu skrypt `tools/blender/assets/grotto-colonnade.py`.
W modelach `grotto-crystal-seam` i `grotto-crystal-fan` współrzędne UV
opisują szerokość każdej ścianki i wysokość od nasady do szczytu.
Dzięki temu pasma koloru biegną zgodnie z nachyleniem każdego ametystu.

Po zmianie modeli lub ich ustawienia uruchom `node tools/bake-grotto-light.mjs`.
Skrypt zapisuje w `assets/materials/grotto-light.png` głębokość w kierunku
światła (R), zasięg poświaty ametystu i kwarcu (G i B) oraz dostęp światła
do dna (A). Gra korzysta z jednej wspólnej mapy 1024 × 1024 we wszystkich
trybach jakości. Ograniczony ruch zatrzymuje refleksy na wodzie i pulsowanie kryształów.

[Ametysty i sklepienie](../assets/previews/overhaul/worlds/grotto-golden.jpg) ·
[Drugi brzeg](../assets/previews/overhaul/worlds/grotto-golden-shore.jpg) ·
[Widok z góry](../assets/previews/overhaul/worlds/grotto-golden-map.jpg)

W sześciu biomach naziemnych każde z dwóch przyłączy biegnie od wylotu
w ścianie cokołu do konkretnego urządzenia w terenie. Przebieg w rzucie
wyznacza oś urządzenia prostopadła do ściany. Wysokości podpór i spadek kanału
wynikają z pomiaru lokalnego terenu. W Ogrodzie, Grocie i Sanktuarium
wyloty mają kamienne obramowania. Laboratorium, Kuźnia i Optyka głębinowa
używają metalowych gniazd. Modele `*-approaches.blend` i `*-approaches.glb`
w `assets/models/scenery/` przygotowuje `tools/blender/assets/platform-approaches.py`.

W Stoczni wschodni tor przeładunkowy prowadzi na chodnik suchego doku.
Osobne ramiona obsługują północny terminal i południowe nabrzeże z suwnicą.
[Układ ośmiu map z góry](../assets/previews/overhaul/worlds/shorelines-overhead.jpg).

Na zachodniej burcie Stoczni dwa pomosty łączą piony kratownicy ze stanowiskiem
przeglądu promów. Brama porusza się po szynach w cyklu 14 sekund, a jej
światło przesuwa się po poszyciu i płycie pod promem. Pod pokładem widać
osłony narożników, wymienniki ciepła i przewody chłodzenia. Na północnym
terminalu wózek ze zbiornikiem jedzie po wewnętrznych krawędziach obu
chodników. Holownik wycofuje się spod południowej suwnicy i skręca wzdłuż
wschodniej galerii. Ograniczenie ruchu zatrzymuje wszystkie trzy urządzenia.

Skrypt [shipyard-slipway.py](../tools/blender/assets/shipyard-slipway.py)
zapisuje modele `shipyard-slipway`, `shipyard-fenders` i `shipyard-tank-cradle`
w formatach BLEND i GLB w katalogu `assets/models/scenery/`. Montaż i ruch
obsługują [shipyard.js](../src/shipyard.js) i [shipyard-slipway.js](../src/shipyard-slipway.js).

Dolny pomost opiera się na czterech narożnych węzłach. Dodatkowe podpory
łączą go z pochylnią wahadłowca i prowadnicą wschodniej galerii. W suchym
doku głowica przesuwa się wzdłuż szwu frachtowca między środkowymi bramami.
Poświata słabnie na końcach przejazdu. Ograniczenie ruchu zatrzymuje spawanie
i sekwencję lamp na pierścieniu. Za ich światło oraz odbicia na płytach
odpowiada [shipyard-lighting.js](../src/shipyard-lighting.js).

Uruchom w Blenderze [shipyard-refit.py](../tools/blender/assets/shipyard-refit.py).
W `assets/models/scenery/` powstają pliki BLEND i GLB dla dwóch zestawów.
`shipyard-refit` zawiera pomost, ramę pokładu, fotowoltaikę, frachtowiec,
głowicę i osprzęt terminalu (26 360 z 30 000 trójkątów). `shipyard-tooling`
zawiera osłony lasera, jarzmo rozdzielacza i oprawę rezonatora (1600 z 3400).
Cztery segmenty oprawy świecą po odebraniu właściwej barwy. Stocznia korzysta
z wariantu optyki `drydock`. Laboratorium polarne ma osobną optykę `polar`
na bazie platformy `shipyard`.

[Stocznia w grze](../assets/previews/overhaul/worlds/yard-golden.jpg) ·
[Od strony terminalu](../assets/previews/overhaul/worlds/yard-golden-shore.jpg) ·
[Widok z góry](../assets/previews/overhaul/worlds/yard-golden-map.jpg).

W Kuźni widmowej północna dmuchawa tłoczy powietrze do pieca, a zachodni
rurociąg łączy piec z dwoma odpylaczami cyklonowymi. Ich fundamenty sięgają
bazaltu po obu stronach instalacji. Wirnik pod osłoną zatrzymuje się po
włączeniu ograniczonych animacji. Model przygotowuje
`tools/blender/assets/forge-draught-plant.py`.

Za piecem widać tarasowe wyrobisko z żyłą hematytu. Rdzawy rumosz przy odkrywce
przechodzi w ciemny bazalt, a szary tłuczeń wyznacza przebieg toru. Dwie koleby mijają się na
linach między wyrobiskiem a lejem nad zachodnim końcem toru. W czasie postoju
jedna odbiera rudę, a druga ją zrzuca. Przebieg lin i punkty podparcia pochodzą
z modelu `assets/models/scenery/forge-ore-ropeway.blend`. Jego źródłem jest
`tools/blender/assets/forge-ore-ropeway.py`. Przy ograniczonym ruchu koleby
stoją na przeciwnych końcach linii.

Za bramą przelewu stoi piec z dwoma kominami. Jego ogniotrwałe koryto opada
od otworu spustowego do górnej krawędzi strugi. Przy wylocie widać iskry,
a nad północnym kanałem unosi się dym. Ustawienie ograniczenia ruchu
zatrzymuje te efekty razem z pulsowaniem światła. Niższe tarasy bazaltu
otaczają stanowiska pracy, wyższy grzbiet kaldery zamyka dalszy plan.

Modele źródłowe i eksporty GLB są w `assets/models/scenery/`.
Skrypt `tools/blender/assets/forge-caldera.py` dopasowuje podnóża, kolumny
i osypiska do `forge-terrain.blend`, omijając kanały lawy. Model
`forge-caldera` ma 19 314 trójkątów. Piec `forge-tapping-furnace` ma
2388 trójkątów. Powstaje w `tools/blender/assets/biome-landmarks.py`
i korzysta z tego samego położenia oraz obrotu co `forge-spillway`.

Po zmianie modeli lub ich ustawienia uruchom `node tools/bake-forge-light.mjs`.
W pliku `assets/materials/forge-light.png` kanał R przechowuje głębokość
w kierunku światła, G osłonięcie gruntu, B zasięg blasku rozgrzanego metalu
i lawy, a A średnią wysokość źródeł ważoną ich energią. Dzięki temu światło
wygasa również w pionie. Ruchome części maszyn nie zostawiają stałego cienia.
Wszystkie tryby jakości korzystają z tej samej mapy w `src/forge-lighting.js`.

[Piec i linia odlewnicza](../assets/previews/overhaul/worlds/forge-golden.jpg) ·
[Widok od strony kolejki](../assets/previews/overhaul/worlds/forge-golden-shore.jpg) ·
[Widok z góry](../assets/previews/overhaul/worlds/forge-golden-map.jpg)

W Optyce głębinowej stacja i dok leżą w zagłębieniu otoczonym wapiennymi
półkami. Prąd odsłonił warstwy skalne i prześwity pod dwoma progami.
Na dnie widać jaśniejszy pas osadu. Na jego obrzeżach kołyszą się kolonie
piór morskich. Ich podstawy pozostają zakotwiczone w dnie. Skały i kolonie
mają wspólny model `assets/models/scenery/abyss-current-scarp.blend`, tworzony
przez `tools/blender/assets/abyss-current-scarp.py`.
Na osadzie, skałach i kadłubach przesuwają się refleksy fal. W oddali
woda stopniowo pochłania ciepłe barwy. Z dwóch kominów i włazu stacji
unoszą się pęcherzyki gazu. Po obu stronach rafy pulsują po dwie meduzy.
Ich wspólny model z przezroczystym dzwonem i czterema widocznymi kanałami
znajduje się w `assets/models/scenery/abyss-moon-jelly.blend`.

Za obserwatorium i dokiem sondy dno opada między dwiema grupami podciętych
ścian rafy. Model `assets/models/scenery/abyss-dropoff.blend` (27 302 trójkąty
w GLB) obejmuje też kolonie koralowców i las listownic. Pierwsza współrzędna
UV listownic wyznacza siłę ugięcia od korzenia po czubek, druga przesuwa
fazę ruchu poszczególnych roślin. Ograniczenie ruchu zatrzymuje również
refleksy, smugi światła, pęcherzyki i meduzy.

Model odtwarza skrypt Blendera `tools/blender/assets/abyss-dropoff.py`.
Po zmianie rzeźby dna lub położenia stałych konstrukcji uruchom
`node tools/bake-abyss-light.mjs`. Kanały RGBA pliku `assets/materials/abyss-light.png`
przechowują kolejno wysokość przeszkód w kierunku słońca, osłonięcie dna,
zmarszczki piasku i powtarzalny wzór światła załamanego przez fale.
`src/seawater.js` odczytuje tę mapę poza powierzchnią gry. W oddali woda
pochłania ciepłe barwy, a dno przechodzi w ten sam gradient co tło.

[Rafa i obserwatorium](../assets/previews/overhaul/worlds/abyss-golden.jpg) ·
[Widok od strony doku](../assets/previews/overhaul/worlds/abyss-golden-shore.jpg) ·
[Widok z góry](../assets/previews/overhaul/worlds/abyss-golden-map.jpg)

Na lodowcu Laboratorium polarnego pary śladów płóz prowadzą od sań z rdzeniami
lodu na północy do wiertnicy nad wschodnią szczeliną. Świder obraca się wewnątrz
nieruchomego trójnogu. Ograniczony ruch zatrzymuje obrót.
Model przygotowuje `tools/blender/assets/frost-core-survey.py`.

Dwie skalne granie wyznaczają kocioł lodowcowy wokół stacji. Śnieg zalega
w żlebach, a z bardziej stromych zboczy wystają żebra gnejsu. Pomost pomiarowy
przecina otwartą szczelinę. Z galerii laboratorium można prześledzić drogę
po stalowych schodach do sklepionego magazynu rdzeni. Chorągiewki przy drodze
i szczelinie poruszają się na wietrze. Model z plikiem źródłowym Blendera
to `assets/models/scenery/frost-cirque.glb` i `assets/models/scenery/frost-cirque.blend`.

W szerokim kadrze wiertnicę widać po lewej, a sześć okien galerii
laboratorium po prawej. Nad dachem widać parę z wylotu wentylacji.
W głębi sceny grzbiety rozdziela mgła, a wiatr niesie pył śnieżny ponad
czołem lodowca. Ruch tych efektów zatrzymuje ustawienie ograniczenia animacji.

Model `frost-divide` łączy cztery granie i pięć grup seraków
(18 328 trójkątów, pięć materiałów). Skrypt `tools/blender/assets/frost-divide.py`
dopasowuje podstawy do `frost-terrain.blend`. Współrzędne UV ścian lodu
opisują przejrzystość bryły i wysokość od podstawy do nawisu. Galeria
z przeszkleniem należy do modelu `frost-optical-lab` (3064 trójkąty).
Oba modele w formatach BLEND i GLB są w `assets/models/scenery/`.

Po zmianie modeli lub ich ustawienia uruchom `node tools/bake-frost-light.mjs`.
W `assets/materials/frost-light.png` kanał R przechowuje głębokość w kierunku
światła, G stopień osłonięcia gruntu, B pęknięcia, a A ich otoczkę w lodzie.
Sceneria korzysta z tej samej mapy we wszystkich trybach jakości.
Pokład ma osobne wykończenie z ograniczonym połyskiem.

[Laboratorium i wiertnica](../assets/previews/overhaul/worlds/frost-golden.jpg) ·
[Widok od strony lodowca](../assets/previews/overhaul/worlds/frost-golden-shore.jpg) ·
[Widok z góry](../assets/previews/overhaul/worlds/frost-golden-map.jpg)

Na północnej krawędzi pokładu Obserwatorium czasza anteny powoli przeczesuje
horyzont. W Stoczni w tym samym pasie kadru pracuje bęben przewodu serwisowego.
Wąskie uchwyty mocują oba urządzenia do poszycia. Ruch zatrzymuje się po
włączeniu ograniczonych animacji. Modele przygotowuje
`tools/blender/assets/station-edge-machinery.py`.

Obserwatorium i Węzeł Keplera współdzielą [materiały i światło poranka](../src/kepler-lighting.js).
Krawędzie poszycia odbijają błękit planety, a bursztynowe lampy rozświetlają
wnęki platformy i bramy. Cień kontaktowy na lądowisku śledzi pozycję promu
i zanika podczas startu. Księżyc, chmury i światła miast należą do nieba
Obserwatorium w [orbital-benchmark.js](../src/orbital-benchmark.js).
W [kepler-traffic.js](../src/kepler-traffic.js) ten sam model odłamka
powtarza się 37 razy w zakrzywionym pasie na różnych odległościach od stacji.
Efekty korzystają z istniejących materiałów i nie wymagają dodatkowych map tekstur.

[Obserwatorium](../assets/previews/overhaul/worlds/prism-dawn.jpg) ·
[Widok z góry](../assets/previews/overhaul/worlds/prism-dawn-map.jpg) ·
[Węzeł Keplera](../assets/previews/overhaul/worlds/prism-dawn-kepler-1600.jpg) ·
[Kadr 1093 × 614](../assets/previews/overhaul/worlds/prism-dawn-kepler-1093.jpg)

Źródła Blendera i modele GLB znajdują się w `assets/models/scenery/`.
Sześć fragmentów terenu przygotowuje `tools/blender/assets/biome-ground-gardens.py`,
a oba moduły stacyjne `tools/blender/assets/orbital-gallery-bays.py`.

### Połączenia widoczne od wejścia na poziom

| Biom | Dokąd prowadzi instalacja przy planszy |
|---|---|
| Ogród heliostatów | Kamienny kanał kończy się śluzą nad basenem koła wodnego. |
| Laboratorium polarne | Dwa izolowane przewody na podporach łączą rozdzielacz ze sterownikiem wiertnicy. |
| Kuźnia widmowa | Ogniotrwałe koryto opada od rozdzielacza do rozlewni. Prześwity między osłonami odsłaniają rozżarzony metal. |
| Optyka głębinowa | Obciążony przewód biegnie po dnie od pompy, po czym skręca do pionu i wchodzi w kołnierz zachodniej grodzi obserwatorium. |
| Sanktuarium soczewek | Od przyrządu pomiarowego kamienne stopnie prowadzą do tarasu kalibracyjnego. Pary mosiężnych celowników wyznaczają podejście. |

Każda z tych scen ma własny początkowy kadr 3D na komputerze. Przy zbliżeniu
kamera płynnie wraca do środka zagadki. Telefon korzysta z osobnego kadrowania.
[Galeria pięciu zrzutów z gry i powiększeń instalacji](../assets/previews/overhaul/worlds/connections/galeria.jpg).

Modele robocze i eksporty mają nazwy `assets/models/scenery/<biom>-service-link.blend`
oraz `assets/models/scenery/<biom>-service-link.glb`. Skrypt
`tools/blender/assets/landmark-connections.py` dopasowuje je do powierzchni terenu i przyłączy.

W Ogrodzie heliostatów oś koła wodnego wchodzi przez brązową tuleję do murowanej
maszynowni. Przewód powrotny uchodzi nad basenem. Od drzwi można prześledzić
schody i ścieżkę wokół wody aż do śluzy. Koło ma osobną oś obrotu, a budynek
i dojście stanowią część tego samego zasobu `assets/models/scenery/heliostat-waterworks.glb`.
[Kadr z gry](../assets/previews/overhaul/worlds/garden-pump-house.jpg) ·
[Porównanie brzegu przed i po przebudowie](../assets/previews/overhaul/worlds/garden-pump-house-comparison.jpg).

W Laboratorium polarnym nad otworem wiertniczym stoi wysięgnik. Lina biegnie
od bębna przez dwa krążki do głowicy. Obok jest wypoziomowany podest na czterech
stopach, ze schodami schodzącymi na lód. Na stole, za osłoną od wiatru, leżą
dwa rzędy próbek do oglądania pod lampą. Podest, wyciąg i świder są w modelu
`assets/models/scenery/frost-core-survey.glb` oraz w jego źródle Blendera
`assets/models/scenery/frost-core-survey.blend`.
[Widok z planszą](../assets/previews/overhaul/worlds/frost-core-recovery.jpg) ·
[Zbliżenie wiertnicy i stołu z gry](../assets/previews/overhaul/worlds/frost-core-recovery-detail.jpg).

W Kuźni widmowej od kadzi do prasy prowadzi rząd pięciu form. Pod strumieniem
metalu powstają kręgi, a w ostatnich dwóch formach widać stygnące krawędzie
sztab. Pięć rolek łączy linię z prasą. Od strony zbocza schody prowadzą
na pomost serwisowy przy łożyskach. Podstawy dopasowano do powierzchni
`forge-terrain.blend`. Po zmianie zbocza lub położenia linii odlewniczej
trzeba ponownie uruchomić `tools/blender/assets/forge-finishing-press.py`
i sprawdzić wysokość podstawy w `src/campaign-worlds.js`.

Model `assets/models/scenery/forge-finishing-press.blend` i jego eksport
GLB zawierają osobny tłok `Forging_ram`. Cykl trwa sześć sekund. Przy ograniczeniu
ruchu tłok pozostaje uniesiony. Animacja nie wpływa na układ optyczny.
[Widok z planszą](../assets/previews/overhaul/worlds/forge-press.jpg) ·
[Zbliżenie linii z gry](../assets/previews/overhaul/worlds/forge-press-detail.jpg).

W Optyce głębinowej ławica przepływa wzdłuż piaszczystego kanału w stronę
obserwatorium. Nad ujęciem wody i zachodnią skarpą krąży manta. Na dnie widać
jej rozmyty cień. Kolonie koralowców stołowych rosną na trzech półkach, a liście
trawy morskiej uginają się z prądem. Ruch płetw, traw, meduz i refleksów na
dnie korzysta ze wspólnego zegara w `src/seawater.js`. Przy ograniczeniu ruchu
manta pozostaje widoczna w stałej pozycji, a ławica nie przepływa przez kadr.

Modele w `assets/models/scenery/` mają źródła Blendera i eksporty GLB.
Skrypt `tools/blender/assets/abyss-reef.py` odtwarza `abyss-manta` (1462 trójkąty),
`abyss-table-corals` (2972) i `abyss-eelgrass` (1150). Po przesunięciu rafy
warto sprawdzić w `tests/atelier-assets.test.js` osadzenie kolonii i prześwit
nad nimi na całej trasie manty.
[Kadr z ławicą](../assets/previews/overhaul/worlds/abyss-reef.jpg) ·
[Widok z góry](../assets/previews/overhaul/worlds/abyss-reef-map.jpg).

### Sanktuarium soczewek

Od zakrętu drogi do pryzmatu dwanaście stopni prowadzi na taras zegara
wodnego. Na obrzeżu misy jest dwanaście znaczników. Wskazówka wykonuje
pełny obrót w minutę, a cztery strumienie wywołują fale na powierzchni
wody. Po włączeniu ograniczenia ruchu wskazówka, fale i korony śliw zamierają.
Zegar jest elementem otoczenia i nie odmierza czasu na rozwiązanie zagadki.

Skrypt `tools/blender/assets/sanctuary-clepsydra.py` odtwarza zegar
(`sanctuary-clepsydra`, 6080 trójkątów), śliwę (`sanctuary-plum`, 3366)
i rabaty (`sanctuary-terraced-beds`, 6452). Wysokości fundamentów i obrzeży
pochodzą z `sanctuary-terrain.blend`. Opcja `--beds-only` przebudowuje same
rabaty. Modele BLEND i GLB są w `assets/models/scenery/`. Osobny skrypt
`tools/blender/assets/sanctuary-calibration.py` ustawia oprawę pryzmatu
(2272 trójkąty) w kierunku zegara. Gdy przesuwasz taras, sprawdź też
kierunek oprawy i połączenie najniższego stopnia z drogą.

Galeria łączy cztery wieże obserwacyjne. Z drogi do pryzmatu po dwudziestu
stopniach można prześledzić jej przebieg aż za zegar wodny. Podziały boczne
stołu powtarzają rozstaw filarów. Ciemna emalia i mosiądz wracają w oprawach
przyrządów. Warianty materiałów w `src/optic-model-loader.js` współdzielą
siatki optyki, zachowując barwy rezonatorów i kierunki światła w pryzmacie.

W Blenderze uruchom kolejno `tools/blender/assets/platform-sanctuary.py`
(3466 z 4200 trójkątów) i `tools/blender/assets/sanctuary-highlands.py`
(40 448 z 42 000). Stół trafia do `assets/models/overhaul-platform-sanctuary.glb`,
a galeria i góry do `assets/models/scenery/sanctuary-highlands.glb`.
Skrypt Blendera `tools/blender/assets/court-plantings.py` osadza w terenie
pięć kamiennych latarni, kwitnące drzewa i azalie. Dwie grupy omszałych
kamieni wyznaczają środki kręgów na grabionym żwirze. Niska kamienna
rabata biegnie wzdłuż zewnętrznego łuku posadzki. Model
`assets/models/scenery/sanctuary-plantings.glb` ma 25 682 trójkąty
i pięć materiałów. Po zmianach geometrii uruchom `node tools/bake-sanctuary-light.mjs`.
W pliku `assets/materials/sanctuary-light.png` (1024 × 1024) kanał R zapisuje
głębokość w kierunku słońca, G osłonięcie gruntu, B zasięg świateł, a A ślad
ścieżek. Materiały i mgłę dolinową ustawia `src/sanctuary-lighting.js`.

[Widok z planszą](../assets/previews/overhaul/worlds/sanctuary-golden.jpg) ·
[Widok od strony galerii](../assets/previews/overhaul/worlds/sanctuary-golden-shore.jpg) ·
[Widok z góry](../assets/previews/overhaul/worlds/sanctuary-golden-map.jpg).

## Pasma skalne, lód i odbicia

Skrypt `tools/blender/assets/distant-ranges.py` mierzy powierzchnię terenu
w Blenderze i osadza w niej podstawy grzbietów. Pliki źródłowe i eksporty
to `assets/models/scenery/<biom>-range.{blend,glb}`. Po zmianie geometrii
sprawdź rzędną podstawy w `src/campaign-worlds.js`. W Laboratorium polarnym
osobne bryły tworzą szczeliny między serakami, czoła lodu i śnieżne nawisy.
Obie stacje orbitalne korzystają z instancji `orbital-chondrite.glb`
rozmieszczanych przez `src/orbital-rocks.js`.

Po zmianach w ukształtowaniu terenu odśwież światło danego biomu
(`node tools/bake-frost-light.mjs` dla lodowca), a następnie uruchom
`node tools/bake-scenic-probes.mjs frost`. Bez argumentów ten drugi skrypt
przelicza sześć biomów z terenem. Dla Ogrodu użyj `garden` w nazwie skryptu
światła i `heliostat` jako argumentu skryptu odbić.

Każda mapa `assets/materials/<biom>-probe.png` ma 512 × 512 pikseli.
RGB zapisuje pierwiastek z połowy jasności w przestrzeni liniowej, a alfa
wysokość najwyższej powierzchni co 12,5 cm. Shader `src/scenic-probe.js`
próbkuje ją wzdłuż kierunku odbicia w ośmiu punktach. To przybliżenie dla
stałej scenerii. Nie uwzględnia spodów mostów, ruchomych obiektów ani
wiązek zagadki. Na orbicie odbłysk zależy od kierunku słońca i krawędzi planety.

## Styk skał z gruntem i półcień

W sześciu biomach z terenem modele `assets/models/scenery/<biom>-scree.glb`
zawierają osad i drobne odłamki. Odtworzenie po zmianie terenu lub skał
wymaga zachowania kolejności.

1. Uruchom `node tools/bake-scree.mjs --sites`. Skrypt porównuje rzędne
   podłoża i skał, odrzuca miejsca zajęte przez zabudowę i zapisuje pozycje
   w `node_modules/.cache/scree/`. Klasyfikację materiałów współdzieli
   z grą w `src/scree.js`.
2. Uruchom `blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/scree.py`.
   Skrypt osadza każdą bryłę na siatce podłoża. Sprawdź wartości `ANCHOR`
   w logu i zaktualizuj wysokości w `src/campaign-worlds.js`.
3. Uruchom `node tools/bake-scree.mjs`, skrypty `bake-<biom>-light.mjs`
   i `node tools/bake-scenic-probes.mjs`, żeby światło uwzględniało nowe bryły.
   Do przebudowy jednego biomu dopisz jego identyfikator po nazwie skryptu
   Node lub po `--` w poleceniu Blendera.

Mapa `<biom>-contact.png` obejmuje te same 96 m co mapa światła. R przechowuje
wysokość gruntu, G i B szeroki oraz wąski zasięg skał. Alfa koduje dostęp
światła (255 w słońcu, 95 w pełnym cieniu). Na etapie przygotowania mapy
48 próbek przybliża półcień na ziemi. W grze grunt odczytuje gotowy wynik,
a modele nad nim korzystają z filtrowanej głębokości. Na obu stacjach
orbitalnych cień podestu na dokach przybliża rzut obrysu ze ściętymi narożami.

## Korony drzew, uskoki i dalekie plany

* `tools/blender/assets/surface-relief.py -- heliostat sanctuary` przebudowuje
  pędy na koronach drzew i krzewach. Uruchom skrypt w Blenderze z katalogu
  projektu, przekazując nazwy biomów po `--`. Dwustronne, zgięte liście
  i płatki wyrastają z łodyg osadzonych na trójkątach koron. Budżet to
  21 tysięcy trójkątów na biom, w plikach `<biom>-relief.glb`.
* `tools/blender/assets/bedding.py` przecina ściany skalne nachylonymi
  warstwami i modeluje wzdłuż nich wystające krawędzie z ciemnym spodem.
  Geometria `<biom>-bedding.glb` ma trzy materiały i do 16 500 trójkątów.
  Źródła obu zestawów są w `assets/models/scenery/` jako pliki Blender.
  Po eksporcie sprawdź wysokości `ANCHOR` i przelicz mapy kontaktu, światła
  i odbić zgodnie z poprzednią sekcją.
* `node tools/bake-weather-field.mjs` zapisuje bezszwową mapę danych
  `assets/materials/weather-field.png` (512 × 512). Kanały R, G i B kodują
  gęstość chmur, odległość od krawędzi spękań i ziarnistość. Gra współdzieli
  jedną teksturę między biomami. W `src/scenic-light.js` dwa odczyty
  wzdłuż linii widzenia przybliżają mgłę zalegającą w dolinach. Czas ruchu
  pochodzi z zegara scenerii. W `src/orbital-benchmark.js` ta sama mapa
  różnicuje chmury nad planetą, pył międzygwiezdny i powierzchnię księżyca.
