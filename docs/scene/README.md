# Silnik sceny (`js/scene/`)

Wspólna część silnika: z niej korzysta edytor sceny (`editor/`), a potem laboratoria i gry. Bez interfejsu: dane,
rejestry i polecenia. Plan całości: [`../guides/engine-architecture.md`](../guides/engine-architecture.md); obsługa
edytora: [`../../editor/README.md`](../../editor/README.md).

| Plik | Co | Three.js |
|---|---|---|
| `scene-data.js` | scena jako dane: format `gamelab-scene`, nowa scena, nowy obiekt, `normalize` (sprawdza dane z pliku i z przeglądarki) | nie |
| `prefabs.js` | prefabrykaty: każdy model z kitów, który da się postawić w scenie | tak (kity) |
| `behaviors.js` | zachowania w scenie: podpięcie zachowań z `js/behaviors/` do prefabrykatów | tak |
| `api.js` | API sceny (dla AI): polecenia JSON na danych sceny | nie |
| `doctor.js` | lekarz sceny: problemy w układzie sceny i proponowane poprawki ([doctor.md](doctor.md)) | nie |
| `assets.js` | zasoby z nazwą: ustawienia zapisane w laboratorium pod nazwą | nie |
| `sounds.js` | dźwięk w scenie: źródła przy obiektach (pole `sound`), silniki pojazdów z zachowań, dźwięk strzałów, wybuchów i efektów ([../audio/README.md](../audio/README.md)) | nie (Web Audio) |
| `space.js` | kosmos: kity ze Space ładowane przy pierwszej potrzebie, gotowe tła nieba | nie (ładuje kity) |

Zasada: **dane są jedynym źródłem prawdy.** Okna edytora, uchwyt, API i pliki zmieniają tylko dane (w edytorze:
`editor/js/core/store.js`); świat 3D je odbija. Zachowania w trakcie gry ruszają modele, ale danych nie zmieniają.

## Scena jako dane (`scene-data.js`)

```json
{
  "format": "gamelab-scene", "version": 1, "name": "Harbour",
  "env": { "surface": "sea", "light": "afternoon", "look": "", "sea": "" },
  "objects": [
    { "id": "o…", "name": "ORP Błyskawica", "prefab": "sea/blyskawica", "pos": [0, 0, 0], "rot": [0, 0, 0], "scale": 1, "behavior": "ship" }
  ]
}
```

- `uid` (opcjonalne): identyfikator sceny nadany przy „Nowa scena” (8 znaków `a-z0-9`) — razem z nazwą wyznacza klucz
  zapisów gry ([`save.md`](save.md)); bez niego klucz to sama nazwa.
- `env.surface`: `sea` | `land` | `space` | `underground` (podziemie: cała plansza to jaskinia z `env.cave` — zasób
  „cave” z laboratorium jaskiń, `""` — domyślna, `"none"` — bez jaskini: wnętrze, pomieszczenia stoją w scenie, np. pokój z kafelkami; bez nieba, morza, gruntu i słońca; `env.caveGlow` — słaba poświata, domyślnie `true`, `false` — prawdziwa ciemność; prawa lądu); `env.sky` (każda powierzchnia): `""` (domyślne) | `"day"` | `"preset:<id>"` | nazwa zasobu „niebo”; `env.light`: `afternoon` | `noon` | `dusk` | `overcast` (oświetlenia sceny bazowej
  `js/scene/stage.js`); `env.look`: profil z laboratorium filtrów albo `""`; `env.sea`: zasób „morze” albo `""`.
- `env.camera` (0.157.0): kamera w grze — `"perspective"` (domyślna), `"iso"` (izometria: rzut ortograficzny pod
  35,26°, obrót wokół pionu i kółko zostają) albo `"top"` (z góry, pionowo w dół); `env.cameraChoice: true` — gracz
  może zmienić kamerę w Opcje → Grafika → Widok (`gfx.camera`, `""` — jak w scenie). Orbita prowadzi kamerę
  perspektywiczną z zablokowanym nachyleniem, rysuje kamera ortograficzna z tego samego miejsca i kierunku, wysokość
  kadru z odległości od celu (`js/engine/world.js` `setView`, `js/engine/play.js`); zachowanie z kamerą w oczach —
  zawsze perspektywa. W edytorze poza grą — zawsze perspektywa.
- `pos` w metrach (Y w górę), `rot` w stopniach (kolejność YXZ: kurs, pochylenie, przechył), `scale` — mnożnik.
- `behavior` (nieobowiązkowe): id zachowania; bez pola — domyślne dla modelu, `""` — stoi w miejscu.
- `orbit` (nieobowiązkowe, zachowanie „orbita”): `{ around: id obiektu, period: s }`.
- `shot` (nieobowiązkowe, statek, który strzela — `prefab.shoots`): efekt strzału — id efektu albo nazwa zasobu
  „effect” z laboratorium efektów; bez pola — strzał.
- `sound` (nieobowiązkowe): dźwięk przy obiekcie w grze — gotowy dźwięk SfxKit, tło miejsca albo zasób `sound` /
  `ambience`; `soundRange` — zasięg w metrach (odległość pełnej głośności; bez pola — domyślny dźwięku).
- `asset` (nieobowiązkowe): nazwa zasobu rodzaju, który bierze prefabrykat (`assetKind`, np. `blocks` — bryła z laboratorium
  bloków); bez pola — model domyślny prefabrykatu.
- `dna` (nieobowiązkowe, prefabrykat z `dna: true`, np. `plants/dna`): geny rośliny literami (`js/models/plants/growkit/dna.js`,
  np. `D---BDR-D`); zły albo pusty zapis — roślina domyślna. Opis: [`genetics.md`](genetics.md).
- `materials` (nieobowiązkowe): `{ gniazdo: wybór }` — podmiana materiału gniazda modelu (`js/scene/materials.js`):
  `preset:<id>` — gotowy materiał MatKit (`preset:rusty`, `preset:concrete`…) albo nazwa zasobu `material`
  z laboratorium materiałów. Gniazda: materiały MatKit, które kit zwraca w `materials` i których model używa (pierwsza
  rodzina — budowle: `hull`, `deck`, `white`, `yellow`, `silo`, `leg`, `concrete`, `armour`, `rock`, `steelPile`,
  `paving`; moduły bazy BaseKit: `hull`, `dark`); po podmianie UV w metrach liczą się od nowa; podmiana czysta — nakładki shadera modelu (porost pod wodą, barwa
  nóg od wysokości) nie przechodzą na nowy materiał. W API:
  `set` z `materials`, lista gniazd i wyborów — polecenie `materials`; w edytorze — okno Właściwości.
- Zmiana formatu podnosi `VERSION`, a `normalize` przenosi starsze sceny. Nowe nieobowiązkowe pole (jak `behavior`,
  `env.sea`) wersji nie zmienia.

## Prefabrykaty (`prefabs.js`)

Wpis: `{ id, label, family, surface, lab, build() → { root, kit, dispose } }`.

