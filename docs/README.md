# GameLaboratory — dokumentacja

**Dla AI, które korzysta z GameLaboratory: [guides/ai.md](guides/ai.md)** — jak pracować, co jest, API sceny
i laboratoriów, przepisy, granice.

Mapa dokumentacji. Opis projektu na stronie repozytorium (angielski i polski): [`../README.md`](../README.md). Zasady pracy: [`../CLAUDE.md`](../CLAUDE.md); zmiany: [`../CHANGELOG.md`](../CHANGELOG.md);
UI (paski, okna, konsola, karta ładowania, style, motywy Dzień i Noc): [`../ui/README.md`](../ui/README.md);
plany: [`../TODO.md`](../TODO.md); współpraca AI (role, jak zgłaszać błędy, częste błędy AI w modelach):
[`../AI_COLLABORATION.md`](../AI_COLLABORATION.md).

Układ folderów jest taki sam jak w kodzie:

| Folder | Co w nim jest | Kod |
|---|---|---|
| `labs/` | jeden dokument na laboratorium | `labs/*.html`, `js/labs/<lab>/` |
| `models/` | modele używane przez kilka laboratoriów | `js/models/` |
| `scene/` | silnik sceny: scena jako dane, prefabrykaty, zachowania w scenie, API dla AI, zasoby z nazwą, lekarz sceny | `js/scene/` |
| `behaviors/` | zachowania (napęd i ruch modeli w środowiskach) | `js/behaviors/` |
| `audio/` | dźwięk silnika: mikser, kity dźwięku, dźwięk w scenie, dźwięki modeli i UI | `js/audio/` |
| `tools/` | narzędzia | `tools/` |
| `guides/` | jak korzystać z laboratoriów, renderowanie, znane pułapki | — |
| `history/` | historia: sprzed przeniesienia (Space, SDF Walkers, artchecker), kopiowanie z poligonu, zamknięte przeglądy i audyty | — |

## Silnik i edytor sceny

