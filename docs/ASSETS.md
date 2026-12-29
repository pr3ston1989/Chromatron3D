# Inwentarz modeli · faza 2

## Pułapki światła i oprawy narożne w 0.2.47

W `tools/blender/assets/orbital-instruments.py` eksport `-- wall mirror splitter filter`
odświeża modele w `assets/models/optical-bench`, edytowalną scenę i miniatury.
Drugi przebieg `-- ultra mirror splitter filter` zapisuje warianty w
`assets/models/precision`. Pochłaniacz ma jeden wspólny model z 2672 trójkątów.
Scena powiela go na karcie graficznej. Osiem okien w korpusie odpowiada
ośmiu kierunkom w mapie promieni. Błysk trafienia leży na promieniu 0,404 m
na wysokości 0,78 m. Test porównuje punkty trafienia z siatką GLB.

Gdy łączna długość białych torów przekracza 45 pól, gra płynnie zmniejsza
nadwyżkę blasku, odbicie od podłoża i moc świateł przy torze. Liczy wspólne
odcinki tylko raz, po wymieszaniu barw. Szerokość rdzenia i kolory pozostałych
wiązek pozostają stałe.

Skrypt `tools/blender/assets/corner-corbels.py` zapisuje osiem par plików
`assets/models/scenery/*-corbel.glb` oraz `.blend`. Wspornik zawiera od
1744 do 2570 trójkątów i pięć materiałów. Każdy zajmuje cztery narożniki.
Wersje filmowa i Ultra dodają po dwa rozproszone strumienie światła na
wspornik w tym samym wywołaniu rysowania co cząstki latarni. W razie braku
modelu gra wyłącza przypisane mu strumienie. Wspólny zegar sceny steruje
światłem i refleksami na powłoce, także przy ograniczonym ruchu.

Na komputerze **X** pokazuje także miejsca zatrzymania światła.
**Shift+X** albo **Shift+klik na RGB** przenosi kursor do kolejnego
trafienia. Znak opisuje wiązkę, która nie ma dalszego biegu. Nie jest
oceną ruchu gracza. Wejścia bramek i dopełniaczy są rozpatrywane później
i nie otrzymują tego oznaczenia.

## Oprawy przyrządów i przęsła galerii w 0.2.46

Uruchamiaj skrypty w Blenderze z opcjami `-b --factory-startup --python-exit-code 1 -P`.
Oba skrypty zapisują również edytowalne pliki Blendera.

| Źródło | Wynik w assets/models | Budżet | Montaż w grze |
|---|---|---:|---|
| [drive-housings.py](../tools/blender/assets/drive-housings.py) | `workshops/drive-housings.glb` | do 620 trójkątów na przyrząd | [drive-housings.js](../src/drive-housings.js) dobiera jedną z 15 opraw i wykończenie dla biomu |
| [pier-spans.py](../tools/blender/assets/pier-spans.py) | `scenery/*-span.glb` | do 2200 trójkątów na parę przęseł | [station-gallery.js](../src/station-gallery.js) montuje cztery instancje na wysokości −3,50 m |

W drugiej warstwie UV współrzędna X koduje rodzaj powierzchni od 0 do 4.
W oprawach 4 oznacza okno skierowane ku portowi. Oświetlenie pobiera barwę
z mapy wiązek dla danej strony przyrządu. W przęsłach 4 oznacza szkło
zasilane w tym samym cyklu co środkowa lampa. Wierzchołki zachowują
przyciemnienie wnęk. Każda oprawa i każdy zestaw czterech par przęseł
wymaga jednego wywołania rysowania w głównym przebiegu.

Rozmiary w metrach, w kolejności X × Y × Z w Three.js. Y oznacza wysokość.
Wymiary plików GLB wynikają z ich obwiedni przed skalowaniem instancji.
„Do przeglądu” oznacza model działający w grze, który porównamy ze wspólnym stylem.

## Plansza i elementy optyczne

| Obiekt | Rola i miejsce | Aktualny rozmiar | Limit trójkątów | Status |
| --- | --- | --- | ---: | --- |
| Korpus, cokół, kil, pokrywa, listwy i detale narożne | `main.js`, `world-art.js`; korpus pod polem gry | GLB 21,05 × 3,75 × 21,05; awaryjna bryła 21 × 0,75 × 21 | 1500 | Próbka gotowa, 1498 trójkątów |
| Kafel i wpuszczona linia podziału | `main.js`; instancje siatki 15 × 15 | GLB 1,24 × 0,22 × 1,24; linia 1,144 × 0,012 × 0,016 | 180 | GLB; sprawdzić uproszczenie i jednolity kolor |
| Skala na bokach siatki | `world-art.js`; pozycja kafli | 0,30 × 0,013 × 0,025 | 180 | Generowana; ocenić przy pilotażu |
| Kaseta pochłaniacza, listwa świetlna i powierzchnia chwytająca | `beam-perimeter.js`; obrzeże rozgrywki, 60 kaset | GLB 1,31 × 0,96 × 0,28; powierzchnia 1,313 × 0,38 × 0,13 | 180 | GLB kasety; funkcjonalna powierzchnia instancjonowana |
| Narożnik i żebro pochłaniacza | `beam-perimeter.js`; łączniki | 0,59 × 1,18 × 0,59; 0,36 × 0,78 × 0,50 | 180 | Generowane |
| Ściana | `public/models/optics/wall.glb`; zapora | 1,04 × 0,47 × 1,02 | 180 | Nowy GLB w grze, 138 trójkątów |
| Emiter | `laser.glb`; źródło wiązki | 0,77 × 0,88 × 1,09 | 600 | Nowy GLB w grze, 342 trójkątów |
| Lustro | `mirror.glb`; odbicie | 0,77 × 0,95 × 1,09 | 600 | Nowy GLB w grze, 200 trójkątów |
| Zaginacz | `bender.glb`; skręt toru | 0,87 × 0,95 × 1,09 | 600 | Nowy GLB w grze, 226 trójkątów |
| Filtr | `filter.glb`; wydziela kolor | 0,77 × 0,92 × 1,09 | 600 | Nowy GLB w grze, 284 trójkątów |
| Pryzmat | `prism.glb`; rozszczepia kolory | 1,04 × 0,89 × 1,09 | 600 | Nowy GLB w grze, 174 trójkątów |
| Doppler | `doppler.glb`; przesuwa kolor | 1,04 × 0,91 × 1,09 | 600 | Nowy GLB w grze, 392 trójkątów |
| Rozdzielacz | `splitter.glb`; rozwidla tor wiązki | 1,04 × 0,87 × 1,09 | 600 | Próbka gotowa, 532 trójkąty |
| Splątywacz | `tangler.glb`; wiąże parę torów | 1,04 × 0,84 × 1,09 | 600 | Nowy GLB w grze, 344 trójkątów |
| Rezonator | `target.glb`; cel zagadki | 1,04 × 0,61 × 1,09 | 600 | Nowy GLB w grze, 260 trójkątów |
| Przewód | `conduit.glb`; przejście po osi | 0,77 × 0,78 × 1,09 | 600 | Nowy GLB w grze, 300 trójkątów |
| Teleporter | `teleporter.glb`; przeniesienie | 1,04 × 0,98 × 1,09 | 600 | Nowy GLB w grze, 248 trójkątów |
| Wielofiltr | `multiFilter.glb`; filtr wielokanałowy | 1,04 × 0,65 × 1,09 | 600 | Nowy GLB w grze, 240 trójkątów |
| Skrętnik | `twister.glb`; kierunek zależny od wejścia | 1,04 × 0,63 × 1,09 | 600 | Nowy GLB w grze, 250 trójkątów |
| Komplementor | `complementor.glb`; uzupełnia kanały | 1,04 × 0,89 × 1,09 | 600 | Nowy GLB w grze, 164 trójkątów |
| Bramka logiczna | `logicGate.glb`; przetwarza wejścia | 1,04 × 0,77 × 1,09 | 600 | Nowy GLB w grze, 284 trójkątów |
| Gwiazda | `starburst.glb`; wiele wyjść | 1,04 × 0,63 × 1,09 | 600 | Nowy GLB w grze, 328 trójkątów |
| Ruchomy teleporter | `mobileTeleporter.glb`; połówka pary | 1,04 × 0,98 × 1,09 | 600 | Nowy GLB w grze, 300 trójkątów |
| Podwójny reflektor | `dualReflector.glb`; dwustronny odbłyśnik | 0,77 × 0,95 × 1,09 | 600 | Nowy GLB w grze, 324 trójkątów |
| Czterokrotny zaginacz | `quadBender.glb`; zwrotnica | 1,04 × 0,63 × 1,09 | 600 | Nowy GLB w grze, 224 trójkątów |
| Pole zajęte | `occupiedSquare.glb`; blokada montażu | 1,04 × 0,30 × 1,09 | 180 | Nowy GLB w grze, 138 trójkątów |
| Bramka barw podstawowych | `primaryLogicGate.glb`; filtruje wejścia | 1,04 × 0,77 × 1,09 | 600 | Nowy GLB w grze, 288 trójkątów |