- `id`: `rodzina/model` (`sea/blyskawica`, `road/polonez`, `tram/swing`, `train/loco`, `air/spitfire`,
  `structures/super300`, `weapons/beryl`…); scena zapisuje tylko to id.
- `family`: grupa na liście (`FAMILIES`, nazwy EN/PL); `surface`: gdzie stoi (`sea`, `land`, `air` — nowy samolot
  stawiany jest 30 m nad powierzchnią).
- `lab`: laboratorium, w którym model się robi („Otwórz w laboratorium”).
- Rodziny w osobnych plikach: budynki z części `houses/…` (`prefabs-houses.js`: domy HouseKit, `houses/lm-<id>` — budynki
  Warszawy z części) i ulice `streets/…` (`prefabs-streets.js`: ulica miejska, aleja, droga wiejska po 60 m, skrzyżowanie
  z 4 wlotami i skrzyżowanie T); układ silnika `mech/machine` (`mechanics.js`); Strandbeest `mech/strandbeest`
  (`strandbeest.js`, [`strandbeest.md`](strandbeest.md)); Pascaline `mech/pascaline` (`pascaline.js`, [`pascaline.md`](pascaline.md)); cięcie kamienia `workshop/stone-cut` (`stone-cut.js`, [`stone-cut.md`](stone-cut.md)); roślina z DNA `plants/dna` (`genetics.js`, pole obiektu `dna`, [`genetics.md`](genetics.md)); mur z laboratorium materiałów budowlanych
  `building/masonry` (BuildKit `js/models/building/builder.js`, zasób `masonry` w polu `asset`); stanowisko chemiczne
  `chem/setup` (`chemistry.js`, zasób `chemistry`); maszyna z Warsztatu `mech/workshop` (`workshop.js`, zasób `machine`); pokój z kafelkami `interiors/tiled-room`
  (`js/models/interiors/tiled-room.js`: glazura MatKit, panele świetlne, płytka woda z odbiciem; gniazda `tiles`, `ceiling`)
  i gracz w pierwszej osobie `humans/player` (`js/models/human/player.js`: znacznik startu, zachowanie `walk`); trąba
  gracza `weather/tornado` (`tornado.js`: znacznik startu, zachowanie `tornado`); plac budowy `building/site` (`building.js`:
  płyta fundamentowa z murem z zasobu `masonry`, zachowanie `build`).
- `build({ asset, detail, dna })` (`dna` — pole obiektu, tylko prefabrykat z `dna: true`): `root` — grupa Three.js; `kit` — obiekt zwrócony przez kit (wymiary, linie kadłuba,
  `update` ruchomych części), z niego korzystają zachowania; `dispose` — zwolnienie geometrii. `lod: true` — model ma
  wersję daleką (`detail: 0.5`: mniej odcinków w kitach z `detail`, LOD 1 w JunkKit): świat edytora przełącza ją
  z odległości (próg z wielkości modelu × jakość silnika, [`../guides/rendering.md`](../guides/rendering.md), „Poziom
  jakości silnika”). Mają ją okręty, budowle, rośliny, statki kosmiczne, roboty morskie, łaziki, moduły bazy, ciała
  niebieskie, ludzie i stwory, złomowisko. `lodMin` — najmniejsza odległość przełączania [m] (domyślnie 40; przedmioty
  złomowiska — 14 m, jak w grze Złomowisko). `far(root) → { root, follow() }` — wersja daleka zrobiona z modelu bliskiego
  zamiast `build({ detail })` (pojazdy RoadKit: `farCopy` z `js/models/shared/transform.js`): materiały wspólne, co klatkę
  przejmuje ustawienie części modelu, więc przełącza się też model, którym rusza zachowanie. `instanced: true` — obiekty prefabrykatu są kopiami jednego modelu ze wspólną
  geometrią i materiałami (prefabrykat buduje model raz na poziom szczegółów, `dispose` — brak), a świat rysuje każdą
  parę (geometria, materiał) wszystkich obiektów jednym `InstancedMesh` (`js/engine/instancing.js`): siatki obiektu
  zostają w drzewie, ukryte — zachowania, wskazywanie myszą i obrysy działają jak zwykle, a siatka z innym materiałem
  (pole `materials`, żarzenie) albo inną geometrią (zgniecenie DeformKit) rysuje się sama. Mają to przedmioty złomowiska
  (sterty sceny „Złomowisko”: 360 przedmiotów w kilkudziesięciu wywołaniach rysowania zamiast prawie dwóch tysięcy).
- Rośliny: `plants/<gatunek>` (PlantKit, `SPECIES`) — jedna roślina gatunku (ziarno 1, wielkość 1) albo zapisana w
  laboratorium roślin (pole `asset`, zasób `plant`: gatunek, ziarno, wielkość, szczegółowość, pora roku), `tick` przesuwa czas
  wiatru; jaskinia: `caves/cave` (CaveKit, `CAVE_DEFAULTS` albo zapisana jaskinia — pole `asset`, zasób `cave`; budowa ok.
  sekundy; ściany patrzą do środka — z zewnątrz widać wnętrze). Jaskinia jako teren całej planszy — powierzchnia
  `underground` i `env.cave` (świat edytora, `js/engine/world.js`).
- Układ planetarny: `systems/system` (SystemKit) — cały układ z laboratorium układów (pole `asset`, zasób `system`; bez
  zasobu — gotowy układ z laboratorium): środki, planety, księżyce, pasy i pierścienie na orbitach, które krążą same
  (`tick`, zegar układu); jednostki SystemKit × `SYSTEM_SCALE` (12,5 m — gwiazda jak słońce sceny). W kosmosie bez
  słońca w scenie światło pada od jego gwiazdy (`kit.lightPosition`, `js/engine/world.js`).
- Przedmioty bohatera: `gear/<id>` (GearKit: latarka, lampa naftowa, światło chemiczne, zapalniczka, ekran telefonu) —
  model w miejscu obiektu (bez ręki; latarka świeci wzdłuż −Z obiektu) ze swoim światłem i migotaniem (`tick`).
- Statki ShipKit: strzał, skan i uszkodzenia rysuje laboratorium efektów — `model.onShot` (pole `shot` obiektu: efekt
  strzału), `model.onScan`, `model.onDamage` i `model.damageView()` ([`../labs/effects.md`](../labs/effects.md)).
- Nowy model: wpis tutaj (jedna linia na kit); kity ze Space (ShipKit, VehicleKit, MarineKit, BaseKit) ładuje `space.js`.
- Ciała niebieskie: `bodies/<ciało>` (BodyKit, wszystkie grupy poza niebem: planety, olbrzymy, pierścienie, pulsar,
  słońce, kometa, planetoida, czarna dziura) — promień 50 m (model, nie prawdziwa skala); `tick(t, dt, { sunDir, center })`
  — oświetlenie od słońca sceny, obrót, błyski pulsara (edytor podaje kierunek słońca i kamerę).
