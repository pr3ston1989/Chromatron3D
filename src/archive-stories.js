// Original coaching text only. Keys identify a matching board AND verified
// route. A beat numbers a first visit along that route, never a player turn.
// Missing matches leave the live, solver-checked guide in charge.
const text=(pl,en)=>({pl,en});
export const archiveStories=[
 {
  key:'9u8err:1ghk4p2',world:'grotto',title:text('Powrót błękitu','Blue on the return'),
  look:text('Co łączy cyjan i magentę? Oba potrzebują błękitu, a niebieski filtr jest tylko jeden.',
   'What do cyan and magenta share? Both need blue, but you only have one blue filter.'),
  try:text('Podziel biel przed filtrowaniem. Pierwszą odnogę poślij do białego kryształu, a resztę prowadź dalej po przekątnej.',
   'Split the white beam before filtering. Send the first branch to the white crystal and keep the rest on the diagonal.'),
  beats:{
   3:text('Zielona odnoga powinna minąć zielony kryształ i zawrócić ku cyjanowi. Zostaw za kryształem miejsce na lustro.',
    'The green branch must pass through green and turn back towards cyan. Leave room for a mirror beyond the crystal.'),
   5:text('Przepuść błękit w stronę lewego górnego rogu. Filtr zadziała też w drodze powrotnej.',
    'Send blue towards the upper left. The filter will also work on the return journey.'),
   8:text('Odbij błękit prosto z powrotem. Przy drugim przejściu rozdzielacze wyślą go w nowe strony.',
    'Reflect blue straight back. On the second pass the splitters will send it in new directions.'),
   11:text('Magenta ma już czerwień. Przechwyć błękit przy dolnej krawędzi i odbij go ukośnie w górę.',
    'Magenta already has red. Catch blue at the bottom edge and reflect it diagonally upwards.')
  }
 },
 {
  key:'3s0gtn:ho1fr0',world:'forge',title:text('Trzy akty','Three acts'),
  look:text('Przeczytaj górny rząd kolorów od lewej. Dwie zmiany barwy wystarczą, jeśli po drodze nie zgubisz żadnego czerwonego celu.',
   'Read the upper row of colours from left to right. Two colour changes suffice if you visit every red target on the way.'),
  try:text('Po pierwszym czerwonym celu skręć w górę przez dwa kolejne. Objedź lewy skraj, zanim użyjesz pierwszego Dopplera.',
   'After the first red target, turn up through two more. Follow the left edge before using the first Doppler.'),
  beats:{
   5:text('Wstaw Dopplera w przerwę między ostatnim czerwonym a pierwszym zielonym w tym samym rzędzie.',
    'Fit a Doppler in the gap between the last red and the first green in this row.'),
   6:text('Jeden zielony kryształ jest niżej od pozostałych. Odbij do niego część zieleni, zanim zmienisz ją w błękit.',
    'One green crystal sits lower than the others. Split off a branch to it before changing green to blue.'),
   10:text('Na prawym brzegu błękit ma narysować zygzak. Po drugim odbiciu wróć na skraj i zejdź wzdłuż niego.',
    'Weave a blue zigzag on the right. After the second reflection return to the edge and descend along it.'),
   15:text('Niebieski promień z dołu powinien biec dalej w górę i jednocześnie wysłać odnogę w prawo.',
    'The blue beam from below needs to continue upwards and send a branch to the right at the same time.')
  }
 },
 {
  key:'1wrlljy:1ltvl6w',world:'frost',title:text('Wspólny zakręt','Shared bend'),
  look:text('Czerwony laser już trafia we właściwy cel. Biel w środku może przyjąć także czerwień. Zostaw ten tor otwarty.',
   'Red already reaches its target. The central white crystal can also receive red. Leave that route open.'),
  try:text('Wyprowadź błękit z pionowej osi w prawo i w dół. Zawróć go poziomo do dolnego kryształu krzyża.',
   'Take blue off the vertical axis down and right. Bend it horizontally back towards the lower crystal of the cross.'),
  beats:{
   2:text('Ten zakrzywiacz posłuży dwóm wiązkom. Z tej samej strony planszy niebieska ma wyjść w lewo, a zielona w górę.',
    'This bender serves two beams. From this side of the board blue must leave to the left and green upwards.'),
   3:text('Biel powinna ominąć czerwony cel. Poprowadź ją dołem i wróć do środka z prawego dolnego skosu.',
    'White needs to bypass the red target. Route it underneath, then approach the centre from the lower right.'),
   6:text('Skieruj zieleń na użyty już po prawej zakrzywiacz. Pozostałe dwa wystarczą na powrót z góry.',
    'Aim green at the bender already used on the right. Two more are enough to bring it back from above.'),
   8:text('Ostatni odcinek zieleni powinien biec poziomo nad białym środkiem. Jeden zakrzywiacz może zostać w zasobniku.',
    'The final green segment runs horizontally above the white centre. One bender can stay in the tray.')
  }
 },
 {
  key:'1gdzkbg:12od3hd',world:'observatory',title:text('Biały klin','White chevron'),
  look:text('Dwa białe kryształy leżą na końcach jednego rzędu. Jak przejść przez oba bez oświetlania trzech środkowych?',
   'Two white crystals sit at the ends of one row. How can white reach both and miss the three between them?'),
  try:text('Najpierw odsuń błękit od środka. Poślij go w lewo nad celami, potem ukośnie w dół do niebieskiego kryształu.',
   'First take blue away from the centre. Send it left above the targets, then diagonally down to the blue crystal.'),
  beats:{
   3:text('Biel musi wejść w lewy biały cel po skosie z góry. Zacznij od krótkiego odcinka w górę.',
    'White must approach the left white target diagonally from above. Start with a short upward segment.'),
   5:text('Za lewym białym celem odszukaj punkt na osi symetrii pod rzędem. Lustro zamknie kształt litery V.',
    'Past the left white target, find the point of symmetry below the row. A mirror completes the V.'),
   8:text('Wyślij czerwień w lewo pod celami. U góry po lewej może skorzystać z zakrzywiacza użytego przez błękit.',
    'Send red left below the targets. It can reuse the blue bender at the upper left.')
  }
 },
 {
  key:'1oglpzq:18y1m4i',world:'heliostat',title:text('Cztery brzegi','Four edges'),
  look:text('Każdy z czterech kryształów leży przy krawędzi. Trzy rozdzielacze dadzą cztery końce, jeśli zachowasz prostą gałąź.',
   'All four crystals sit on the boundary. Three splitters give four ends if you keep a straight branch alive.'),
  try:text('Przedłuż skos od prawego celu na górnym brzegu w dół i w lewo. Rozdziel światło tam, gdzie przetnie promień lasera.',
   'Trace the rightmost top target down and left. Split the light where that diagonal meets the laser.'),
  beats:{
   2:text('Ten sam skos źródłowy obsłuży jeszcze prawą krawędź. Nie zmieniaj kierunku całej wiązki.',
    'The same source diagonal can serve the right edge too. Keep some light on the original line.'),
   3:text('Z dwóch zakrzywiaczy zbuduj poziomy most przy dole. Ostatni skos ma wrócić ku górze po lewej.',
    'Use the two benders to make a horizontal bridge near the bottom. The last diagonal should return towards the upper left.'),
   5:text('Gdy świeci już lewy górny cel, prześledź od niego skos wstecz. Ostatnią odnogę odbij do lewego brzegu.',
    'Once the upper left target lights, follow its diagonal backwards. Reflect the last branch towards the left edge.')
  }
 },
 {
  key:'188zwrg:jd63zf',world:'abyss',title:text('Dwa nurty','Twin currents'),
  look:text('Każdy kolor ma dwa cele i trzy zakręty. Poszukaj par portali, które przeniosą promień pionowo przez ścianę.',
   'Each colour has two targets and three bends. Look for portal pairs that carry a beam vertically through the wall.'),
  try:text('Zielony tor skręć w prawo i w górę przez bliższy górny cel. Dopiero za nim zejdź pionowo do portalu.',
   'Turn green up and right through the nearer upper target. Only then descend vertically into a portal.'),
  beats:{
   3:text('Portal zachował kierunek w dół. Wykorzystaj miejsce poniżej wyjścia, by wrócić po skosie do drugiego zielonego celu.',
    'The portal preserved the downward direction. Use the space below its exit to turn diagonally towards the second green target.'),
   4:text('Dla czerwieni odwróć schemat. Zawróć po skosie do dolnego celu i dopiero przy dolnej krawędzi skręć w górę.',
    'Reverse the pattern for red. Double back diagonally to the lower target, then turn upwards at the bottom edge.'),
   6:text('Przedłuż czerwony tor za wyjściem aż do górnego brzegu. Stamtąd widać ostatni cel po skosie.',
    'Extend red past the exit to the top edge. From there the last target is on a diagonal.')
  }
 },
 {
  key:'1ivsebg:1gpnbte',world:'shipyard',long:true,title:text('Tkacz światła','Light loom'),
  look:text('Siatkę portali czytaj jak tkaninę. Pierwszą nitką jest błękit z górnej krawędzi. Na razie zostaw oba dolne lasery w spokoju.',
   'Read the portal grid like a loom. Start with the blue thread at the top. Leave the two lower lasers alone for now.'),
  try:text('Skieruj błękit w prawo i w dół przez pierwszy portal. Po wyjściu po prawej zbuduj krótki nawrót, który wprowadzi go poziomo w środkowy rząd.',
   'Bend blue down and right through the first portal. After it emerges on the right, build a short return that feeds the middle row horizontally.'),
  beats:{
   2:text('Dwa lustra przy prawym brzegu pozwolą wrócić rząd wyżej, bez przecinania następnej przekątnej.',
    'Two mirrors on the right edge let you return one row higher without crossing the next diagonal.'),
   5:text('Po wyjściu z lewej opuść tor o jeden rząd celów. Drugi poziomy przebieg powinien iść w prawo.',
    'On the left, drop to the next row of targets. The second horizontal pass should go right.'),
   8:text('Prawa kolumna portali działa jak winda. Wejdź w nią od dołu i szukaj wyjścia nad siatką.',
    'Use the right column of portals as a lift. Enter from below and look for the exit above the grid.'),
   12:text('Przy dolnym brzegu potrzebny jest ciasny nawrót. Dwa sąsiednie lustra zmieszczą go na szerokości jednego pola.',
    'The bottom edge needs a tight U-turn. Two adjacent mirrors fit it into a single tile of width.'),
   17:text('Odszukaj koniec niebieskiego rzędu u góry po prawej. Sprowadź go po skosie w dół i w lewo.',
    'Find the end of the upper blue row on the right. Take it diagonally down and left.'),
   21:text('Po wyjściu u góry przejdź na środkową kolumnę. Następny odcinek przejdzie przez siatkę pionowo.',
    'From the top exit, transfer to the middle column for a vertical pass through the grid.'),
   25:text('Ostatni błękitny odcinek wraca z góry po skosie w lewo. Sprawdź licznik B i zachowaj gotowy tor.',
    'The final blue pass comes down from above towards the left. Check the B count and save the finished route.'),
   28:text('Teraz czerwień. Przepuść ją przez portal nad dolnym brzegiem i zagnij tuż za wyjściem, zanim zawróci po przekątnej.',
    'Now take red through the portal near the bottom and turn just beyond the exit before returning on a diagonal.'),
   32:text('Po lewej para luster przesunie czerwień o jeden wiersz. Z tego miejsca możesz wejść w ukośny ciąg portali.',
    'A pair of mirrors on the left shifts red by one row, ready to enter a diagonal run of portals.'),
   37:text('Czerwony tor wyszedł górą. Zmień kolumnę nad siatką, by wrócić pionowo w dół.',
    'Red has emerged at the top. Change columns above the grid and send it straight down again.'),
   41:text('Przy dolnej krawędzi wyjdź z poziomej linii portali i skieruj czerwień w górę lewą częścią siatki.',
    'At the bottom leave the horizontal portal line and send red up through the left half of the grid.'),
   45:text('Z lewego górnego rogu przygotuj skos do przeciwległego narożnika. Za nim czeka ostatni czerwony rząd.',
    'Set up the diagonal from the upper left to the opposite corner. The last red row lies beyond it.'),
   50:text('Zachowaj układ, jeśli błękit i czerwień są gotowe. Zieleń podnieś z dolnego brzegu pionowym ciągiem po prawej.',
    'Save the layout if blue and red are complete. Lift green from the bottom through the vertical run on the right.'),
   54:text('Po skosie do lewego brzegu wróć przez środek poziomo. Przesunięcie o jeden wiersz uzyskasz parą luster.',
    'After the diagonal to the left edge, return horizontally through the centre. Two mirrors give you the one-row shift.'),
   59:text('Następny zielony skos zaczyna się w lewym górnym rogu i przecina sam środek siatki.',
    'The next green diagonal begins in the upper left corner and crosses the centre of the grid.'),
   65:text('Z lewego brzegu skieruj zieleń na skos w górę, potem poziomo przez dolną połowę siatki.',
    'From the left edge send green diagonally upwards, then horizontally through the lower half of the grid.'),
   69:text('Nad siatką ustaw parę luster obok siebie. To pozwoli wejść pionowo w środkową kolumnę.',
    'Place two mirrors side by side above the grid to enter the central column vertically.'),
   74:text('Po lewej stronie trzeba jeszcze przejść przez górny rząd. Poprowadź zieleń w prawo.',
    'One upper row remains accessible from the left. Send green to the right.'),
   78:text('W lewym dolnym rogu przygotuj wyjście w górę, zanim dołączysz je do ostatniej przekątnej.',
    'Prepare the upward exit at the lower left before attaching it to the last diagonal.')
  }
 },
 {
  key:'1j695cc:1gmj0x8',world:'sanctuary',long:true,title:text('Trzy jedenastki','Three elevens'),
  look:text('Każda barwa ma jedenaście celów. Zieleń może zebrać dwie pary na dwóch poziomych trasach, zanim zacznie się praca po skosie.',
   'Each colour has eleven targets. Green can collect two pairs on two horizontal passes before starting the diagonals.'),
  try:text('Zacznij lustrem na lewym brzegu naprzeciw górnej pary zielonych celów. Za siatką zrób nawrót w dół do dolnej pary.',
   'Start with a mirror on the left edge level with the upper green pair. Beyond the grid turn down and return through the lower pair.'),
  beats:{
   4:text('Po powrocie do lewej krawędzi zejdź do rogu. Stamtąd możesz przeciąć siatkę po skosie aż do góry po prawej.',
    'On returning to the left edge go down to the corner. A diagonal can now cross the grid to the upper right.'),
   8:text('Z prawej strony wejdź po skosie w dół i w lewo. Pod siatką zrób krótki zakręt do pionu.',
    'From the right enter diagonally down and left. Below the grid make a short turn to the vertical.'),
   11:text('Nad siatką przesuń zielony tor do sąsiedniej kolumny. Użyj dwóch zakrzywiaczy, żeby wrócić w dół.',
    'Above the grid shift green into the next column. Two benders bring it back down.'),
   15:text('Zamknij zielony odcinek skosem z prawej do góry po lewej. Gdy licznik G jest pełny, zapisz punkt powrotu.',
    'Finish green on a diagonal from the right towards the upper left. Save a checkpoint once G is full.'),
   17:text('Błękit zaczyna po prawej. Przejdź poziomo w lewo przez dwa niebieskie kryształy poniżej środka.',
    'Blue starts on the right. Travel left through the two blue crystals below the centre.'),
   20:text('Po pionowym przelocie wyjdź nad siatkę. Trzy lustra przeniosą błękit na górny poziomy tor.',
    'After the vertical pass, emerge above the grid. Three mirrors transfer blue onto the upper horizontal path.'),
   23:text('Po prawej skieruj błękit w górę. Przesuń go o kolumnę w lewo i wprowadź do portalu od góry.',
    'Take blue up on the right. Shift one column left and enter a portal from above.'),
   28:text('Zostaw błękit na obecnym torze. Nad środkowym portalem przygotuj lustro, które skieruje pionową wiązkę w prawo.',
    'Keep blue on its current path. Above the central portal, prepare a mirror to turn the vertical beam right.'),
   29:text('Tuż za lustrem przygotuj zwrot po skosie w dół i w lewo. Jeszcze nie podłączaj błękitu.',
    'Just after the mirror, set up a diagonal down and left. Keep blue disconnected for now.'),
   30:text('Odszukaj drugi koniec przekątnej na dole po lewej. Tam trzeba wrócić z błękitem w prawo.',
    'Find the other end of the diagonal at the lower left. This is where blue needs to turn right.'),
   31:text('Po lewej przygotuj dwa lustra jedno nad drugim. Dolne ma odbić błękit ku górze.',
    'Prepare two mirrors one above the other on the left. The lower one should reflect blue upwards.'),
   32:text('Górne lustro skieruje błękit w prawo. Dopiero wtedy bezpiecznie będzie podłączyć cały odcinek.',
    'The upper mirror sends blue to the right. Only then is it safe to connect the whole section.'),
   33:text('Po ostatnim poziomym przejściu błękitu wykorzystaj prawy skraj do zwrotu ukośnie w górę i w lewo.',
    'After the last horizontal blue pass, use the right edge to turn diagonally up and left.'),
   35:text('Czerwony laser ma trafić najpierw do prawego dolnego rogu. Stamtąd widać przekątną przez dwa czerwone cele.',
    'Take red to the lower right corner first. From there a diagonal passes through two red targets.'),
   39:text('Pod siatką przeprowadź czerwień z pionu na skos prowadzący w górę i w prawo.',
    'Below the grid turn the vertical red beam onto an upward diagonal to the right.'),
   43:text('Po powrocie na lewą stronę zejdź nieco niżej i przejdź przez środkowy rząd w prawo.',
    'Back on the left, drop a little lower and cross the middle row to the right.'),
   47:text('Na dole po lewej czeka obejście. Przygotuj je, nawet jeśli kilka ruchów z rzędu nie zwiększy licznika.',
    'There is a detour at the lower left. Build it even if the count stays unchanged for several moves.'),
   52:text('U dołu zawróć ku górze przez kolumnę czerwonych celów. Ostatnie dwa zakręty wykonasz nad siatką.',
    'At the bottom turn up through the column of red targets. The last two bends happen above the grid.')
  }
 },
 {
  key:'1qtifhl:1l0yh4n',world:'frost',title:text('Dwa wachlarze','Twin fans'),
  look:text('Każdy laser ma swój rozdzielacz. Błękit podziel dopiero za parą celów w jednym rzędzie, czerwień jeszcze przed pierwszym celem.',
   'Give each laser its own splitter. Divide blue after the pair in one row, but split red before its first target.'),
  try:text('Przy górnym brzegu skieruj błękit w dół i w lewo. Przy lewej ścianie wróć poziomo przez oba niebieskie cele.',
   'At the top bend blue down and left. On the left wall turn horizontally through both blue targets.'),
  beats:{
   3:text('Jeden z dolnych niebieskich kryształów leży dokładnie pod wolnym polem tuż za parą. Tam rozdziel promień.',
    'One lower blue target sits directly below the gap just past the pair. Split the beam there.'),
   6:text('Jeden czerwony skos biegnie do lewego brzegu. Odbitą odnogę poślij w górę i w prawo.',
    'One red diagonal heads towards the left edge. Send its reflected branch up and right.'),
   8:text('Minąwszy środkowy czerwony kryształ, zawróć ku górze w lewo. Cel u góry jest na tym skosie.',
    'After the central red crystal, double back towards the upper left. The top target lies on that diagonal.')
  }
 },
 {
  key:'13vx0q9:159vytc',world:'shipyard',title:text('Korytarze luster','Mirror corridors'),
  look:text('Masz tylko dwa przejścia z poziomu na skos. Przydziel po jednym zakrzywiaczu każdemu laserowi. Lustra wystarczą do prowadzenia skosów.',
   'You have just two transitions from horizontal to diagonal. Give one bender to each laser. Mirrors can handle the diagonals.'),
  try:text('Pierwszy niebieski skos poprowadź ku górze w prawo. Od górnej krawędzi odbij się do niebieskiego celu przy prawym brzegu.',
   'Send the first blue diagonal up and right. Bounce off the top towards the blue target near the right edge.'),
  beats:{
   5:text('Z prawego dołu prowadź błękit zygzakiem wzdłuż dolnej krawędzi. Ostatnie odbicie ma iść w lewo i w górę.',
    'From the lower right zigzag blue along the bottom edge. The final reflection heads up and left.'),
   9:text('Zielony laser najpierw musi się cofnąć w stronę prawego brzegu. Potem odbij go przez górny zielony cel.',
    'Green must first double back towards the right edge. Then reflect it through the upper green target.'),
   14:text('Po dolnym zielonym celu skieruj promień do lewej ściany. Jeden skos prowadzi stamtąd do samej góry.',
    'After the lower green target, take the beam to the left wall. One diagonal leads from there to the very top.')
  }
 },
 {
  key:'wu45od:1x9d3c1',world:'abyss',title:text('Ciemna ramka','Dark frame'),
  look:text('Czarne kryształy mają pozostać ciemne. Szukaj sposobu na wejście do wnętrza ramki bez przecięcia żadnego z jej boków.',
   'Black crystals must stay dark. Find a way into the frame without crossing any of its sides.'),
  try:text('Zaraz za górnym zielonym kryształem odejdź ukośnie w lewo. Skręć w prawo na wysokości portali i wejdź do ramki skokiem.',
   'Just past the upper green crystal bend down and left. Turn right level with the portals and jump inside the frame.'),
  beats:{
   3:text('Po wyjściu ze środkowego portalu zostało tylko jedno pole przed czarną ramką. Odbij światło w górę.',
    'Only one tile separates the central exit from the black frame. Turn upwards there.'),
   4:text('Z czterech luster zbuduj mały prostokąt wokół portalu. Jego górny bok powinien przejść przez zielony kryształ.',
    'Make a small rectangle of four mirrors around the portal. Its top edge should pass through the green crystal.'),
   7:text('Po drugim skoku wyjdź poza prawy bok ramki. Stamtąd jeden zakrzywiacz dosięgnie dolnego celu.',
    'After the second jump, leave the frame on the right. One bender can now reach the bottom target.')
  }
 },
 {
  key:'1gp9nf4:1thaoax',world:'sanctuary',title:text('Pół obrotu','Half turn'),
  look:text('Obróć w myślach układ o pół obrotu. Każdy kolor ma jeden cel blisko środka i trzy wzdłuż przeciwległego brzegu.',
   'Imagine turning the board halfway round. Each colour has one inner target and three on the opposite edge.'),
  try:text('Przeprowadź czerwień poniżej środka. Najpierw odbij ją w prawo, a potem zawróć w górę i w lewo przez wewnętrzny cel.',
   'Take red below the centre. First reflect it to the right, then bend back up and left through the inner target.'),
  beats:{
   3:text('Za wewnętrznym celem odbij czerwień w stronę prawego górnego rogu. Portal przeniesie ją przez ścianę.',
    'After the inner target, reflect red towards the upper right corner. A portal carries it through the wall.'),
   4:text('Z rogu wystarczy jeden pionowy odcinek w dół przez wszystkie trzy czerwone kryształy.',
    'From the corner, one vertical descent passes through all three red crystals.'),
   5:text('Powtórz czerwony tor po obrocie o pół obrotu. Zieleń ma wyjść z portalu przy lewym dolnym rogu.',
    'Repeat the red route rotated by half a turn. Green should emerge near the lower left corner.')
  }
 }
];