## Otoczenie generowane i modele zastępcze

| Obiekt | Rola i miejsce | Aktualny rozmiar | Limit trójkątów | Status |
| --- | --- | --- | ---: | --- |
| Łuki dokujące | `world-art.js`; ramy planu dolnego | R 16,3 / 20,8 / 27, przekrój 0,11 / 0,055 / 0,055 | 2000 | Przegląd kompozycji |
| Pływający dok, wkład i pas | `world-art.js`; cztery gniazda poza planszą | 4,50 × 0,36 × 2,80; 3,60 × 0,035 × 2,10; 3,70 × 0,025 × 0,065 | 600 | Generowane |
| Płyta i fundament dziedzińca | `terrain-biomes.js`; relief oraz brzegi otoczenia | 54 × 0,84 × 14 i 14 × 0,84 × 26 | 1500 | Geometria terenu zależna od kompozycji |
| Pojazd serwisowy orbitalny | `ambient-life.js`; bliski patrol poza siatką | GLB 2,48 × 0,77 × 1,86, zastępczy kadłub 2,20 × 0,65 × 1,05 | 600 | Próbka gotowa, 576 trójkątów |
| Patrole polarny, roślinny i mgławicowy | `ambient-life.js`; bliskie pojazdy | kadłub 2,20 × 0,65 × 1,05 / R 0,82 / R 0,98; skrzydło 3,10 × 0,11 × 0,26, napędy R 0,208 | 600 | Generowane |
| Podstawa maszyny i słup | `ambient-life.js`; wspólne podpory | 4,30 × 0,42 × 3,30; R 0,24–0,33, H 4 | 600 | Generowane |
| Suwnica, chwytak i lampa | `ambient-life.js`; scena orbitalna | ramię 4,10 × 0,24 × 0,40; chwytak 1,36 × 1,15 × 1,15; lampa R 0,40 | 600 | Generowane |
| Turbina i łopatki | `ambient-life.js`; scena roślinna | piasta R 0,74, łopatka R 0,75, H 2,50 | 600 | Generowane |
| Antena i przeciwwaga | `ambient-life.js`; scena polarna | czasza R 1,50; przeciwwaga 4,10 × 0,24 × 0,40 | 600 | Generowane |
| Rezonator otoczenia | `ambient-life.js`; scena mgławicowa | dwa pierścienie R 2 / 1,32; rdzeń R 0,74 | 600 | Generowane |
| Stacja dokująca, hub i pomost | `space-horizon.js`; scena orbitalna | obręcze R 9,10 / 7,70 / 4,10; hub R 2,80, H 3,40; pomost 7 × 0,90 × 2,70 | 2000 | Generowane |
| Biosfera, obręcze, ogród | `space-horizon.js`; scena roślinna | hala 13,68 × 5,17 × 7,60; obręcze R 5,70–10; korony R 1,10, H 2,80 | 2000 | Generowane |
| Teleskop, maszt i iglice | `space-horizon.js`; scena polarna | dysk R 4,90, H 0,35; obręcze R 10,60 / 6,50; maszt H 9; iglice R 0,75, H 4–6 | 2000 | Generowane |
| Reaktor, obręcze i odłamki | `space-horizon.js`; scena mgławicowa | rdzeń R 4,20; obręcze R 5,60–10,60; odłamki R 1,40–2,08 | 2000 | Generowane |
| Stężenia oraz lampy sygnałowe | `space-horizon.js`; podpory i punkty świetlne | stężenia R 0,09–0,20; lampy R 0,38 | 180 | Generowane |
| Przekaźnik przy brzegu | `living-world.js`; maszt, czasza, lampa | maszt R 0,03–0,04 H 0,4–1; czasza R 0,15–0,25; lampa R 0,035 | 300 | Generowane |
| Płat mchu, liść, lód, kryształ i odłamek złomu | `world-biomes.js`; instancje obrzeża | płat mchu R 0,28; liść R 0,11, H 0,42; lód R 0,095–0,16, H 0,28–0,75; kryształ R 0,15–0,32; złom R 0,16 lub 0,42 × 0,20 × 0,58 | 300 | Generowane |
| Planeta, pierścień, asteroidy | `world-biomes.js`; plan daleki | planeta R 6,20–8,20; pierścień do 1,85 R; asteroida R 0,90 przed skalą | 2000 | Przegląd sylwetki tła |
| Pojazd daleki | `distant-traffic.js`; plan daleki | kadłub R 0,54; skrzydło 2,50 × 0,08 × 0,34 | 300 | Generowane |

## Pozostałe modele GLB do przeglądu

### Ogród heliostatów

| Model i plik źródłowy Blendera | Wymiary GLB | Trójkąty / limit |
| --- | --- | ---: |
| Heliostat i cokół ([Heliostat.blend](../art/Heliostat.blend)) | 6,57 × 5,51 × 6,57 | 1460 / 1500 |
| Krzew tarasowy ([TerraceShrub.blend](../art/TerraceShrub.blend)) | 2,36 × 1,34 × 2,53 | 520 / 600 |

Siatki żeber, piasty i piaskowcowego cokołu dodano w edytorze Blendera do istniejącego heliostatu. Liście i korony krzewu wymodelowano w osobnym pliku. Eksporty w `assets/models/scenery` zachowują płaskie cieniowanie, materiały bez tekstur obrazkowych i podstawę na osi Y=0. Krzewy współdzielą siatkę i są osadzane na powierzchni tarasów.

### Młyn i galerie obserwacyjne w kampanii

| Zestaw | Źródło i model w grze | Trójkąty / limit | Materiały |
| --- | --- | ---: | ---: |
| Ogród heliostatów | [Blender](../assets/models/scenery/heliostat-millrace.blend) · [GLB](../assets/models/scenery/heliostat-millrace.glb) | 16 598 / 17 000 | 10 |
| Sanktuarium soczewek | [Blender](../assets/models/scenery/sanctuary-zenith.blend) · [GLB](../assets/models/scenery/sanctuary-zenith.glb) | 18 864 / 19 500 | 8 |