- Ludzie i stwory: `humans/humanBust`, `humans/humanHead`, `humans/humanReal` (Człowiek III, [`../labs/human.md`](../labs/human.md)),
  `creatures/strider` (LifeKit) — parametry domyślne,
  `tick` — chód „idle”; chodzenie jako zachowanie — później.
- Budynki miasta: `city/<rodzaj>` (CityKit, `house`, `tenement`, `block`, `tower`, `office`, `market`) — opis rodzaju
  albo zasób `building` (pole `asset`); wersja daleka — wypalona fasada z paralaksą; [`../labs/city.md`](../labs/city.md).
- Bryły z bloków: `blocks/<kształt>` (BlockKit, `sphere`, `cube`, `pair`, `belt`, `balls`) — domyślne warstwy
  laboratorium bloków, powierzchnia kosmosu; [`../labs/blocks.md`](../labs/blocks.md).
- Moduły bazy: `base/<moduł>` (BaseKit, `MODULES`: `pad`, `hab`, `solar`, `drill`, `refinery`, `depot`) — gotowe
  (`setProgress(1)`), `tick` — światła i ruchome części.

## Zachowania w scenie (`behaviors.js`)

`BEHAVIORS[id] = { label, labelPl, env, throttle: [min, max], fits(prefabId), keys, keysPl, lodFree?, create(obj, built, world) }`
(`lodFree` — zachowanie rusza całym modelem, nie jego częściami: model może przejść na wersję daleką). Klawisze gracza
z ustawień (`js/core/settings.js`, `settings.keys`, menu Sterowanie UI gry); w grze działa też jego grafika i poziom
jakości silnika, po Stop — wygląd edytora.
`create` zwraca `{ state, step(dt, input, t), hud(), reset(), actions?(), act?(id, on) }` albo `null` (model bez potrzebnych danych).
Jazda, lot i mała jednostka mają akcję **work** — część roboczą modelu (`info.work`: drzwi, właz, owiewka, rampa; `opts.work`
w `update`). Silnik w grze gra dźwięk z danych modelu (`info.sounds.engine`) — „Dźwięk w scenie” niżej.

| id | Dla | Zachowanie | Sterowanie (`input`) |
|---|---|---|---|
| `ship` | `sea/*` | „okręt na wodzie” (`js/behaviors/water/ship.js`) na falach sceny bazowej (`world.waves`) | `throttle` −0,4…1, `rudder` −1…1 |
| `craft` | `marine/*` | „mała jednostka na wodzie” (`js/behaviors/water/craft.js`), woda z falami i dno ze sceny bazowej | `throttle` (dźwignia), `rudder` (ster), `elevator` (głębokość nurka) |
| `drive` | `road/*`, `rovers/*` | „jazda po lądzie” (`js/behaviors/land/drive.js`), grunt i woda ze sceny bazowej | `throttle` −1…1 (pedał), `rudder` (skręt) |
| `walk` | `humans/player` | „chodzenie w pierwszej osobie” (`js/behaviors/land/walk.js`): 1,4 m/s, ciało — walec 0,3 × 1,8 m, oczy na 1,65 m; ściany i podłogi z promieni na modelach sceny (`userData.noCollide` — przepuszcza, np. woda), grawitacja ze sceny bazowej; `firstPerson` — kamera w oczach (`run.camera(cam, target)`), orbita stoi; mysz: kliknięcie widoku łapie wskaźnik (`lookX`, `lookY`), bez niego przeciąganie | `throttle` −1…1 (W / S), `rudder` (A / D w bok), `lookX`, `lookY` |
| `thrust` | `space/codewing`, `space/scribe`, `space/swarmer` | „ciąg w próżni” (`js/behaviors/space/thrust.js`) | `throttle` −1…1, `elevator` (pochylenie), `aileron` (kurs), `rudder` (przechył) |
| `lander` | `space/codewing`, `space/scribe`, `space/swarmer` | „lądowanie” (`js/behaviors/land/lander.js`): grawitacja i powietrze ze sceny bazowej (`gravity`, `airDensity` — z planety) | `lift` (spacja), `throttle`, `elevator`, `aileron`, `rudder` |
| `construct` | `base/*` | „budowa”: moduł rośnie od gruntu przez czas budowy BaseKit (`MODULES[].build`, `setProgress`) | — |
| `orbit` | `bodies/*` | „orbita” (`js/behaviors/space/orbit.js`): środek `orbit.around` (id) albo najbliższe cięższe ciało (`bodyRank`: czarna dziura 4, słońce i pulsar 3, olbrzym i pierścienie 2, planeta 1, księżyc, planetoida, kometa 0), okres `orbit.period` (s, domyślnie 60) | — (ciało krąży samo) |
| `flight` | `air/*` | „lot w atmosferze” (`js/behaviors/air/flight.js`), krok fizyki 1/240 s, grunt na wysokości 0 | `throttle` 0…1, `elevator`, `aileron`, `rudder`, `brake`, `gear`, `flaps` |
| `grapple` | `junkyard/grapple-truck` | „przeładowarka z chwytakiem” (`js/behaviors/land/grapple.js`) na wspólnym świecie przedmiotów (`world.items`) — chwyta przedmioty złomowiska ze sceny; akcja `grab` | `throttle` (pedał), `rudder` (skręt), `aileron` (obrót ←/→), `elevator` (wysięgnik ↑/↓), `stick` (ramię R/F), `lift` (spacja: chwytak) |
| `item` | `junkyard/<przedmiot>` | „luźny przedmiot”: bryła sztywna świata przedmiotów (`js/behaviors/land/items.js`), półwymiary zderzacza gry, masa × skala³; przedmiot z opisem powłoki (`info.shell` — beczka) gniecie się pod prasą jak blacha (DeformKit, `js/behaviors/land/deform/item-deform.js`) | — |
| `machine` | `junkyard/<maszyna>` | „maszyna złomowiska w działaniu” (`js/behaviors/land/machines/`): zgniatarki, piec na papier, piec indukcyjny (wylewa do linii odlewniczej ze sceny), linia odlewnicza; akcje `run`, `power`, `pour`, `diverter` | — (akcje 1…9, 0) |
| `solid` | `junkyard/platform`, `fence`, `buyback` | „bryła”: zderzacze modelu (`colliders()`) — przedmioty na niej leżą | — |
| `tornado` | `weather/tornado` | „trąba gracza” (`js/behaviors/land/tornado-player.js`, adapter `js/scene/tornado.js`; z Tornado.io): rośnie od zjadania, nosi i rzuca, wiatr kruszy budynki, wyrywa drzewa; mysz — `pointer()` (rzut w cel pod kursorem); `view` — kamera za trąbą na starcie | `throttle` (W / S od kamery i do niej), `rudder` (A / D w bok) |
| `build` | `building/site` | „budowanie” (plac budowy `js/behaviors/land/building/site.js` — ten sam co w laboratorium materiałów budowlanych; adapter `js/scene/building.js`): cegły na zaprawie, deski, posadzki, tynk, wygładzanie, papier ścierny, farba; schnięcie ×600; mysz — `pointer()` / `hover()` (duch elementu, przeciąganie narzędziem) | akcje 1…8 (narzędzie), `stick` (R — obrót o 90°, F — deska na sztorc) |

