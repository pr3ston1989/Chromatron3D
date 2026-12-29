// Polish display copy for the four local campaigns. Keys are source record
// IDs, not the current selection in the atlas. No puzzle layouts are here.
// English remains exactly as supplied by the local file.
const names={
 2:{
  13:'Linia wzroku',32:'Zestaw w pudełku',21:'Zimowa kraina',15:'Manewry wymijające',9:'Kwantowa rozgrzewka',
  1:'Który wybrać?',41:'Mamy sprawcę…',40:'…na środku skrzyżowania',5:'Dwa zastosowania',10:'Na wszystkie strony',
  12:'Pajęczyna',8:'Plecy w plecy',4:'Pełne widmo',18:'Odbicia',17:'Zakaz skrętu w prawo',
  30:'Pod presją',16:'Po jednym z każdego',35:'Strażnik przejścia',36:'Koło barw',34:'Zastępca',
  33:'Ograniczony dostęp',47:'Splątana sieć',14:'Po namyśle',3:'Na wskroś',23:'Jeszcze raz',
  38:'Wśród kwiatów',39:'Na linii ognia',46:'Dobry występ',44:'Po drugiej stronie zieleńsza',28:'Nagły zwrot',
  19:'Na zakręcie',45:'Na wprost',20:'Kolumna rozpaczy',50:'Dobieranie par',11:'Pijany pająk',
  22:'Ograniczony dostęp II',42:'Dwa z trzech',25:'Błękit kontra zieleń II',29:'Naprzód i w górę',43:'Jeszcze sekunda',
  31:'Po co miałbym kłamać?',26:'Kwantowa niepewność',49:'Zygzak',27:'Magia pryzmatu',7:'Gorączka Dopplera',
  48:'Po jednym z każdego II',51:'Niemożliwe marzenie',2:'Tam i z powrotem',37:'Bez sprzężenia',6:'Labirynt teleportów'
 },
 3:{
  11:'Bez pośpiechu',19:'Odskok',59:'Tropiciel',76:'Rozszczepienie',75:'Nieprzenikniona bariera',
  22:'Symetryczny sześciokąt',58:'Podwójna moc',73:'W ścisku',31:'Rekonstrukcja',49:'W tę i z powrotem',
  67:'Błękit kontra zieleń III · Splot',34:'Przeprawa',68:'Rozłam w pryzmacie',74:'Twój wybór',27:'Naprzemiennie',
  50:'Zawiłe ścieżki',55:'Bez odbioru',60:'Wzory interferencji',66:'Rozdzielnia',30:'Kratownica',
  71:'Zwiad',44:'Elastyczność',54:'Podwójny przegub',62:'Ruch wsteczny',63:'Przeciwne siły',
  56:'Po okręgu',45:'Błąd parzystości',35:'W jednym rzędzie',33:'W tym narożniku…',72:'Podróż powrotna',
  61:'Jak po sznurku',40:'Osnowa i wątek',48:'Po obwodzie',64:'Dwa skręty w prawo',29:'Dasz radę',
  37:'Złamana symetria',42:'Wzory interferencji II',43:'Kosmiczny intruz',51:'Oczywistość',65:'Dobre ogrodzenie',
  52:'Wpasuj element',47:'Przeciążenie',23:'Precyzyjne ustawienie',36:'Podwójna stawka',41:'Na drugą stronę',
  25:'Zakłócony sygnał',24:'Wąski przesmyk',38:'Wyścig',46:'Prostokąty',57:'W dziesiątkę'
 },
 4:{
  49:'Na krzyż',19:'Zieleń kontra błękit IV · Pojedynek',12:'Kwantowa rozgrzewka',1:'Prosto do środka',10:'Właściwe pary',
  2:'Łącz i łącz ponownie',15:'W górę i przed siebie',34:'Wielka ósemka',4:'Rozbłysk',9:'Spiralny rozbłysk',
  39:'Próba labiryntu',7:'Na posterunku',28:'Barwy pochodne',23:'Tor przeszkód',29:'Próba barw I',
  6:'Zamieszanie',44:'Ruchome podziały',22:'Koła w kołach',16:'Punkt podparcia',21:'Nieznany cel',
  30:'W kratkę',13:'Barwy morza',17:'Z powrotem do ciebie',18:'Zagadka zamkniętego pokoju',24:'Błękit kontra zieleń V · Symetria',
  51:'Kurs wymiany',40:'Wielka siódemka',33:'W parach',8:'Łut szczęścia',37:'Co dziś na obiad?',
  32:'Przegródki',42:'Najkrótsza droga',20:'Luźna nakrętka',45:'Koła zębate',36:'Koronacja',
  53:'Kwiecista wieża',43:'Najdłuższa droga',47:'Reakcja łańcuchowa',54:'Czarny diament',26:'Nieproszony gość',
  27:'Gwiezdny zamek',14:'Na arenie',48:'Wolny jak ptak',25:'Pojedynek pryzmatów',50:'Żelazna konsekwencja',
  41:'Wielka szóstka',52:'Próba barw II',38:'Bez wyjścia',31:'Cztery pokoje',3:'Przez ucho igielne'
 }
};