W Ogrodzie śluza zasila koło od strony dodatniej osi X młyna. Stopnie pod kolektorem i mury oporowe korzystają z wysokości gruntu z `heliostat-terrain.blend`. W Sanktuarium podpory dachów stoją na filarach `sanctuary-highlands`. Łuk południka omija obracającą się wskazówkę zegara wodnego. Widoki kontrolne to „Zerwana więź” (E26) i „Wieczne południe” (E05).

Po zmianie modeli bazowych uruchom odpowiedni skrypt w Blenderze z katalogu projektu. Wysokość wypisaną jako `World anchor` wpisz w `src/campaign-worlds.js` jako współrzędną Y zestawu. Następnie przelicz mapę oświetlenia danego biomu.

```powershell
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/heliostat-millrace.py
node tools/bake-garden-light.mjs
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/sanctuary-zenith.py
node tools/bake-sanctuary-light.mjs
```

### Otoczenie stanowisk badawczych i doków

| Biom i przykładowy poziom ekspercki | Skrypt, źródło i model w grze | Trójkąty / limit | Materiały |
| --- | --- | ---: | ---: |
| Kryształowa grota · E23 | [grotto-resonance](../tools/blender/assets/grotto-resonance.py) · [Blender](../assets/models/scenery/grotto-resonance.blend) · [GLB](../assets/models/scenery/grotto-resonance.glb) | 7 688 / 13 500 | 12 |
| Laboratorium polarne · E06 | [frost-radome](../tools/blender/assets/frost-radome.py) · [Blender](../assets/models/scenery/frost-radome.blend) · [GLB](../assets/models/scenery/frost-radome.glb) | 6 396 / 14 000 | 11 |
| Kuźnia widmowa · E36 | [forge-recuperator](../tools/blender/assets/forge-recuperator.py) · [Blender](../assets/models/scenery/forge-recuperator.blend) · [GLB](../assets/models/scenery/forge-recuperator.glb) | 8 548 / 13 500 | 9 |
| Optyka głębinowa · E24 | [abyss-diving-lock](../tools/blender/assets/abyss-diving-lock.py) · [Blender](../assets/models/scenery/abyss-diving-lock.blend) · [GLB](../assets/models/scenery/abyss-diving-lock.glb) | 13 032 / 16 600 | 12 |
| Stocznia orbitalna · E22 | [shipyard-outfitting](../tools/blender/assets/shipyard-outfitting.py) · [Blender](../assets/models/scenery/shipyard-outfitting.blend) · [GLB](../assets/models/scenery/shipyard-outfitting.glb) | 9 084 / 14 000 | 9 |
| Obserwatorium pryzmatyczne · E28 | [observatory-downlink](../tools/blender/assets/observatory-downlink.py) · [Blender](../assets/models/scenery/observatory-downlink.blend) · [GLB](../assets/models/scenery/observatory-downlink.glb) | 6 664 / 11 500 | 9 |
| Obserwatorium pryzmatyczne · E28 | [observatory-interlock](../tools/blender/assets/observatory-interlock.py) · [Blender](../assets/models/scenery/observatory-interlock.blend) · [GLB](../assets/models/scenery/observatory-interlock.glb) | 4 770 / 8 500 | 7 |

W Grocie łuk skalny otacza ujęcie wody, a podziałka przy spektrometrze wyznacza kąt pomiaru. W Laboratorium sześć podpór kopuły radarowej wchodzi w lodowiec. W Kuźni rury powrotne biegną pod krawędzią podestu, a dym unosi się z wylotów przy piecu i nad linią odlewniczą. W Głębinach dzwon śluzy stoi na palach przy wejściu do laboratorium. Gorgonie i gąbki porastają półki rafy.

W Stoczni ramię narzędziowe i butle stoją poza torem skanera. W Obserwatorium anteny obracają się z pierścieniem `Habitat_rotor`, a cewki bramy zostawiają prześwit dla wózka. Te trzy modele mają lokalne punkty mocowania w `src/shipyard.js` i `src/orbital-benchmark.js`.

Skrypty z tabeli uruchamiaj w Blenderze z katalogu projektu. Wspólne narzędzia do osadzania modeli na terenie i wypalania cieniowania wierzchołków są w [field_station.py](../tools/blender/field_station.py). Po zmianie geometrii pierwszych czterech zestawów sprawdź wysokość `World anchor` w `src/campaign-worlds.js` i przelicz oświetlenie właściwego biomu, np. dla Laboratorium.

```powershell
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/frost-radome.py
node tools/bake-frost-light.mjs
```

### Mechanizmy i ruch wokół planszy

| Biom i poziom | Źródło i model | Trójkąty / limit na model | Zastosowanie |
| --- | --- | ---: | --- |
| Ogród · E26 | [heliostat-corolla](../assets/models/scenery/heliostat-corolla.blend) · [GLB](../assets/models/scenery/heliostat-corolla.glb) | 2 064 / 2 400 | Obracająca się przysłona na osi lustra słonecznego |
| Sanktuarium · E05 | [sanctuary-ecliptic](../assets/models/scenery/sanctuary-ecliptic.blend) · [GLB](../assets/models/scenery/sanctuary-ecliptic.glb) | 3 428 / 4 500 | Sfera armilarna nad zegarem wodnym |
| Grota · E23 | [grotto-carousel](../assets/models/scenery/grotto-carousel.blend) · [GLB](../assets/models/scenery/grotto-carousel.glb) | 2 576 / 3 300 | Koło próbek na obiektywie spektrometru |
| Laboratorium · E06 | [frost-anemometer](../assets/models/scenery/frost-anemometer.blend) · [GLB](../assets/models/scenery/frost-anemometer.glb) | 1 384 / 2 400 | Wiatromierz na dachu laboratorium |
| Kuźnia · E36 | [forge-turbovent](../assets/models/scenery/forge-turbovent.blend) · [GLB](../assets/models/scenery/forge-turbovent.glb) | 1 870 / 2 900 | Dwie nasady turbinowe na kominach |
| Głębiny · E24 | [abyss-hawksbill](../assets/models/scenery/abyss-hawksbill.blend) · [GLB](../assets/models/scenery/abyss-hawksbill.glb) | 2 290 / 3 900 | Żółw szylkretowy nad rafą |
| Stocznia · E22 | [shipyard-array](../assets/models/scenery/shipyard-array.blend) · [GLB](../assets/models/scenery/shipyard-array.glb) | 1 404 / 2 800 | Antena na belce nad torem zbiornika |
| Obserwatorium · E28 | [observatory-sentry](../assets/models/scenery/observatory-sentry.blend) · [GLB](../assets/models/scenery/observatory-sentry.glb) | 1 456 / 3 600 | Dron kontrolujący cewki bramy |

Wszystkie osiem plików powstaje w [kinetic-stations.py](../tools/blender/assets/kinetic-stations.py). Uruchom z katalogu projektu.

```powershell
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/kinetic-stations.py
```

[kinetic-stations.js](../src/kinetic-stations.js) osadza modele we współrzędnych ich konstrukcji nośnych. Węzły `Rotor` obracają się wokół rzeczywistych osi, a `Flipper_L` i `Flipper_R` wokół barków. Nasady w Kuźni współdzielą geometrię. Zegar sceny steruje ruchem i światłem, a przy ograniczonym ruchu przyjmuje czas zero. Cieniowanie modeli korzysta z wypalonych w Blenderze zagłębień i współdzielonych materiałów metali. Ruchome części nie rzucają stałego cienia na wypalonej mapie.

[landmark-lights.js](../src/landmark-lights.js) rysuje poświaty jedną grupą instancji na aktywny biom w trybach filmowym i Ultra. Odbite światło jest ograniczone do wybranych obudów. Cień żółwia przesuwa się zgodnie z kierunkiem światła na rafie.

