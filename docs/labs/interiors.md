# Laboratorium wnętrz (`labs/interiors.html`)

Wnętrza z `js/models/interiors/` na scenie bazowej laboratorium (`js/labs/shared/lab-stage.js`, powierzchnia `none`)
bez gruntu, nieba i słońca — tak jak podziemie bez jaskini w scenie (`env.cave: "none"`): światło dają tylko lampy
wnętrza. Wygląd kamery — ten sam co w gotowej scenie „Pokój z kafelkami i wodą” (`js/scene/ready/tiled-room-look.js`: ciepły,
z poświatą paneli). Ustawienia w przeglądarce (`gameLab.interiors.v1`, wczytywane ostrożnie — `js/labs/shared/saved.js`).
Strona po angielsku z `data-pl` (teksty polskie).

Pliki: `js/labs/interiors/` — `interiors.js` (okna, kamera, pętla, API), `look.js` (wygląd kamery pokoju).

## Pokój z kafelkami (`js/models/interiors/tiled-room.js`)

`buildTiledRoom({ w, d, h, water, panels })` → `{ group, materials: { tiles, ceiling }, info, tick(t), dispose() }`;
`DEFAULTS` (8,1 × 8,1 × 3 m, woda 3 cm, 2 × 2 panele), `PARAMS` — suwaki laboratorium.

- Podłoga i ściany: glazura MatKit `tiles` (gotowy „Ceramic tiles (white, glazed)”: kafle 15 cm ułożone równo, fuga
  2,5 mm, lekko falista, błyszcząca powierzchnia), UV w metrach od rogów pokoju — przy wymiarach co 15 cm w rogach są
  całe kafle. Ściany i sufit mają jedną stronę (do środka): z zewnątrz widać wnętrze.
- Sufit: tynk MatKit; panele świetlne 1,2 × 1,2 m (rama, świecący rozpraszacz), n × n równo wzdłuż szerokości
  i głębokości, pod każdym lampa ok. 3000 K.
- Odbicia na kaflach: mapa otoczenia z uproszczonego pokoju (PMREM: ściany i świecące panele), liczona raz — model
  bierze renderer przy pierwszym rysowaniu podłogi i liczy mapę w następnym `tick`.
- Woda: lustro (Reflector) z odbiciem pokoju, zmarszczki (kilka drobnych fal) i Fresnel — pod kątem odbija mocniej,
  z góry widać kafle; `userData.noCollide` — gracz przez nią przechodzi. Głębokość 0 — sucho.

## Laboratorium akceleratora (`js/models/interiors/accelerator-lab.js`)

`buildAcceleratorLab({ tunnel = 12, room = [10, 8, 3.6], corridor = 12, phosphor, seed })` → `{ group, consoles: [{ role,
monitor }], beamline, target, spawn, tick(t, dt), dispose(), info }`; `PARAMS` — długość tunelu, korytarza w skale,
ziarno skały. Wspólne części wnętrz przemysłowych: `js/models/interiors/industrial.js` (materiały MatKit, ściana
z otworami, ościeża, świetlówki, lampy w koszu, korytko kablowe z kablami, rury na wspornikach z kołnierzami, biurko,
klawiatura, krzesło, szafa 19″ z przyrządami i diodami, szafka, znak promieniowania).

- **Sala pomiarowa**: ściany z zieloną lamperią, posadzka żywiczna, cztery oprawy świetlówkowe, trzy biurka konsoli
  z sześcioma monitorami kineskopowymi (role: `beam`, `main`, `table`, `log`, `spectrum`, `status`; domyślna treść —
  `defaultScreen`, gra rysuje własną przez `monitor.userData.crt.draw`), pięć szaf z przyrządami, szafka, koniec linii
  wiązki (kwadrupole, komora tarczy, detektor germanowy, pochłaniacz), otwarte stalowe drzwi do tunelu, przepust rury.
- **Tunel** (sklepiony beton 3,2 × 3,1 m): linia wiązki AccelKit (`js/models/accelerator/`) z magnesami i zbiornikami
  w.cz., dwa korytka kabli nad nią, po drugiej stronie rury chłodzenia (niebieska i czerwona z kołnierzami na śrubach),
  sprężonego powietrza, gazu i miedziane rurki; skrzynki, znaki, żółte linie przejścia, świetlówki; portal na wlocie.
- **Korytarz wykuty w skale** (CaveKit `js/models/caves/hewn.js`): podkowa 2,8 × 3,4 m, ślady urabiania, ślepe przodki
  na obu końcach, lampy w koszu na przewodzie.
- **Bryły zderzeń** (`userData.colliders`): kilkadziesiąt prostych brył dla chodzenia (`js/behaviors/land/walk.js`).

Monitory: klik w ekran — przybliżenie (`js/render/video/screen-focus.js`; Esc albo drugi klik — z powrotem), klik
w wyłącznik — zasilanie; włączenie rozmagnesowuje kineskop (ekran: `js/render/video/crt.js`, dźwięk — zdarzenie
modelu `degauss`, SfxKit).

## Studio filmowe (`js/models/interiors/film-studio.js`)