const notes={
 1:{
  1:'Przeciągnij lustro z zasobnika na drogę wiązki. Obróć je prawym przyciskiem myszy, by skierować światło na kryształ.',
  2:'Każdy rezonator potrzebuje światła o dokładnie takiej barwie jak jego kryształ. Nadmiar też przeszkadza.',
  14:'Czerwień z niebieskim daje magentę, z zielonym tworzy żółty. Zieleń z niebieskim daje cyjan.',
  26:'Ustaw rozdzielacz ukośnie, żeby odbić część wiązki. Gdy światło pada na wprost, przechodzi przez szkło.',
  27:'Rozdzielacz może też łączyć barwy. Skieruj odbitą wiązkę na ten sam tor co światło przechodzące przez szkło.',
  29:'Zakrzywiacz kieruje prostą wiązkę na skos. Wiązkę ukośną może skierować wzdłuż wiersza lub kolumny.',
  55:'Kanał przepuszcza światło w obie strony wzdłuż swojej osi. Światło padające z boku zatrzymuje się.',
  37:'W wyborze poziomów możesz wracać do odblokowanych zagadek. Gra pamięta ustawienie przyrządów na każdej planszy.',
  42:'Biały rezonator potrzebuje wszystkich trzech składowych RGB. Biała wiązka zawiera je już na starcie.',
  5:'Filtr przepuszcza jedną składową białego światła. Doprowadź właściwy kolor do każdego rezonatora.',
  28:'Skieruj wiązkę ukośnie na długi bok pryzmatu. Składowe RGB wyjdą w różnych kierunkach.',
  13:'Odwróć drogę światła przez pryzmat, aby zebrać kilka barw w jednej wiązce.',
  34:'Doppler zmienia barwy w cyklu czerwony → zielony → niebieski → czerwony. W drugą stronę cykl biegnie odwrotnie.',
  36:'Splątywacz wysyła parę promieni w przeciwnych kierunkach. Doppler przesuwa ich barwy w przeciwne strony.',
  22:'Gdy rozdzielacz rozdzieli wiązkę, splątanie znika. Kolejny splątywacz również rozrywa dotychczasową parę.',
  44:'Promień przeskakuje do kolejnego teleportera na swojej drodze. Bez wyjścia w tym kierunku gaśnie.',
  43:'Czarny kryształ wymaga ciemności. Poprowadź wszystkie wiązki tak, by go ominęły.'
 },
 2:{
  13:'Zagadka na rozgrzewkę. Jeśli zabraknie Ci jednego przyrządu, sprawdź, który z ustawionych można wykorzystać dwukrotnie.',
  15:'Zacznij od końca. Sprawdź, z których stron światło może dotrzeć do kryształu.',
  41:'Filtr wielobarwny wybiera składową na podstawie kierunku, z którego nadchodzi światło.',
  10:'Wirnik skręca każdą wiązkę o 90° w lewo. Promień biegnący w górę wyjdzie z lewej strony.',
  8:'Na rozdzielaczu śledź oba tory. Jeden prowadzi na wprost, drugi odbija się od przedniej powierzchni.',
  18:'Spróbuj zawrócić promień dokładnie po jego wcześniejszym torze.',
  35:'Dopełniacz zamienia czerwień z cyjanem, niebieski z żółtym i zieleń z magentą. Biała wiązka gaśnie.',
  36:'Jak z czerwonej i zielonej składowej uzyskać niebieską? Sprawdź, czego brakuje do bieli.',
  29:'Dopełniacz przerywa splątanie. Sprawdź, po której stronie pary warto go umieścić.',
  37:'Gdy pętla wymusza sprzeczne barwy, dopełniacz blokuje światło we wszystkich kierunkach.',
  6:'Poszukaj trasy, na której każdy zakrzywiacz zmienia kierunek wiązki najwyżej raz.'
 },
 3:{
  55:'Lustro podwójne odbija światło po obu stronach. Możesz wykorzystać jego tył dla drugiej wiązki.',
  44:'Zakrzywiacz czterostronny może jednocześnie zmieniać kierunek nawet czterech wiązek.',
  35:'Spróbuj poprowadzić światło tak, by przechodziło przez każdy zakrzywiacz tylko raz.'
 },
 4:{
  19:'Zakrzywiacz czterostronny pracuje po obu stronach. Sprawdź wszystkie cztery kierunki odbicia.',
  1:'Bramka logiczna przepuszcza składowe obecne na obu wejściach. Porównaj ich barwy.',
  4:'Rozbłysk zamienia jeden promień w cztery. Zacznij od sprawdzenia kierunków wyjściowych.',
  7:'Dopełniacz oddaje składowe, których brakuje do bieli. Czerwony zmienia w cyjan, a magentę w zielony.',
  6:'Rozbłysk przerywa splątanie promieni, podobnie jak rozdzielacz i splątywacz.',
  16:'Ruchomy teleporter można ustawić na dowolnym wolnym polu. Wybierz miejsce na przedłużeniu wiązki.',
  17:'Wirnik zawsze skręca światło o 90° w lewo. Przy powrocie promień wybierze inną drogę.',
  51:'Przez zajęte pole światło przechodzi swobodnie. Nie można tam ustawić przyrządu.',
  32:'W filtrze wielobarwnym kierunek padania decyduje, czy przejdzie czerwień, zieleń czy błękit.',
  36:'Lustro podwójne może odbić wiązkę pod kątem prostym lub zawrócić ją. Działa z obu stron.',
  27:'Bramka barwy podstawowej reaguje na pojedynczą składową RGB. Sprawdź oba wejścia.'
 }
};