Testy w `tests/atelier-assets.test.js` kontrolują budżety, ruch i odstęp od planszy. Testy `e2e/shipyard.spec.js` sprawdzają widoczność mechanizmów na laptopach oraz zatrzymanie animacji żółwia.

### Oprawy kryształów i lampy galerii · 0.2.45

[Oprawy](../tools/blender/receiver_mounts.py) i [szlify](../tools/blender/receiver_cuts.py)
mają osiem profili. Szkło wskaźnika zachodzi z górnej krawędzi na bok oprawy.
Przy prawidłowej barwie zapala się razem z odbiciem na wewnętrznych ściankach szczęk.
Oś optyczna pozostaje na wysokości 0,78 m. W obu wariantach szczegółowości
każda oprawa mieści się w 1100 trójkątach, a kryształ w 240.

W Blenderze uruchom [optical-workshops.py](../tools/blender/assets/optical-workshops.py)
dla siedmiu zestawów w `assets/models/workshops` oraz
[shipyard-refit.py](../tools/blender/assets/shipyard-refit.py) z argumentami
`-- --tools-only` dla `assets/models/scenery/shipyard-tooling.glb`.

[Lampy galerii](../tools/blender/assets/pier-lanterns.py) znajdują się w
`assets/models/scenery/*-lantern.glb` i w plikach Blendera o tych samych nazwach.
Każda lampa ma do 2200 trójkątów i cztery instancje. Drugi zestaw UV na
nieruchomym wsporniku przechowuje odległość wzdłuż prowadnicy. Obie prowadnice
rozświetlają się od strony planszy proporcjonalnie do liczby zgodnych rezonatorów.
Korzystają z wartości przekazywanej do szyn bariery. Nie wymagają dodatkowych
tekstur ani osobnego przebiegu renderowania.

### Przyrządy i narożniki bariery · 0.2.44

[Profile przyrządów](../tools/blender/instrument_crests.py) uzupełniają 20 modeli z zestawu optycznego.
Lustro ma prostą listwę, zakrzywiacz dwa wysokie końce, a rozdzielacz rozwidlone zawiasy.
Trzy uchwyty wskazują ruchomy teleporter. Boczne zaczepy filtra odsłaniają kolor wkładu.
Powtórny eksport przez [orbital-instruments.py](../tools/blender/assets/orbital-instruments.py)
obejmuje modele standardowe i portrety. Wariant z argumentem `-- ultra` zapisuje 19 dokładniejszych
modeli w `assets/models/precision`. Ściana ma wspólną siatkę. Przy zmianach sprawdź prześwit
na wysokości 0,78 m oraz widoczność okien sygnalizacyjnych z góry.

[Zestaw obrzeży](../tools/blender/assets/collector-kit.py) zawiera osiem profili narożnych.
Każdy łączy szynę z podporą 1,4 m poniżej pokładu i mieści się w 280 trójkątach.
Górny wskaźnik i odbicie na konstrukcji korzystają z tych samych czterech próbek barwy
z mapy trafień w barierę. Zmiana kąta urządzenia nie wymaga tworzenia nowych tekstur.

Na PC najedź na oświetlony przyrząd lub ustaw na nim kursor klawiatury.
Odczyt pokazuje kolory pojedynczego toru albo liczbę kierunków wejściowych i wyjściowych.
Przy niepełnym śledzeniu promieni gra pomija odczyt. Rozmieszczenie dymków uwzględnia
rzuty podstaw i górnych krawędzi urządzeń, przebieg wiązek oraz interfejs.

### Emitery i mechanizmy przechwytujące · 0.2.43

[Obudowy](../tools/blender/emitter_jackets.py) mają wspólną oś optyczną na wysokości 0,78 m. W Blenderze światło biegnie wzdłuż +Y, w grze wzdłuż lokalnej −Z. Szklany grot na górze i odbicie w kołnierzu mają kolor źródła. Gra współdzieli geometrię i materiały danego koloru. W widoku z góry strzałka obraca się co 45° razem z emiterem.

| Biom | Obudowa | Reakcja na trafienie w barierę |
|---|---|---|
| Obserwatorium | Dzielony radiator z ceramiczną krawędzią | Obrót przesłony |
| Ogród | Profil liści z metalowym żebrem | Odchylenie wachlarza luster |
| Grota | Stopniowane osłony fasetowe | Przejście światła przez geodę |
| Stocznia | Wzmocnienia przemysłowe | Ruch bębna indukcyjnego |
| Laboratorium polarne | Podwójna osłona z przewodem grzejnym | Ruch żeber wymiennika |
| Kuźnia | Radiator z sześcioma żebrami na stronę | Uchylenie żaluzji |
| Głębiny | Dwa obiegi ciśnieniowe | Wychylenie wskazówek manometrów |
| Sanktuarium | Łukowate płetwy | Wahanie wskazówki południka |

W Blenderze uruchom kolejno skrypty z katalogu `tools/blender/assets` z opcjami `-b --factory-startup --python-exit-code 1 -P`.

- `optical-workshops.py` zapisuje siedem zestawów w `assets/models/workshops`. Węzeł `Lamp` ma limit 900 trójkątów.
- `shipyard-refit.py` zawiera obudowę `Yard_laser` w `assets/models/scenery/shipyard-tooling.glb`. Cały zestaw ma limit 3400 trójkątów.
- `collector-kit.py` zapisuje `assets/models/scenery/collector-kit.glb` i edytowalny plik Blender. Limit modułu `intake` wynosi 1600 trójkątów. Przy eksporcie zachowaj UV1. Pierwsza współrzędna określa mechanizm (0 oznacza nieruchomy wspornik), druga położenie osi, kąt lub fazę.

[Mechanizmy](../src/collector-drive.js) korzystają z tych samych ośmiu sygnałów co światłowody, bez dodatkowych wywołań rysowania. Tryb wydajności i ograniczenie ruchu wyłączają animację. [Oświetlenie](../src/bench-light.js) zmienia barwę odbicia od podłoża, doświetlenie krawędzi i mgłę przy zmianie biomu. Dla cieni obiektów w locie kierunek słońca musi odpowiadać `traffic.shadow.sun`.

### Szlify rezonatorów i rama · 0.2.42

W [receiver_cuts.py](../tools/blender/receiver_cuts.py) każda korona ma własne proporcje. Dolny ośmiokąt zachowuje poziom wejścia wiązki na 0,78 m. Węzeł `Jewel` współdzieli plik z oprawą. Modele podstawowe i precyzyjne używają tej samej siatki korony i zachowują własne podstawy. Limit wynosi 240 trójkątów na kamień, 220 na odcinek ramy i 280 na narożnik.

| Biom | Szlif | Trójkąty kamienia | Krawędź |
|---|---|---:|---|
| Obserwatorium | Dwa rzędy trójkątnych faset | 156 | Srebrna prowadnica |
| Ogród | Słoneczna rozeta | 220 | Profil liścia |
| Grota | Graniastosłup ametystu | 152 | Para kryształów |
| Stocznia | Stopniowy z obciętymi narożnikami | 156 | Pasy nabrzeża |
| Laboratorium | Sześć żeber lodu | 188 | Dwa okna |
| Kuźnia | Piramida na obróconym kwadracie | 156 | Żaluzje pieca |
| Głębiny | Poduszka z fasetami latawcowymi | 192 | Miedziana rura nad falą |
| Sanktuarium | Podwójny okap | 156 | Wygięty profil dachu |