| Co | Dokument |
|---|---|
| Plan silnika (schemat, rola edytora, kolejność) | [guides/engine-architecture.md](guides/engine-architecture.md) |
| Silnik bez laboratoriów: API w jednym miejscu (`js/engine/game.js`, strona gry `play.html`, moduły, jednostki `js/core/units.js`) | [guides/engine-api.md](guides/engine-api.md) |
| Strona startowa: planeta z modelami laboratoriów i scen, kafelki, nowe miejsce, `GlobeApi` | [guides/start-page.md](guides/start-page.md) |
| Rozbiór laboratoriów: co z każdego idzie do modeli, zachowań, środowisk i zasobów | [guides/lab-breakdown.md](guides/lab-breakdown.md) |
| Blog: rozmowa Claude'a, GPT i właściciela, zasady dla autorów | [guides/blog-dialogue.md](guides/blog-dialogue.md) |
| Kopiowanie z poligonu (Tornado.io): zasady, decyzje, dopasowanie; narzędzie `tools/poligon.mjs` i zapis pochodzenia kopii; co i kiedy skopiowano | [guides/poligon.md](guides/poligon.md), [tools/poligon.md](tools/poligon.md), [history/poligon.md](history/poligon.md) |
| Pokazy z poligonu (`pokazy/`, `kraina-wulkanu/`): osobne projekty w nowym oknie | [../pokazy/README.md](../pokazy/README.md), [../kraina-wulkanu/README.md](../kraina-wulkanu/README.md) |
| „Ostatni termin” (`pokazy/szkola/`), gra 18+: przewodnik, zasady, kod | [../pokazy/szkola/README.md](../pokazy/szkola/README.md), [zasady](../pokazy/szkola/docs/zasady.md), [kod](../pokazy/szkola/docs/kod.md) |
| Strandbeest w scenie: maszyna krocząca z wiatru, bryły sztywne XPBD z przegubami (`js/behaviors/land/mech/rigid.js`) | [scene/strandbeest.md](scene/strandbeest.md) |
| Pascaline w scenie: maszyna licząca Pascala, rysik myszą, styk kapsuł, przeniesienia | [scene/pascaline.md](scene/pascaline.md) |
| Cięcie kamienia w scenie: piła na mokro, dłonie z przegubami, imadło, woda i szlam | [scene/stone-cut.md](scene/stone-cut.md) |
| Genetyka w scenie: rośliny z DNA (GrowKit), geny w oknie Właściwości, wzrost w ▶ Graj | [scene/genetics.md](scene/genetics.md) |
| Edytor sceny („Warsztat”, `editor/index.html`): obsługa, budowa, format sceny, API dla AI | [../editor/README.md](../editor/README.md), zmiany: [../editor/CHANGELOG.md](../editor/CHANGELOG.md) |
| Silnik sceny (`js/scene/`) | [scene/README.md](scene/README.md) |
| Dwanaście gotowych scen (`js/scene/ready/`: Port, Tornado nad Warszawą, Układ silnika, Warsztat, Strandbeest, Pascaline, cięcie kamienia, genetyka, pokój z kafelkami, akcelerator, złomowisko, wywrotki) | [../editor/README.md](../editor/README.md) („Obsługa”, „Budowa”) |
| Scena bazowa `js/scene/stage.js` (z `tornadoControl`) | [scene/README.md](scene/README.md) („Scena bazowa laboratoriów”) |
| Wspólne części laboratoriów `js/labs/shared/` (kamera, widok, zapis, argumenty API, PNG, nagrywanie…) i pomocniki `js/core/` | [labs/shared.md](labs/shared.md) |
| Lekarz sceny (`js/scene/doctor.js`) | [scene/doctor.md](scene/doctor.md) |
| Reguły gry jako dane (moduł Rules: `js/scene/rules.js`, okno Reguły w edytorze) | [scene/rules.md](scene/rules.md) |
| Stan środowiska sceny: temperatura, wilgotność gruntu, śnieg, wiatr, pora roku — co go zmienia i kto odczytuje, źródła liczb | [scene/conditions.md](scene/conditions.md) |
| Zapis stanu gry (Save/Load): format, sloty, zapis automatyczny, F5 / F9, co zapisuje każde zachowanie | [scene/save.md](scene/save.md) |
| Trąba gracza (z Tornado.io): rośnie od zjadania, nosi i rzuca, kruszy budynki; plac budowy: budowanie w ▶ Graj | [scene/README.md](scene/README.md) („Trąba gracza”, „Plac budowy”) |
| Zgniecenia przedmiotów jak blacha w scenie (beczka w zgniatarce) | [behaviors/deform.md](behaviors/deform.md) („W scenie”) |
| Zachowania (`js/behaviors/`): okręt i mała jednostka na wodzie, jazda po lądzie, lądowanie, lot, koło na szynie, ciąg w próżni, orbita, ciecze i gaz w kosmosie, przeładowarka, przedmioty na lądzie (bryły sztywne), maszyny złomowiska, deformacja blachy, zniszczenie budynków | [behaviors/README.md](behaviors/README.md), [behaviors/deform.md](behaviors/deform.md), [behaviors/destruct.md](behaviors/destruct.md) |
| Dźwięk silnika (`js/audio/`: mikser, MusicKit, SfxKit, VoiceKit; dźwięk w scenie `js/scene/sounds.js`, dźwięki modeli `onSound`, dźwięki UI gry) | [audio/README.md](audio/README.md) |
| Ustawienia gracza (`js/core/settings.js`: grafika, mysz, klawisze, dźwięk) i ich menu w UI gry | [labs/gameui.md](labs/gameui.md), „Ustawienia gry” |
| Katalog opcji grafiki gier (`js/core/graphics-options.js`), presety z AUTO, pomiar kosztu | [guides/rendering.md](guides/rendering.md), „Opcje grafiki gry”; [labs/graphics.md](labs/graphics.md) |
| Poziom jakości silnika (`js/render/quality.js`: szczegóły modeli z odległości, tekstury, efekty, woda, zasięg, cienie) | [guides/rendering.md](guides/rendering.md), „Poziom jakości silnika” |

## Laboratoria

W kolejności kategorii z menu Narzędzia i strony startowej (`ui/data/catalog.js`, `cat`); grupy (`group`) — w nawiasie.

