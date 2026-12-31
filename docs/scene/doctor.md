# Lekarz sceny (`js/scene/doctor.js`)

Sprawdza **układ sceny** — to, czego nie widać w pojedynczym modelu (pojedynczy model sprawdza doktor modeli,
[`../tools/doctor.md`](../tools/doctor.md)). Jak doktor modeli: uniwersalny (reguły dla rodzin i środowisk, nie dla
jednego modelu), **zgłasza i proponuje poprawki, niczego nie przestawia sam**. Silnik bez Three.js i bez DOM: działa
w edytorze, w API dla AI i w grach. Zrobiony w 0.60.0 (dawny punkt 7 planu rozbioru laboratoriów).

## Gdzie

- **API:** `{"cmd": "check"}` (nieobowiązkowo `"budget": { "tris": …, "draws": … }`) → `{ issues, counts, cost, skipped }`.
- **Edytor sceny:** przycisk **Badaj** na pasku narzędzi (kafelek **Lekarz sceny** na stronie startowej i w menu
  Narzędzia otwiera edytor od razu z tym oknem: `editor/index.html?doctor`; wersja — wersja edytora) i okno **Lekarz sceny** (OPCJE → Okna): lista problemów,
  kliknięcie zaznacza obiekt, **Popraw** wykonuje proponowane polecenie API jako jeden krok (Cofnij je odwraca).
  Okno sprawdza scenę samo po każdej zmianie (z opóźnieniem).
- **W kodzie:** `checkScene(scene, ctx)` — `ctx` opisany w nagłówku pliku (prefabrykaty, zachowania, zasoby, a ze świata
  nieobowiązkowo: grunt i woda sceny bazowej, obrys i koszt zbudowanego modelu). Bez pomiarów świata (np. gra bez
  edytora) lekarz sprawdza same dane; to, czego nie mógł sprawdzić, podaje w `skipped`.

## Problem

`{ code, level, object?, name?, text, fix? }` — `level`: `error` (scena nie zadziała tak, jak wygląda), `warn`
(prawdopodobnie błąd), `info` (do wiadomości); `fix` — polecenie albo lista poleceń API do wykonania osobno.

| Kod | Poziom | Co | Poprawka |
|---|---|---|---|
| `missing-asset` | błąd | środowisko albo obiekt (pole `asset`, np. bryła z bloków) wskazuje zasób z nazwą, którego nie ma (ląd, morze, niebo, wygląd kamery, pogoda, UI gry, bryła) | domyślne (`""`, gotowe światło, model domyślny) |
| `unused-asset` | uwaga | ląd ustawiony, a powierzchnia nie jest lądem | — |
| `unknown-prefab` | błąd | model, którego nie ma w prefabrykatach (nie zbuduje się) | `remove` |
| `behavior-misfit` | błąd | wybrane zachowanie nie pasuje do modelu | bez zachowania |
| `wrong-env` | błąd / ostrz. | model w złym środowisku: okręt na lądzie (mapa lądu bez wody pod nim), drzewo albo pojazd w wodzie, model lądowy w kosmosie, samolot bez powietrza, ciało niebieskie nad morzem lub lądem, statek bez zachowania dla tej powierzchni | — (wybór należy do autora) |
| `wrong-surface` | błąd | wszystkie modele potrzebują tej samej innej powierzchni | `env surface` |
| `behavior-env` | ostrz. | zachowanie działa w innym środowisku niż scena (gdy model nie jest już zgłoszony jako `wrong-env`) | pasujące zachowanie, jeśli model je ma |
| `under-ground` / `floating` | ostrz. | punkt zaczepienia modelu lądowego pod gruntem albo nad nim (więcej niż 0,6 m; teren z laboratorium lądu albo płaski grunt); okręt poza linią wody (więcej niż 1,5 m); samolot pod gruntem | położenie na gruncie / na wodzie |
| `overlap` | ostrz. (jaskinia: uwaga) | obiekty wchodzące jeden w drugi: obrysy zachodzą na ponad 15 % mniejszego | mniejszy odsunięty w poziomie poza cały obrys większego, na najbliższą wolną stronę |
| luźne bryły | — | obiekty z zachowaniem, które leży tam, gdzie położy je fizyka (`settles: true` — „Luźny przedmiot”, złomowisko): dwie luźne bryły mogą na sobie leżeć (zachodzenie ich obrysów nie jest zgłaszane), a luźna bryła nad gruntem jest zgłaszana tylko, gdy nic pod nią nie ma — jako „uwaga”: w grze spadnie (`ctx.settles`) | — |
| `orbit` | błąd / ostrz. | orbita wokół obiektu, którego nie ma; nic cięższego do krążenia; koło orbit (A wokół B, B wokół A) | środek wybierany sam |
| `scale` | uwaga | skala poniżej 0,02 albo powyżej 50 (zachowania liczą w prawdziwych metrach) | — |
| `duplicate-name` | uwaga | kilka obiektów o tej samej nazwie (API potrzebuje `id`) | — |
| `cost` | ostrz. | trójkąty albo wywołania rysowania ponad budżet (domyślnie 2 mln, 1500), z trzema najcięższymi obiektami | — |
| `not-built` | uwaga | modele jeszcze niezbudowane albo zmienione od budowy (także w próbie na sucho), z nazwami: obrysy i koszt pominięte | — |
| `sound-layers` | błąd / ostrz. | zapisane tło dźwiękowe z warstwami o nieznanych dźwiękach (błąd — nic nie zagra) | dźwięk zdjęty, gdy milczy |
| `material-slot` | ostrz. | materiał podany dla gniazda, którego model nie ma | wpis zdjęty |
| `rule-object` | błąd | reguła gry wskazuje obiekt, którego nie ma w scenie ([rules.md](rules.md)) | — |
| `rule-signal` | błąd | reguła czeka na sygnał, którego zachowanie obiektu nie zgłasza | — |
| `rule-var` | błąd / ostrz. | liczba gry spoza `rules.vars` (w regule albo w `hud`) | — |
| `rule-ref` | błąd | reguła włącza albo wyłącza regułę, której nie ma | — |
| `rule-scene` | błąd | skutek „następna scena” wskazuje scenę, której nie ma wśród gotowych | — |
| `rule-unreadable` | błąd | wyzwalacz albo warunek nie do odczytania (literówka, zła wartość) — reguła wyłączona, dopóki nie zostanie poprawiona i włączona | — |
| `rule-empty` / `rule-never` | ostrz. | reguła bez skutków; reguła wyłączona na start, której nic nie włącza | — |
| `rule-object-ambiguous` | ostrz. | kilka obiektów o nazwie, którą wskazuje reguła — reguła bierze pierwszy | — |
| `rule-time-set` | błąd | reguła próbuje ustawić albo zwiększyć zegar `time` — jest tylko do odczytu | — |
| `rule-time-range` | ostrz. | warunek czasu `[od, do]` z początkiem po końcu — nigdy nie zachodzi | — |
| `rule-time-trigger` | ostrz. | wyzwalacz czasu jako przedział `[od, do]` — przedział jest warunkiem, wyzwalacz nigdy nie zajdzie | — |

