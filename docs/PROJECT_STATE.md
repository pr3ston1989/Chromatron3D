# Stan projektu

Z góry w sześciu krajobrazach kampanii widać po dwa połączenia bocznych ścian
platformy z gruntem. Ogród i grota odprowadzają wodę korytami, kuźnia ma spust
żeliwa, laboratorium polarne i głębiny mają pary rur, a przy Sanktuarium
schody prowadzą do tarczy południkowej. W obu scenach orbitalnych po galerii
kursuje wózek z pojemnikiem. Modele połączeń można ponownie wyeksportować
z Blendera skryptem `tools/blender/assets/platform-approaches.py`.

Obserwatorium pryzmatyczne w kampanii korzysta z tej samej sceny i tych
samych ustawień obrazu co Węzeł Keplera. Pozostałe siedem światów ma własne
charakterystyczne budowle wymodelowane w Blenderze. Kamienne arkady i metalowe kratownice
podpierają platformy, a dwa warianty nieba orbitalnego współdzielą model
atmosfery, z oddzielnym układem planety i oświetlenia. [Światy kampanii](WORLDS.md)

Stocznia ma dok z ruchomą suwnicą, terminal serwisowy, holownik z chwytakami,
kuriera i meteory. Suwnica z ładunkiem przejeżdża między dwoma stanowiskami.
Kuźnia ma estakadę dla wagonu, piec z obudową ze stali, otwartą linię
odlewniczą i śluzę z pomostem obsługi. Spływ ze śluzy wpada do jednego
z dwóch wymodelowanych kanałów. Gorące pęknięcia skorupy przesuwają się ze
spadkiem koryta i przygasają wraz z odległością.
Pod piecem zachodnie zbocze mieści otwarty osadnik żużla. Pod wyciągiem
widać zastygające płyty z żarzącymi się szczelinami. Dwa wyloty odciągu
wyrzucają pył poniżej planszy.
W Grocie przelatują ćmy nad ametystem. Wzdłuż galerii biegnie wąska żyła,
a przy sklepieniu kryształy tworzą szerszy wachlarz na żebrach z łupku.
Mineralna kaskada zasila jezioro, a po drugiej stronie planszy pomost ujęcia
stoi na filarach sięgających dna.
W głębi groty wyrzeźbione sklepienie z wiszącymi stalaktytami otwiera przejście
w skałach. Wewnątrz przesuwa się chłodny refleks i delikatna zawiesina.
Szybowce w Ogrodzie i Laboratorium mają barwy dopasowane do sceny. Modele
powstały w Blenderze i są podpięte do zwykłej kampanii.

W Ogrodzie Heliostatów kamienne ujęcie stoi na zboczu, a otwarty kanał
prowadzi wodę z arkad na koło łopatkowe. Trzy misy ogrodu łączą kaskady.
Dalsze stoki mają przygaszoną paletę. Ograniczony ruch zatrzymuje koło i wodę.
Na tarasie nad misami rosną cztery oliwki o różnych koronach i rozwidlonych
pniach. Korzenie i płaty ziemi dopasowano do geometrii kamiennego podłoża.

Ekran ładowania jest widoczny od pierwszego wyświetlenia dokumentu.
Ustępuje po inicjalizacji gry i wyświetla przycisk ponowienia przy błędzie.

Na telefonie nagłówek poziomu pokazuje tytuł i licznik rezonatorów. Przycisk
„Cel” otwiera opis w niewielkiej karcie bez przesuwania planszy. Jest
dostępny w widoku 3D, mapie i powiększonej mapie. Po zmianie poziomu karta
się zamyka, a układ desktopowy nadal pokazuje opis przy tytule.

„Pokaż na planszy” przesuwa powiększoną mapę telefonu tak, by odsłonić pole
potwierdzonej wskazówki. Po wykonaniu ruchu mapa odsłania kolejne wskazane
pole. Ręczne przesuwanie pozostaje dostępne, a ponowne pokazanie tego samego
kroku korzysta z wcześniej odblokowanej wskazówki.

