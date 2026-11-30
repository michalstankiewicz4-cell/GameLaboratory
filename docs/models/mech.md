# Elementy maszyn — MechKit i ControlKit (`js/models/mech/`)

Z Tornado.io (przeniesione 2026-11-26). Oglądane w laboratorium mechaniki ([`../labs/mechanics.md`](../labs/mechanics.md)).
Każdy element obrotowy jest budowany wzdłuż lokalnej osi +x: część stała w grupie, część wirująca w `userData.spin`
(`spin.rotation.x` = kąt). Element nie wie, w jakim napędzie jest — kąty podaje zachowanie
(`js/behaviors/land/mech/`: `drive.js` — napęd kinematyczny z portami, `physics.js` — fizyka XPBD na kątach,
`contact.js` — zderzenia zębów, `circuit.js` — obwód elektryczny; środowisko ląd).

## MechKit (`mechkit.js` — wejście; części)

| Plik | Co |
|---|---|
| `base.js` | materiały (MatKit), dane fizyczne części (`PHYS`, `G_MAT`, `MOTOR_ELEC`), `planetPhase`, narzędzia geometrii |
| `teeth.js` | zarys ewolwentowy (`involuteOutline`), bryły zębów (`toothHulls`, `convexParts`, `ringHulls`), koło łańcuchowe wg ISO 606 (`sprocketOutline`, `sprocketHulls`) |
| `gears.js` | `gear`, `ringGear`, `sprocket` |
| `loops.js` | `pulley`, `loopPath`, `chainDistance`, `chainLoop`, `beltLoop` |
| `shafts.js` | `shaft`, `pillowBlock`, `jawCoupling`, `flangeCoupling`, `yoke`, `cross` |
| `units.js` | `motor` (`MOTORS`), `housing` (otwory na łożyska `bores`), `tubeHousing` (otwór w deklach `hole`), `planetary`, `discBrake` |
| `motion.js` | zamiana ruchu: `rack` (listwa zębata), `slider` (suwak w prowadnicy, opcjonalnie z listwą), `conRod` (korbowód, `pose(A, B)`), `leadScrew` (śruba kulowa / trapezowa), `screwNut` (nakrętka z wózkiem); części przesuwne w `userData.slide`, oś w `slideAxis` |
| `fasteners.js` | `bolt` — śruba ISO 4017 z podkładką, klasa 8.8 (napięcie wstępne `Fp`, tarcie złącza `mu`; trzpień `doctorOk = 'clash'`); złącza gwintowe (z Tornado.io, 2026-11-30): `METRIC` i `BOLT_CLASSES` (ISO 261, 4014, 4017, 4032, 7089), `threadGeometry` gwint metryczny, `hexGeometry`, `hexBolt`, `hexNut`, `washer`, `finishes`; dokręcanie z napięciem wstępnym — zachowanie `land/mech/bolted-joint.js` |
| `bearings.js` | `rollingBearing` — kulkowe, walcowe, stożkowe, wzdłużne, igiełkowe, tuleja ślizgowa (`BEARINGS`: nośności, prędkość graniczna, tarcie, trwałość L10, koszyk) |

Porty w danych części (`userData.ports`: nazwa, dziedzina `DOMAIN` — obrót, przesuw, prąd, sygnał, płyn, światło — i złącze);
`drive.connect` sprawdza złącza (`COMPAT`, zamiana ruchu `CONVERT`). Wały mają wpusty tylko pod piastami (`setKeys`),
oprawy łożysk i silnik — miejsca śrub (`userData.mounts`).

## Pozostałe kity (`js/models/mech/`, z Tornado.io, 2026-11-28)

| Folder / plik | Co |
|---|---|
| `common.js` | wspólne materiały i pomocniki nowych kitów (język podpisów `EN`, tekstury z płótna, naklejki, tworzywa, poświaty) |
| `clock/` | ClockKit (`index.js`): `wheels.js` koła zegarowe, `escapement.js` wychwyt Grahama z kotwicą, `springs.js` sprężyny (naciskowa, spiralna w bębnie, skrętna), `ratchet.js` zapadka, `flywheel.js` koło zamachowe, `dial.js` tarcza, `regulator.js` zegar — regulator |
| `mechanisms/` | `lever.js` dźwignia (rodzaje 1–3), `latch.js` zatrzask z wyzwalaczem |
| `power/` | `battery.js` akumulator (AGM, NMC, LiFePO4) |
| `relays/` | `timer.js` przekaźnik czasowy, `signal.js` przekaźnik sygnałowy w gnieździe |
| `regulators/` | `pid.js` regulator PID, `governor.js` regulator odśrodkowy Watta |
| `sensors/` | `inductive.js` czujnik indukcyjny, `encoder.js` enkoder, `optical.js` bariera optyczna |
| `fluid/` | FluidKit (`index.js`): `pipes.js` rury i węże (także przezroczysty), `supply.js` źródła, `pumps.js` pompy (zębata, tłokowa, odśrodkowa), `valves.js` zawory i rozdzielacz, `cylinder.js` siłownik, `tanks.js` zbiorniki, `instruments.js` przyrządy, `conveyor.js` przenośnik, `util.js` materiały cieczy i pomocniki |
| `optics.js`, `optics/` | OptiKit: `optics.js` lustro; `optics/` (`index.js`): `lens.js` soczewki, `prism.js` pryzmaty, `mount.js` słupek z podstawą i materiały optyczne, `sources.js` laser i LED, `receivers.js` fotodioda i ekran, `standing-mirror.js` lustro stojące obrotowe 1,5 m z odbiciem na żywo (`Reflector` z `vendor/three/addons/objects/`) |
| `workshop/` | Warsztat (rozbiór laboratorium mechaniki, 2026-11-30): `catalog.js` katalog części stołu (napęd, przesuw, prąd, płyn, światło — `build(params)`), `parts.js` stół, część z katalogu, osie, łańcuchy, pasy i korbowody, `buildMachine(zapis)` — maszyna z zapisu (prefabrykat `mech/workshop` w scenie), `links.js` kable i węże po blacie; `common.js` ma też `T(pl, en)` — tekst w języku strony |
| `video/` | (z Tornado.io, 2026-11-30, `index.js`) `camera.js` kamera na statywie, `monitor.js` monitor; obraz z kamery na żywo — `js/render/video/feed.js` |

