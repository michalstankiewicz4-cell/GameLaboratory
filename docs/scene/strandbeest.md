# Strandbeest w scenie (`js/scene/strandbeest.js`)

Maszyna krocząca Theo Jansena w skali plażowej, napędzana wiatrem — z poligonu Tornado.io (tam osobne laboratorium
Strandbeest, poligon 0.48). U nas scena edytora (właściciel, 2026-12-18: składa się z modeli, więc to scena,
nie laboratorium): gotowa scena **Strandbeest** (`editor/js/scenes/strandbeest.js`), prefabrykat `mech/strandbeest`,
zachowanie `strandbeest`. Ruch wynika z dynamiki brył sztywnych — nic nie jest ustawiane kątem ani liczone z geometrii
kroku.

## Pliki

- `js/models/mech/linkage/strandbeest.js` — dane bez Three.js: noga Jansena (`JANSEN`, `legPose(θ)` — tylko do złożenia
  przed startem fizyki), `buildStrandbeest({ scale, ground })` → bryły (masa, tensor bezwładności, środek, rury,
  hitboksy), sworznie, łopaty wirników.
- `js/models/mech/linkage/strandbeest-mesh.js` — wygląd: rury PCV z tulejkami, stalowe sworznie i osie, gumowe stopy,
  łopaty z blachy aluminiowej, tarcze ze sklejki (MatKit); podgląd hitboksów.
- `js/behaviors/land/mech/rigid.js` — ogólny silnik brył sztywnych XPBD (Müller i in. 2020) bez Three.js: bryły, sworznie
  (dwa punkty styku na osi otworu), styk hitboksów z gruntem z tarciem statycznym i kinetycznym, opór w sworzniach;
  także styk kapsuł bryła–bryła, sprężyny w sworzniach i uchwyt punktu (pod Pascaline). Trzeci silnik brył obok
  przedmiotów (`land/items.js`) i odłamków (`land/destruct/physics.js`) — `TODO.md`, „Wspólny silnik brył sztywnych”.
- `js/behaviors/land/mech/strandbeest.js` — maszyna w świecie brył: wiatr na paskach łopat Savoniusa i na rurach.
- `js/scene/strandbeest.js` — prefabrykat (maszyna złożona na płaskim gruncie) i zachowanie w ▶ Graj.

## W scenie

- **Wiatr:** pogoda sceny — siła z pola `wind` (laboratorium wyglądu, zasób pogody), kierunek jak dryf chmur i roślinność
  (`stage.weatherWind`, w zachowaniach `world.weatherWind(out)`), plus wiatr trąby i cyklonu (`world.windAt`). Scena
  przynosi zasób pogody „Strandbeest wind” (zachmurzenie, wiatr 8 m/s).
- **Kierunek:** maszyna idzie wzdłuż swojej osi +x; obrót obiektu (wokół pionu) ustawia ją względem wiatru — w scenie
  153,43°, z wiatrem. Pod wiatr się cofa (tak jak na poligonie).
- **Grunt:** teren sceny (`world.terrainAt`) albo płaski; fizyka liczy w układzie maszyny (obrót obiektu), grunt i wiatr
  przeliczane do niego. Skala obiektu w ▶ Graj nie ma znaczenia (fizyka w metrach).
- **Krok:** stały 1/60 s (40 podkroków), najwyżej 2 na klatkę — gdy liczenie nie nadąża, symulacja zwalnia zamiast
  przeskakiwać. Korzeń obiektu idzie za ramą (kamera gry za nim), grupy brył — względem korzenia.
- **Linia stanu:** wiatr, obroty wału, prędkość marszu; sygnał reguł gry `walking` (ponad 0,2 m/s, gaśnie poniżej 0,1).
- **Zapis gry:** położenie, obrót i prędkości wszystkich 74 brył (styki z gruntem liczą się od nowa w każdym podkroku).
- **Stop:** maszyna wraca na miejsce startu, w pozycji złożenia.

## Maszyna

- Noga: 11 prętów o liczbach Jansena (cm, × 1,5): a = 38, b = 41,5, c = 39,3, d = 40,1, e = 55,8, f = 39,4, g = 36,7,
  h = 65,7, i = 49, j = 50, k = 61,9, l = 7,8, m = 15. Bryły nogi: j, k, trójkąt górny B–D–E, c, f, trójkąt dolny F–G–H
  ze stopą; sworznie w B, C, D, E, F, G.
- 12 nóg: wał korbowy z 6 wykorbieniami (fazy co 60°), przy każdym para lustrzana. Wał jak w silniku: czopy główne tylko
  między wykorbieniami (pręty j i k przechodzą w ruchu przez oś A).
- Rama: dwie stalowe osie B i ramy czołowe z PCV Ø 50; między nogami i nad wałem nic — tam chodzą nogi.
- Wirniki Savoniusa na obu końcach wału: Ø 1,24 m, szerokość 0,9 m, łopaty z blachy Al 0,8 mm, tarcze ze sklejki 6 mm.
- 74 bryły, 110 sworzni, masa ok. 77 kg; krok 1,02 m, podnoszenie stopy 0,37 m.

## Fizyka

- Sworzeń = dwa punkty na osi, w których punkt jednej bryły musi pokrywać się z punktem drugiej — zostaje obrót wokół osi.
  Punkty leżą w tulejkach łączonych brył (punkty z dala od pręta rozkręcały lekkie pręty). Więzy przed i po styku z gruntem.
- Grunt: hitbox (kula) wypychany wzdłuż normalnej; tarcie statyczne cofa przesunięcie punktu styku, gdy siła styczna
  < μ·N; przy poślizgu kinetyczne 0,85·μ. Stopy: guma Ø 120 mm, μ = 0,7; pozostałe hitboksy μ = 0,4–0,6.
- Wiatr: pasek łopaty dostaje parcie ½·ρ·Cd·A·|vn|·vn, Cd = 2,3 od strony wklęsłej i 1,2 od wypukłej; rury — opór walca
  w poprzek przepływu, Cd = 1,1. Zasłanianie pominięte.
- Moment żyroskopowy pominięty; bezpiecznik prędkości (100 m/s, 200 rad/s) — w poprawnym ruchu bez przycięć.

## Co wychodzi

| Wiatr (płaski grunt, poligon) | Wynik (60 s) |
|---|---|
| 3 m/s | wał prawie stoi |
| 5 m/s | ok. 15 obr/min, 0,5 m/s |
| 8 m/s | ok. 31 obr/min, 1,1–1,2 m/s |
| 12 m/s | ok. 48 obr/min, 2 m/s |
| 16 m/s | przewraca się po kilku sekundach |
| 8 m/s od czoła | cofa się ok. 0,8 m/s |

Kopia sprawdzona (2026-12-18): 15 s marszu na falistym piasku poligonu przy 8 m/s — położenie i obrót wszystkich brył
identyczne z poligonem. W scenie (płaski grunt, wiatr pogody 8 m/s): wał 33 obr/min, marsz 1,13 m/s, z wiatrem.

## Doktor

`node tools/doctor.mjs linkage/` — cała maszyna (złożenie: każda bryła jako osobny model, sprawdzenie `clash`) i jedna
noga. Sworzeń może wchodzić tylko w bryły swojego stawu, oś B — w trójkąty górne i pręty c, czop korbowy — w pręty j i k,
oprawa łożyska — w wał (`userData.clashWith`); bez tej reguły doktor zgłosiłby 108 kolizji, z nią — czysto. Informacje
`uvsmear` na tulejkach (tekstura walców nie w metrach).