// Old caches contain the same English string in both slots. Localize at
// the library boundary, keeping existing translations and the saved data.
export function localizeClassic(pack){
 if(pack.length!==50)return pack;
 const game=pack[0].sourceGame;
 const ids=new Set(pack.map(level=>level.sourceIndex));
 if(!notes[game]||ids.size!==50||!pack.every(l=>l.sourceGame===game)||
    !Object.keys(names[game]??notes[game]).every(key=>ids.has(Number(key))))return pack;
 return pack.map(level=>{
  const {title,description,sourceIndex:id}=level;
  const name=names[game]?.[id],note=notes[game][id];
  const base=typeof title?.en==='string'?title.en.split(' · ')[0]:'';
  const showName=name&&title?.pl===title?.en&&base?.startsWith('CHROMATRON '+game+' — ');
  const previousTurn=(game===2&&id===10&&description?.pl==='Wirnik skręca każdą wiązkę o 90° w prawo. Po odwróceniu kierunku światło skręci w inną stronę.')||
   (game===4&&id===17&&description?.pl==='Wirnik zawsze skręca światło o 90° w prawo. Przy powrocie promień wybierze inną drogę.');
  const showNote=note&&description?.en&&(description.pl===description.en||previousTurn);
  if(!showName&&!showNote)return level;
  return {...level,...(showName&&{title:{...title,pl:base+' · '+name}}),
   ...(showNote&&{description:{...description,pl:note}})};
 });
}