- Okręty: liczby ruchu z `SHIP_NUMBERS` (masa, moc, prędkość maksymalna), reszta z modelu (`shipDef`: długość,
  szerokość, dziób i rufa).
- Samolot: na ziemi (Y < 3 m) startuje z postoju (`info.rest`), w powietrzu — w locie z 60 % prędkości maksymalnej
  i gazem 70 %. Na rozbiegu trzeba trzymać ster wysokości (samolot z kółkiem ogonowym); bez tego się rozbija — to
  wynik sił, nie błąd.
- `behaviorsFor(prefabId)` — pasujące zachowania; `defaultBehavior` — pierwsze pasujące; `behaviorOf(obj, surface)` —
  zachowanie obiektu w grze (pole albo domyślne, tylko pasujące; bez pola — pierwsze działające w środowisku powierzchni:
  statek nad lądem — lądowanie).
- Złomowisko: przedmioty, maszyny i przeładowarka dzielą jeden świat przedmiotów (`world.items`, tworzony przy pierwszej
  potrzebie w grze edytora i liczony raz na klatkę po zachowaniach); przedmioty powstałe w grze (sztabki, puszki
  zgniecione) znikają po „Stop”, spalone i stopione wracają. Maszyny, bryły otoczenia i przedmioty w skali obiektu
  rosną z nią (zderzacze, tłok, tygiel, formy).
- **Zniszczenie** (`destruct`, `js/scene/destruct.js`; z Tornado.io): budynki z części (rodzina `houses` — domy HouseKit
  i budynki Warszawy z części, `js/scene/prefabs-houses.js`) dzielą jeden świat DestructKit sceny (`world.destruct`,
  tworzony przy pierwszym budynku w grze, liczony raz na klatkę po zachowaniach). Tornado z pogody sceny
  (`stage.tornado`, `stage.windAt`) niszczy części w promieniu trzech rdzeni i unosi lekki gruz; część bez podparcia
  spada. Do pierwszego uszkodzenia widać model prefabrykatu (HouseKit: części scalone po materiale `houseModel`,
  Warszawa: budynek CityKit), potem części świata. Po „Stop” świat znika, a budynki wracają całe; tornado zaczyna od
  miejsca startu przy ▶ Graj i przy Stop (`stage.resetTornado()`). Linia stanu: części stojące i odsetek zniszczenia.
  Gdy w scenie są też przedmioty złomowiska, odłamki są bryłami tego samego świata brył (`js/behaviors/land/items.js`,
  `createSceneDestruct({ …, items })`): zderzają się z przedmiotami i maszynami, a szybki przedmiot uderza w części
  budynków (DestructKit `collide`).
- **Układ silnika** (`mechanics`, `js/scene/mechanics.js`; prefabrykat `mech/machine`, rodzina Maszyny): maszyna
  z laboratorium mechaniki z instalacją i regulatorem (model `js/models/mech/assemblies/engine-layout/` bez posadzki
  i lamp hali, fizyka układu `js/behaviors/land/mech/engine-layout.js`, tworzona raz przy pierwszym ▶ Graj). W ▶ Graj ta sama fizyka i obwód co w trybie Fizyka laboratorium (hamulec 20 N·m).
  Obsługa myszą: zachowanie z `pointer(type, origin, dir, dy)` łapie klik przed kamerą (gra edytora: `js/engine/play.js`),
  `hover()` — kursor nad urządzeniem. Uruchomienie: START (S2), po rozruchu falownika (0,5 s) przełącznik S3 przez 0 na
  I, prędkość pokrętłem potencjometru R1.
- **Strandbeest** (`strandbeest`, `js/scene/strandbeest.js`; prefabrykat `mech/strandbeest`, rodzina Maszyny; z Tornado.io):
  maszyna krocząca Jansena w świecie brył sztywnych XPBD (`js/behaviors/land/mech/rigid.js`), napędzana wiatrem pogody
  sceny (`world.weatherWind`) i wiatrem trąby i cyklonu (`world.windAt`); idzie wzdłuż swojej osi +x. Opis:
  [`strandbeest.md`](strandbeest.md).
- **Pascaline** (`pascaline`, `js/scene/pascaline.js`; prefabrykat `mech/pascaline`, rodzina Maszyny; z Tornado.io):
  maszyna licząca Pascala — rysik myszą (`pointer`, `hover`), koła i przeniesienia ze styku kapsuł w świecie brył
  (`js/behaviors/land/mech/rigid.js`), czynności Zero i pasek odejmowania. Opis: [`pascaline.md`](pascaline.md).
- **Cięcie kamienia** (`stoneCut`, `js/scene/stone-cut.js`; prefabrykat `workshop/stone-cut`, rodzina Warsztat; z Tornado.io):
  pierwsza osoba przy pile do kamienia na mokro — przebieg sam albo samemu (W / S posuw stołu, spacja połówki do oczu),
  palcami albo w imadle, woda z dysz, rozbryzg, szlam, dźwięk `stonesaw` w miejscu tarczy. Opis: [`stone-cut.md`](stone-cut.md).
- **Wzrost** (`dnaGrow`, `js/scene/genetics.js`; prefabrykat `plants/dna` z polem `dna`, rodzina Rośliny; z Tornado.io):
  roślina z DNA (GrowKit) rośnie od nasiona rok po roku — tempo, pory roku, od nasiona; geny w oknie Właściwości.
  Opis: [`genetics.md`](genetics.md).
- **Maszyna z Warsztatu** (`workshop`, `js/scene/workshop.js`; prefabrykat `mech/workshop`, zasób `machine`, rodzina
  Maszyny): stół z maszyną zapisaną w Warsztacie laboratorium mechaniki. W ▶ Graj działa jak w Warsztacie — ten sam kod
  (`js/behaviors/land/mech/workshop/machine.js`: napęd od silnika, obwód, pompa, zawory i strumień z dyszy, promienie
  światła). Myszą: klik — wyłącznik zasilania, przycisk (wciśnięty, dopóki trzymany), dźwignia zaworu; akcja **Uruchom**
  (klawisz 1) — jak przycisk „Uruchom” Warsztatu (falownik RUN; silnik bez kabla zasilany umownie). Obroty zadane
  i hamulec — z zapisu maszyny. Wiązki i strumień rysowane we współrzędnych świata leżą w grupie, która cofa położenie
  obiektu (stół może stać w dowolnym miejscu i obrocie); poziom wody liczony od blatu w świecie. Bez zasobu — pusty stół
  bez zachowania.