Grunt i powietrze liczone są po **punkcie zaczepienia** modelu (tak stawia go edytor), nie po obrysie — korzenie
roślin i fundamenty bywają poniżej. Obrys w świecie: obrys modelu w jego układzie (liczony raz przy budowie) obrócony
i przesunięty danymi obiektu (`worldBox`), więc wynik nie zależy od tego, czy gra trwa. Koszt: trójkąty (instancje
razem) i wywołania rysowania (siatka × grupy materiałów), liczone przy budowie modelu. Model rysowany instancjami
(prefabrykat z `instanced`, np. przedmioty złomowiska — `js/engine/instancing.js`): trójkąty każdego obiektu jak zawsze,
wywołania rysowania raz na model — liczy je pierwszy obiekt prefabrykatu (`world.costOf`). Trójkąty to najgorszy
przypadek — wszystkie modele z bliska; wersja daleka (LOD) rysuje w grze mniej.

## Przykład

```json
{ "cmd": "check" }
```
```json
{ "ok": true, "cmd": "check", "counts": { "error": 1, "warn": 2, "info": 0 },
  "issues": [
    { "code": "wrong-env", "level": "error", "object": "o…", "name": "Sub on land", "text": "ORP Orzeł stands on dry land at (0, 0): it needs water (the land map has none here)" },
    { "code": "floating", "level": "warn", "object": "o…", "name": "Flying car", "text": "FSO Polonez 1500 hangs 9 m above the ground at (-40, 0)",
      "fix": { "cmd": "set", "id": "o…", "pos": [-40, 0, 0] } },
    { "code": "overlap", "level": "warn", "object": "o…", "name": "Car A", "text": "Car A goes into Car B (66 % of the smaller one's outline)",
      "fix": { "cmd": "set", "id": "o…", "pos": [-37.52, 0, 30] } }],
  "cost": { "tris": 190218, "draws": 666, "budget": { "tris": 2000000, "draws": 1500 } }, "skipped": [] }
```

## Dalej (pomysły)

Nowa reguła = funkcja w `checkScene` (kod, poziom, tekst, poprawka) i wiersz w tabeli wyżej. Możliwe następne: obiekt
poza mapą lądu, pojazd szynowy poza torem, moduły bazy za blisko siebie (zasady budowy z `editor/js/world/placer.js`),
światła i cienie ponad budżet.

## W planie: styki terenów

Reguły dla połączeń między terenami (jaskinia i ląd, później nabrzeża i tory) — lista w `TODO.md`, „Łączenie terenów
zamiast osobnego laboratorium”.