Zachowania tych kitów: `js/behaviors/land/mech/` (`escapement.js`, `sensors.js`, `signal.js`, `timer-relay.js`, `pid.js`,
`governor.js`, `relay.js`, `latch.js`, `battery.js`, `fluid.js`, `hydraulics.js`, `hydraulic-axis.js`, `conveyor.js`,
`fountain.js`, `optics.js`, `raytrace.js`; Warsztat: `workshop/electric.js` obwód, `workshop/fluid.js` przepływ,
`workshop/optics.js` promienie na stole). Wygląd: LiquidKit `js/render/fluid/liquid.js` (ciecze, struga, krople),
wiązki światła `js/render/optics/beams.js`.

## ControlKit (`controls.js`)

Sterowanie i zasilanie obsługiwane na modelu (części z `userData.control`, `api.press / release / drag / tick`): obudowa,
wyłącznik, potencjometr, przycisk 22 mm, falownik z pokrętłem, grzybek bezpieczeństwa, lampka, przełącznik wyboru,
wyłącznik krańcowy, stycznik, przewód, kabel wielożyłowy, źródło zasilania AC / DC (umowne).

## Dane fizyczne i elektryczne części (przeniesione razem z modelami)

Każda część niesie swoje dane — laboratorium tylko je czyta i dokłada geometrię połączenia oraz schemat instalacji.

- **MechKit** (`js/models/mech/mechkit.js`): `userData.phys` z tabeli `PHYS` — zazębienie (`c` sztywności zęba, `zeta`,
  `eta`, pocienienie zęba `thin`·m → `luz`), wał (`G` wg materiału z `G_MAT`, gotowe `k = G·π·d⁴/(32·L)`), gwiazda
  sprzęgła kłowego (`k` wg twardości), sprzęgło kołnierzowe, łańcuch (`EA`), pas (`EA`, napięcie wstępne `F0`, `mu`,
  kąt rowka, tarcie kinetyczne, pełzanie), przegub Cardana (na krzyżaku), przekładnia planetarna (na koronie i na
  zestawie), łożysko (`drag`). Masa `mass` i bezwładność `J` — jak dotąd. Silnik: `userData.elec` z `MOTOR_ELEC`
  (sprawność, cos φ, prąd znamionowy `In` z mocy, prąd i straty biegu jałowego, napięcie, częstotliwość).
  Faza przekładni planetarnej: `planetPhase(zs, zp, zr, n)` — wspólna dla `planetary()` i laboratorium.
- **ControlKit** (`js/models/mech/controls.js`): `userData.elec` — stycznik (napięcie cewki, progi zadziałania /
  odpadania, czas, moce cewki, styki z numerami zacisków), falownik (sprawność, pobór jałowy, cos φ wejścia,
  napięcie, 24 V na wejścia DI, próg wejścia, AI 0–10 V, rozruch), lampka (napięcie, moc, próg świecenia), przyciski,
  grzybek, przełącznik (styki wg EN 60947), wyłącznik (bieguny, prąd), potencjometr (rezystancja), źródło (napięcie,
  fazowe, częstotliwość, układ sieci). Kabel: `R` żyły, długość, masa.
- **Zachowania** (`js/behaviors/land/mech/`): `drive.js` (sprawność połączenia z `phys.eta` części, która je tworzy),
  `physics.js`, `contact.js`, `circuit.js` — bez stałych części.
- **Zestaw „Układ silnika”** (dane tej maszyny, nie części; właściciel, 2026-11-27 — z laboratorium do modeli):
  `js/models/mech/assemblies/engine-layout/` — `machine.js` (rozmieszczenie na łożu, połączenia portów w napędzie),
  `installation.js` (regulator, urządzenia, kable z długościami z ułożenia, lista połączeń zacisków), wejście
  `engine-layout.js` (`buildEngineLayout({ hall })`). Fizyka układu (luz ze stref brył zębów, sztywności, łańcuch, pas,
  łożyska, krok klatki, śruby mocujące i luźne części, siły promieniowe w łożyskach) — zachowanie
  `js/behaviors/land/mech/engine-layout.js` (`createEngineLayoutPhysics({ mc })`); mocowania (śruby `boltG`, lista
  `FIXT` z rolami części: silnik, obudowa przekładni planetarnej, wspornik zacisku) są w modelu `machine.js`.
  Korzystają z nich laboratorium mechaniki i scena (`js/scene/mechanics.js`). W laboratorium zostały: okno Opis,
  kontrole brył zderzeń i hitboksy (`js/labs/mechanics/physics-mode.js`).