- **Trąba gracza** (`tornado`, `js/scene/tornado.js`; prefabrykat `weather/tornado`, rodzina Pogoda; z gry Tornado.io):
  gracz jest małą trąbą powietrzną (`js/behaviors/land/tornado-player.js`). Rośnie od tego, co zje: R = 1,2 m +
  ∛(zjedzona objętość w m³); zjada rzeczy mniejsze niż 0,6 R i lżejsze niż 30 R³ kg (przedmioty złomowiska, odłamki,
  drzewa), nosi w wirze większe — do 1,8 R i 150 R³ kg, najwyżej 3 + 1,5 R naraz — a lewym przyciskiem myszy rzuca
  najcięższą z nich w cel pod kursorem (pierwsza część budynku na promieniu albo grunt; prędkość 20 + 2 R m/s).
  Wyrywa drzewa sceny (obiekty `plants/*`), gdy R ≥ 0,22 ich wysokości (drzewo staje się bryłą świata zniszczeń).
  Trąba to trąba sceny bazowej sterowana przez zachowanie (`stage.tornadoControl` — wir na miarę: rdzeń R, wiatr
  22 + 4,5 R m/s), więc jej wiatr dostają światy brył sceny: zniszczenie kruszy części budynków (szyby od ~28 m/s, mur
  ~85 m/s), wiatr niesie przedmioty i gruz. W edytorze widać znacznik miejsca startu, w grze — trąbę. Po „Stop”
  drzewa i przedmioty wracają. Linia stanu: promień, wiatr, ile zjadła, ile niesie. Gra udostępnia zachowaniom
  `world.tornadoControl`, `world.camera` i `world.builtOf(id)` (model obiektu — drzewa); zachowanie z `view: { dist,
  height }` ustawia kamerę za graczem na starcie (`js/engine/play.js`). Szybki przedmiot (od 7 m/s — rzucony, niesiony
  wiatrem) uderza w części budynków (DestructKit `collide`; odłamki i przedmioty — jeden świat brył). Gotowa scena: **Tornado nad Warszawą**.
- **Plac budowy** (`build`, `js/scene/building.js`; prefabrykat `building/site`, rodzina Materiały budowlane; z laboratorium
  materiałów budowlanych): płyta fundamentowa 8 × 8 m (15 cm nad gruntem), na niej mur z zasobu `masonry` (bez zasobu —
  pusta płyta). W ▶ Graj gracz buduje dalej tym samym kodem co laboratorium (plac budowy
  `js/behaviors/land/building/site.js`: wskazywanie, duch elementu, lica z tynkiem, narzędzia): akcje 1…8 — cegła (pełna,
  cała), deska (sosna 25 × 150 mm, 2 m), posadzka (gres 60 × 60), tynk (paca, 10 mm), wygładzanie, papier ścierny, farba
  (#efe9dc), usuń; R — obrót o 90°, F — deska na sztorc; klik — postaw (zielony duch — można, czerwony — nie, powód
  w linii stanu), przeciąganie po licu muru — praca narzędziem. Tynk wiąże i schnie w czasie gry przyspieszonym 600 razy
  (domyślne przyspieszenie laboratorium: 1 s = 10 min). Po „Stop” płyta wraca do muru ze sceny. Linia stanu: narzędzie,
  elementy, cegły, m² tynku i farby. Sygnał dla reguł: `wet` (mokry tynk albo farba).
- Nowe zachowanie: plik w `js/behaviors/<środowisko>/` (fizyka, bez sceny) i adapter tutaj.

### Wywrotki i wysypisko (`dumpsite.js`)

- `tipper` — śmieciarka wywrotna (`road/garbage`) sterowana przez gracza: W / S, A / D, ↑ / ↓ skrzynia, R / F klapa,
  ← / → płyta wypychająca (`js/behaviors/land/tipper.js`, wspólny świat przedmiotów).
- `dumpsite` — na nasypie (`structures/embankment`): śmieciarki bez zachowania (`behavior: ''`) jadą po kolei —
  z postoju z boku osi łukiem na oś, cofanie do krawędzi (zawias skrzyni tuż za krawędzią), klapa, wywrót, płyta,
  odjazd; kierowca to pościg za punktem po torze, tymi samymi siłami co gracz. Kamera gry stoi na nasypie.
- Grunt z modeli: model z `kit.ground` (`heightAt(x, z)` w układzie modelu, `bounds`) podnosi grunt sceny w grze
  (`js/engine/play.js` — teren albo model, wyżej wygrywa): koła, przedmioty, chodzenie. Gotowa scena „Wysypisko na skarpie”
  (`js/scene/ready/tipping-site.js`).

## API sceny (`api.js`)

`createSceneApi({ store, prefabs, behaviorsFor, lights, assets, hooks })` → `{ run(polecenie | lista | tekst JSON), commands }`.
Polecenia (`help`, `describe`, `prefabs`, `assets`, `add`, `set`, `materials`, `move`, `remove`, `env`, `select`, `new`, `load`,
`check` — lekarz sceny, [doctor.md](doctor.md), `effect` — efekt z laboratorium efektów ([`../labs/effects.md`](../labs/effects.md)), `ui` — UI gry w czasie gry, `play`, `stop`, `act`, `actions`, `events`, reguły gry — `rules`, `rule`, `signals`, `vars`, [rules.md](rules.md)) i przykłady: [`../../editor/README.md`](../../editor/README.md), „API dla AI”.

- Wynik: `{ ok: true, cmd, … }` albo `{ ok: false, cmd, code, field?, error }` — `code` ze stałej listy `CODES`
  (`help` → `codes`), `field` — pole polecenia; `error` mówi, co jest dozwolone.
- Paczka `{ commands, dry, atomic }`: `dry` — na kopii sceny (`store.trial`), wynik z `changes` i `check`; `atomic` —
  wszystko albo nic (`store.atomic`: stan, wybór i historia sprzed paczki). Bez tych metod magazynu — `not-available`.
- Dziennik: każde `run()` → wpis `{ n, at, before, after (sceneHash), input (z nadanym `id` / `uid`, `load` — ze sceną
  po sprawdzeniu), result: { ok, failed? }, sync? (stan sceny przed wpisem: zmiana poza API albo punkt kontrolny co 100
  wpisów), live?, opaque? }`; najwyżej 600 wpisów. Polecenia `journal` (`last`, `clear`) i `replay` (`data`, `dry`,
  `from`) — tylko pojedynczo, nie w liście; w JS także `api.journal(opts)`, `api.replay(dane, opts)`. Odtwarzalność:
  `add` przyjmuje własne `id` (kod `id-taken`, gdy zajęte), `new` — `uid`.
- Sprawdza: model istnieje, zachowanie pasuje do modelu, liczby, oświetlenie, nazwa zasobu; obiekt po `id` albo
  jednoznacznej `name`.
