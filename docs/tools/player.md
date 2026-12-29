# Player filmów (`tools/player.html`)

Narzędzie do oglądania filmów ze studia filmowego (`docs/labs/film-studio.md`; z poligonu Tornado.io, 2026-12-19 —
pozycja 9 kopiowania, `docs/history/poligon.md`). Strona z własnym polskim, angielski z `data-en` i `js/labs/film-camera/lang.js`.

- **Nagrania MP4**: każde nagranie ze studia trafia samo do galerii (IndexedDB „gamelab-films” w tej przeglądarce,
  `js/render/film/library.js`) z okładką (klatka z 40 % filmu), czasem, wymiarami i rozmiarem; Pobierz, Usuń
  (drugie kliknięcie potwierdza). Opisy i pliki są w osobnych magazynach — lista nie czyta filmów. Pliki z dysku: Otwórz plik… albo upuszczenie na stronę (MP4 nie zapisuje się).
- **Projekty na żywo**: przykłady, projekt ze studia (zapis przeglądarki) i wczytane pliki JSON (lista do 20) grane
  w 3D silnikiem filmu (`js/labs/film-studio/engine.js` — ten sam obraz co w studiu). Dźwięk liczony przed startem
  (kamera każdej klatki bez rysowania, SoundtrackKit offline), obraz idzie za zegarem dźwięku. Jakość: podklatki
  i rozdzielczość (zębatka na pasku playera). Pasy poza kadrem filmu.
- **Sterowanie jak w YouTube** (na obrazie, chowa się po 2,5 s bez ruchu myszy w czasie odtwarzania): pasek postępu
  (grubszy po najechaniu, kropka, dymek z czasem, przeciąganie), Graj / Pauza, głośność (ikona — wycisz, suwak rozwija się
  po najechaniu), czas, zębatka (tempo 0,25–2×, jakość projektów na żywo: podklatki, rozdzielczość), pełny ekran (cały
  widok — także płótno na żywo); kliknięcie w obraz — graj / pauza z błyskiem ikony, dwuklik — pełny ekran, duży
  przycisk na środku w pauzie i na końcu (od nowa). Klawisze: spacja, k — graj / pauza; ← → — 5 s; j, l — 10 s;
  , . — klatka (w pauzie); 0–9 — miejsce w filmie; ↑ ↓ — głośność; m — wycisz; f — pełny ekran; &lt; &gt; — tempo;
  Home, End. Głośność, podklatki i rozdzielczość zapamiętane (`gameLab.player.v1`, tylko poprawne wartości — `loadState`).
- **Dla AI**: `PlayerApi.list()`, `play(nazwa przykładu | projekt)`, `film(id)`, `seek(t)`, `pause()`, `resume()`,
  `frame()`, `state()`.