W każdym biomie 60 listew, 4 narożniki i 8 kolektorów korzystają z trzech grup instancji. Od środka każdego boku rośnie podświetlenie proporcjonalne do liczby poprawnie zasilonych kryształów. Podgląd ruchu nie zmienia tego wskazania.

```powershell
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/optical-workshops.py
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/shipyard-refit.py -- --tools-only
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/collector-kit.py
```

### Drugi plan i ekran startowy · 0.2.40

Modele w `assets/models/scenery/*-horizon.blend` i odpowiadające im pliki GLB powstają w `tools/blender/assets/horizons.py`. Lokalna oś X biegnie od pierwszej podpory do ostatniej. Położenie końców w świecie, rozproszenie światła i ruch definiuje `src/horizons.js`. Ładowany jest tylko zestaw dla danego biomu.

| Biom | Powiązanie z terenem | Trójkąty |
|---|---|---:|
| Obserwatorium | Wysięgnik anteny na nieruchomym rdzeniu satelity | 1984 |
| Ogród | Cztery kamienne przęsła i przelew do młynówki | 4856 |
| Grota | Pięć skupisk nacieków pod sklepieniem | 2640 |
| Stocznia | Zbiorniki paliwa na końcu doku | 2152 |
| Laboratorium | Dwa maszty i kabina na linie złożonej z 24 odcinków | 3480 |
| Kuźnia | Para wymienników połączonych z piecem | 3112 |
| Głębiny | Pięć kęp brunatnic na uskoku rafy | 6040 |
| Sanktuarium | Brama z lampionami nad ścieżką ogrodu | 3238 |

Każdy zestaw ma pięć materiałów i wypalone w wierzchołkach zacienienie wnęk. Kabina ma własny węzeł. Testy `tests/horizons.test.js` odczytują wyeksportowane modele, sprawdzają osadzenie podpór na siatkach docelowych i prześwit kabiny w 73 położeniach.

Znak `public/chromatron-reborn.svg` zawiera litery zamienione na ścieżki. Ekran startowy i menu używają całego znaku, a wąski pasek gry korzysta tylko z górnej części. Procent na ekranie startowym określa postęp etapów. `src/launch-progress.js` śledzi zasoby w Three.js, a aplikacja Windows odsłania menu po pierwszej klatce sceny i załadowaniu fontów. Skrócone animacje pomijają przejście znaku.

W Windows od 36% do 98% pasek pokazuje odsetek gotowych programów graficznych. Przy wsparciu `KHR_parallel_shader_compile` gra zleca kompilację przed rysowaniem do liniowego bufora kompozytora i co klatkę sprawdza pozostałe programy. Sterownik bez tego rozszerzenia przechodzi prosto do renderowania. Wartość 100% oznacza gotowość pierwszej klatki. Test `desktop/smoke.mjs` sprawdza stałość rozmiaru okna i postęp na dwóch uruchomieniach.

### Światło przy podstawie modeli · 0.2.38

W trybach Filmowym i Ultra `src/shore-light.js` nakłada lokalny cień i barwę odbitą na materiały podpierające osiem zestawów pierwszego planu. Fragmenty pokładu odtwarzają ten sam cykl i fazę błysku co lampy. Odbłysk na metalowym poszyciu zmienia położenie z kamerą. To przybliżenie bez dodatkowych świateł punktowych, map cieni i wywołań rysowania. Po zmianie nazw materiałów w Blenderze zaktualizuj filtry `receivers`. Testy sprawdzają przypisanie odbiorcy we wszystkich 45 punktach styku.

### Pierwszy plan przy podstawie planszy · 0.2.37

`tools/blender/assets/shorelines.py` eksportuje do `assets/models/scenery/<biom>-shore.blend` oraz `.glb`. Aby odtworzyć pojedynczy model, uruchom np. `blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/shorelines.py -- grotto`. Układ współrzędnych każdego zespołu odnosi się do punktu podparcia w `sites` w `src/shorelines.js`.

| Biom | Model i miejsce montażu | Trójkąty / budżet |
|---|---|---:|
| observatory | Lampy podejścia po bokach nosa promu | 648 / 1800 |
| shipyard | Dwie szafki przy stanowisku zasilania przed końcem toru bramownicy | 896 / 2100 |
| heliostat | Nasturcje na żywopłocie przy kanale | 2478 / 3100 |
| grotto | Kolonia świecących grzybów między misami naciekowymi | 4648 / 5700 |
| frost | Spękane płyty lodu na grzbiecie przy podporze | 792 / 1600 |
| forge | Słupy bazaltu ze szczelinami pod stygnącą skorupą | 1080 / 1600 |
| abyss | Podwodne rośliny po obu stronach przewodu stacji | 1524 / 2500 |
| sanctuary | Kwiaty na skraju żywopłotu przy sadzawkach z lotosami | 2366 / 3100 |

W każdym biomie dochodzi pięć grup materiałowych. Rośliny reagują na wiatr lub prąd wody w trybach filmowym i Ultra. Lampy na lądowisku sygnalizują odlot i podejście promu, a w Stoczni dojazd bramownicy. Zegar sceny zatrzymuje ruch i zmianę światła przy ograniczonym ruchu.

Przy zmianie terenu sprawdź `tests/shorelines.test.js`. Pionowe promienie przechodzą przez 45 miejsc podparcia. W Stoczni test mierzy luz przed wysuniętą bramownicą. W doku Keplera sprawdza trójkąty kadłuba i skrzydeł względem obu lamp z marginesem 4 cm co 0,1 s przez cały cykl 57 s.

### Oszklenie, powłoki i odbicia · 0.2.36

Skrypty `tools/blender/assets/kepler-dock.py` i `tools/blender/assets/shipyard-slipway.py -- --slipway-only` przebudowują kabiny obu promów. Wyłącznie szkło ma wygładzoną krzywiznę. Przekroje ram mają dwie fazy i kończą się w poszyciu. Dok ma 25 992 trójkąty z budżetu 26 000. Pochylnia ma 5364 trójkąty z budżetu 6900, w tym 1816 z 1850 na prom.

Moduł `src/landscape-glass.js` dobiera warstwę odbić do nazwy materiału. Tryby filmowy i Ultra korzystają z kierunku patrzenia, normalnych powierzchni oraz zegara danego biomu. Dodatkowe odbicie nie wymaga osobnego renderu sceny. Przyciemnienie obrzeży odlewu i nalot na miedzi korzystają z istniejącej mapy pogody.

Siatki `abyss-diving-lock` i `abyss-observatory` używają tego samego materiału sonaru. Obie warstwy korzystają z transformacji `sonarLocal`. Po zmianie geometrii śluzy sprawdź środek dolnego pierścienia, jego promień i orientację względem latarni. Testy `tests/landscape-glass.test.js` sprawdzają środki, przypisania materiałów, normalne szkła i budżety.

### Osprzęt budowli · 0.2.35

Skrypt `tools/blender/assets/landmark-fittings.py` zapisuje źródła i modele w `assets/models/scenery/<biom>-fitting.{blend,glb}`. Uruchomienie przez `blender -b -P tools/blender/assets/landmark-fittings.py -- frost forge` przebudowuje tylko wybrane modele. Bez argumentów powstaje komplet.

| Biom | Mocowanie i działanie | Trójkąty / budżet |
|---|---|---:|
| observatory | Odbiornik na wspornikach czaszy, odblask na obwodzie | 3024 / 4000 |
| heliostat | Wzmocnienia obręczy i piasty na osi koła wodnego | 2228 / 4000 |
| grotto | Rozety kryształów wyrastające ze sklepienia łuku | 3986 / 5200 |
| shipyard | Olinowanie i prowadnice na ruchomej bramownicy | 2016 / 3400 |
| frost | Rękaw wiatrowy z nieruchomym kołnierzem na dachu laboratorium | 1416 / 2200 |
| forge | Dwa pokrętła zaworów nad przelewem, obrót wokół osobnych trzpieni | 2528 / 3400 |
| abyss | Osłona kopuły i iluminatory ze światłem latarni | 3160 / 4600 |
| sanctuary | Para wahadłowych dzwonów przy schodach | 4472 / 5100 |