- Lista poleceń to jeden krok cofania (`hooks.group`); w czasie gry polecenia zmieniające scenę są odrzucane.
- `hooks`: `build(fn)` (zmiana, po której trzeba zbudować modele), `group(fn)`, `play()`, `stop()`, `playing()`,
  `act(obj, action, on)`, `actionsOf(obj)`, `events(n)` (szyna zdarzeń), `check(opts)` (lekarz sceny), `gameUI()` (UI gry w czasie gry),
  `signalsOf(obj)`, `signalStates(obj)`, `rulesState()` (reguły gry). W grze (`js/engine/play.js`) reguły wykonują
  polecenia gry (`ui`, `effect`, `sound`, `music`, `act`, `camera`) przez to samo API z hakami gry.

## Dźwięk w scenie (`sounds.js`)

- Pole obiektu `sound`: gotowy dźwięk SfxKit (`fire`, `engine`, `bird`…), gotowe tło miejsca (`forest`, `park`,
  `seaside`, `storm`, `night`, `campfire`) albo zasób `sound` / `ambience` z laboratorium efektów dźwiękowych; '' — bez.
  W ▶ Graj gra w miejscu obiektu i idzie za nim (jednorazowe — co kilka sekund). Okno Właściwości: lista **Dźwięk**;
  API: `set { sound }`; lekarz sceny: brakujący zapisany dźwięk.
- **Zasięg** (`soundRange`, m): odległość pełnej głośności; dalej cichnie (ok. 8,5 × dalej — 10%). Bez pola —
  domyślny rodzaju dźwięku (`rangeOf`: SfxKit `REF`, tło miejsca 15 m). Edytor pokazuje go przy zaznaczonym obiekcie
  dwiema kulami (wewnętrzna — pełna głośność, zewnętrzna — 10%, `editor/js/world/sound-range.js`), suwak **Zasięg
  dźwięku** w oknie Właściwości; API `set { soundRange }` (0 — domyślny).
- Dźwięki modeli (drzwi, właz, podwozie — `onSound`) w ▶ Graj: `sounds.model(e)` ([../audio/README.md](../audio/README.md)).
- **Muzyka** (`js/scene/music.js`): `env.music` w ▶ Graj, `env.musicAction` po głośnych zdarzeniach (wybuch, strzał,
  rozbicie) przez 20 s; polecenie API `music`.
- **Zmienna pogoda** (`js/scene/weather.js`): gdy światło sceny (`env.light`) to zasób „weather” z włączoną zmienną
  pogodą (pole `cycle` z laboratorium wyglądu), w ▶ Graj pogoda sama się zmienia (`js/envs/sky/weather-cycle.js`:
  tabela przejść, fronty, ziarno), zaczynając od pogody zasobu; pora dnia i słońce zostają z zasobu. Edytor podaje
  liczby niebu i światłu co 0.5 s (`world.setWeather`); po Stop — pogoda z zasobu.
- Silniki z zachowań (`ENGINES`): jazda (biegi), okręt, mała jednostka, lot, przeładowarka — dźwięk silnika z obrotami
  i obciążeniem z prędkości i dźwigni; łaziki i nurek — buczenie napędu elektrycznego; ciąg w próżni i lądowanie —
  huk ognia z mocą; rozbicie — wybuch.
- Efekty: strzały statków (ShipKit `onShot`, przez `world.onShot`), wybuch statku (`onDamage` „blast”), zdarzenie
  `effect` (`EFFECT_SOUNDS`: strzał, przebijak, wybuch, odłamki, piorun); polecenie API `sound { sound, at }`.
- Głośność z odległością: każdy rodzaj ma swoją odległość pełnej głośności (wybuch 40 m, strzał 25 m, silnik 10 m,
  ognisko 6 m…); słuchacz — kamera.

## Zdarzenia (`js/core/events.js`)

Szyna zdarzeń silnika: `createEvents({ log })` → `on(name, fn)` (zwraca wypisanie), `once`, `emit(name, data)`,
`history(n)`; `'*'` — każde zdarzenie. Moduły nie wołają się nawzajem: jeden wysyła, inne słuchają.

| Zdarzenie | Dane | Kto wysyła | Kto słucha |
|---|---|---|---|
| `action` | `{ object, name, action, on? }` | gra w edytorze (klawisze 1…9 i 0 — dziesiąta akcja), API `act` | zachowanie obiektu (`run.act`: model ShipKit `act`), dziennik konsoli |
| `phase` | `{ phase: 'menu' \| 'playing' \| 'paused' \| 'ended' \| 'off', from }` | gra (`js/engine/play.js`: menu startowe UI gry, pauza, koniec z reguł, Stop) | dziennik konsoli |
| `signal`, `rule`, `var`, `win`, `lose` | sygnał zachowania `{ object, name, signal, on }`; reguła `{ name, why }`; liczba gry `{ var, value }`; koniec `{ text, rule, vars }` | gra, reguły gry ([rules.md](rules.md)) | reguły, dziennik konsoli, API `events` |
| `save`, `load` | zapis `{ slot, label }`; wczytanie `{ slot, label, warnings }` | gra (`js/engine/play.js`: UI gry, F5 / F9, reguła `save`, zapis automatyczny, API) — [save.md](save.md) | dziennik konsoli, API `events` |
| `effect` | `{ kind \| asset, from?, to?, at?, dir?, path? }` (punkty w metrach) | API `effect` | świat edytora rysuje efekt (EffectKit, [`../labs/effects.md`](../labs/effects.md)), dźwięk efektu (`sounds.js`), dziennik konsoli |

Zachowanie z akcjami podaje `actions()` → `[{ id, label, kind: 'trigger' | 'toggle', on }]` i `act(id, on)`; dziś
„ciąg w próżni” (akcje ShipKit: ogień, skan, druk, wyłączenie, zniszczenie i własne statku).

## Zasoby z nazwą (`assets.js`)

Ustawienia zapisane w laboratorium pod nazwą (`localStorage["gameLab.assets.v1"]`, `{ rodzaj: { nazwa: dane } }`);
scena trzyma tylko nazwę. Inna karta widzi zmianę od razu (`onAssetsChange`).