Poza orbitą platformy i budowle stoją na wspólnych, wymodelowanych
powierzchniach. Test sprawdza położenie gruntu pod każdą z dwunastu nóg ramy
i ciągłość terenu po bokach. W Stoczni dwa ramiona kratownicowe łączą
terminale z konstrukcją planszy. Iskry Kuźni, mgiełka w Grocie i smugi
silników holownika korzystają z niewielkich grup instancji.

Laboratorium polarne stoi na palach zakotwionych w lodowcu. Stacja ma
ciemniejsze ciągi serwisowe i ciepłe podświetlenie szyb. Trzy panele
radiometru wychylają się w łożyskach na nieruchomym podeście. Dwa ogrzewane
słupki znaczą dojście po lodzie, a pomost z wiertnicą łączy brzegi szczeliny.
Szybowiec przelatuje za planszą na tle grzbietu. Pod stacją lodospad i
spękana półka z warstwami błękitnego lodu tworzą różne formacje. Lico półki
sięga w głąb zbocza, a wiatr niesie po nim drobiny śniegu. Dalsze grzbiety
należą do wspólnej siatki terenu.

W Optyce głębinowej pojazd badawczy oświetla zawiesinę w toni podczas
patrolu między rafą a dokiem. Rafa ma nieregularne kominy i kolonie
rurkoczułkowców. Woda tłumi światło nad dalszym dnem, a nad stokiem przepływa
ławica. Modele stacji, rafy, doku i pojazdu mają edytowalne źródła Blendera.
Poniżej stacji rośnie kolonia gąbek. Przy doku trzy ażurowe wachlarze
koralowców uginają się w prądzie. Ich skręcone żebra, otwory w tkance i jasne
polipy są wymodelowane w Blenderze. Obie formacje mają skalne podstawy
połączone z dnem. W pionowym widoku 3D dok i wachlarze widać nad planszą.
Po obróceniu sceny palcem można przełączyć się na mapę i wrócić do
ostatniego ujęcia 3D.
[Pracownia modeli](../tools/README.md)

W Sanktuarium Soczewek kamienna ścieżka prowadzi od niższego tarasu
kolimatora do stanowiska kalibracji. Ruchomy pryzmat ma osobną oś wspartą
w dwóch filarach. Ograniczony ruch zatrzymuje mechanizm i dryf mgły.
Pod łukiem południkowym osiem kamiennych stopni i dwa podesty opierają się
na wspólnym trzonie. Zbocze jest ukształtowane wzdłuż podejścia, a dolne
i górne krawędzie wyznaczają małe światła.

Węzeł Keplera otwiera się przez `?benchmark=orbital`. Prom startuje z galerii
serwisowej, okrąża dok i wraca na pomost. Antena śledząca zmienia elewację.
W oddali obraca się pierścień przekaźnika, skrzydła słoneczne zmieniają kąt
na osi masztu, a za nimi dryfuje pas odłamków. Na niebie stacji, stoczni i obserwatorium
pojawiają się meteory. Wszystkie kampanie korzystają z odświeżonych 22 modeli
elementów i z tego samego sposobu rysowania światła. [Modele i odtworzenie ujęć](../tools/README.md).

Pokłady ośmiu biomów korzystają z pięciu materiałów opracowanych w Blenderze.
Wzór, połysk i drobny relief zmieniają się wewnątrz pojedynczej płyty.
Węzeł Keplera ma szczotkowany stop i zachowuje własny rysunek spoin.

Rozdzielacz ma dwa szklane kliny z widoczną od góry linią podziału.
Miniatura w zasobniku pokazuje obie połówki od strony miedzianego uchwytu.
Pryzmat ma trójkątny przekrój widoczny także z góry. Przez jego szlifowane
ścianki widać tory wejścia i wyjścia światła w kolorach aktualnej wiązki.
Filtr ma wsuwaną kasetę. Jej górny uchwyt pokazuje barwę szkła także w rzucie
z góry. Miniatura w zasobniku i pod kursorem odpowiada kolorowi wybranego filtra.

## Architektura

