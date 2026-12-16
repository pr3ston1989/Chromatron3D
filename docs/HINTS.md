# Podpowiedzi podczas gry

[Asystent](../src/hint-assistant.js) korzysta z bieżącej symulacji
i sprawdza rozwiązanie w [silniku zagadek](../src/puzzle-solver.js).
Odblokowane etapy można odczytywać ponownie. Koszt kolejnych etapów
wynosi 0, 2 i 3 kredyty.

1. **Pomysł.** Na starcie demonstracji gracz dostaje wskazówkę autora.
   W klasycznej kampanii przy pustej planszy ruchomych przyrządów
   pojawia się strategia danego poziomu. Po zmianie układu asystent
   śledzi wspólny fragment bieżącej i docelowej trasy światła.
2. **Próba.** Na starcie dostępna jest druga wskazówka demonstracji
   lub polska wskazówka techniczna kampanii klasycznej. Przy dalszych
   ruchach asystent może zasymulować następny krok na kopii ustawienia.
   Wskazuje zgodne z rozwiązaniem kierunki i kolory, a gdy może to
   przewidzieć, opisuje aktywację kryształu lub przerwanie połączenia.
3. **Ruch.** Współrzędne i kąt wymagają potwierdzonego rozwiązania.
   Asystent rozpoznaje zamienne przyrządy i rozróżnia kolory filtrów.
   Przedwczesny podział wiązki można często poprawić przesunięciem
   rozdzielacza wzdłuż tej samej linii.

W rozwiązaniach z dwoma lustrami asystent sprawdza dodatkowo jeden
wariant przesunięty zgodnie z pierwszym odbiciem gracza. Zachowuje go
tylko wtedy, gdy po drugim odbiciu pełna symulacja potwierdza wygraną.
To ograniczone sprawdzenie nie wyszukuje wszystkich alternatywnych tras.

[Testy demonstracji](../tests/puzzle-solver.test.js) obejmują m.in.
objazd z przesuniętym lustrem, przeszkodę na nowej trasie i rozdzielacz.
[Test kampanii](../tests/classic-retail.test.js) korzysta z lokalnych
plików właściciela, jeśli są dostępne. W każdej zagadce wykonuje kolejne
dokładne wskazówki aż do wygranej. Taki test potwierdza wykonalność
przewodnika w tej grze. Przydatność każdej porady dla gracza wymaga
osobnej oceny.
