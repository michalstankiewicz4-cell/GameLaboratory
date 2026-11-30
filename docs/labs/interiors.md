# Laboratorium wnętrz (`labs/interiors.html`)

Wnętrza z `js/models/interiors/` na scenie bazowej laboratorium (`js/labs/shared/lab-stage.js`, powierzchnia `none`)
bez gruntu, nieba i słońca — tak jak podziemie bez jaskini w scenie (`env.cave: "none"`): światło dają tylko lampy
wnętrza. Wygląd kamery — ten sam co w gotowej scenie „Pokój z kafelkami i wodą” (`js/labs/interiors/look.js`: ciepły,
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

## Okna

- **Opis**.
- **Pokój** — szerokość, głębokość, wysokość (co 15 cm), głębokość wody, paneli w rzędzie; Domyślne.
- **Kamera** — widoki Z zewnątrz i W środku; przeciąganie — obrót, kółko — odległość, W A S D — przesuwanie.
- **Wydajność** — z modelem: podłoga (m²), liczba kafli, woda (litry), panele.

## Dla AI

`InteriorsApi.get()`, `set({ w, d, h, water, panels })` (tylko znane pola w granicach `PARAMS`; odrzucone w `bad`),
`defaults()`, `view('outside' | 'inside')`, `params` (opis suwaków).

## W scenie

Prefabrykat `interiors/tiled-room` (rodzina Wnętrza; „Otwórz w laboratorium” prowadzi tutaj) — w scenie stoi pokój
domyślny; gotowa scena `tiledRoom` z graczem w pierwszej osobie (`humans/player`, zachowanie `walk`).