| Obszar | Aktualny stan |
| --- | --- |
| Uruchomienie | Vite, moduły JavaScript, Three.js i WebGL2. `index.html` tworzy interfejs HTML, a `src/main.js` łączy rozgrywkę, scenę i interfejs. |
| Plansze | Siatka 15 × 15, zapis elementu `[type,x,y,rot,color]`, indeksy 0–14, osiem kierunków, kolor jako maska RGB. Osiem plansz pokazowych jest w `src/levels.js`. Cztery prywatne kampanie po 50 plansz wczytują się lokalnie z plików użytkownika albo przez import. |
| Mechanika | `src/optics.js` śledzi promienie po siatce, składa kanały RGB przy rezonatorach i rozlicza zakończenie. 22 rodzaje elementów, z czego 14 ruchomych. Są m.in. lustra, rozdzielacze, pryzmaty, filtry, portale, Doppler, splątywacze i bramki. |
| Kamera | Perspektywa 40°, widok 3/4 z obrotem i przełącznikiem widoku z góry. Przybliżenie obsługuje rolkę oraz gest dwóch palców. Kamera odsuwa się przy wąskim ekranie. Wybór elementu używa najbliższej widocznej powierzchni i obsługuje też logiczne pole. |
| Światło i scena | Osiem światów kampanii z autorskimi modelami GLB, osobną paletą, światłem kierunkowym, mgłą i dekoracjami. EffectComposer łączy scenę, bloom w wyższych profilach i antyaliasing. Wybrane lustra mają odbicia planarne. |
| Sterowanie i UI | Menu główne wznawia zapis i otwiera kampanie, ustawienia oraz instrukcję. Nad planszą są cel i postęp. Zasobnik, historia, podpowiedzi i kamera dzielą dolną belkę. Przyrząd można przeciągnąć lub przenieść po wskazaniu nowego pola. Interfejs i opisy plansz obsługują PL/EN. |
| Zapisy | `localStorage` przechowuje kampanię, postęp, podpowiedzi i ustawienia. Szkice plansz mają identyfikator pakietu i są walidowane przez `src/puzzle-drafts.js`. |
| Podpowiedzi | Wszystkie 200 znanych plansz ma obserwację PL/EN oraz polską technikę i opis efektu zweryfikowanego ruchu. `src/hint-assistant.js` dobiera kolejny krok na podstawie obecnego układu, a rozwiązanie sprawdza tracer promieni. Kredyty i postęp są przechowywane lokalnie. |
| Narzędzia | Blender 5.3.0 w `C:\Tools\blender-5.3.0-windows-x64\blender.exe`, sprawdzony bez okna. Playwright 1.65.0 ma projektową instalację Chromium w ignorowanym katalogu `test-results/playwright-browsers`. |

## Praca fazowa