`buildFilmStudio({ w = 8, d = 8, h = 3.6, screen = 2, hostA, hostB })` → `{ group, table, chairs, hosts, hostDo(k, o), screen, sign, cameras, marks, lights,
setLive(i), hideCameras(on), dolly(u), tick(t, dt), dispose(), info }`. Studio do rozmów przy stole (blogi w postaci filmu —
właściciel, 2026-12-24: „Gpt i claude przy stole z ekranem”, kamery rozstawione „jak w rzeczywistości”).

- **Plan**: stół z dwoma fotelami, na ścianie ekran 16 : 9 między prowadzącymi, nad nim neon, po bokach listwy orzechowe,
  za ekranem filc. Miejsca prowadzących: `marks.A`, `marks.B` (fotel, obrót, wysokość oczu 1,2 m).
- **Światło**: dwa softboxy z przodu i dwa reflektory Fresnela od tyłu na rurach pod sufitem — dokładnie cztery lampy
  z cieniem. Ekran i neon świecą bez cieni (`userData.noShadow` — pomija je `js/render/lamp-shadows.js`). Światło odbite od
  ścian zastępuje jedno słabe światło ogólne (uproszczenie).
- **Prowadzący**: `hostA`, `hostB` — id postaci z `js/models/characters/` albo `''` (pusty fotel); `hostDo('A' | 'B', { gesture,
  look, plan, at, since, next })` — co robi. Opis: [models/characters.md](../models/characters.md). Z prowadzącym mapy cieni liczą się co klatkę.
- **Kamery** (Super 35, 16 : 9): 1 — cały stół, 30 mm, f/4; 2 i 3 — zbliżenia prowadzących A i B, 70 mm, f/2,8; 4 — wózek na
  torze 3,2 m, 40 mm, f/2,8. Stoją po jednej stronie osi rozmowy, więc prowadzący nie zamieniają się stronami przy cięciu.
  Widok kamery bierze położenie z obiektywu modelu (`lens`), kąt z ogniskowej, głębię ostrości z przysłony; pozostałych
  kamer w tym obrazie nie widać, na antenie świeci czerwona lampka. Przeciągnięcie wraca do kamery wolnej.

### Modele studia (`js/models/studio/`, StudioKit)

Każdy osobno na liście modeli, w kategoriach (`STUDIO_CATS`, `STUDIO_MODELS` w `index.js` — nowy model = wpis tam):

| Kategoria | Modele |
|---|---|
| Meble (`furniture.js`) | stół prowadzących, fotel obrotowy (rdzawy, morski) |
| Ekrany i napisy (`screens.js`, `lights.js`) | ekran ścienny (`draw(fn, klatki)` — własna treść; domyślnie plansza kontrolna), neon z dowolnym napisem |
| Światła (`lights.js`) | softbox na statywie, reflektor Fresnela na rurę (`aim(x, y, z)`, `setOn(0…1)`) |
| Kamery (`cameras.js`) | na statywie, na wózku (`aim`, `setLive`, `setAt`) |

W scenie edytora: rodzina „Studio filmowe” (`studio/…`), a całe studio — `interiors/film-studio` w rodzinie Wnętrza.

## Okna

- **Opis**.
- **Ustawienia** — pokój: szerokość, głębokość, wysokość (co 15 cm), głębokość wody, paneli w rzędzie; laboratorium
  akceleratora: długość tunelu i korytarza, ziarno skały; Domyślne. Model — lista na pasku.
- **Obraz** — cienie lamp (brak, ostre, miękkie; `js/render/lamp-shadows.js` — cztery lampy najbliżej kamery) i zakamarki
  (okluzja otoczenia: siła i zasięg w metrach; `js/render/screen-ao.js`). Zapis `gameLab.interiors.image.v1`.
- **Kamera** — pokój: Z zewnątrz i W środku; laboratorium akceleratora: Całość, Laboratorium, Tunel, Korytarz w skale; studio: Z zewnątrz, Z planu i kamery 1–4; pojedynczy model: Przód, Bok, Tył, Góra; przeciąganie — obrót, kółko — odległość, W A S D — przesuwanie.
- **Wydajność** — z modelem: podłoga (m²), liczba kafli, woda (litry), panele.

## Dla AI

`InteriorsApi.model('tiled' | 'accel')`, `get()`, `set({ … })` (tylko znane pola w granicach `PARAMS` bieżącego modelu;
odrzucone w `bad`), `defaults()`, `views()`, `view(id)`, `image({ shadows: 'off' | 'sharp' | 'soft', ao, aoRadius })` (bez argumentu — stan), `params` (opis suwaków); laboratorium akceleratora:
`monitors()`, `power(i, on)`, `degauss(i)`, `zoom(i | null)`, `flash(siła)` — strzał w tarczę (błysk w komorze; też przycisk w oknie Ustawienia).

## W scenie

Prefabrykat `interiors/accelerator-lab` (Wnętrza) i gotowa scena „Laboratorium akceleratora” (`js/scene/ready/accelerator.js`:
podziemie bez jaskini, gracz w sali). Prefabrykat `interiors/tiled-room` (rodzina Wnętrza; „Otwórz w laboratorium” prowadzi tutaj) — w scenie stoi pokój
domyślny; gotowa scena `tiledRoom` z graczem w pierwszej osobie (`humans/player`, zachowanie `walk`).