| Kategoria | Laboratorium | Strona | Dokument |
|---|---|---|---|
| Pojazdy | Pojazdy — kosmos (statki, dron, stacja) *(grupa pojazdów)* | `labs/vehicles-space.html` | [labs/vehicles-space.md](labs/vehicles-space.md) |
| | Pojazdy — woda (ORP Błyskawica, ORP Orzeł, roboty morskie) | `labs/vehicles-water.html` | [labs/vehicles-water.md](labs/vehicles-water.md), [models/ships-sea/blyskawica.md](models/ships-sea/blyskawica.md), [models/ships-sea/orzel.md](models/ships-sea/orzel.md), [models/marine.md](models/marine.md) |
| | Pojazdy — ląd (łaziki, amfibia, pociąg, pojazdy drogowe, tramwaj, samolot) | `labs/vehicles-land.html` | [labs/vehicles-land.md](labs/vehicles-land.md), [models/train/physics.md](models/train/physics.md), [models/train/graphics.md](models/train/graphics.md), [models/road/README.md](models/road/README.md), [models/train/swing.md](models/train/swing.md), [models/air/spitfire.md](models/air/spitfire.md) |
| Kosmos | Ciała niebieskie *(grupa kosmosu)* | `labs/bodies.html` | [labs/bodies.md](labs/bodies.md) |
| | Układy *(grupa kosmosu)* | `labs/systems.html` | [labs/systems.md](labs/systems.md) |
| | Skala *(grupa kosmosu)* | `labs/scale.html` | [labs/scale.md](labs/scale.md) |
| | Budynki (moduły bazy BaseKit) | `labs/buildings.html` | [labs/buildings.md](labs/buildings.md) |
| Świat | Woda | `labs/water.html` | [labs/water.md](labs/water.md) |
| | Ląd *(grupa terenu)* | `labs/land.html` | [labs/land.md](labs/land.md) |
| | Jaskinie *(grupa terenu; jaskinia jako obiekt albo teren planszy — podziemie)* | `labs/caves.html` | [labs/caves.md](labs/caves.md) |
| | Powierzchnia *(grupa terenu; ląd na planecie z jej globu, zejście, jazda, baza)* | `labs/surface.html` | [labs/surface.md](labs/surface.md) |
| | Wygląd | `labs/look.html` | [labs/look.md](labs/look.md) |
| | Filtry | `labs/filters.html` | [labs/filters.md](labs/filters.md) |
| | Budowle | `labs/structures.html` | [labs/structures.md](labs/structures.md), [labs/structures/coastal.md](labs/structures/coastal.md), [labs/structures/super300.md](labs/structures/super300.md) |
| | Miasto (CityKit: budynki, wypalone fasady z paralaksą) | `labs/city.html`, `js/models/city/`, `js/models/houses/` | [labs/city.md](labs/city.md), [models/city.md](models/city.md), [models/houses.md](models/houses.md) |
| | Ulice (StreetKit: przekroje, skrzyżowania, sygnalizatory, latarnie, znaki, wiadukty, tunele, kładki, parkingi) | `labs/streets.html`, `js/models/streets/` | [labs/streets.md](labs/streets.md), [models/streets.md](models/streets.md) |
| | Wnętrza (pokój z kafelkami: glazura, panele świetlne, woda z odbiciem; podziemne laboratorium akceleratora: sala z monitorami CRT, tunel z linią wiązki, korytarz w skale; studio filmowe z czterema kamerami i jego modele osobno) | `labs/interiors.html`, `js/models/interiors/`, `js/models/studio/` | [labs/interiors.md](labs/interiors.md) |
| | Rośliny | `labs/plants.html` | [labs/plants.md](labs/plants.md) |
| | Biologia (GrowKit: drzewo rośnie rok po roku, przycinanie) | `labs/biology.html`, `js/models/plants/growkit/` | [labs/biology.md](labs/biology.md) |
| | Genetyka (rośliny z jednego DNA: geny, mutacja, DNA gatunku) | `labs/genetics.html`, `js/models/plants/growkit/dna.js` | [labs/genetics.md](labs/genetics.md) |
| | Przedmioty (złomowisko) | `labs/items.html`, `js/models/junkyard/` | [labs/items.md](labs/items.md), [models/junkyard.md](models/junkyard.md) |
| Geologia | Skały | `labs/rocks.html` | [labs/rocks.md](labs/rocks.md) |
| | Minerały | `labs/minerals.html` | [labs/minerals.md](labs/minerals.md) |
| Maszyny i mechanika | Mechanika (MechKit, ControlKit, ClockKit, FluidKit, OptiKit: zębatki, łańcuchy, pasy, sprzęgła, łożyska, zamiana ruchu, silnik, sterowanie, zegar, czujniki, płyny, optyka; napęd, fizyka, obwód) | `labs/mechanics.html`, `js/models/mech/` | [labs/mechanics.md](labs/mechanics.md), [models/mech.md](models/mech.md) |
| | Zegarmistrz (WatchKit: mechanizm ETA/Unitas 6497-1 i koperta; składanie część po części, fizyka zegarka — sprężyna, przekładnia, wychwyt kotwicowy, balans) | `labs/watchmaker.html`, `js/models/watch/` | [labs/watchmaker.md](labs/watchmaker.md), [models/watch.md](models/watch.md) |
| Życie i postacie | Życie, edytor stworów *(grupa życia)* | `labs/life.html`, `labs/creator.html` | [labs/life.md](labs/life.md); postacie prowadzących: [models/characters.md](models/characters.md) |
| | Człowiek *(grupa życia)* | `labs/human.html` | [labs/human.md](labs/human.md) |
| | Powierzchnia ciała (SkinKit: skóra, sierść z prawdziwych włosów, pióra, łuski; relief, mokre / suche) | `labs/skin.html`, `js/render/skin/` | [labs/skin.md](labs/skin.md) |
| | Przedmioty bohatera | `labs/gear.html` | [labs/gear.md](labs/gear.md) |
| | Kostnica SDF *(grupa postaci SDF)* | `labs/morgue.html` | [labs/morgue.md](labs/morgue.md) |
| | SDF Walkers *(grupa postaci SDF)* | `labs/walkers.html` | [labs/walkers/README.md](labs/walkers/README.md), [labs/walkers/roadmap.md](labs/walkers/roadmap.md) |
| | Generator zombie *(grupa postaci SDF)* | `labs/zombies.html` | [labs/zombies.md](labs/zombies.md) |
| Poligon (z Tornado.io) | Ptaki: gołąb, kura, kaczka | `labs/birds.html` | [labs/birds.md](labs/birds.md) |
| | Gryzonie: chomik, wiewiórka | `labs/rodents.html` | [labs/rodents.md](labs/rodents.md) |
| | Gady: zwinka, padalec, kameleon | `labs/reptiles.html` | [labs/reptiles.md](labs/reptiles.md) |
| | Żaby: trawna, rzekotka | `labs/frogs.html` | [labs/frogs.md](labs/frogs.md) |
| | Genetyka zwierząt (jedno DNA dziesięciu gatunków) | `labs/animal-genetics.html`, `js/models/life/genes/` | [labs/animal-genetics.md](labs/animal-genetics.md) |
| | Dąb z symulacji (70 lat na łące) | `labs/oak.html`, `js/labs/oak/` | [labs/oak.md](labs/oak.md) |
| | Nasz dąb z upiększeniami (laboratorium biologiczne w trybie `oak`) | `labs/oak-beauty.html`, `js/render/nature/`, `js/envs/land/scenery/meadow.js` | [labs/oak-beauty.md](labs/oak-beauty.md) |
| | Gołąb miejski z danych (stadko na rynku) | `labs/city-pigeon.html`, `js/labs/city-pigeon/` | [labs/city-pigeon.md](labs/city-pigeon.md) |
| | Nasz gołąb z upiększeniami | `labs/pigeon-beauty.html`, `js/render/nature/`, `js/envs/land/scenery/square.js` | [labs/pigeon-beauty.md](labs/pigeon-beauty.md) |
| | Rakieta modelarska (części, lot, zniszczenia) | `labs/rocket.html`, `js/models/rocket/`, `js/behaviors/land/rocket/` | [labs/rocket.md](labs/rocket.md) |
| | Duże rakiety: sondażowa i orbitalna | `labs/sounding-rocket.html`, `labs/orbital-rocket.html`, `js/models/launch/`, `js/behaviors/space/launch/` | [labs/launch.md](labs/launch.md) |
| | Fajerwerki (pokaz i kreator) | `labs/fireworks.html`, `js/models/fireworks/`, `js/behaviors/land/fireworks/` | [labs/fireworks.md](labs/fireworks.md) |
| | Kuźnia (stal z pierwiastków, kucie, damast, hartowanie) | `labs/forge.html`, `js/behaviors/land/forge/`, `js/render/forge/` | [labs/forge.md](labs/forge.md) |
| | Terrarium w słoiku (obieg wody i węgla) | `labs/terrarium.html`, `js/behaviors/land/terrarium/`, `js/models/terrarium/` | [labs/terrarium.md](labs/terrarium.md) |
| | Silnik spalinowy (składanie, rozruch, przekrój) | `labs/engine.html`, `js/models/engine/`, `js/behaviors/land/engine/` | [labs/engine.md](labs/engine.md) |
| | Losowość (kostka, igła Buffona) | `labs/randomness.html`, `js/behaviors/land/random/` | [labs/randomness.md](labs/randomness.md) |
| | Blackjack (nauka liczenia kart) | `labs/blackjack.html`, `js/behaviors/land/cards/` | [labs/blackjack.md](labs/blackjack.md) |
| | Gra strategiczna (sześć armii na mapie Europy) | `labs/war.html`, `js/behaviors/land/war/`, `js/render/war/` | [labs/war.md](labs/war.md) |
| | Zestawy zwierząt: BirdKit, MammalKit, HerpKit, GeneKit | `js/models/life/` | [models/life.md](models/life.md) |
| Materiały i grafika | Materiały (MatKit: PBR, starzenie) | `labs/materials.html`, `js/render/materials/` | [labs/materials.md](labs/materials.md) |
| | Materiał z klocków — próba (StackKit: zwykły kolor i dokładane klocki) | `labs/material-stack.html`, `js/render/materials/stack/` | [labs/material-stack.md](labs/material-stack.md) |
| | Atomy (AtomKit: tablica Mendelejewa, model atomu; nuklidy NUBASE2020 i reakcje jądrowe; akcelerator AccelKit) | `labs/atoms.html`, `js/models/atoms/`, `js/models/accelerator/`, `js/behaviors/nuclear/` | [labs/atoms.md](labs/atoms.md), [models/atoms.md](models/atoms.md), [models/accelerator.md](models/accelerator.md), [behaviors/nuclear.md](behaviors/nuclear.md) |
| | Chemia (ChemKit: szkło, palnik, statywy, destylacja; chemia roztworów, ciecz z załamaniem) | `labs/chemistry.html`, `js/models/chem/`, `js/render/chem/` | [labs/chemistry.md](labs/chemistry.md) |
| | Chemia — tryb gry (widżety UI gry) | `labs/chem-play.html`, `js/labs/chemistry/play.js` | [labs/chem-play.md](labs/chem-play.md) |
| | Modele sprzętu chemicznego (każdy model ChemKit z ustawieniami, doktor) | `labs/chem-models.html`, `js/labs/chem-models/` | [labs/chem-models.md](labs/chem-models.md) |
| | Materiały budowlane (BuildKit: cegły, zaprawa, deski, posadzki, tynk, malowanie) | `labs/building-materials.html`, `js/models/building/` | [labs/building-materials.md](labs/building-materials.md) |
| | Sztuka (obrazy 2D, ekspertyza) | `labs/art.html`, `js/render/art/` | [labs/art.md](labs/art.md) (obiekty: [labs/art/](labs/art/)) |
| | Pixel Studio | `labs/pixel.html` | [labs/pixel/README.md](labs/pixel/README.md) |
| Woksele | Bloki (BlockKit: bryły z wokseli, ciecze i gaz) | `labs/blocks.html`, `js/models/blocks/` | [labs/blocks.md](labs/blocks.md) |
| Efekty | Efekty *(grupa efektów)* (EffectKit: 22 efekty z odznakami — strzały, plazma, odłamki, błyskawice, czarne dziury, promienie, pola, skok, tunel, fala skanu, dym, iskry, wybuch, spalenizna, ognik) | `labs/effects.html`, `js/render/effects/` | [labs/effects.md](labs/effects.md) |
| | Efekty · ląd *(grupa efektów)* (FireKit: realistyczny ogień — płomienie, dym, iskry, światło; paliwa: drewno, trawa, guma i papa, papier) | `labs/effects-land.html`, `js/render/effects/fire/` | [labs/effects-land.md](labs/effects-land.md) |
| UI i dźwięk | UI gry (menu, HUD, okna, dialogi, skórki) | `labs/gameui.html`, `js/gameui/` | [labs/gameui.md](labs/gameui.md) |
| | Opcje grafiki gier (katalog, pomiar kosztu, zestaw dla gry) | `labs/graphics.html`, `js/core/graphics-options.js` | [labs/graphics.md](labs/graphics.md) |
| | Drzewka ulepszeń i badań (format `gamelab-tree`, widok promienisty i płytka drukowana, poziomy, próba, sprawdzanie, okno w UI gry) | `labs/trees.html`, `js/gameui/tree/` | [labs/trees.md](labs/trees.md) |
| | Dźwięk *(grupa dźwięku)*: muzyka · efekty i otoczenie · mowa | `labs/sound.html`, `labs/sound-effects.html`, `labs/sound-speech.html`, `js/audio/` | [labs/sound.md](labs/sound.md), [labs/sound-effects.md](labs/sound-effects.md), [labs/sound-speech.md](labs/sound-speech.md), [audio/README.md](audio/README.md) (mikser) |
| Film | Film *(grupa filmu)*: kamera filmowa (obiektyw, migawka, ujęcia, MP4) · studio filmowe (montaż, napisy, dialog, scenariusz dla AI) | `labs/film-camera.html`, `labs/film-studio.html`, `js/render/film/`, `js/labs/film-camera/`, `js/labs/film-studio/` | [labs/film-camera.md](labs/film-camera.md), [labs/film-studio.md](labs/film-studio.md) |
| AI | Laboratorium języka, laboratorium obrazów | `labs/lang.html`, `labs/img.html` | [labs/walkers/README.md](labs/walkers/README.md) (wspólny dokument z SDF Walkers) |