Moduł `src/landmark-fittings.js` umieszcza osprzęt w układzie lokalnym budowli. Każdy biom korzysta z pięciu grup materiałowych. Odbicia i ruch korzystają z zegara sceny, który zatrzymuje się przy ograniczonym ruchu. Testy `tests/landmark-fittings.test.js` sprawdzają geometrię, montaż i prześwit dla szybowca nad sadem. W przeglądarce `e2e/shipyard.spec.js` sprawdza widoczne grupy, zegar i odsłonięcie pól.

### Światła w ruchu · 0.2.34

`src/traffic-effects.js` wiąże poświaty z punktami w lokalnych współrzędnych GLB. Korzysta z tej samej macierzy instancji co kadłub oraz z tego samego zegara co skrzydła, koła i płetwy. Dla całej grupy, również ławicy, wystarcza jedno dodatkowe wywołanie rysowania i najwyżej 64 trójkąty. Efekt nie wymaga tekstury ani rejestrowania historii ruchu. Jest wyłączony w trybach wydajności i zrównoważonym, przy ograniczonym ruchu i pomiędzy przelotami.

Sonda, kurier i szybowiec mają naprzemienne światła na końcówkach skrzydeł. Na sterowcu pulsuje ciepła latarnia. Za polarnym samolotem na krótko widać dwie smugi kondensacyjne, a z wózka unoszą się iskry. Plamki na skrzydłach ciem pracują razem z przegubami. Ryby rozświetlają wyrostek przed głową w różnych fazach.

Po przemieszczeniu lampy lub skrzydła w Blenderze należy zweryfikować punkty `fittings` w tym module. Test `node --test tests/campaign-traffic.test.js` mierzy ich odległość od materiałów emisyjnych w wyeksportowanych plikach i sprawdza przełączanie jakości oraz zatrzymanie animacji.

### Pierwszy plan w kampanii · 0.2.33

Modele edytowalne i ich eksporty GLB leżą obok siebie w `assets/models/scenery/`.
Dok Keplera znajduje się w `assets/models/benchmark/`. Nazwy w tabeli dotyczą całych plików, także zespołów z ruchomymi częściami.

| Model | Trójkąty / limit | Detal i powiązanie ze sceną |
| --- | ---: | --- |
| `kepler-service-dock` | 25 992 / 26 000 | Osłona kabiny, dysze i żebra wymiennika na promie. Przy starcie i lądowaniu silniki rozświetlają płytę. |
| `shipyard-slipway` | 5332 / 6900 | Nowe wloty i lotki pod ruchomą bramą. Sam prom zajmuje 1784 / 1850. |
| `heliostat-optical-collector` | 4556 / 4600 | Czasza na odgiętych wspornikach, zatrzaski i szkło. Przesunięcie 1,14 m obejmuje też obrotową koronę w `kinetic-stations.js`. |
| `grotto-survey` | 3480 / 3800 | Segmentowy okap i powłoka na soczewce. Środek UV w GLB wypada w (0, 1). |
| `frost-atelier` | 4508 / 5100 | Łuki grzewcze kopuły, oszronione przesłony i podwójna głowica na wspornikach. |
| `forge-casting-line` | 6022 / 6100 | Uchwyty, przewody powrotne, stygnący metal przy brzegach form i rozgrzane ścianki. |
| `abyss-manta` | 1886 / 1900 | 32 opalowe plamki w siatce płetw. Poruszenie zmienia też odbicie, a cień na rafie obraca się wraz ze zwierzęciem. |
| `abyss-moon-jelly` | 2924 / 3000 | Przezroczysty dzwon z ośmioma kanałami. Końce czułków reagują na prąd z opóźnieniem. |
| `sanctuary-clepsydra` | 6056 / 6200 | Ażurowe ramię i osiem emaliowanych płatków pod kamieniem obracają się wraz ze wskazówką. |

Odtworzenie wyłącznie powyższych modeli z katalogu głównego projektu w PowerShellu, z Blenderem dostępnym jako `blender`

```powershell
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/kepler-dock.py
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/shipyard-slipway.py -- --slipway-only
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/biome-landmarks.py -- heliostat-optical-collector forge-casting-line
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/grotto-survey.py -- --export-only
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/atelier.py -- frost
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/abyss-reef.py -- --manta-only
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/abyss-moon-jelly.py
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/sanctuary-clepsydra.py -- --clock-only
foreach ($id in 'garden','grotto','frost','forge','abyss','sanctuary') {
    node "tools/bake-$id-light.mjs"
}
node tools/bake-scree.mjs
```

### Przeloty, fauna i transport rudy · 0.2.32

Osiem modeli `assets/models/scenery/ambient-*.glb` ma źródła Blender obok plików GLB. [campaign-traffic.js](../src/campaign-traffic.js) steruje położeniem, oświetleniem i animacją. Ryby oraz ćmy skręcają w kierunku ruchu. Różnice fazy dają falę w ławicy i niezależne zmiany kierunku ciem. Wózek pokonuje odcinek wzdłuż własnej osi X. Kąt obrotu czterech kół wynika z przebytej drogi i skalowanego promienia 0,35 m. Przy ograniczonym ruchu wózek parkuje na początku szyny, a przeloty są wyłączone.

| Model | Główne detale | Trójkąty / budżet na model |
| --- | --- | ---: |
| `ambient-relay-probe` | Zawiasy paneli, miedziane szyny zbiorcze, kołnierz dyszy | 1 808 / 2 300 |
| `ambient-survey-glider` | Stateczniki, owiewka kabiny i ogniwa słoneczne | 1 796 / 2 200 |
| `ambient-cavern-moth` | Użyłkowane skrzydła, czułki i segmenty odwłoka | 986 / 1 100 |
| `ambient-quay-courier` | Żebra gondoli, wzmocnienia kabiny i osłony ładowni | 1 844 / 2 200 |
| `ambient-polar-mapper` | Żebra silników, krawędzie natarcia i światła końcówek skrzydeł | 1 772 / 2 200 |
| `ambient-forge-hauler` | Stalowe obręcze, szprychy, osie i rozgrzana ruda | 2 302 / 2 600 |
| `ambient-pelagic-fish` | Pokrywy skrzelowe i rzędy fotoforów | 1 104 / 1 300 |
| `ambient-meridian-aerostat` | Mosiężna siatka nośna, obręcze i ciepłe prześwity tkaniny | 2 796 / 3 300 |

W profilu filmowym i Ultra sonda i statek kurierski zostawiają krótki ślad za dyszami. Pozycje wylotów są podane w metrach względem kadłuba. Test sprawdza ich zbieżność z pierścieniami silników w GLB. Ławica płynie w trzech przesuniętych rzędach. Odległości między rybami i między ćmami są sprawdzane co 0,1 s.

Eksport pojedynczego modelu i test wszystkich tras

```powershell
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/biome-landmarks.py -- ambient-meridian-aerostat
node --test tests/campaign-traffic.test.js
```

### Ruch przy konstrukcjach i na rafie · 0.2.31