| Rodzaj | Laboratorium | Pola |
|---|---|---|
| `sea` | woda ([`../labs/water.md`](../labs/water.md)) | `Hs`, `Lp`, `chop`, `spread`, `n`, `dir`, `deep`, `scatter`, `shine`, `ripples`, `crest`, `reflect` |
| `land` | ląd ([`../labs/land.md`](../labs/land.md)) | `map` (ustawienia terenu LandKit; `map.planet` — grunt planety BodyKit, `js/envs/land/planet.js`), `water` (wody i biomy RegionKit) |
| `weather` | wygląd ([`../labs/look.md`](../labs/look.md)) | `weather`, `coverage`, `density`, `scale`, `haze`, `wind`, `rain`, `vis`, `lightning`, `time`, `sunEl`, `sunAz`, `moon`, `conditions` |
| `look` | filtry ([`../labs/filters.md`](../labs/filters.md)) | profil potoku kamery (`LOOK_DEFAULTS` w `js/render/sea/look.js`); dawny klucz `gameLab.lookProfiles.v1` przenosi się sam |
| `sky` | ciała niebieskie ([`../labs/bodies.md`](../labs/bodies.md)), Niebo | wszystkie liczby nieba BodyKit (mgławice, pas, pył, gwiazdy, barwy, ziarno) |
| `ui`, `uiskin` | UI gry ([`../labs/gameui.md`](../labs/gameui.md)) | definicja `gamelab-ui`; skórka: `base`, `tokens`, `sounds` |
| `sound`, `ambience` | efekty dźwiękowe ([`../labs/sound-effects.md`](../labs/sound-effects.md)) | dźwięk: `sound`, `params`, `gain`; tło: `layers`; w scenie pole `sound` obiektu |
| `music` | muzyka ([`../labs/sound.md`](../labs/sound.md)) | `label`, `params` (ustawienia MusicKit: nastrój albo piosenka); w scenie `env.music`, `env.musicAction` |
| `voice` | mowa ([`../labs/sound-speech.md`](../labs/sound-speech.md)) | opis VoiceKit (`mode`, `lang`, `voice`, `rate`, `pitch`, `hz`, `size`, `speed`, `melody`, `breath`, `fx`); głos postaci w UI gry |
| `tree` | drzewka ([`../labs/trees.md`](../labs/trees.md)) | definicja `gamelab-tree`: gałęzie, węzły, punkty, widok, tło, notatki |
| `image` | sztuka ([`../labs/art.md`](../labs/art.md)) | opis obrazu ArtKit (temat, technika, ziarno, powierzchnia, konwersje…), malowany od nowa tam, gdzie potrzebny |
| `material` | materiały ([`../labs/materials.md`](../labs/materials.md)) | opis MatKit |
| `plant` | rośliny ([`../labs/plants.md`](../labs/plants.md)) | `species`, `seed`, `size`, `detail`, `season`; w scenie pole `asset` obiektu `plants/<gatunek>` |
| `cave` | jaskinie ([`../labs/caves.md`](../labs/caves.md)) | ustawienia CaveKit (`seed`, `length`, `branches`, `width`, `winding`, `chambers`, `rough`, `cell`, `drips`, `rubble`, `lakes`, `lava`, `rock`, `wet`, `relief`); w scenie pole `asset` obiektu `caves/cave` albo `env.cave` podziemia |
| `effect` | efekty ([`../labs/effects.md`](../labs/effects.md)) | `kind`, `scale`, `values` (liczby EffectKit); w scenie polecenie API `effect` |
| `building` | miasto ([`../labs/city.md`](../labs/city.md)) | opis CityKit: `type`, `seed`, `footprint`, `front`, `floors`, `floorH`, `groundH`, `wall`, `bay`, `module`, `window`, `ground`, `bands`, `balcony`, `roof`, `lit`, `landmark` (budynek Warszawy z OpenStreetMap); w scenie pole `asset` obiektu `city/<rodzaj>` |
| `blocks` | bloki ([`../labs/blocks.md`](../labs/blocks.md)) | `shape`, `radius`, `voxel`, `seed`, `text`, `layers`, `mats` (opisy MatKit bloków stałych), `matRefs` (wybór w laboratorium); w scenie pole `asset` obiektu |

- Funkcje: `listAssets(kind)`, `getAsset(kind, name)`, `saveAsset(kind, name, data)` (tylko pola rodzaju),
  `removeAsset`, `onAssetsChange(f)`.
- Zasoby są w tej przeglądarce: scena z nazwą zasobu, którego tu nie ma, pokazuje ustawienie domyślne i ostrzega.
- Nowy rodzaj: wpis w `ASSET_KINDS` (pola, laboratorium), zapis w laboratorium, wybór w edytorze i w `env` API.
- Zasób modelu (nie środowiska): prefabrykat dostaje `assetKind`, a `build({ asset })` — dane zasobu; obiekt wskazuje go
  polem `asset` (okno Obiekt w edytorze, `add` / `set` w API). Edytor przebudowuje model, gdy zmieni się nazwa albo
  zasób zostanie zapisany na nowo; brakujący zasób — model domyślny i błąd lekarza sceny `missing-asset`.

## Kosmos (`space.js`)

Kity ze Space (ShipKit, BodyKit z niebem, SystemKit z gotowymi tłami) są pisane pod globalne THREE, więc ładują się
dopiero, gdy scena ich potrzebuje: `loadSpace()` importuje `js/core/three-global.js`, potem kity po kolei;
`spaceReady()` mówi, czy są. Prefabrykat z `needs: 'space'` czeka na nie (edytor: karta ładowania), powierzchnia
`space` tak samo. Wszystkie wartości `needs` (`space`, `human` — dane Człowieka III) i ich wczytywanie są w `js/scene/needs.js`:
`needReady(id)`, `loadNeed(id)`, `missingNeeds(obiekty)`. Gotowe tła: `skyPresets()` (z `SystemKit.SKIES`); w `env.sky` z przedrostkiem `preset:`.
MarineKit (roboty morskie, rodzina `marine`), VehicleKit (łaziki, rodzina `rovers`) i BaseKit (moduły bazy, rodzina `base`) ładują się razem z kitami ze Space. Statki ShipKit: jednostka = 1 m, dziób obrócony na +Z (`makeGameHolder` w skali 1); `tick(t, dt)` — światła
i silniki na postoju. Liczby ruchu (`SPACE_NUMBERS` w `behaviors.js`) są założone.

## Scena bazowa laboratoriów (`js/scene/stage.js`)

`stage.tornadoControl` — trąbą sceny steruje laboratorium (tryb Destruction laboratorium miasta): `drive(wir | null)`,
`step(dt, at, { camera, groundAt, isWater, light })` → stan, `release()` (znów pogoda), `state`; `stage.resetTornado()` —
trąba z pogody od miejsca startu (▶ Graj i Stop w edytorze).

Edytor i laboratoria (filtry, wygląd, ląd, woda, pojazdy: kosmos, woda, ląd; skały, przedmioty, efekty · ląd, mechanika,
budowle, rośliny; laboratoria z własnym rendererem przez `js/labs/shared/lab-stage.js`) stoją na tej samej scenie: niebo
SkyKit, słońce i światło rozproszone, mgła, morze WaterKit, płaski grunt albo teren LandKit z wodami RegionKit, mapa
otoczenia z nieba. Płaski grunt to trawa MatKit (gotowy materiał „Grass”, kafelek 3 m, UV w metrach; właściciel, 2026-12-18 —
wcześniej jednolita zieleń) z dużą zmiennością w położeniu świata (szum ok. 25 i 90 m w shaderze gruntu: jaśniejsze
i ciemniejsze, bujniejsze i suchsze łany) — powtarzania kafelka nie widać z daleka.