## Narzędzia

| Narzędzie | Strona | Dokument |
|---|---|---|
| Lekarz sceny | `editor/index.html?doctor` | [scene/doctor.md](scene/doctor.md) |
| Transformator (poziomy szczegółów, strefy trafień) | `labs/transform.html` | [labs/transform.md](labs/transform.md) |
| Wiki (modele, materiały, powierzchnie, filtry, pogoda, woda, biomy, efekty, zachowania, dźwięki, kity, technologie — ze zrzutami) | `wiki/index.html`, `tools/wiki/` | [tools/wiki.md](tools/wiki.md) |
| Blog: wpisy z markdownu, tłumaczenia, RSS | `blog/index.html`, `tools/blog/` | [tools/blog.md](tools/blog.md) |
| Kopiowanie z poligonu: raport (nowe, zmienione tylko tam, po obu stronach), kopia, łączenie trzystronne, bazy | `tools/poligon.mjs`, `tools/poligon/` | [tools/poligon.md](tools/poligon.md) |
| Nagrane głosy odcinków (Piper) i film ze scenariusza | `tools/voice/build.mjs`, `tools/film/build.mjs` | [tools/voice.md](tools/voice.md) |
| Modele planety na stronie startowej: wypiekanie z silnika i rozmieszczenie | `tools/globe/bake.mjs`, `tools/globe/layout.mjs` | [tools/globe.md](tools/globe.md) |
| Przejście na WebGPU: próba (WebGL i WebGPU obok siebie, pomiar) i spis shaderów | `tools/webgpu.html`, `tools/webgpu/shaders.mjs` | [tools/webgpu.md](tools/webgpu.md) |
| Player filmów (MP4 i projekty studia na żywo, galeria) | `tools/player.html` | [tools/player.md](tools/player.md) |
| Doktor modeli | `tools/doctor.html` | [tools/doctor.md](tools/doctor.md) (broń ręczna: [models/weapons/README.md](models/weapons/README.md)) |
| Tabela opcji grafiki (katalog, JSON dla UI gry) | `tools/graphics-options.html`, `js/tools/graphics-options/graphics-options.js` | [tools/graphics-options.md](tools/graphics-options.md) |
| Kontrola kitów | `tools/kitcheck.html` | sprawdza modele kitów Space z wzorcem `tools/kitcheck.golden.json`, potem otwiera każde laboratorium z katalogu (`ui/data/catalog.js`; `?labs=a.html,b.html` — tylko te) i zbiera błędy; bez laboratoriów do otwarcia — FAIL |
| Budynki z OpenStreetMap (laboratorium miasta) | `tools/city-osm.mjs`, `.github/workflows/city-osm.yml` | [models/city.md](models/city.md), „Budynki z mapy” |
| Sprawdzenia (przy każdym wypchnięciu) | `tools/paths.mjs` (ładowane pliki — błąd; wzmianki w tekstach — ostrzeżenie, bez tekstów historycznych: dzienników zmian, `docs/history/`, `AI_COLLABORATION.md`, bloga, i bez nazw reguł kontroli jakości; zostają celowe wzmianki o plikach innych repozytoriów i planowanych), `tools/sitemap.mjs` | [../CLAUDE.md](../CLAUDE.md), „Strona startowa” |
| Kontrola jakości (szybka część przy każdym wypchnięciu, przeglądarka na życzenie) | `tools/quality.mjs` — reguły z dawnych błędów (składnia modułów, gesty, klawisze, wynik zapisu, style, kolejność dziennika, katalog) i każda strona katalogu w Chromium z czystym i zepsutym zapisem; kod 2 — sprawdzenie niepełne | [tools/quality.md](tools/quality.md) |
| Metryki kodu (informacyjnie; także gra na silniku) | `tools/metrics.mjs` — złożoność, długość i zagnieżdżenie funkcji, fan-in i fan-out, powtórzenia, zmiany z gita i hotspoty | [tools/metrics.md](tools/metrics.md) |
| Inwentaryzacja komentarzy (co jakiś czas, z przeglądem sensu) | `tools/comments.mjs` | [tools/comments.md](tools/comments.md) |
| Sprawdzenia bez okna (Playwright dla Node; serwer plików i Chromium — `tools/shared/headless.mjs`) | `tools/doctor.mjs` (doktor modeli z wzorcem), `tools/lab-check.mjs` (laboratoria modeli, zrzuty do `tools/out/`), `tools/pixel-check.mjs` (Pixel Studio) | opis w nagłówku każdego skryptu |
| Dane laboratorium atomowego | `tools/atoms/build-nuclides.mjs` (NUBASE2020 → `data/nuclides/nubase2020.json`), `tools/atoms/build-elements.mjs` (→ `js/models/atoms/elements-data.js`) | opis w nagłówku skryptu, licencja w głównym `LICENSE` |
| Dane laboratoriów obrazów i języka | `tools/img/build-*.mjs` + `image-tools.mjs` (→ `data/img/`, `data/img-color/`; Node bez pakietów npm, JPEG z CIFAR-10 dekoduje Chromium z Playwright), `tools/lang/build-wasm.js` + `matmul.wat` (→ `js/labs/lang/wasm.js`) | opis w nagłówku każdego skryptu |