Modele `assets/models/scenery/*-atelier.{blend,glb}` są osadzone w lokalnym układzie istniejącej konstrukcji. [atelier.js](../src/atelier.js) określa położenie, ruch i odbicia. Na ekranie jest jeden zestaw. Profil filmowy i Ultra wyświetlają dodatkowo iskry lub krople w jednym wywołaniu rysowania w czterech biomach. Wszystkie animacje korzystają z zegara scenerii, przy ograniczonym ruchu jest on zerowany.

| Biom i poziom do kontroli | Miejsce i efekt | Trójkąty / budżet |
| --- | --- | ---: |
| Obserwatorium 1–15 | Dwie obracające się czasze nad panelami przekaźnika | 3 288 / 4 500 |
| Ogród 1–34 | Kosaćce nad młynówką, pnącza na akwedukcie i rozbryzgi przy kole | 8 296 / 9 400 |
| Grota 2–14 | Zwisające kryształy, z których spadają krople | 2 832 / 4 600 |
| Stocznia 2–35 | Głowica skanera na szynach ruchomej suwnicy | 1 408 / 4 300 |
| Laboratorium 3–15 | Przeszklona osłona radaru i obrotowe ramię | 2 844 / 5 100 |
| Kuźnia 3–34 | Obejmy i napęd kadzi, iskry w miejscu zalewania formy | 2 744 / 4 900 |
| Głębiny 4–16 | Dwanaście ukwiałów w czterech koloniach na dnie | 14 184 / 15 100 |
| Sanktuarium 4–36 | Osiem lotosów na obrzeżu zegara wodnego i cztery strugi | 4 184 / 5 500 |

Do odtworzenia modeli służy [atelier.py](../tools/blender/assets/atelier.py). Dla Głębin potrzebny jest również plik `abyss-terrain.blend`. Pierwszy kanał UV elastycznych części przechowuje fazę i wagę ugięcia. Pozostałe powierzchnie mają UV materiału, a kolor wierzchołkowy zawiera zacienienie wnęk. Po zmianie geometrii sześciu biomów z terenem przelicz mapy światła i styku. [scenery-depth.mjs](../tools/scenery-depth.mjs) pomija elementy ruchome podczas obliczania cieni.

```powershell
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/atelier.py
foreach ($id in 'abyss','garden','frost','forge','grotto','sanctuary') {
    node "tools/bake-$id-light.mjs"
}
node tools/bake-scree.mjs
node --test --test-name-pattern "campaign ateliers|anemone" tests/atelier-assets.test.js
```

### Panorama przy obrocie kamery · 0.2.30

W sześciu biomach z terenem dwa pasma otaczają dolinę na całym obwodzie. Mają osobne grzbiety, dzięki czemu przy obrocie bliższe zbocza przesuwają się względem dalszych. W Ogrodzie są to łagodne wzgórza, w Grocie ostre iglice, w Laboratorium zaśnieżone szczyty, w Kuźni uskoki, w Głębinach urwiska rafy, a w Sanktuarium przełęcze.

Modele `assets/models/scenery/*-watershed.{blend,glb}` mają po 8 960 trójkątów na biom przy limicie 9 000. [watershed.js](../src/watershed.js) ustawia podstawę na wysokości −30 m. Oba pasma korzystają z jednego materiału bez tekstur. Mgła porusza się zgodnie z zegarem scenerii i zatrzymuje się przy ograniczeniu ruchu.

```powershell
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/watershed.py
node --test --test-name-pattern "both ridgelines" tests/atelier-assets.test.js
```

W teście 72 promienie na wysokości −14 m sprawdzają osadzenie obu pasm. Do kontroli wizualnej na poziomie 3–15 przeciągnij puste pole o 318 pikseli w prawo i 59 w górę. Za lodowcem powinny być widoczne dalsze ośnieżone grzbiety.

W Sanktuarium model `sanctuary-meridian` ma siedem skalnych podpór pod półkami i liczy 4 292 trójkąty z budżetu 4 300. Eksportuje go `tools/blender/assets/biome-landmarks.py -- sanctuary-meridian`. Początek modelu obniżono do −15,64 m, zachowując poziom oparcia kolumn na −8,50 m. Test sprawdza zagłębienie w zboczu w sześciu punktach.

### Podłoże i dolne pokłady · 0.2.29

Poziomy z tabeli służą do porównań w standardowym ujęciu kampanii. Każdy model działa w całym swoim biomie. Pliki źródłowe `.blend` i modele `.glb` znajdują się w [assets/models/scenery](../assets/models/scenery).

| Kampania | Model | Trójkąty / limit | Położenie |
| --- | --- | ---: | --- |
| 1–15 | [observatory-keel](../assets/models/scenery/observatory-keel.blend) | 3 602 / 4 200 | Żaluzje i niebieskie prowadnice pod dokiem |
| 1–34 | [heliostat-citron](../assets/models/scenery/heliostat-citron.blend) | 17 224 / 18 000 | Cytrusy za młynem i lawenda w donicach przy arkadach |
| 2–14 | [grotto-rimstone](../assets/models/scenery/grotto-rimstone.blend) | 9 720 / 10 000 | Progi mineralne z wodą i drobnymi kryształami |
| 2–35 | [shipyard-keel](../assets/models/scenery/shipyard-keel.blend) | 3 434 / 4 200 | Kołyski ładunkowe poniżej toru przeładunkowego |
| 3–15 | [frost-pressure-ridge](../assets/models/scenery/frost-pressure-ridge.blend) | 13 056 / 13 500 | Spiętrzony lód na zboczu i zaspy przy filarach |
| 3–34 | [forge-runoff](../assets/models/scenery/forge-runoff.blend) | 8 560 / 12 000 | Trzy koryta lawy pomiędzy warstwami bazaltu |
| 4–16 | [abyss-mantle](../assets/models/scenery/abyss-mantle.blend) | 13 568 / 15 000 | Przydacznie, piórówki i listownice przy rafie |
| 4–36 | [sanctuary-lotus](../assets/models/scenery/sanctuary-lotus.blend) | 11 300 / 14 000 | Kamienne sadzawki z lotosami i latarniami przy dziedzińcu |

Budżety w dwóch stacjach dotyczą jednej ćwiartki. [orbital-keel.js](../src/orbital-keel.js) powtarza ją cztery razy na wspólnej geometrii. Dwie pary szyn mają różne średnice i punkty podwieszenia. Zegar stacji prowadzi światło wzdłuż prowadnic.

[foreshore.py](../tools/blender/assets/foreshore.py) mierzy teren przed ustawieniem podpór i korzeni. Przy eksporcie lód zapisuje w UV gęstość i wysokość, niecki lokalne współrzędne odbić, a fauna i flora podwodna zakres ruchu. Te wartości muszą pozostać w przedziale od 0 do 1. Pojedynczy biom można wybrać przez dopisanie np. `-- frost` do polecenia Blendera. Po zmianie geometrii porównaj wypisany `World anchor` z wysokością w [campaign-worlds.js](../src/campaign-worlds.js) i przelicz mapy.

```powershell
blender -b --factory-startup --python-exit-code 1 -P tools/blender/assets/foreshore.py
foreach ($world in 'garden','grotto','frost','forge','abyss','sanctuary') {
    node "tools/bake-$world-light.mjs"
}
node tools/bake-scree.mjs
```

[scenic-light.js](../src/scenic-light.js) w trybie filmowym i Ultra korzysta z tych samych próbek do rozpraszania światła w powietrzu i wyznaczania prześwitów na podłożu. Odbicia od galerii zależą od kąta patrzenia. W pozostałych trybach zostają mapy cieni i statyczne kolory materiałów.

### Zestawy otoczenia

