# Pojazdy drogowe (RoadKit, `js/models/road/`)

Prawdziwe pojazdy drogowe do gier (dla gry CityExplorer — Warszawa 3D): samochód, czołg, autobus przegubowy. Oglądane w laboratorium pojazdów, na lądzie
(`labs/vehicles-land.html`, lista na pasku), badane doktorem modeli (`tools/doctor/sources/road.js`).

## Pliki

| Plik | Co to jest |
|---|---|
| `roadkit.js` | rejestr: `VEHICLES`, `buildVehicle(id, opts)`, `disposeVehicle(v)`; także `window.RoadKit` dla laboratoriów |
| `geom.js` | geometria: krzywe profilu, nadwozie z przekrojów (`loftParts` — siatka [stacja][punkt] dzielona na części), wstęgi na powierzchni, profil po ścieżce (`sweepFlat`), zaokrąglone bryły (`sideExtrude` — bryła z zarysu bocznego, też z otworami), koło (opona z profilu, felga, kołpak, bęben); części ciężarówek: `truckWheel` (koło pojedyncze albo bliźniacze z piastą i nakrętkami — śmieciarka, autobus), `teleRam` (siłownik teleskopowy ze stopniami dla skryptu „siłownik”), `bodySection` + `tubeZ` (przekrój skrzyni zabudowy i rura wzdłuż z) |
| `materials.js` | lakier z lakierem bezbarwnym, chrom, szkło, guma, klosze, odbłyśnik reflektora, bieżnik (mapa wypukłości), bok opony z napisem, tablice z PRL, maskownice, tapicerka, zegary, pas ostrzegawczy (`stripeMap`); `decal()` — naklejki z przesunięciem głębokości; duże powierzchnie z MatKit — `ROAD_MATKIT` (lakier zabudowy i kabiny, blacha wnętrza skrzyni, rama, płyty stalowe) i `roadMatkit(def, extra)` (UV w metrach — `metricUV`; pierwsza: śmieciarka) |
| `chassis.js` | ruch w grupie pojazdu: koła (toczenie, skręt Ackermanna), zawieszenie na podłożu (płaszczyzna przez koła, sprężyny, przechył w zakręcie, „kucanie” przy przyspieszaniu), światła, drzwi |
| `cars/polonez.js` | FSO Polonez 1500 (MR'78) — [polonez.md](polonez.md) |
| `tanks/abrams.js` | M1A2 Abrams — [abrams.md](abrams.md) |
| `buses/urbino18.js` | Solaris Urbino 18 electric, MZA Warszawa — [urbino18.md](urbino18.md) |
| `trucks/garbage.js` | Śmieciarka (Refuse truck; podwozie 6×4, wywrót, klapa, płyta wypychająca) — [garbage.md](garbage.md); dane techniczne — `trucks/garbage/data.js` |
| dźwięki | drzwi i właz zgłaszają dźwięk (`onSound`, `js/models/shared/sound-events.js`), silnik w `info.sounds.engine` — [../../audio/README.md](../../audio/README.md) |
| `tracks.js` | gąsienice: pas ogniw (instancje) po obwiedni kół, przesuw z prędkością gąsienicy |
| `lights.js` | wspólny moduł świateł: `roadLight(parent, kind, { at, aim })` — snop reflektorów (`beam`), szperacz (`search`), lampa robocza (`work`), wnętrze (`cabin`), jednakowe parametry dla rodziny, wyłączone na starcie; `lightsFrom(root, LIGHTS)` — światła z danych modelu (śmieciarka). Włącza je skrypt „lampy” albo `update()` modelu |
| `transform.js` | Transformator RoadKit: LOD0 (model) i LOD1 (kopia daleka, która powtarza ruch części — też w scenie, prefabrykat `far`), bryły zderzeń z danych modelu, strefy trafień z części — [../../labs/transform.md](../../labs/transform.md) |

## Układ i API

- 1 jednostka = 1 m. Początek: ziemia pod środkiem pojazdu; +Y w górę, +Z przód, **+X lewa strona (kierowca)**.
- `buildVehicle(id, { paint, plate })` → `{ def, group, body, wheels, door, parts, materials, update, setPaint, dispose }`.
- `update(t, dt, opts)`: `speed` (m/s, ujemna — wstecz), `steer` (−1..1, dodatni w lewo), `contact(x, z)` — wysokość
  podłoża pod punktem pojazdu względem jego początku, `lights`, `brake`, `indicator` (`'left' | 'right' | 'hazard'`),
  `work` (0..1 — drzwi kierowcy).
- Czołg (`kind: 'tracked'`) zamiast `steer` bierze `turn` (rad/s), do tego `turret` i `gun`; autobus (`kind: 'articulated'`) ma `articulation()`.
- Bryły zderzeń to dane modelu: lista `COLLIDERS` w pliku pojazdu i `kit.colliders` (format: `js/models/shared/colliders.js`,
  każda bryła w układzie swojej części — `part`, `where`); fizyka je czyta, Transformator pokazuje. Na razie śmieciarka.
- `def` ma pola laboratorium pojazdów (`name`, `role`, wymiary, `maxSpeed`, `accel`, `turnRadius`, `cargo`, `work`)
  oraz `paints` (kolory lakieru), `seat` (miejsce kierowcy) i `doorAt` (gdzie stanąć, żeby wsiąść).
- Model jest budowany **bez scalania** (każda część ma nazwę — doktor wskazuje część); gra może scalić statyczne części po materiale.
