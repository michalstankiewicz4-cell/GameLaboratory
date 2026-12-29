# Inwentaryzacja komentarzy (`tools/comments.mjs`)

Czy komentarze i opisy w kodzie zgadzają się z kodem takim, jaki jest teraz. Robimy ją **co jakiś czas** — po
większych przebudowach albo kilku dniach zmian — razem z przeglądem sensu komentarzy; **nie przy każdym wypchnięciu**
(właściciel, 2026-11-30). Dlatego nie ma jej w `check.yml`. Pierwsza: 2026-11-30 (program 0.121.3).

## Część automatyczna

```
node tools/comments.mjs            # raport: plik:linia i to, czego nie ma
node tools/comments.mjs --origin   # do tego notki o pochodzeniu z innych gier
```

Skrypt czyta same komentarze (`//` i `/* */` w JS i CSS, `<!-- -->` w HTML, `#` i docstringi w Pythonie; kolejne
linie `//` to jeden komentarz) we wszystkich plikach poza `vendor/`, `data/`, `assets/` i pokazami (`pokazy/`, `kraina-wulkanu/` — osobne projekty) i porównuje je z nazwami
z kodu bez komentarzy:

| Rodzaj | Co zgłasza | Przykład z pierwszej inwentaryzacji |
|---|---|---|
| Ścieżki | plik albo folder, którego nie ma (od głównego folderu albo od folderu pliku) | `editor.css` o `labs/scene.html` |
| Pola obiektów | `Obiekt.pole`, gdy obiekt jest w kodzie, a pole nie | `LabKit.autoHideWindows` po usunięciu |
| Wywołania | `nazwa(…)`, której nie ma w kodzie | `orbitDef(…)` — funkcja nazywa się `orbitMu` |
| Nazwy w `` `…` `` | nazwa albo `a.b`, której nie ma w kodzie | — |
| Rzeczy usunięte | słowa z listy `REMOVED` w skrypcie | Środek \| Całość, `editor/js/play/` |
| Pochodzenie | ścieżki i nazwy przy słowach „z gry …”, „z Hive Hunger”, „from aTrain”… — kod przeniesiony z innej gry; osobno, bo zwykle prawdziwe | `z Hive Hunger (js/three/effects/Orbs.js)` |

Przy usuwaniu czegoś (funkcji, przełącznika, pliku) jego nazwa idzie do `REMOVED` — następna inwentaryzacja znajdzie
komentarze, które wciąż o nim mówią. Ścieżki tworzone dopiero przy uruchomieniu (`tools/out/…`) i przykłady są
w `ALLOW`.

Znane zgłoszenia, które są w porządku: `H_pompy(…)` (wzór w komentarzu, `js/behaviors/land/mech/workshop/fluid.js`)
i `getComponent(…)` (uwaga, że r128 jej nie ma, `js/models/ships-space/shipkit/effects.js`).

## Część ręczna: sens komentarzy

Skrypt nie rozumie zdań — komentarz z istniejącymi nazwami może opisywać coś, co działa już inaczej. Przy
inwentaryzacji czytamy:

1. **Nagłówki laboratoriów** (`js/labs/<lab>/<lab>.js`, komentarz na górze strony `labs/<lab>.html`): okna, które
   wymieniają, z tym, co jest w OPCJE → Okna (nazwy, kolejność, okna standardowe), i tryby laboratorium.
2. **Nagłówki wspólnych modułów** (`ui/shell/*.js`, `js/labkit/`, `js/engine/`, `js/scene/`, `js/render/quality.js`):
   czy opis tego, co moduł daje, zgadza się z tym, co eksportuje (`export`, `window.…`).
3. **Komentarze arkuszy** (`ui/shell/*.css`, `ui/style/`): wygląd opisany słowami (kolory, „złoty”, „przy krawędziach”)
   z tokenami i motywami (Dzień / Noc).
4. **Liczby i jednostki w komentarzach** (wymiary, stałe fizyczne): z wartościami w kodzie i z `js/core/units.js`.
5. **Dokumentacja** (`docs/`, README, `CLAUDE.md`): to samo co wyżej dla zmian od ostatniej inwentaryzacji
   (`git log` od jej daty); martwe ścieżki w dokumentacji pokazuje `node tools/paths.mjs`.

Wynik: poprawki komentarzy w jednym zatwierdzeniu („Comments: inventory …”), bez zmiany wersji, gdy zmieniły się tylko
komentarze i opisy; obietnica w komentarzu, której kod nie spełnia (np. funkcja, której nie ma), to poprawka opisu —
dopisanie brakującej funkcji to osobna decyzja.