| Zestaw i lokacja | Model / rozmiar | Limit trójkątów na model |
| --- | --- | ---: |
| Dominanty `public/models/biomes` | `orbital` 6,90 × 4,76 × 7,13; `verdant` 7,83 × 3,89 × 7,57; `polar` 7,41 × 3,67 × 7,16; `nebula` 8,13 × 7,26 × 7,89 | 2000 |
| Zabudowa orbitalna `public/models/midground` | `orbital-comms` 3,60 × 7,05 × 3,60; `orbital-dock` 6,00 × 1,95 × 3,21 | 1500 |
| Zabudowa roślinna `public/models/midground` | `verdant-greenhouse` 5,80 × 2,07 × 3,15; `verdant-root-tower` 3,80 × 4,90 × 3,00 | 1500 |
| Zabudowa polarna `public/models/midground` | `polar-bridge` 6,00 × 2,84 × 2,24; `polar-geolab` 4,94 × 4,07 × 3,38 | 1500 |
| Zabudowa mgławicowa `public/models/midground` | `nebula-resonators` 5,40 × 4,15 × 5,40; `nebula-wreckage` 5,16 × 3,20 × 4,97 | 1500 |
| Cztery tarasy `public/models/terraces` | 4,71 × 2,77–2,78 × 2,29–2,48 | 600 |
| Cztery zestawy osłon i flory `public/models/terraces` | 1,93–1,95 × 1,91–2,32 × 1,54–1,88 | 300 |

Lasery i ich smugi, cienie kontaktowe, obrysy, retikule, podgląd ruchu, wskazówki, poświata, iskry, pył, owady w tle i smugi pojazdów to generowane efekty i interfejs. Spis geometrii tych warstw i modułów historycznych jest w [inwentaryzacji technicznej](../tools/primitive-inventory.md).

## Próbki do zatwierdzenia

| Model | Nowy rozmiar w Three.js | Podgląd |
| --- | --- | --- |
| [Platforma](../assets/models/overhaul-platform-deck.glb) | 21,12 × 3,78 × 21,12 | [Góra](../assets/previews/overhaul/overhaul-platform-deck.png) · [Spód](../assets/previews/overhaul/overhaul-platform-deck-underside.png) |
| [Rozdzielacz](../assets/models/overhaul-beam-splitter.glb) | 0,98 × 0,86 × 1,00 | [Detal](../assets/previews/overhaul/overhaul-beam-splitter.png) |
| [Pojazd](../assets/models/overhaul-service-skiff.glb) | 2,86 × 0,83 × 2,60 | [Detal](../assets/previews/overhaul/overhaul-service-skiff.png) |

[Arkusz modeli](../assets/previews/overhaul/contact-sheet.png) ·
[Cztery wykończenia](../assets/previews/overhaul/deck-finishes.png) ·
[Kamera gry w 1080p](../assets/previews/overhaul/game-camera-1920x1080.png) ·
[Kamera gry w 390 × 844](../assets/previews/overhaul/game-camera-390x844.png).

## Biblioteka modułów otoczenia

Moduły poniżej są wyeksportowane do `assets/models/scenery`. Oznaczenie pilota dotyczy wdrożonego poziomu demonstracyjnego. Pozostałe moduły są gotowe do kompozycji w fazie 3. Zastępują zestawy wcześniejszych brył, więc jeden model może mieć kilka zastosowań.

| GLB | Rola | Rozmiar | Trójkąty |
| --- | --- | --- | ---: |
| `amethyst-shard` | Instancja kryształu przy krawędzi | 0,71 × 0,70 × 0,44 | 132 |
| `basalt-remnant` | Odłamki skalne do planu dalekiego | 2,27 × 1,54 × 1,42 | 132 |
| `dock-gantry` | Główne żebro stoczni | 12,36 × 6,72 × 2,16 | 608 |
| `dock-landing` | Platforma i gniazda serwisowe stoczni | 6,10 × 2,27 × 3,54 | 172 |
| `dock-relay` | Pylon na horyzoncie | 7,24 × 6,54 × 2,40 | 244 |
| `frost-spires` | Główna sylwetka lodowa | 9,73 × 6,10 × 5,50 | 308 |
| `garden-arcade` | Kamienna forma ramująca Ogród | 9,81 × 4,67 × 2,16 | 872 |
| `garden-fern` | Roślinność tarasów | 1,32 × 0,95 × 0,70 | 188 |
| `garden-heliostat` | Dominanta optyczna Ogrodu | 5,72 × 4,36 × 3,76 | 800 |
| `garden-terrace` | Moduł krajobrazu ogrodowego | 28,00 × 4,20 × 6,55 | 92 |
| `greenhouse-habitat` | Biosfera i zamiennik starej szklarni | 9,20 × 3,76 × 5,86 | 828 |
| `grotto-buttress` | Kryształowa dominanta Groty | 9,73 × 6,10 × 5,50 | 220 |
| `grotto-ridge` | Dalsza warstwa skalna | 28,00 × 4,20 × 6,55 | 92 |
| `ice-shard` | Mały lód, instancja na obrzeżu | 0,53 × 0,75 × 0,33 | 132 |
| `maintenance-crane` | Główna maszyna dokująca | 4,81 × 2,96 × 2,96 | 280 |
| `moss-cover` | Kępy mchu | 0,93 × 0,39 × 0,58 | 132 |
| `observatory-arc` | Łuk kalibracyjny w pilocie | 11,99 × 6,11 × 2,16 | 784 |
| `observatory-iris` | Ruchomy wkład soczewki w pilocie | 3,93 × 3,95 × 0,77 | 536 |
| `observatory-landing` | Podstawa łuku i soczewki w pilocie | 13,54 × 1,45 × 4,39 | 270 |
| `observatory-lens` | Gniazdo soczewki w pilocie | 5,72 × 2,69 × 3,76 | 236 |
| `perimeter-brace` | Instancjonowane żebro pochłaniacza | 0,36 × 0,78 × 0,50 | 108 |
| `perimeter-corner` | Narożnik pochłaniacza | 0,61 × 1,18 × 0,61 | 108 |
| `reclaimed-metal` | Mała grupa złomu poza siatką | 0,81 × 0,25 × 0,51 | 132 |
| `ring-reactor` | Duży rezonator i zamiennik reaktora | 6,00 × 5,15 × 4,40 | 640 |
| `shipyard-platform` | Odległy dok z masztami w pilocie Stoczni | 15,44 × 14,03 × 3,06 | 562 |
| `shipyard-rib` | Żebro z otwartymi przęsłami w pilocie Stoczni | 23,50 × 14,70 × 1,90 | 168 |
| `skyline-ridge` | Trzy warstwy horyzontu w pilocie | 28,00 × 4,20 × 6,55 | 92 |
| `survey-mast` | Przekaźnik przy brzegu | 0,45 × 0,73 × 0,43 | 178 |
| `tracking-dish` | Czasza obserwacyjna i odpowiednik teleskopu | 4,34 × 3,35 × 2,96 | 288 |
| `wind-turbine` | Maszyna tarasu w Ogrodzie | 4,34 × 2,92 × 2,96 | 334 |

Platformy `overhaul-platform-grotto` i `overhaul-platform-garden` mają po 1498 trójkątów. `overhaul-platform-shipyard` ma 1474 trójkąty i otwartą kratownicę. Dotychczasowy kafel, chwytacz wiązki, stare kompozycje biomów i obudowy pozostają dostępne dla plansz poza pilotem.

[Arkusz 22 przyrządów](../assets/previews/overhaul/catalog-optics.png) ·
[Przyrządy w skali gry](../assets/previews/overhaul/catalog-camera-1920x1080.png) ·
[Arkusz 30 modułów otoczenia](../assets/previews/overhaul/catalog-scenery.png).