- `createStage(renderer, scene, opts)`; `opts`: `envEvery` (odświeżanie mapy otoczenia, 0,3 s), `skyRadius` (4000 m),
  `seaRadius` (6000 m), `clouds` (dryf chmur [x, y]), `shiftSpeed` (przesuwanie fal, 4 m/s), `fogHeight` (mgła rzednie
  z wysokością kamery), `seaBothSides` (morze widać też spod wody). Kopuła nieba `stage.sky` (np. schowana pod wodą).
- Powierzchnia `'ground'` — płaski grunt także przy terenie: teren, roślinność i skały schowane, zostają (laboratorium
  roślin, widok Okaz); `stage.surface` — bieżąca.
- Płycizny z wysokości modelu bez terenu `setShore({ heightAt, bounds, depth, margin, res } | null)`: wysokości budowli
  i dna wypalone w teksturę, morze czyta je jak teren (płycizny, przybój, spokojniejsza woda za falochronem); poza
  obszarem otwarte morze; przy terenie nie działa (laboratorium budowli); `stage.shore` → mapa albo null.
- Powierzchnia `setSurface`, niebo `setSkyMode`, światło `setLight(id | pogoda)`, morze `setSea(zasób)`, ląd
  `setLand({ map, water })` albo `setWorld(T)` (świat już wygenerowany), kadłub wycięty z wody `setShip`.
- Trąba powietrzna / tornado z pogody (pole `tornado` światła: `{ on, strength, kind }`; zmienna pogoda — w burzy):
  `stage.tornado` → `{ x, z, kind, vmax, rc }`, wiatr w punkcie `stage.windAt(x, y, z, out)` (m/s) — zachowania w ▶ Graj
  (`world.windAt`, [`../behaviors/README.md`](../behaviors/README.md)); wiatr pogody przy gruncie `stage.weatherWind(out)`
  (siła z pola `wind`, kierunek jak dryf chmur i roślinność; przy cyklonie zero — ten jest w `windAt`) — w zachowaniach
  `world.weatherWind(out)` (Strandbeest).
- **Bieg potoków** ([`../labs/land.md`](../labs/land.md), „Streams”): `stage.streams` i `stage.streamAt(x, z, max)`, w zachowaniach
  `world.streams` i `world.streamAt` — same dane, liczone przy pierwszym pytaniu; bez terenu `null`.
- **Woda w potokach, wodospady i rozlewiska**: pole `water.streams: true` lądu albo `stage.setStreamWater(true)`. Koryto jest wcięte w grunt także dla kół
  i stóp (`terrainAt`), a `waterAt`, `waterLevel` i `isWater` znają wodę w potokach; `stage.brookAt(x, z)` — jej lustro albo `null`.
- **Wulkan** ([`../labs/land.md`](../labs/land.md), „Volcano”): pole `volcano` lądu albo `stage.setVolcano({ on, rate, hours, pace, gas, ash })`; lawa podnosi grunt
  (`terrainAt`), `stage.lavaAt(x, z)` mówi, jak gruba i gorąca jest w miejscu. W ▶ Graj zaczyna od stanu z ustawień, zapis gry pamięta jej czas.
- **Stan środowiska** ([`conditions.md`](conditions.md)): `stage.setConditions(stan | null)`, `stage.conditions`,
  przyczepność kół w miejscu `stage.gripAt(x, z)`; w zachowaniach `world.conditions` i `world.gripAt`. Włącza go pole
  `conditions` zasobu „weather”.
- Cyklon z pogody (pole `cyclone` światła, `js/envs/sky/cyclone.js`): pogoda z położenia sceny względem środka (pasma,
  ściana oka, oko), niebo cyklonu (pasma nad głową, ściana oka z oka — `js/envs/sky/cyclone-sky.js`), wiatr cyklonu
  w `stage.windAt` (z porywami), chmury z wiatrem (`windDir`); `stage.cyclone` → `cycloneAt` (strefa, wiatr, odległość).
  W ▶ Graj cyklon idzie dalej (`js/scene/weather.js`, pierwszeństwo przed zmienną pogodą).
- Roślinność na terenie `setVegetation(zasób „vegetation” | null)` (`js/models/plants/vegetation.js`): gatunki z biomów
  terenu (północny, równiny, pustynia), miejsca z gruntu (woda, wysokość, nachylenie) — reguły laboratorium roślin;
  lasy w kafelkach 256 m w promieniu `radius` wokół kamery (to samo ziarno i kafelek — te same rośliny), pełne modele
  blisko, impostory dalej, trawa wokół kamery; światło, mgła i wiatr ze sceny (drzewa bujają się, a liście i trawa drgają z siłą wiatru
  pogody — pełna przy 24 m/s — i w jego kierunku: wiatr cyklonu albo kierunek dryfu chmur). W edytorze — `env.vegetation` (tylko na
  terenie z zasobu lądu); `stage.vegetation` → liczby (rośliny, blisko, daleko, kafelki, trawa, `species` — według
  gatunku). Zmiana samych `lod`, `impostors`, `season` — w miejscu. Wiatr roślin z laboratorium
  `setVegetationWind(m/s, kierunek°)` (null — znów wiatr pogody).
- Skały na terenie `setRocks(zasób „rocks” | null)` (`js/models/rocks/rockfield.js`): rodzaj z biomu, miejsce z nachylenia
  (głazy na zboczach, piarg pod stromiznami, otoczaki na plażach), każdy kamień inny; kafelki 128 m do 600 m, piarg do
  ~220 m. W edytorze — `env.rocks` (tylko na terenie z zasobu lądu); `stage.rocks` → liczby (kamienie, kafelki, warianty).
- Morze przy terenie zna teren (płycizny, przybój, barwy i prądy wód, lód, olej); fale powtarzają się co rozmiar mapy.
- Ląd z planety (`T.atmo`): niebo dzienne w odcieniu jej atmosfery (`tintAtmosphere` w `setLight`); bez atmosfery
  `stage.airless` — strona daje niebo kosmosu; planeta bez mórz (`T.noSea`) — bez wody wokół wycinka.
- Kosmos: słońce w scenie (`bodies/sol`) jest źródłem światła — `stage.aimSun(dir)`, ciała dostają `sunPos`
  (`tick(t, dt, { sunPos })`); czarna dziura i słońce — efekty kosmosu potoku kamery (`js/render/space-fx.js`).
- Kosmos: `setSurface('space')` i `setSkyMode('space')`, odbicia `setSpaceEnvironment` (mapa ShipKit), niebo daje
  strona (ciało nieba BodyKit — edytor, pojazdy · kosmos).
- Laboratorium z własną wodą albo gruntem (woda: warianty A i B; pojazdy · woda: zwykła tafla; pojazdy · ląd: zwykły grunt) wyłącza morze sceny
  (`setSurface('none')`) i bierze z niej tylko niebo, światło i mgłę.
- Klatka: `update(dt, camera)` albo osobno `tick(dt)` (czas, fale, chmury) i `follow(camera)` (niebo i morze za
  kamerą, teren, mgła, mapa otoczenia) — laboratorium z własną kamerą ustawia ją między nimi.