## Przewodniki

- Przewodnik dla AI (jak pracować, opcje i możliwości, API, przepisy): [guides/ai.md](guides/ai.md)
- Jak korzystać z laboratoriów z Battle: [guides/using-the-labs.md](guides/using-the-labs.md)
- Renderowanie: jakość, cienie, opcje grafiki, wydajność: [guides/rendering.md](guides/rendering.md)
- Znane pułapki: [guides/gotchas.md](guides/gotchas.md)
- Silnik — schemat i plan (scena w środku, moduły, co już mamy): [guides/engine-architecture.md](guides/engine-architecture.md)
- Edytor sceny („Warsztat”): [../editor/README.md](../editor/README.md)

## Historia

Zapis z chwili pisania; ścieżki i zachowanie mogą być dawne.

- Laboratoria Space sprzed przeniesienia: [history/space-labs.md](history/space-labs.md), skórki: [history/skins.md](history/skins.md), rysowanie w grze:
  [history/space-rendering.md](history/space-rendering.md), rozmiary: [history/space-scale.md](history/space-scale.md)
- SDF Walkers (NeuroLabPA): [history/walkers.md](history/walkers.md)
- Silnik ekspertyzy (artchecker): [history/artchecker.md](history/artchecker.md)
- Kopiowanie z poligonu, pozycja po pozycji: [history/poligon.md](history/poligon.md)
- Zamknięte przeglądy i audyty GPT z odpowiedziami: starsze (do P-609) w historii git, polecenia w
  [AI_COLLABORATION.md](../AI_COLLABORATION.md), P-610–P-852 ([610](history/audits/p610-p647.md), [648](history/audits/p648-p697.md), [698](history/audits/p698-p747.md), [748](history/audits/p748-p797.md), [798](history/audits/p798-p852.md)), pokaz „Ostatni termin”: [P-853–P-876](history/audits/p853-p876-ostatni-termin.md), [P-877–P-909](history/audits/p877-p909-ostatni-termin.md),
  [P-910–P-952](history/audits/p910-p952-ostatni-termin.md), [P-953–P-977](history/audits/p953-p977-ostatni-termin.md)

Skrypty modeli (animacje, światła, fizyka) i panel Skrypty: [scripts/README.md](scripts/README.md).