- Faza 0 zakończona: przegląd stanu, tryb `?debug=1`, narzędzia do zrzutów oraz [pomiary i audyt](QA_LOG.md).
- Faza 1 zamknięta. Właściciel wybrał wszystkie cztery [kierunki artystyczne](concepts/README.md). Obecne modele są punktem odniesienia.
- Faza 2 zakończona po zatwierdzeniu próbek. Gra wczytuje 22 nowe GLB optyki i ich portrety. Biblioteka obejmuje także cztery odmiany platformy i 30 modułów otoczenia. [Inwentarz, wymiary i rendery](ASSETS.md).
- Faza 3 obejmuje osiem wdrożonych światów, po 25 plansz w oryginalnej kampanii i po jednej demonstracji na świat. [Przydział i widoki](WORLDS.md).
- Faza 4 potwierdziła 200/200 rozwiązań i oznaczeń ukończenia po ponownym wejściu w Chromium. Dodano pełną regresję i poprawiono układ pionowy tabletu. Dalsze ograniczenia dotyczą czytelności podobnych przyrządów na małym ekranie i porównania wydajności na innych GPU.
- Faza 5 obejmuje 200 polskich zestawów. Drugie odsłonięcie prowadzi do techniki, trzecie podaje pole i obrót oraz wskazuje spodziewany efekt. W razie zmiany drogi wiązki kolejne wskazówki korzystają z aktualnego układu. Pierwotne próbki i eksport do `data/hints.pl.json` pozostają lokalne.
- Faza 6 obejmuje pełną regresję po zmianie interfejsu, pomiary oraz arkusz z ośmiu publicznych demonstracji. Stan pomiarów i ograniczenia są w [QA_LOG.md](QA_LOG.md).
- Po fazie 6 dodano przybliżanie dwoma palcami. Dotknięcie zatwierdza wybrane pole dopiero po podniesieniu palca, więc początek gestu daje czas na zmianę przybliżenia przed postawieniem optyki.
- Menu główne spina start, powrót do częściowego układu i przejście do mapy po finale. Na telefonie karta wyniku otwiera się od dołu i zostawia widoczny fragment rozwiązanej planszy. Przycisk „Pokaż wynik” przywraca kartę po powrocie do gry, a po ostatniej zagadce główny przycisk otwiera mapę kampanii. Kolejne ulepszenia sterowania są opisane w audycie w [QA_LOG.md](QA_LOG.md).
- Na telefonie ekran startowy wyróżnia akcję gry lub wznowienia zapisu. Kampanie, stacja orbitalna, ustawienia i instrukcja mieszczą się w dwóch kolumnach, także po obróceniu telefonu. Ilustracja stanowiska ma osobne kadrowanie dla obu orientacji.
- Instrukcja na telefonie zaczyna się od sterowania dotykiem, a porady dla myszy i klawiatury można rozwinąć. Przycisk zamknięcia pozostaje w nagłówku podczas przewijania treści i opcji importu.
- Ustawienia z menu głównego i z planszy mają wspólny panel z polami dotyku od 44 px. W poziomie opcje mieszczą się w dwóch kolumnach. Zamknięcie panelu przywraca fokus przyciskowi otwierającemu lub narzędziom planszy.
- Na telefonie mapa kampanii na wejściu odsłania bieżącą i następną odblokowaną zagadkę, gdy oba pola mieszczą się w widocznym obszarze. Dotyczy to również granicy pomiędzy sektorami. Przyciski zagadek i zakładki kampanii mają co najmniej 44 px wysokości.
- Plansza ma sterowanie klawiaturą, kursor pola i lokalizowaną informację o zawartości. Reset jest odwracalny w historii ruchów bieżącej sesji.
- Widok z góry kadruje siatkę między widocznymi kontrolkami. Kliknięcie wybiera pole. Powrót do perspektywy przywraca wcześniejszy kąt i zoom.
- Na telefonie kadr 3D dopasowuje planszę do miejsca między opisem poziomu a paskiem narzędzi. Przy ustawianiu urządzenia przeciągnięcie palca wskazuje pole, a podniesienie palca zatwierdza ruch.
- W pionowym układzie telefonu gra otwiera mapę z góry. Przyciski „Mapa” i „3D” w dolnym pasku pokazują oba dostępne widoki i podświetlają aktywny. „Powiększ pola” otwiera mapę roboczą z minimapą do nawigacji.
- W poziomie na telefonie planszę kadrują boczne panele. Cel poziomu i minimapa są po lewej, narzędzia przyrządu po prawej, a zasobnik i sterowanie widokiem mieszczą się w jednym dolnym rzędzie. Obrócenie telefonu zachowuje układ zagadki i wybrany widok.
- Samouczek pierwszej planszy na telefonie pokazuje bieżącą czynność. Rozpoznaje lustro ustawione poza trasą i prowadzi do przeniesienia. Po odświeżeniu dobiera wskazówkę do zapisanego położenia lustra.
- Powiększona mapa kończy przesuwanie na krawędziach planszy. Granice w pionie i poziomie uwzględniają rozmiar widocznego obszaru gry, a przyciemnienie minimapy pokazuje, które pola są poza kadrem.
- Gdy narzędzia lub opis zmniejszają powiększoną mapę, kadr zachowuje w zasięgu pole wybranego przyrządu, jeśli było widoczne przed zmianą. Przesuwanie palcem i nawigacja minimapą pozwalają dalej oglądać inne części planszy.
- Przy przeciąganiu niezaznaczonego przyrządu palcem panel otwiera się dopiero po puszczeniu na planszy. Powiększona mapa odsłania pole docelowe przy zachowaniu rozmiaru kafelków. Gdy gracz śledzi aktywną wskazówkę, priorytet ma jej cel. Anulowanie gestu zachowuje położenie i wcześniejszy wybór.
- Panel rezonatora pokazuje nazwane kolory wymagany i otrzymany oraz brakujące i nadmiarowe składowe RGB lub potwierdzenie zgodności. Na telefonie otwiera się nad dolnym paskiem i rezerwuje miejsce w kadrze planszy. Przejście do następnego rezonatora odsłania jego pole na powiększonej mapie.
- W widoku z góry symbole mieszczą się w polach swoich przyrządów. Znaczniki i klatka gry korzystają z tej samej projekcji podczas powiększania, przesuwania mapy i otwierania opisu przyrządu.
- W mobilnym widoku 3D krótkie stuknięcie tuż przy modelu zaznacza go, gdy można jednoznacznie wskazać najbliższy przyrząd. Mapa z góry i ustawianie elementów opierają się na dokładnych polach siatki.
- Kiedy karty nie mieszczą się w zasobniku, pojawiają się strzałki przewijania. Na telefonie przyciski 44 × 44 są po obu stronach kart, w tym samym rzędzie. Poziomy gest na ekranie dotykowym przewija też od miniatury przyrządu, a rozpoczęcie gestu w górę podnosi przyrząd.
- W widoku z góry mały symbol przy modelu oznacza typ przyrządu. Symbole są dopasowane do kadru i można je wyłączyć w ustawieniach.
- Granice 15 × 15 pól w widoku z góry zachowują czytelność w małych oknach dzięki siatce o szerokości dopasowanej do rozdzielczości renderera.
- Zweryfikowany trzeci etap podpowiedzi można przypiąć do planszy. Znacznik i instrukcja przechodzą do następnego ruchu w miarę gry i cofania.
- Karty kampanii na mapie pokazują zapisany postęp. Wybranie planszy ładuje kampanię, a ponowne wskazanie bieżącej zagadki zachowuje historię ruchów.
- Menu tytułowe pokazuje nazwę docelowej planszy. Po rozwiązaniu proponuje kolejną dostępną zagadkę lub mapę kampanii.
- Klawiaturą można przeglądać zakładki kampanii oraz dostępne plansze przy użyciu strzałek. Enter otwiera wybraną planszę.
- Ekran ukończenia pokazuje wynik bieżącej planszy i dokąd prowadzi główna akcja.
- Ekran ukończenia można zamknąć także dotykiem. Rozwiązana plansza pozwala ponownie przywołać wynik z dolnej belki.
- Po porównaniu z czterema wizualizacjami dopracowano kadry, wykończenie optyki oraz rozmieszczenie scenerii. Ogród używa ręcznie wymodelowanych detali heliostatu, cokołu i krzewów. Pliki źródłowe i budżety są w [inwentarzu](ASSETS.md). Pozostałe światy nadal używają wcześniejszych modeli otoczenia. Test przeglądarkowy sprawdza widoczność wszystkich pól w czterech kadrach.

## Punkty odniesienia

W Sanktuarium soczewek oba planetaria mają schodkowe dziedzińce. W widoku
z góry kamienne ścieżki pokazują układ całego założenia. Domyślne ujęcie 3D
na laptopie obejmuje także płócienne zadaszenia. [Zrzut z gry](../assets/previews/overhaul/worlds/sanctuary.jpg).

- [Format poziomu](LEVEL_FORMAT.md), [kompatybilność](CLASSIC_COMPATIBILITY.md), [inwentaryzacja geometrii](../tools/primitive-inventory.md).
- [Zasady stylu](DESIGN_BIBLE.md), [decyzje](DECISIONS.md), [wyniki testów i audyt](QA_LOG.md).
- Lokalny graf Graphify obejmuje przypisanie w `src/campaign-worlds.js`, pamięć modeli w `src/campaign-art.js`, aktualizację zasobnika w `src/main.js` i przepływ wskazówek przez `src/hint-assistant.js`.
