/* =======================================================================
   GAMELABORATORY · CATALOG — every lab and tool, in one place
   =======================================================================
   A classic script, before ui/shell/menubar.js (and the start page). Read by the
   menu bar (lists, names, Help → this lab's notes, Options → reset saved
   settings), the start page (tiles: picture, description, phrases for the
   filter) and tools/sitemap.mjs (sitemap.xml). A new lab: one entry here and
   its version in ui/data/versions.js (then node tools/sitemap.mjs).
   Fields: file, name / namePl, doc, page (another page of a lab — the lab's
   file: no entry of its own in the lists), desc / descPl, kind ("lab" | "tool"), kit,
   blank (a separate project with its own look and no menu bar — opens in a new window),
   phrases (Polish; their English in phraseEn — a new phrase needs both),
   saved (localStorage key prefixes), art (the tile: bg + svg, or img),
   group + tab / tabPl (labs that belong together — one background, one glow in the menu, a switch on the bar:
   "vehicles": space · water · land, "space": bodies · systems · scale, "terrain": land · caves · surface, "sound": music · effects · speech,
   "effects": space · land, "life": life · creature editor · human, "sdf": morgue · walkers · zombie generator,
   "geology": rocks · minerals, "chemistry": lab · play mode · models, "biology": biology · genetics,
   "film": camera · studio),
   cat (the category: a coloured dot in the menu and on the tile; "cats" — their names, in order; colours:
   ui/style/tokens.css --cat-<id>), also (further categories the filters find it in: "shows" — a separate project in a
   new window, "poligon" — came from the proving ground Tornado.io; a lab from there with our UI has "poligon" as its cat).
   The labs are listed in category order (the menu and the start page follow it).
   "scenes" — the scene editor's ready scenes (editor/js/scenes/scenes.js, the same ids): the menu bar's SCENES and the
   start page's scene cards open editor/index.html?scene=<id>; img — the card's picture.
   The JSON between the markers is read by tools/sitemap.mjs — keep it JSON.
   ======================================================================= */
window.GameLabCatalog =
/*JSON*/{
  "start": {
    "saved": ["labsHub."]
  },
  "cats": {
    "vehicles": {
      "name": "Vehicles",
      "namePl": "Pojazdy"
    },
    "space": {
      "name": "Space",
      "namePl": "Kosmos"
    },
    "world": {
      "name": "World: water, land, look",
      "namePl": "Świat: woda, ląd, wygląd"
    },
    "geology": {
      "name": "Geology",
      "namePl": "Geologia"
    },
    "machines": {
      "name": "Machines and mechanics",
      "namePl": "Maszyny i mechanika"
    },
    "life": {
      "name": "Life and characters",
      "namePl": "Życie i postacie"
    },
    "matter": {
      "name": "Materials and graphics",
      "namePl": "Materiały i grafika"
    },
    "voxels": {
      "name": "Voxels",
      "namePl": "Woksele"
    },
    "effects": {
      "name": "Effects",
      "namePl": "Efekty"
    },
    "ui": {
      "name": "UI and sound",
      "namePl": "UI i dźwięk"
    },
    "film": {
      "name": "Film",
      "namePl": "Film"
    },
    "ai": {
      "name": "AI: language and images",
      "namePl": "AI: język i obrazy"
    },
    "poligon": {
      "name": "Proving ground",
      "namePl": "Poligon"
    },
    "shows": {
      "name": "Showcases",
      "namePl": "Pokazy"
    },
    "tools": {
      "name": "Tools",
      "namePl": "Narzędzia"
    },
    "wiki": {
      "name": "Wiki and blog",
      "namePl": "Wiki i blog"
    }
  },
  "scenes": [
    {
      "id": "harbour",
      "name": "Harbour (test)",
      "namePl": "Port (testowa)",
      "desc": "The test scene: a harbour with ships on the sea, the land and the sky.",
      "descPl": "Scena testowa: port ze statkami na morzu, ląd i niebo.",
      "img": "assets/scenes/harbour.jpg"
    },
    {
      "id": "tornadoWarsaw",
      "name": "Tornado over Warsaw",
      "namePl": "Tornado nad Warszawą",
      "desc": "You are a small tornado: eat litter to grow, carry barrels and tyres, throw them at houses, tear out trees — and when you are big, bring down the Palace of Culture and the skyscrapers.",
      "descPl": "Jesteś małą trąbą: zjadasz śmieci i rośniesz, nosisz beczki i opony, rzucasz nimi w domy, wyrywasz drzewa — a gdy urośniesz, kruszysz Pałac Kultury i wieżowce.",
      "img": "assets/scenes/tornado-warsaw.jpg"
    },
    {
      "id": "engine",
      "name": "Engine layout",
      "namePl": "Układ silnika",
      "desc": "A motor, an inverter and controls, with real physics and wiring.",
      "descPl": "Silnik, falownik i sterowanie, z prawdziwą fizyką i obwodem.",
      "img": "assets/scenes/engine.jpg"
    },
    {
      "id": "workshop",
      "name": "Workshop",
      "namePl": "Warsztat",
      "desc": "Three workbench machines: a motor with wiring, a water pump with a nozzle, lasers and a prism — they work like in the mechanics lab.",
      "descPl": "Trzy maszyny na stołach: silnik z obwodem, pompa wody z dyszą, laser i pryzmat — działają jak w laboratorium mechaniki.",
      "img": "assets/scenes/workshop.jpg"
    },
    {
      "id": "strandbeest",
      "name": "Strandbeest",
      "namePl": "Strandbeest",
      "desc": "Theo Jansen's walking machine with 12 legs: the wind turns its rotors and it walks — rigid bodies, pins and friction, nothing animated.",
      "descPl": "Maszyna krocząca Theo Jansena z 12 nogami: wiatr kręci wirniki i maszyna idzie — bryły sztywne, sworznie i tarcie, nic nie jest animowane.",
      "img": "assets/scenes/strandbeest.jpg"
    },
    {
      "id": "pascaline",
      "name": "Pascaline",
      "namePl": "Pascaline",
      "desc": "Pascal's adding machine with three columns: drag the stylus round a wheel and the digits turn — carries, ratchets and levers push each other, rigid bodies in contact.",
      "descPl": "Maszyna licząca Pascala z trzema kolumnami: poprowadź rysik po kole, a cyfry się obrócą — przeniesienia, zapadki i dźwignie pchają się nawzajem, bryły sztywne w styku.",
      "img": "assets/scenes/pascaline.jpg"
    },
    {
      "id": "stoneCut",
      "name": "Stone cutting",
      "namePl": "Cięcie kamienia",
      "desc": "Stand at a wet stone saw: switch it on, push an agate through the diamond blade, switch off and lift both halves to your eyes — water jets, spray and slurry, real dimensions; or do it yourself.",
      "descPl": "Stań przy pile do kamienia na mokro: włącz ją, przepchnij agat przez tarczę diamentową, wyłącz i podnieś obie połówki do oczu — strugi wody, rozbryzg i szlam, prawdziwe wymiary; albo zrób to samemu.",
      "img": "assets/scenes/stone-cut.jpg"
    },
    {
      "id": "genetics",
      "name": "Genetics",
      "namePl": "Genetyka",
      "desc": "Plants from one shared DNA: an oak with birch leaves and rose flowers, a rose with sunflower heads, a willow with tulip flowers — every gene from a real species; edit the genes and watch them grow from seed, year by year.",
      "descPl": "Rośliny z jednego wspólnego DNA: dąb z liśćmi brzozy i kwiatami róży, róża z koszyczkami słonecznika, wierzba z kwiatami tulipana — każdy gen od prawdziwego gatunku; zmień geny i patrz, jak rosną z nasion rok po roku.",
      "img": "assets/scenes/genetics.jpg"
    },
    {
      "id": "tiledRoom",
      "name": "Tiled room with water",
      "namePl": "Pokój z kafelkami i wodą",
      "desc": "A closed room of glossy white tiles, warm lights and water on the floor; walk in first person.",
      "descPl": "Zamknięty pokój z białych, błyszczących kafli, ciepłe światło i woda na podłodze; chodzenie w pierwszej osobie.",
      "img": "assets/scenes/tiled-room.jpg"
    },
    {
      "id": "accelerator",
      "name": "Accelerator laboratory",
      "namePl": "Laboratorium akceleratora",
      "desc": "An underground lab with CRT consoles, a vaulted accelerator tunnel with pipes, cables and magnets, and a corridor cut in the rock; walk in first person.",
      "descPl": "Podziemne laboratorium z konsolami CRT, sklepiony tunel akceleratora z rurami, kablami i magnesami oraz korytarz wykuty w skale; chodzenie w pierwszej osobie.",
      "img": "assets/scenes/accelerator.jpg"
    },
    {
      "id": "junkyard",
      "name": "Junkyard",
      "namePl": "Złomowisko",
      "desc": "The junkyard from the Trash game: machines on a platform, piles of tyres, cans, barrels and boxes, and a grapple loader to feed the machines.",
      "descPl": "Złomowisko z gry Trash: maszyny na platformie, sterty opon, puszek, beczek i kartonów oraz przeładowarka z chwytakiem, którą karmi się maszyny.",
      "img": "assets/scenes/junkyard.jpg"
    },
    {
      "id": "tippingSite",
      "name": "Tipping site on a bank",
      "namePl": "Wysypisko na skarpie",
      "desc": "Five full refuse trucks take turns: each backs up a ramp onto a 3 m bank, tips its load of tyres, boxes, pots, cans and barrels over the edge, pushes the rest out with the ejector plate and drives away.",
      "descPl": "Pięć pełnych śmieciarek po kolei: każda cofa po rampie na skarpę 3 m, wysypuje za krawędź opony, kartony, garnki, puszki i beczki, dopycha resztę płytą i odjeżdża.",
      "img": "assets/scenes/tipping-site.jpg"
    }
  ],
  "labs": [
    {
      "file": "labs/vehicles-space.html",
      "cat": "vehicles",
      "group": "vehicles",
      "tab": "Space",
      "tabPl": "Kosmos",
      "name": "Vehicle lab · space",
      "namePl": "Laboratorium pojazdów · kosmos",
      "doc": "docs/labs/vehicles-space.md",
      "desc": "Ships, the drone and the station: build, shape, rename, light, animate.",
      "descPl": "Statki, dron i stacja: buduj, kształtuj, nazywaj, oświetlaj, animuj.",
      "kind": "game",
      "kit": "ShipKit",
      "phrases": ["kosmos", "pojazdy", "statki", "stacja", "dron", "światła"],
      "saved": ["shipLab."],
      "art": {
        "bg": ["#1b2a5e", "#0f1630"],
        "svg": "<path d=\"M38 58 L118 45 L166 54 L118 66 Z\" fill=\"url(#g)\" opacity=\".95\"/><path d=\"M92 49 L70 28 L84 28 L110 47 Z M92 62 L70 80 L84 80 L110 63 Z\" fill=\"#9fb4ff\" opacity=\".55\"/><circle cx=\"38\" cy=\"58\" r=\"9\" fill=\"#5be0ff\" opacity=\".35\"/><circle cx=\"38\" cy=\"58\" r=\"4\" fill=\"#d8f6ff\"/><path d=\"M14 58 H32\" stroke=\"#5be0ff\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".6\"/>"
      }
    },
    {
      "file": "labs/vehicles-water.html",
      "cat": "vehicles",
      "group": "vehicles",
      "tab": "Water",
      "tabPl": "Woda",
      "name": "Vehicle lab · water",
      "namePl": "Laboratorium pojazdów · woda",
      "doc": "docs/labs/vehicles-water.md",
      "page": "labs/vehicles-space.html",
      "desc": "Real warships at true scale, ORP Błyskawica and the submarine ORP Orzeł, and robot vessels: a skimmer on foils, a barge, a diver.",
      "descPl": "Prawdziwe okręty w prawdziwej skali, ORP Błyskawica i okręt podwodny ORP Orzeł, oraz roboty morskie: ślizgacz na płatach, barka, nurek.",
      "kind": "game",
      "kit": "ShipKit (sea) · MarineKit",
      "phrases": ["woda", "pojazdy", "okręty", "okręt podwodny", "Orzeł", "pod wodą"],
      "art": {
        "bg": ["#1b2a5e", "#0f1630"],
        "svg": "<path d=\"M0 74 Q25 68 50 74 T100 74 T150 74 T200 74 V100 H0 Z\" fill=\"#5be0ff\" opacity=\".18\"/><path d=\"M30 66 L46 74 H150 L170 66 Z\" fill=\"url(#g)\" opacity=\".95\"/><path d=\"M70 66 V56 H96 V50 H110 V56 H128 V66 Z\" fill=\"#9fb4ff\" opacity=\".7\"/><path d=\"M102 50 V34 M96 40 H110\" stroke=\"#d8f6ff\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".8\"/><path d=\"M128 60 H146 M56 60 H70\" stroke=\"#d8f6ff\" stroke-width=\"2.4\" stroke-linecap=\"round\" opacity=\".7\"/><path d=\"M20 82 Q40 78 60 82 M120 84 Q145 80 170 84\" stroke=\"#5be0ff\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\" opacity=\".5\"/>"
      }
    },
    {
      "file": "labs/vehicles-land.html",
      "cat": "vehicles",
      "group": "vehicles",
      "tab": "Land",
      "tabPl": "Ląd",
      "name": "Vehicle lab · land",
      "namePl": "Laboratorium pojazdów · ląd",
      "doc": "docs/labs/vehicles-land.md",
      "page": "labs/vehicles-space.html",
      "desc": "Robot rovers, the amphibian and a train with real wheel–rail physics.",
      "descPl": "Łaziki-roboty, amfibia i pociąg z prawdziwą fizyką koło–szyna.",
      "kind": "game",
      "kit": "VehicleKit · TrainKit",
      "phrases": ["ląd", "pojazdy", "łaziki", "koła", "gąsienice", "pociąg", "tor"],
      "art": {
        "bg": ["#1b2a5e", "#0f1630"],
        "svg": "<path d=\"M10 78 H190\" stroke=\"#9fb4ff\" stroke-width=\"2.4\" opacity=\".7\"/><path d=\"M20 84 H180\" stroke=\"#9fb4ff\" stroke-width=\"1.4\" opacity=\".35\"/><path d=\"M44 46 H118 V70 H44 Z\" fill=\"url(#g)\" opacity=\".95\"/><path d=\"M118 54 H148 L160 62 V70 H118 Z\" fill=\"url(#g)\" opacity=\".8\"/><path d=\"M60 46 V36 H72 V46\" fill=\"#9fb4ff\" opacity=\".7\"/><rect x=\"88\" y=\"52\" width=\"20\" height=\"10\" rx=\"2\" fill=\"#0f1630\" opacity=\".7\"/><circle cx=\"62\" cy=\"72\" r=\"6\" fill=\"#0f1630\" stroke=\"#d8f6ff\" stroke-width=\"2\"/><circle cx=\"96\" cy=\"72\" r=\"6\" fill=\"#0f1630\" stroke=\"#d8f6ff\" stroke-width=\"2\"/><circle cx=\"140\" cy=\"72\" r=\"6\" fill=\"#0f1630\" stroke=\"#d8f6ff\" stroke-width=\"2\"/><circle cx=\"160\" cy=\"60\" r=\"3\" fill=\"#5be0ff\"/><path d=\"M166 60 H188\" stroke=\"#5be0ff\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".5\"/>"
      }
    },
    {
      "file": "labs/bodies.html",
      "cat": "space",
      "group": "space",
      "tab": "Bodies",
      "tabPl": "Ciała niebieskie",
      "name": "Body lab",
      "namePl": "Laboratorium ciał niebieskich",
      "doc": "docs/labs/bodies.md",
      "desc": "Planets, suns, giants, rocks, comets and black holes, every slider of their shaders.",
      "descPl": "Planety, słońca, olbrzymy, skały, komety i czarne dziury — każdy suwak ich shaderów.",
      "kind": "game",
      "kit": "BodyKit",
      "phrases": ["kosmos", "planety", "słońca", "czarne dziury", "komety"],
      "art": {
        "bg": ["#3b1d4f", "#140d24"],
        "svg": "<circle cx=\"100\" cy=\"52\" r=\"28\" fill=\"url(#g)\"/><path d=\"M100 24 A28 28 0 0 1 100 80 A16 28 0 0 0 100 24\" fill=\"#0b0716\" opacity=\".55\"/><ellipse cx=\"100\" cy=\"54\" rx=\"56\" ry=\"12\" fill=\"none\" stroke=\"#f6c9ff\" stroke-width=\"2.5\" opacity=\".7\" transform=\"rotate(-12 100 54)\"/><circle cx=\"160\" cy=\"24\" r=\"3\" fill=\"#fff\" opacity=\".7\"/><circle cx=\"34\" cy=\"78\" r=\"2\" fill=\"#fff\" opacity=\".5\"/>"
      }
    },
    {
      "file": "labs/systems.html",
      "cat": "space",
      "group": "space",
      "tab": "Systems",
      "tabPl": "Układy",
      "name": "System lab",
      "namePl": "Laboratorium układów",
      "doc": "docs/labs/systems.md",
      "desc": "Whole star systems from the bodies: presets and a seeded generator.",
      "descPl": "Całe układy gwiezdne z ciał niebieskich: gotowe zestawy i generator z ziarna.",
      "kind": "lab",
      "kit": "SystemKit",
      "phrases": ["kosmos", "układy", "orbity", "gwiazdy"],
      "art": {
        "bg": ["#3b1d4f", "#140d24"],
        "svg": "<circle cx=\"100\" cy=\"50\" r=\"9\" fill=\"#ffd27a\"/><circle cx=\"100\" cy=\"50\" r=\"16\" fill=\"#ffd27a\" opacity=\".18\"/><g fill=\"none\" stroke=\"#f2b84b\" stroke-width=\"1.4\" opacity=\".55\"><ellipse cx=\"100\" cy=\"50\" rx=\"34\" ry=\"13\"/><ellipse cx=\"100\" cy=\"50\" rx=\"58\" ry=\"23\"/><ellipse cx=\"100\" cy=\"50\" rx=\"84\" ry=\"34\"/></g><circle cx=\"134\" cy=\"50\" r=\"4\" fill=\"#8be0ff\"/><circle cx=\"58\" cy=\"66\" r=\"5\" fill=\"#ff9a6b\"/><circle cx=\"168\" cy=\"30\" r=\"6\" fill=\"#c7b2ff\"/>"
      }
    },
    {
      "file": "labs/scale.html",
      "cat": "space",
      "group": "space",
      "tab": "Scale",
      "tabPl": "Skala",
      "name": "Scale lab",
      "namePl": "Laboratorium skali",
      "doc": "docs/labs/scale.md",
      "desc": "Sizes side by side: ships, bodies and distances, to keep the world in proportion.",
      "descPl": "Rozmiary obok siebie: statki, ciała niebieskie i odległości, żeby świat trzymał proporcje.",
      "kind": "lab",
      "kit": "scale",
      "phrases": ["kosmos", "skala", "proporcje"],
      "art": {
        "bg": ["#3b1d4f", "#140d24"],
        "svg": "<g fill=\"none\" stroke=\"url(#g)\" stroke-width=\"2.5\"><circle cx=\"46\" cy=\"58\" r=\"8\"/><circle cx=\"86\" cy=\"54\" r=\"14\"/><circle cx=\"140\" cy=\"46\" r=\"26\"/></g><path d=\"M24 84 H180\" stroke=\"#9fe8de\" stroke-width=\"2\"/><g stroke=\"#9fe8de\" stroke-width=\"2\"><path d=\"M24 84 V76\"/><path d=\"M43.5 84 V80\"/><path d=\"M63 84 V76\"/><path d=\"M82.5 84 V80\"/><path d=\"M102 84 V76\"/><path d=\"M121.5 84 V80\"/><path d=\"M141 84 V76\"/><path d=\"M160.5 84 V80\"/><path d=\"M180 84 V76\"/></g>"
      }
    },
    {
      "file": "labs/buildings.html",
      "cat": "space",
      "name": "Building lab",
      "namePl": "Laboratorium budynków",
      "doc": "docs/labs/buildings.md",
      "desc": "The base's modules one by one: built, as a hologram, under construction.",
      "descPl": "Moduły bazy jeden po drugim: zbudowane, jako hologram, w budowie.",
      "kind": "game",
      "kit": "BaseKit",
      "phrases": ["ląd", "baza", "budynki", "moduły"],
      "art": {
        "bg": ["#2a2a14", "#12120a"],
        "svg": "<path d=\"M20 82 H180\" stroke=\"#5c5a3a\" stroke-width=\"2\"/><path d=\"M40 82 a22 22 0 0 1 44 0 Z\" fill=\"url(#g)\"/><rect x=\"92\" y=\"54\" width=\"34\" height=\"28\" rx=\"3\" fill=\"#cfc28a\" opacity=\".85\"/><rect x=\"132\" y=\"62\" width=\"40\" height=\"20\" rx=\"3\" fill=\"#8a8158\"/><g stroke=\"#36d6b5\" stroke-width=\"1.5\" fill=\"none\" stroke-dasharray=\"3 3\"><rect x=\"136\" y=\"34\" width=\"34\" height=\"22\" rx=\"3\"/></g>"
      }
    },
    {
      "file": "labs/water.html",
      "cat": "world",
      "name": "Water lab",
      "namePl": "Laboratorium wody",
      "doc": "docs/labs/water.md",
      "desc": "Sea states from calm to gale, reflections, foam, bow wave, wake, spray, ship motion — with the cost of every effect.",
      "descPl": "Stany morza od ciszy do sztormu, odbicia, piana, fala dziobowa, kilwater, bryzgi, kołysanie okrętu — z kosztem każdego efektu.",
      "kind": "game",
      "kit": "WaterKit",
      "phrases": ["woda", "morze", "fale", "piana", "kilwater"],
      "saved": ["gameLab.water."],
      "art": {
        "img": "assets/labs/water.jpg"
      }
    },
    {
      "file": "labs/land.html",
      "group": "terrain",
      "tab": "Land",
      "tabPl": "Ląd",
      "cat": "world",
      "name": "Land lab",
      "namePl": "Laboratorium lądu",
      "doc": "docs/labs/land.md",
      "desc": "Procedural land and sea from 0 to 100 % land: islands, coasts, fjords, erosion, beaches, surf.",
      "descPl": "Proceduralny ląd i morze od 0 do 100 % lądu: wyspy, wybrzeża, fiordy, erozja, plaże, przybój.",
      "kind": "game",
      "kit": "LandKit",
      "phrases": ["ląd", "teren", "wyspy", "wybrzeże", "erozja"],
      "saved": ["gameLab.land."],
      "art": {
        "img": "assets/labs/land.jpg"
      }
    },
    {
      "file": "labs/caves.html",
      "group": "terrain",
      "tab": "Caves",
      "tabPl": "Jaskinie",
      "cat": "world",
      "name": "Cave lab",
      "namePl": "Laboratorium jaskiń",
      "doc": "docs/labs/caves.md",
      "desc": "Caves from a seed — passages, chambers, drip stones, rubble and lakes — cut in limestone, granite, sandstone or basalt, dry or wet, seen in the light of a flashlight and a lantern.",
      "descPl": "Jaskinie z ziarna — korytarze, komory, nacieki, gruz i jeziorka — w wapieniu, granicie, piaskowcu albo bazalcie, suche lub mokre, w świetle latarki i lampy.",
      "kind": "lab",
      "kit": "CaveKit",
      "phrases": ["jaskinie", "skały", "materiały", "światło", "teren"],
      "saved": ["gameLab.caves."],
      "art": {
        "bg": ["#1c1a17", "#0b0a09"],
        "svg": "<path d=\"M0 100 L0 30 Q30 10 60 28 Q90 46 120 22 Q150 0 200 26 L200 100 Z\" fill=\"#2b2620\"/><path d=\"M20 100 Q40 60 80 62 Q120 64 150 52 Q175 44 190 70 L190 100 Z\" fill=\"#0b0a09\"/><path d=\"M70 28 L74 44 L78 30 Z M110 30 L113 48 L116 30 Z M140 18 L143 34 L146 20 Z\" fill=\"#d8cdb8\" opacity=\".8\"/><path d=\"M95 100 L99 82 L103 100 Z\" fill=\"#d8cdb8\" opacity=\".7\"/><ellipse cx=\"130\" cy=\"88\" rx=\"34\" ry=\"5\" fill=\"#2b6f9a\" opacity=\".55\"/><path d=\"M30 86 L100 58 L100 74 Z\" fill=\"#fff3d6\" opacity=\".18\"/>"
      }
    },
    {
      "file": "labs/surface.html",
      "cat": "world",
      "group": "terrain",
      "tab": "Surface",
      "tabPl": "Powierzchnia",
      "name": "Surface lab",
      "namePl": "Laboratorium powierzchni",
      "doc": "docs/labs/surface.md",
      "desc": "Land on a planet: terrain from its own look, sky, weather, day and night, a base.",
      "descPl": "Ląd na planecie: teren z jej własnego wyglądu, niebo, pogoda, dzień i noc, baza.",
      "kind": "game",
      "kit": "SurfaceKit",
      "phrases": ["ląd", "planeta", "lądowanie", "baza", "pogoda"],
      "saved": ["gameLab.bases"],
      "art": {
        "bg": ["#1c1a17", "#0b0a09"],
        "svg": "<circle cx=\"150\" cy=\"30\" r=\"10\" fill=\"#ffd9a0\"/><path d=\"M0 74 Q40 54 78 66 T150 62 T200 70 V100 H0 Z\" fill=\"#2c5a4a\"/><path d=\"M0 84 Q50 70 100 80 T200 78 V100 H0 Z\" fill=\"#1d3f35\"/><path d=\"M84 66 a12 12 0 0 1 24 0 Z\" fill=\"#9fe8de\"/><rect x=\"95\" y=\"20\" width=\"2\" height=\"46\" fill=\"#f2b84b\" opacity=\".6\"/>"
      }
    },
    {
      "file": "labs/look.html",
      "cat": "world",
      "name": "Look lab",
      "namePl": "Laboratorium wyglądu",
      "doc": "docs/labs/look.md",
      "desc": "Sky, seven weathers, time of day, procedural ageing of surfaces, graphics filters.",
      "descPl": "Niebo, siedem pogód, pora dnia, proceduralne starzenie powierzchni, filtry grafiki.",
      "kind": "game",
      "kit": "SkyKit",
      "phrases": ["niebo", "pogoda", "pora dnia", "starzenie", "filtry"],
      "saved": ["gameLab.look."],
      "art": {
        "img": "assets/labs/look.jpg"
      }
    },
    {
      "file": "labs/filters.html",
      "cat": "world",
      "name": "Filters lab",
      "namePl": "Laboratorium filtrów",
      "doc": "docs/labs/filters.md",
      "desc": "The camera look from the water labs on a choice of scenes — exposure, tone mapping, colour, glow, vignette, grain, lens effects, sharpening; compared with the clean image, with the cost of every effect.",
      "descPl": "Wygląd kamery z laboratoriów wodnych na wybranych scenach — ekspozycja, mapowanie tonów, kolor, poświata, winieta, ziarno, efekty obiektywu, wyostrzenie; w porównaniu z czystym obrazem, z kosztem każdego efektu.",
      "kind": "lab",
      "kit": "LookPipeline",
      "phrases": ["filtry", "grafika", "kamera", "obraz", "efekty", "tone mapping"],
      "saved": ["gameLab.filters."],
      "art": {
        "bg": ["#1c2436", "#0b0e16"],
        "svg": "<defs><linearGradient id=\"fl\" x1=\"0\" x2=\"1\"><stop offset=\"0\" stop-color=\"#5b8cff\"/><stop offset=\".5\" stop-color=\"#36d6b5\"/><stop offset=\"1\" stop-color=\"#f2b84b\"/></linearGradient></defs><circle cx=\"78\" cy=\"50\" r=\"30\" fill=\"none\" stroke=\"url(#g)\" stroke-width=\"3\" opacity=\".8\"/><circle cx=\"122\" cy=\"50\" r=\"30\" fill=\"url(#fl)\" opacity=\".35\"/><circle cx=\"100\" cy=\"50\" r=\"12\" fill=\"#fff\" opacity=\".85\"/><path d=\"M30 86 H170\" stroke=\"#9fb4ff\" stroke-width=\"2\" opacity=\".5\"/>"
      }
    },
    {
      "file": "labs/structures.html",
      "cat": "world",
      "name": "Structures lab",
      "namePl": "Laboratorium budowli",
      "doc": "docs/labs/structures.md",
      "desc": "Structures at real scale: by the water a jack-up drilling rig, a quay, a breakwater; on land the junkyard's machines, platform, fence and buyback point.",
      "descPl": "Budowle w prawdziwej skali: nad wodą platforma wiertnicza typu jack-up, nabrzeże, falochron; na lądzie maszyny, platforma, ogrodzenie i punkt skupu ze złomowiska.",
      "kind": "lab",
      "kit": "StructKit",
      "phrases": ["woda", "ląd", "budowle", "platforma", "nabrzeże", "złom"],
      "saved": ["gameLab.structures."],
      "art": {
        "img": "assets/labs/structures.jpg"
      }
    },
    {
      "file": "labs/city.html",
      "cat": "world",
      "name": "City lab",
      "namePl": "Laboratorium miasta",
      "doc": "docs/labs/city.md",
      "desc": "A building creator: houses, tenements, blocks of flats, skyscrapers, offices and supermarkets on any outline — windows, entrances, shop windows, balconies, cornices and roofs placed procedurally. Far away the facade is baked into textures and drawn with parallax: flat walls with recessed windows, the same windows lit at night. Warsaw buildings from OpenStreetMap in our look, by address: a high-rise with a spire, a railway station, skyscrapers. Destruction mode: buildings of parts that break like they are built — hit them, throw things, send a tornado.",
      "descPl": "Kreator budynków: domy, kamienice, bloki, wieżowce, biurowce i markety na dowolnym obrysie — okna, wejścia, witryny, balkony, gzymsy i dachy rozmieszczane proceduralnie. Z daleka fasada wypalona w tekstury i rysowana z paralaksą: płaskie ściany z oknami we wnękach, nocą świecą te same okna. Budynki Warszawy z OpenStreetMap w naszym wyglądzie, pod adresami: gmach z iglicą, dworzec, wieżowce. Tryb zniszczeń: budynki z części, które pękają tak, jak są zbudowane — uderzenie, rzut, trąba.",
      "kind": "lab",
      "kit": "CityKit",
      "phrases": ["ląd", "miasto", "budynki", "fasady", "paralaksa", "LOD", "Warszawa", "zniszczenie"],
      "saved": ["gameLab.city."],
      "art": {
        "bg": ["#1d2430", "#0c1016"],
        "svg": "<path d=\"M0 86 H200\" stroke=\"#4a5262\" stroke-width=\"2\"/><rect x=\"22\" y=\"40\" width=\"38\" height=\"46\" fill=\"#c9b48c\"/><path d=\"M18 40 L41 24 L64 40 Z\" fill=\"#7a3a2a\"/><rect x=\"70\" y=\"14\" width=\"34\" height=\"72\" fill=\"#5d6a78\"/><rect x=\"112\" y=\"30\" width=\"64\" height=\"56\" fill=\"#b9b3a6\"/><g fill=\"#2b3f4f\"><rect x=\"28\" y=\"48\" width=\"8\" height=\"10\"/><rect x=\"46\" y=\"48\" width=\"8\" height=\"10\"/><rect x=\"28\" y=\"66\" width=\"8\" height=\"10\"/><rect x=\"118\" y=\"38\" width=\"10\" height=\"8\"/><rect x=\"136\" y=\"38\" width=\"10\" height=\"8\"/><rect x=\"154\" y=\"38\" width=\"10\" height=\"8\"/><rect x=\"118\" y=\"54\" width=\"10\" height=\"8\"/><rect x=\"154\" y=\"54\" width=\"10\" height=\"8\"/></g><g fill=\"#ffc477\"><rect x=\"46\" y=\"66\" width=\"8\" height=\"10\"/><rect x=\"136\" y=\"54\" width=\"10\" height=\"8\"/><rect x=\"76\" y=\"22\" width=\"22\" height=\"4\"/><rect x=\"76\" y=\"46\" width=\"22\" height=\"4\"/></g><g fill=\"#8fb2c9\" opacity=\".55\"><rect x=\"76\" y=\"30\" width=\"22\" height=\"4\"/><rect x=\"76\" y=\"38\" width=\"22\" height=\"4\"/><rect x=\"76\" y=\"54\" width=\"22\" height=\"4\"/><rect x=\"76\" y=\"62\" width=\"22\" height=\"4\"/></g>"
      }
    },
    {
      "file": "labs/streets.html",
      "cat": "world",
      "name": "Streets lab",
      "namePl": "Laboratorium ulic",
      "doc": "docs/labs/streets.md",
      "desc": "Streets from code at real scale: city streets, avenues, country roads, paths and cycle paths with kerbs and paving slabs; crossings with traffic lights, viaducts, tunnels, an underpass, a pedestrian subway, footbridges, street lamps, Polish road signs, bollards, railings, noise walls and parking spaces.",
      "descPl": "Ulice z kodu w prawdziwej skali: miejskie, aleje, drogi wiejskie, ścieżki i drogi dla rowerów z krawężnikami i płytami chodnikowymi; skrzyżowania z sygnalizacją, wiadukty, tunele, tunel pod terenem, przejście podziemne, kładki, latarnie, polskie znaki drogowe, słupki, barierki, ekrany dźwiękochłonne i miejsca parkingowe.",
      "kind": "lab",
      "kit": "StreetKit",
      "phrases": ["ląd", "ulice", "drogi", "miasto", "skrzyżowania", "wiadukty"],
      "saved": ["gameLab.streets."],
      "art": {
        "bg": ["#2b2f33", "#121416"],
        "svg": "<path d=\"M0 92 H200\" stroke=\"#4f5a50\" stroke-width=\"2\"/><path d=\"M0 70 H200 V92 H0 Z\" fill=\"#3a3d40\"/><path d=\"M0 66 H200 V70 H0 Z\" fill=\"#9a9890\"/><path d=\"M0 92 H200 V96 H0 Z\" fill=\"#9a9890\"/><g stroke=\"#e8e8e2\" stroke-width=\"2\"><path d=\"M8 81 H28 M44 81 H64 M80 81 H100 M116 81 H136 M152 81 H172 M188 81 H200\"/></g><path d=\"M150 66 V22 Q150 16 158 16 H172\" stroke=\"#9aa0a3\" stroke-width=\"3\" fill=\"none\"/><rect x=\"166\" y=\"14\" width=\"14\" height=\"5\" fill=\"#f2d88a\"/><rect x=\"40\" y=\"34\" width=\"10\" height=\"26\" fill=\"#1c1d1f\"/><circle cx=\"45\" cy=\"40\" r=\"3\" fill=\"#ff2a14\"/><circle cx=\"45\" cy=\"47\" r=\"3\" fill=\"#4a3a10\"/><circle cx=\"45\" cy=\"54\" r=\"3\" fill=\"#123a22\"/><path d=\"M45 60 V66\" stroke=\"#9aa0a3\" stroke-width=\"2\"/>"
      }
    },
    {
      "file": "labs/interiors.html",
      "cat": "world",
      "name": "Interiors Lab",
      "namePl": "Laboratorium wnętrz",
      "doc": "docs/labs/interiors.md",
      "desc": "A closed room of glossy white ceramic tiles: evenly laid tiles with grout and a slightly wavy surface, warm light panels under a plaster ceiling and shallow water over the floor reflecting the room; size, height, water depth and panels set with sliders.",
      "descPl": "Zamknięty pokój z białej, błyszczącej glazury: kafle ułożone równo, z fugą, o lekko falistej powierzchni, ciepłe panele świetlne pod tynkowanym sufitem i płytka woda na podłodze, odbijająca pokój; wymiary, wysokość, głębokość wody i panele — suwakami.",
      "kind": "lab",
      "kit": "tiled-room",
      "phrases": ["wnętrza", "pokój", "kafelki", "glazura", "woda", "światło"],
      "saved": ["gameLab.interiors."],
      "art": {
        "bg": ["#3a332b", "#15120f"],
        "svg": "<path d=\"M30 20 H170 V96 H30 Z\" fill=\"#e9e3d8\"/><g stroke=\"#b9b0a2\" stroke-width=\"1\"><path d=\"M30 33 H170 M30 46 H170 M30 59 H170 M30 72 H170 M30 85 H170\"/><path d=\"M43 20 V96 M56 20 V96 M69 20 V96 M82 20 V96 M95 20 V96 M108 20 V96 M121 20 V96 M134 20 V96 M147 20 V96 M160 20 V96\"/></g><rect x=\"60\" y=\"8\" width=\"30\" height=\"6\" fill=\"#ffe2b0\"/><rect x=\"110\" y=\"8\" width=\"30\" height=\"6\" fill=\"#ffe2b0\"/><path d=\"M30 88 H170 V96 H30 Z\" fill=\"#9fc3cf\" opacity=\".45\"/><ellipse cx=\"75\" cy=\"92\" rx=\"14\" ry=\"2\" fill=\"#fff3d6\" opacity=\".8\"/><ellipse cx=\"125\" cy=\"92\" rx=\"14\" ry=\"2\" fill=\"#fff3d6\" opacity=\".8\"/>"
      }
    },
    {
      "file": "labs/plants.html",
      "cat": "world",
      "name": "Plants lab",
      "namePl": "Laboratorium roślin",
      "doc": "docs/labs/plants.md",
      "desc": "Trees, palms, shrubs, ferns, cacti and grass grown from code, moving in the wind.",
      "descPl": "Drzewa, palmy, krzewy, paprocie, kaktusy i trawa wyhodowane z kodu, poruszane wiatrem.",
      "kind": "lab",
      "kit": "PlantKit",
      "phrases": ["ląd", "rośliny", "drzewa", "trawa", "wiatr"],
      "saved": ["gameLab.plants."],
      "art": {
        "img": "assets/labs/plants.jpg"
      }
    },
    {
      "file": "labs/biology.html",
      "group": "biology",
      "tab": "Biology",
      "tabPl": "Biologia",
      "cat": "world",
      "name": "Biology lab",
      "namePl": "Laboratorium biologiczne",
      "doc": "docs/labs/biology.md",
      "desc": "A tree grows year by year from a self-organising model: buds compete for light, Leonardo's rule, self-pruning, seasons; oak, crape myrtle, birch, willow, rose and herbs; pruning by the rules of research.",
      "descPl": "Drzewo rośnie rok po roku z modelu samoorganizującego się: pąki konkurują o światło, reguła Leonarda, samooczyszczanie, pory roku; dąb, lagerstremia, brzoza, wierzba, róża i rośliny zielne; przycinanie według badań.",
      "kind": "lab",
      "kit": "GrowKit",
      "phrases": ["ląd", "rośliny", "drzewa", "wzrost", "przycinanie", "biologia"],
      "saved": ["gameLab.biology."],
      "art": {
        "img": "assets/labs/biology.jpg"
      }
    },
    {
      "file": "labs/genetics.html",
      "group": "biology",
      "tab": "Genetics",
      "tabPl": "Genetyka",
      "cat": "world",
      "name": "Genetics lab",
      "namePl": "Laboratorium genetyczne",
      "doc": "docs/labs/genetics.md",
      "desc": "All plants of the biology lab share one DNA: nine genes, each from a real species — an oak with dog rose flowers and birch leaves, a sunflower with a tulip flower; random genes, mutation, species DNA, DNA as letters.",
      "descPl": "Wszystkie rośliny laboratorium biologicznego mają jedno wspólne DNA: dziewięć genów, każdy od prawdziwego gatunku — dąb z kwiatami dzikiej róży i liśćmi brzozy, słonecznik z kwiatem tulipana; losowanie, mutacja, DNA gatunku, zapis literami.",
      "kind": "lab",
      "kit": "GrowKit",
      "phrases": ["ląd", "rośliny", "drzewa", "wzrost", "biologia", "genetyka", "dna"],
      "saved": ["gameLab.genetics."],
      "art": {
        "img": "assets/labs/genetics.jpg"
      }
    },
    {
      "file": "labs/rocks.html",
      "group": "geology",
      "tab": "Rocks",
      "tabPl": "Skały",
      "cat": "geology",
      "name": "Rocks lab",
      "namePl": "Laboratorium skał",
      "doc": "docs/labs/rocks.md",
      "desc": "Rocks from code at real scale: granite boulders, limestone blocks, layered sandstone, angular basalt — boulders, slabs, spires and pebbles with moss and lichen, and a boulder field with scree.",
      "descPl": "Skały z kodu w prawdziwej skali: głazy granitowe, bloki wapienia, piaskowiec w warstwach, kanciasty bazalt — głazy, płyty, iglice i otoczaki z mchem i porostami oraz rumowisko z piargiem.",
      "kind": "lab",
      "kit": "RockKit",
      "phrases": ["ląd", "skały", "kamienie", "głazy", "geologia"],
      "saved": ["gameLab.rocks."],
      "art": {
        "bg": ["#2f3236", "#14161a"],
        "svg": "<path d=\"M0 92 H200\" stroke=\"#4f5a50\" stroke-width=\"2\"/><path d=\"M30 92 L42 58 L70 46 L96 60 L104 92 Z\" fill=\"#8b8781\"/><path d=\"M42 58 L70 46 L74 64 L52 72 Z\" fill=\"#a7a39c\"/><path d=\"M98 92 L112 66 L140 56 L168 70 L176 92 Z\" fill=\"#4d4c4b\"/><path d=\"M112 66 L140 56 L146 72 L122 78 Z\" fill=\"#6a6966\"/><path d=\"M60 50 Q70 44 82 50\" stroke=\"#6f8f3a\" stroke-width=\"4\" fill=\"none\"/><g fill=\"#9a958c\"><ellipse cx=\"84\" cy=\"90\" rx=\"6\" ry=\"3\"/><ellipse cx=\"184\" cy=\"90\" rx=\"5\" ry=\"2.5\"/><ellipse cx=\"20\" cy=\"90\" rx=\"4\" ry=\"2\"/><ellipse cx=\"150\" cy=\"91\" rx=\"4\" ry=\"2\"/></g>"
      }
    },
    {
      "file": "labs/minerals.html",
      "group": "geology",
      "tab": "Minerals",
      "tabPl": "Minerały",
      "cat": "geology",
      "name": "Minerals lab",
      "namePl": "Laboratorium minerałów",
      "doc": "docs/labs/minerals.md",
      "desc": "A cut and polished agate grown the way agate forms: fortification bands following the wall of the hollow, onyx layers settled at the bottom, geodes lined with quartz and amethyst, tiger's eye with a band of light — on a velvet stand in a photo studio.",
      "descPl": "Przecięty i wypolerowany agat zbudowany tak, jak agat powstaje: pasma fortyfikacyjne wzdłuż ściany pustki, warstwy onyksowe osadzone na dnie, geody wyłożone kwarcem i ametystem, tygrysie oko z pasem światła — na aksamitnej podstawce w studiu fotograficznym.",
      "kind": "lab",
      "kit": "AgateKit",
      "phrases": ["geologia", "minerały", "agat", "geody", "kryształy"],
      "saved": ["gameLab.minerals."],
      "art": {
        "bg": ["#2b2d31", "#0c0d0f"],
        "svg": "<ellipse cx=\"100\" cy=\"92\" rx=\"74\" ry=\"7\" fill=\"#030304\"/><path d=\"M44 88 Q38 40 92 30 Q150 26 160 62 Q166 86 140 90 Z\" fill=\"#4f473f\"/><path d=\"M50 86 Q46 46 92 37 Q144 34 152 64 Q156 84 136 86 Z\" fill=\"#6d8299\"/><path d=\"M60 84 Q58 52 94 45 Q136 43 142 66 Q145 82 130 83 Z\" fill=\"#e8ecef\"/><path d=\"M68 82 Q68 58 96 53 Q128 52 132 68 Q134 80 124 81 Z\" fill=\"#8fa3b8\"/><path d=\"M78 80 Q80 63 98 61 Q120 61 122 71 Q123 79 116 79 Z\" fill=\"#bac6d2\"/><g fill=\"#f4f6f8\"><path d=\"M90 78 L94 68 L98 78 Z\"/><path d=\"M100 78 L105 66 L110 78 Z\"/><path d=\"M84 79 L87 72 L90 79 Z\"/><path d=\"M110 78 L113 71 L116 78 Z\"/></g>"
      }
    },
    {
      "file": "labs/items.html",
      "cat": "world",
      "name": "Items lab",
      "namePl": "Laboratorium przedmiotów",
      "doc": "docs/labs/items.md",
      "desc": "Everyday junk at real scale and mass, from the junkyard: tyres, cans, a pot, newspapers, a box, a drum, ingots — near and far models, collision shapes, crush resistance; steel drums crushed under presses as sheet metal that stays bent.",
      "descPl": "Codzienne śmieci w prawdziwej skali i masie, ze Złomowiska: opony, puszki, garnek, gazety, karton, beczka, sztabki — modele z bliska i z daleka, kształty zderzeń, opór na zgniecenie; stalowe beczki zgniatane prasą jak blacha, która zostaje wgnieciona.",
      "kind": "lab",
      "kit": "JunkKit",
      "phrases": ["ląd", "przedmioty", "śmieci", "złom", "opony", "deformacja"],
      "saved": ["gameLab.items."],
      "art": {
        "bg": ["#3a352c", "#1b1915"],
        "svg": "<ellipse cx=\"100\" cy=\"92\" rx=\"80\" ry=\"9\" fill=\"#141210\" opacity=\".6\"/><circle cx=\"62\" cy=\"60\" r=\"30\" fill=\"#1c1c1e\"/><circle cx=\"62\" cy=\"60\" r=\"16\" fill=\"#2a2620\"/><circle cx=\"62\" cy=\"60\" r=\"27\" fill=\"none\" stroke=\"#2c2c2f\" stroke-width=\"3\" stroke-dasharray=\"3 3\"/><rect x=\"104\" y=\"38\" width=\"34\" height=\"52\" rx=\"3\" fill=\"#1f4f8f\"/><rect x=\"104\" y=\"50\" width=\"34\" height=\"3\" fill=\"#163a6a\"/><rect x=\"104\" y=\"74\" width=\"34\" height=\"3\" fill=\"#163a6a\"/><rect x=\"146\" y=\"70\" width=\"10\" height=\"20\" rx=\"2\" fill=\"#b3121b\"/><rect x=\"146\" y=\"70\" width=\"10\" height=\"3\" fill=\"#c8ccd0\"/><rect x=\"160\" y=\"74\" width=\"26\" height=\"16\" fill=\"#d8d2c2\"/><path d=\"M160 82H186M173 74V90\" stroke=\"#b89a6a\" stroke-width=\"1.5\"/>"
      }
    },
    {
      "file": "labs/mechanics.html",
      "cat": "machines",
      "name": "Mechanics lab",
      "namePl": "Laboratorium mechaniki",
      "doc": "docs/labs/mechanics.md",
      "desc": "Machine elements at real scale: involute gears, a planetary gear, roller chains, V-belts, shafts, bearings, couplings, cardan joints, a rack, a crank and a ball screw, a motor with an inverter, contactors, buttons and switches, springs, a pendulum clock, sensors, a timer relay and PID, pumps, valves and cylinders, lenses and lasers — each on its own with its settings, or joined by ports into a bolted machine computed kinematically and physically (backlash, elasticity, belt slip, losses, tooth collisions, loose parts) with an electric circuit.",
      "descPl": "Elementy maszyn w prawdziwej skali: zębatki o zarysie ewolwentowym, przekładnia planetarna, łańcuchy rolkowe, pasy klinowe, wały, łożyska, sprzęgła, przeguby Cardana, listwa zębata, korba i śruba kulowa, silnik z falownikiem, styczniki, przyciski i przełączniki, sprężyny, zegar z wahadłem, czujniki, przekaźnik czasowy i PID, pompy, zawory i siłowniki, soczewki i lasery — każdy osobno z ustawieniami albo połączone portami w przykręconą maszynę liczoną kinematycznie i fizycznie (luz, sprężystość, poślizg pasa, straty, zderzenia zębów, luźne części) z obwodem elektrycznym.",
      "kind": "lab",
      "kit": "MechKit",
      "phrases": ["ląd", "mechanika", "maszyny", "zębatki", "napęd", "elektryka"],
      "saved": ["gameLab.mechanics."],
      "art": {
        "bg": ["#2e2a22", "#14120e"],
        "svg": "<g fill=\"#c9a24a\"><circle cx=\"78\" cy=\"56\" r=\"30\"/></g><g fill=\"#8e949a\"><circle cx=\"128\" cy=\"62\" r=\"18\"/></g><circle cx=\"78\" cy=\"56\" r=\"8\" fill=\"#14120e\"/><circle cx=\"128\" cy=\"62\" r=\"5\" fill=\"#14120e\"/><g stroke=\"#c9a24a\" stroke-width=\"6\"><path d=\"M78 20 V26 M78 86 V92 M42 56 H48 M108 56 H114 M53 31 L57 35 M99 77 L103 81 M53 81 L57 77 M99 35 L103 31\"/></g><g stroke=\"#8e949a\" stroke-width=\"5\"><path d=\"M128 40 V44 M128 80 V84 M106 62 H110 M146 62 H150\"/></g><path d=\"M20 96 H180\" stroke=\"#4a4438\" stroke-width=\"3\"/>"
      }
    },
    {
      "file": "labs/watchmaker.html",
      "cat": "machines",
      "name": "Watchmaker lab",
      "namePl": "Laboratorium zegarmistrza",
      "doc": "docs/labs/watchmaker.md",
      "desc": "An ETA/Unitas 6497-1 hand-wound watch movement laid out on the bench: assemble it part by part in the order of the ETA service sheet (click the highlighted part), then real physics runs it — the mainspring drives the going train, the Swiss lever escapement releases the escape wheel and gives the balance its impulse at 18,000 vibrations per hour; wind it with the crown, x-ray the plate and bridges.",
      "descPl": "Mechanizm zegarka ETA/Unitas 6497-1 z ręcznym naciągiem rozłożony na stole: składanie część po części w kolejności z karty serwisowej ETA (kliknij podświetloną część), potem prawdziwa fizyka — sprężyna napędowa ciągnie przekładnię, wychwyt kotwicowy wypuszcza koło wychwytowe i daje balansowi impuls przy 18 000 wahnięć na godzinę; nakręcanie koronką, prześwietlenie płyty i mostków.",
      "kind": "lab",
      "kit": "WatchKit, ClockKit",
      "phrases": ["ląd", "zegarek", "mechanika", "wychwyt", "składanie", "maszyny"],
      "saved": ["gameLab.watchmaker."],
      "art": {
        "img": "assets/labs/watchmaker.jpg"
      }
    },
    {
      "file": "labs/life.html",
      "cat": "life",
      "group": "life",
      "tab": "Life",
      "tabPl": "Życie",
      "name": "Life lab",
      "namePl": "Laboratorium życia",
      "doc": "docs/labs/life.md",
      "desc": "Life forms from blocks: a skeleton, bodies that bend at the joints, moving in their medium — animals on four legs. Humans have their own lab.",
      "descPl": "Formy życia z bloków: szkielet, ciała zginające się w stawach, ruch w swoim ośrodku — zwierzęta na czterech nogach. Ludzie mają własne laboratorium.",
      "kind": "lab",
      "kit": "LifeKit",
      "phrases": ["życie", "zwierzęta", "chód", "nogi"],
      "art": {
        "bg": ["#203a2e", "#0b1611"],
        "svg": "<g fill=\"none\" stroke=\"#e8d2b8\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M64 56 Q100 44 136 56 M74 58 L66 92 M90 54 L94 92 M114 54 L108 92 M128 58 L136 92 M136 56 Q150 44 156 30\"/></g><circle cx=\"158\" cy=\"26\" r=\"7\" fill=\"#e8d2b8\"/><path d=\"M0 92 H200\" stroke=\"#5fd0a0\" stroke-width=\"2\" opacity=\".5\"/><g stroke=\"#5fd0a0\" stroke-width=\"1.5\" opacity=\".45\"><path d=\"M30 92 V86 M60 92 V86 M140 92 V86 M170 92 V86\"/></g>"
      }
    },
    {
      "file": "labs/creator.html",
      "cat": "life",
      "group": "life",
      "tab": "Creature editor",
      "tabPl": "Edytor stworów",
      "name": "Creature editor",
      "namePl": "Edytor stworów",
      "doc": "docs/labs/life.md",
      "desc": "Build a creature: drag its spine into shape, give it pairs of legs anywhere — it walks, on any number of legs. The hosts of the film blogs are here too: whole, taken apart, talking.",
      "descPl": "Zbuduj stwora: wygnij jego kręgosłup, daj mu pary nóg gdziekolwiek — chodzi, na dowolnej liczbie nóg. Są tu też prowadzący blogów w postaci filmu: w całości, rozłożeni na części, mówiący.",
      "kind": "lab",
      "kit": "LifeKit",
      "phrases": ["życie", "stwory", "chód", "nogi", "robot"],
      "saved": ["creatorLab."],
      "art": {
        "bg": ["#203a2e", "#0b1611"],
        "svg": "<path d=\"M40 60 Q70 30 110 42 T170 34\" fill=\"none\" stroke=\"#e8c79a\" stroke-width=\"10\" stroke-linecap=\"round\"/><g stroke=\"#e8c79a\" stroke-width=\"4\" stroke-linecap=\"round\"><path d=\"M75 44 L68 80 M95 42 L100 80 M125 40 L118 80 M145 38 L152 80\"/></g><g fill=\"#f8bb56\"><circle cx=\"40\" cy=\"60\" r=\"5\"/><circle cx=\"80\" cy=\"40\" r=\"5\"/><circle cx=\"120\" cy=\"41\" r=\"5\"/><circle cx=\"170\" cy=\"34\" r=\"5\"/></g><g fill=\"#36d6b5\"><circle cx=\"75\" cy=\"44\" r=\"4\"/><circle cx=\"145\" cy=\"38\" r=\"4\"/></g>"
      }
    },
    {
      "file": "labs/human.html",
      "cat": "life",
      "group": "life",
      "tab": "Human",
      "tabPl": "Człowiek",
      "name": "Human lab",
      "namePl": "Laboratorium człowieka",
      "doc": "docs/labs/human.md",
      "desc": "Humans from blocks: a skeleton, a body that bends at the joints, a face with expressions; standing, walking, running, with layers on top of any gait.",
      "descPl": "Ludzie z bloków: szkielet, ciało zginające się w stawach, twarz z minami; stanie, chód, bieg, z warstwami na każdym chodzie.",
      "kind": "lab",
      "kit": "LifeKit · human",
      "phrases": ["człowiek", "postać", "chód", "twarz", "animacja"],
      "art": {
        "bg": ["#203a2e", "#0b1611"],
        "svg": "<g fill=\"none\" stroke=\"#e8d2b8\" stroke-width=\"7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M100 40 V66 M100 66 L88 92 M100 66 L114 90 M100 46 L84 62 M100 46 L118 58\"/></g><circle cx=\"100\" cy=\"27\" r=\"9\" fill=\"#e8d2b8\"/><path d=\"M0 92 H200\" stroke=\"#5fd0a0\" stroke-width=\"2\" opacity=\".5\"/><g stroke=\"#5fd0a0\" stroke-width=\"1.5\" opacity=\".45\"><path d=\"M30 92 V86 M60 92 V86 M140 92 V86 M170 92 V86\"/></g>"
      }
    },
    {
      "file": "labs/gear.html",
      "cat": "life",
      "name": "Hero's gear lab",
      "namePl": "Laboratorium przedmiotów bohatera",
      "doc": "docs/labs/gear.md",
      "desc": "The hero's items that give light — a flashlight, a lantern, a glow stick, a lighter, a phone screen — held in first person in a dark cave, and the ways of seeing: the bare eye, night vision, binoculars.",
      "descPl": "Przedmioty bohatera, które dają światło — latarka, lampa naftowa, światło chemiczne, zapalniczka, ekran telefonu — trzymane w dłoni w ciemnej jaskini, i sposoby widzenia: oko, noktowizor, lornetka.",
      "kind": "lab",
      "kit": "GearKit",
      "phrases": ["latarka", "noktowizor", "lornetka", "światło", "ekwipunek", "jaskinie"],
      "saved": ["gameLab.gear."],
      "art": {
        "bg": ["#13201a", "#060a08"],
        "svg": "<circle cx=\"78\" cy=\"50\" r=\"30\" fill=\"#46ff7a\" opacity=\".18\"/><circle cx=\"122\" cy=\"50\" r=\"30\" fill=\"#46ff7a\" opacity=\".18\"/><circle cx=\"78\" cy=\"50\" r=\"30\" fill=\"none\" stroke=\"#7dffa0\" stroke-width=\"2\" opacity=\".6\"/><circle cx=\"122\" cy=\"50\" r=\"30\" fill=\"none\" stroke=\"#7dffa0\" stroke-width=\"2\" opacity=\".6\"/><path d=\"M60 50 H140 M100 40 V60\" stroke=\"#0b1a10\" stroke-width=\"2\"/><rect x=\"150\" y=\"70\" width=\"36\" height=\"9\" rx=\"3\" fill=\"#2a2d33\"/><path d=\"M150 70 L132 62 L132 87 L150 79 Z\" fill=\"#fff3d6\" opacity=\".35\"/>"
      }
    },
    {
      "file": "labs/skin.html",
      "cat": "life",
      "name": "Body Surface Lab",
      "namePl": "Laboratorium powierzchni ciała",
      "doc": "docs/labs/skin.md",
      "desc": "What living things are covered with: skin (pores, freckles, wrinkles, blush, light through thin skin), fur of real hairs or layers (stripes, spots, rosettes, droop, wind), feathers (overlapping rows, shafts and barbs, bars, peacock eyes, iridescence) and scales (reptile, fish, dragon; keels, blotches, diamonds) with real relief; wet or dry.",
      "descPl": "Czym pokryte są istoty: skóra (pory, piegi, zmarszczki, rumieniec, przeświecanie cienkiej skóry), sierść z prawdziwych włosów albo warstw (pręgi, cętki, rozety, opadanie, wiatr), pióra (rzędy dachówkowo, stosiny i promienie, prążki, pawie oczka, tęczowanie) i łuski (gada, ryby, smoka; kile, plamy, romby) z prawdziwym reliefem; mokre albo suche.",
      "kind": "lab",
      "kit": "SkinKit",
      "phrases": ["skóra", "sierść", "pióra", "łuski", "zwierzęta", "tekstura"],
      "saved": ["gameLab.skin."],
      "art": {
        "bg": ["#2e2a24", "#120f0c"],
        "svg": "<g><path d=\"M20 96 Q40 40 60 96\" fill=\"#c9874a\"/><path d=\"M32 96 Q40 66 48 96\" fill=\"#2a1d12\"/></g><g stroke=\"#d99a52\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M74 96 q2 -30 -6 -50 M82 96 q1 -34 4 -54 M90 96 q-2 -28 6 -46 M98 96 q3 -32 -2 -52\"/></g><g fill=\"#3f8a5a\" stroke=\"#173b26\" stroke-width=\"2\"><path d=\"M120 50 l10 14 l-10 14 l-10 -14 z\"/><path d=\"M140 50 l10 14 l-10 14 l-10 -14 z\"/><path d=\"M130 66 l10 14 l-10 14 l-10 -14 z\"/><path d=\"M160 50 l10 14 l-10 14 l-10 -14 z\"/><path d=\"M150 66 l10 14 l-10 14 l-10 -14 z\"/></g><ellipse cx=\"178\" cy=\"30\" rx=\"9\" ry=\"14\" fill=\"#1f6e4a\"/><circle cx=\"178\" cy=\"26\" r=\"5\" fill=\"#1aa3a0\"/><circle cx=\"178\" cy=\"26\" r=\"2.5\" fill=\"#10206a\"/>"
      }
    },
    {
      "file": "labs/morgue.html",
      "cat": "life",
      "group": "sdf",
      "tab": "Morgue",
      "tabPl": "Kostnica",
      "name": "SDF Morgue",
      "namePl": "Kostnica SDF",
      "doc": "docs/labs/morgue.md",
      "desc": "A zombie head computed in a shader: distance functions, raymarching, light in four tones and outlines from geometry, as pixel art. Every roll is a new specimen from a seed.",
      "descPl": "Głowa zombie liczona w shaderze: funkcje odległości, raymarching, światło w czterech tonach i kontur z geometrii, jako pixel art. Każde losowanie to nowy okaz z ziarna.",
      "kind": "lab",
      "kit": "SDF head",
      "phrases": ["zombie", "pixel art", "shader", "SDF", "postać"],
      "art": {
        "bg": ["#1e1b2b", "#15131f"],
        "svg": "<ellipse cx=\"100\" cy=\"46\" rx=\"26\" ry=\"28\" fill=\"#68805a\"/><ellipse cx=\"100\" cy=\"66\" rx=\"18\" ry=\"14\" fill=\"#9cac70\"/><circle cx=\"90\" cy=\"42\" r=\"6\" fill=\"#26223a\"/><circle cx=\"110\" cy=\"40\" r=\"5\" fill=\"#26223a\"/><circle cx=\"110\" cy=\"40\" r=\"2.4\" fill=\"#faee96\"/><rect x=\"92\" y=\"66\" width=\"16\" height=\"6\" fill=\"#1e0a16\"/><rect x=\"94\" y=\"66\" width=\"3\" height=\"3\" fill=\"#d6c896\"/><rect x=\"99\" y=\"66\" width=\"3\" height=\"3\" fill=\"#d6c896\"/><rect x=\"104\" y=\"66\" width=\"3\" height=\"3\" fill=\"#d6c896\"/><path d=\"M70 96 Q100 76 130 96\" fill=\"#4b3d6b\"/>"
      }
    },
    {
      "file": "labs/walkers.html",
      "cat": "life",
      "group": "sdf",
      "tab": "Walkers",
      "tabPl": "Walkers",
      "name": "SDF Walkers",
      "namePl": "SDF Walkers",
      "doc": "docs/labs/walkers/README.md",
      "desc": "Whole zombies built from distance functions, five animations in four directions, sprite sheets with JSON; rate batches and a small neural network learns your taste and steers the rolls.",
      "descPl": "Całe zombie z funkcji odległości, pięć animacji w czterech kierunkach, sprite sheety z JSON; oceniasz partie, a mała sieć neuronowa uczy się Twojego gustu i steruje losowaniem.",
      "kind": "lab",
      "kit": "SDF Walkers",
      "phrases": ["zombie", "pixel art", "sprite", "animacja", "SDF", "sieć neuronowa"],
      "saved": ["sdf-walkers-hud"],
      "art": {
        "bg": ["#1e1b2b", "#15131f"],
        "svg": "<g transform=\"translate(30 18)\"><rect x=\"6\" y=\"0\" width=\"10\" height=\"10\" fill=\"#9cac70\"/><rect x=\"4\" y=\"10\" width=\"14\" height=\"22\" fill=\"#6b5b95\"/><rect x=\"5\" y=\"32\" width=\"5\" height=\"14\" fill=\"#3a3550\"/><rect x=\"12\" y=\"32\" width=\"5\" height=\"18\" fill=\"#3a3550\"/></g><g transform=\"translate(70 20)\"><rect x=\"6\" y=\"0\" width=\"10\" height=\"10\" fill=\"#9cac70\"/><rect x=\"4\" y=\"10\" width=\"14\" height=\"22\" fill=\"#4f7aa8\"/><rect x=\"5\" y=\"32\" width=\"5\" height=\"18\" fill=\"#3a3550\"/><rect x=\"12\" y=\"32\" width=\"5\" height=\"14\" fill=\"#3a3550\"/></g><g transform=\"translate(110 18)\"><rect x=\"6\" y=\"0\" width=\"10\" height=\"10\" fill=\"#9cac70\"/><rect x=\"4\" y=\"10\" width=\"14\" height=\"22\" fill=\"#5f9e7a\"/><rect x=\"5\" y=\"32\" width=\"5\" height=\"14\" fill=\"#3a3550\"/><rect x=\"12\" y=\"32\" width=\"5\" height=\"18\" fill=\"#3a3550\"/></g><g transform=\"translate(150 20)\"><rect x=\"6\" y=\"0\" width=\"10\" height=\"10\" fill=\"#9cac70\"/><rect x=\"4\" y=\"10\" width=\"14\" height=\"22\" fill=\"#a8583a\"/><rect x=\"5\" y=\"32\" width=\"5\" height=\"18\" fill=\"#3a3550\"/><rect x=\"12\" y=\"32\" width=\"5\" height=\"14\" fill=\"#3a3550\"/></g><circle cx=\"100\" cy=\"86\" r=\"3\" fill=\"#f2b84b\"/><circle cx=\"86\" cy=\"86\" r=\"3\" fill=\"#9cac70\"/><circle cx=\"114\" cy=\"86\" r=\"3\" fill=\"#9cac70\"/><path d=\"M86 86 H114\" stroke=\"#9cac70\" stroke-width=\"1\"/>"
      }
    },
    {
      "file": "labs/zombies.html",
      "cat": "life",
      "group": "sdf",
      "tab": "Generator",
      "tabPl": "Generator",
      "name": "Zombie Generator",
      "namePl": "Generator zombie",
      "doc": "docs/labs/zombies.md",
      "desc": "Original zombies from a seed, animated in 8 directions, exported as Unity sprite sheets (JSON, slicer script, ZIP).",
      "descPl": "Oryginalne zombie z ziarna, animowane w 8 kierunkach, eksportowane jako arkusze sprite'ów dla Unity (JSON, skrypt cięcia, ZIP).",
      "kind": "lab",
      "kit": "Pixel Studio",
      "phrases": ["zombie", "postać", "sprite", "animacja", "Unity"],
      "saved": ["gameLab.zombies."],
      "art": {
        "bg": ["#1e1b2b", "#15131f"],
        "svg": "<rect x=\"86\" y=\"12\" width=\"8\" height=\"8\" fill=\"#9db07c\"/><rect x=\"94\" y=\"12\" width=\"8\" height=\"8\" fill=\"#9db07c\"/><rect x=\"102\" y=\"12\" width=\"8\" height=\"8\" fill=\"#9db07c\"/><rect x=\"78\" y=\"20\" width=\"8\" height=\"8\" fill=\"#9db07c\"/><rect x=\"86\" y=\"20\" width=\"8\" height=\"8\" fill=\"#e8e04a\"/><rect x=\"94\" y=\"20\" width=\"8\" height=\"8\" fill=\"#9db07c\"/><rect x=\"102\" y=\"20\" width=\"8\" height=\"8\" fill=\"#9db07c\"/><rect x=\"110\" y=\"20\" width=\"8\" height=\"8\" fill=\"#e8e04a\"/><rect x=\"86\" y=\"28\" width=\"8\" height=\"8\" fill=\"#9db07c\"/><rect x=\"94\" y=\"28\" width=\"8\" height=\"8\" fill=\"#5a1b1b\"/><rect x=\"102\" y=\"28\" width=\"8\" height=\"8\" fill=\"#9db07c\"/><rect x=\"94\" y=\"36\" width=\"8\" height=\"8\" fill=\"#4b5a6e\"/><rect x=\"86\" y=\"44\" width=\"8\" height=\"8\" fill=\"#4b5a6e\"/><rect x=\"94\" y=\"44\" width=\"8\" height=\"8\" fill=\"#4b5a6e\"/><rect x=\"102\" y=\"44\" width=\"8\" height=\"8\" fill=\"#4b5a6e\"/><rect x=\"78\" y=\"52\" width=\"8\" height=\"8\" fill=\"#4b5a6e\"/><rect x=\"94\" y=\"52\" width=\"8\" height=\"8\" fill=\"#4b5a6e\"/><rect x=\"110\" y=\"52\" width=\"8\" height=\"8\" fill=\"#4b5a6e\"/><rect x=\"86\" y=\"60\" width=\"8\" height=\"8\" fill=\"#4b5a6e\"/><rect x=\"102\" y=\"60\" width=\"8\" height=\"8\" fill=\"#4b5a6e\"/><rect x=\"86\" y=\"68\" width=\"8\" height=\"8\" fill=\"#3a3a44\"/><rect x=\"102\" y=\"68\" width=\"8\" height=\"8\" fill=\"#3a3a44\"/><rect x=\"86\" y=\"76\" width=\"8\" height=\"8\" fill=\"#3a3a44\"/><rect x=\"102\" y=\"76\" width=\"8\" height=\"8\" fill=\"#3a3a44\"/>"
      }
    },
    {
      "file": "labs/materials.html",
      "cat": "matter",
      "name": "Materials Lab",
      "namePl": "Laboratorium materiałów",
      "doc": "docs/labs/materials.md",
      "desc": "One library of PBR materials for every lab and game — steel plate, brushed metal, rust, painted hull, copper, gold, wood, rock, concrete, brick, paper, fabric, plaster, ice — generated as seamless maps (colour, normal, roughness, metalness, occlusion) with ageing: wear, dirt, rust.",
      "descPl": "Jedna biblioteka materiałów PBR dla wszystkich laboratoriów i gier — blacha, stal szczotkowana, rdza, malowany kadłub, miedź, złoto, drewno, skała, beton, cegła, papier, tkanina, tynk, lód — generowane jako bezszwowe mapy (barwa, nierówności, szorstkość, metaliczność, zacienienie) ze starzeniem: zużycie, brud, rdza.",
      "kind": "lab",
      "kit": "MatKit",
      "phrases": ["materiały", "tekstura", "metal", "drewno", "skała"],
      "saved": ["gameLab.materials."],
      "art": {
        "bg": ["#2a2d31", "#0d0f11"],
        "svg": "<circle cx=\"64\" cy=\"48\" r=\"24\" fill=\"#8c9399\"/><circle cx=\"58\" cy=\"40\" r=\"8\" fill=\"#d6dbe0\" opacity=\".7\"/><rect x=\"100\" y=\"26\" width=\"44\" height=\"44\" rx=\"3\" fill=\"#8a6a4a\"/><path d=\"M100 37 h44 M100 48 h44 M100 59 h44\" stroke=\"#4e3826\" stroke-width=\"2\"/><path d=\"M150 70 q8 -10 2 -22\" stroke=\"#b5642d\" stroke-width=\"3\" fill=\"none\"/><circle cx=\"60\" cy=\"56\" r=\"5\" fill=\"#9a4a24\" opacity=\".8\"/>"
      }
    },
    {
      "file": "labs/material-stack.html",
      "cat": "matter",
      "name": "Material from Blocks (test)",
      "namePl": "Materiał z klocków (test)",
      "doc": "docs/labs/material-stack.md",
      "desc": "A test: one material that starts as a plain colour, and every checkbox adds one block with its own sliders — pattern, UV layout, bumps, real depth, ageing, reflections, lacquer, directional shine, rainbow film, glass, emission, shadows. A block that is off costs nothing; the lab shows what each one costs.",
      "descPl": "Próba: jeden materiał, który zaczyna jako zwykły kolor, a każdy checkbox dokłada jeden klocek z własnymi suwakami — wzór, ułożenie UV, nierówności, prawdziwa głębia, starzenie, odbicia, lakier, kierunkowy połysk, tęczowy nalot, szkło, emisja, cienie. Wyłączony klocek nic nie kosztuje; laboratorium pokazuje, ile kosztuje każdy.",
      "kind": "lab",
      "kit": "StackKit",
      "phrases": ["materiały", "tekstura"],
      "saved": ["gameLab.materialStack."],
      "art": {
        "bg": ["#2b2a33", "#0e0d12"],
        "svg": "<circle cx=\"62\" cy=\"48\" r=\"26\" fill=\"#b8643c\"/><path d=\"M62 22 a26 26 0 0 1 0 52 z\" fill=\"#8c9399\"/><path d=\"M62 35 h23 M62 48 h26 M62 61 h23 M74 25 v10 M80 35 v13 M72 48 v13\" stroke=\"#4a4f55\" stroke-width=\"2\"/><circle cx=\"52\" cy=\"38\" r=\"6\" fill=\"#fff\" opacity=\".45\"/><g fill=\"none\" stroke=\"#f47d50\" stroke-width=\"2.5\"><rect x=\"104\" y=\"24\" width=\"12\" height=\"12\" rx=\"3\"/><rect x=\"104\" y=\"42\" width=\"12\" height=\"12\" rx=\"3\"/><rect x=\"104\" y=\"60\" width=\"12\" height=\"12\" rx=\"3\"/><path d=\"M106.500 30 l3 3 l5 -6 M106.500 48 l3 3 l5 -6\"/></g><path d=\"M122 30 h26 M122 48 h20 M122 66 h24\" stroke=\"#d9d2c8\" stroke-width=\"3\" stroke-linecap=\"round\"/>"
      }
    },
    {
      "file": "labs/atoms.html",
      "cat": "matter",
      "name": "Atom Lab",
      "namePl": "Laboratorium atomowe",
      "doc": "docs/labs/atoms.md",
      "desc": "The real periodic table (118 elements), atoms with their electron shells, 3,300 nuclides from NUBASE2020 (masses, half-lives, decay modes) and a particle accelerator: fire protons, neutrons, electrons or ions at a target and see which nuclei come out — Coulomb barrier, compound nucleus, evaporation, fission, decay chains.",
      "descPl": "Prawdziwa tablica Mendelejewa (118 pierwiastków), atomy z powłokami elektronowymi, 3300 nuklidów z NUBASE2020 (masy, czasy połowicznego rozpadu, rodzaje rozpadu) i akcelerator cząstek: ostrzeliwanie tarczy protonami, neutronami, elektronami albo jonami i nowe jądra — bariera Coulomba, jądro złożone, odparowanie, rozszczepienie, łańcuchy rozpadów.",
      "kind": "lab",
      "kit": "AtomKit",
      "phrases": ["atomy", "pierwiastki", "tablica Mendelejewa", "izotopy", "akcelerator", "fizyka jądrowa"],
      "saved": ["gameLab.atoms."],
      "art": {
        "bg": ["#1d2433", "#0b0e15"],
        "svg": "<g fill=\"none\" stroke=\"#7fdcff\" stroke-width=\"2\" opacity=\".8\"><ellipse cx=\"100\" cy=\"56\" rx=\"62\" ry=\"20\"/><ellipse cx=\"100\" cy=\"56\" rx=\"62\" ry=\"20\" transform=\"rotate(60 100 56)\"/><ellipse cx=\"100\" cy=\"56\" rx=\"62\" ry=\"20\" transform=\"rotate(-60 100 56)\"/></g><circle cx=\"94\" cy=\"52\" r=\"8\" fill=\"#d9483b\"/><circle cx=\"106\" cy=\"52\" r=\"8\" fill=\"#9aa6b2\"/><circle cx=\"100\" cy=\"62\" r=\"8\" fill=\"#d9483b\"/><circle cx=\"162\" cy=\"56\" r=\"4\" fill=\"#bff0ff\"/><circle cx=\"69\" cy=\"100\" r=\"4\" fill=\"#bff0ff\"/><circle cx=\"131\" cy=\"12\" r=\"4\" fill=\"#bff0ff\"/>"
      }
    },
    {
      "file": "labs/chemistry.html",
      "group": "chemistry",
      "tab": "Lab",
      "tabPl": "Laboratorium",
      "cat": "matter",
      "name": "Chemistry lab",
      "namePl": "Laboratorium chemiczne",
      "doc": "docs/labs/chemistry.md",
      "desc": "Glassware on a lab bench (beakers, Erlenmeyer flasks, a measuring cylinder), reagents on the shelves, a Bunsen burner with a tripod and gauze. Pour along a real stream, mix, heat: pH from the charge balance, precipitates from solubility products, gas bubbles, foam, boiling, flame tests; elephant toothpaste, a volcano, golden rain.",
      "descPl": "Szkło na stole laboratoryjnym (zlewki, kolby stożkowe, menzurka), odczynniki na półkach, palnik Bunsena z trójnogiem i siatką. Przelewanie po prawdziwym torze strugi, mieszanie, ogrzewanie: pH z bilansu ładunków, osady z iloczynów rozpuszczalności, bąble gazu, piana, wrzenie, próba płomieniowa; pasta do zębów dla słonia, wulkan, złoty deszcz.",
      "kind": "lab",
      "kit": "ChemKit",
      "phrases": ["chemia", "reakcje", "zlewki", "palnik", "piana", "osady"],
      "saved": ["gameLab.chemistry."],
      "art": {
        "bg": ["#1f2a33", "#0e1216"],
        "svg": "<path d=\"M84 30H116V36H112V62L136 104H64L88 62V36H84Z\" fill=\"none\" stroke=\"#cfe3ee\" stroke-width=\"3\"/><path d=\"M74 88H126L136 104H64Z\" fill=\"#d0402c\"/><circle cx=\"96\" cy=\"78\" r=\"3\" fill=\"#f0d0c0\"/><circle cx=\"106\" cy=\"70\" r=\"2\" fill=\"#f0d0c0\"/>"
      }
    },
    {
      "file": "labs/chem-play.html",
      "group": "chemistry",
      "tab": "Play mode",
      "tabPl": "Tryb gry",
      "cat": "matter",
      "name": "Chemistry lab — play mode",
      "namePl": "Laboratorium chemiczne — tryb gry",
      "doc": "docs/labs/chem-play.md",
      "desc": "The chemistry lab you play like a game: the same bench and chemistry without windows. Click to select, hold and drag to move (a ghost shows where it will stand), drop a bottle on a vessel to pour, a ring of actions by the object, drawers with glassware, reagents, elements, electrochemistry and demos.",
      "descPl": "Laboratorium chemiczne, w które gra się jak w grę: ten sam stół i ta sama chemia bez okien. Klik zaznacza, przytrzymanie i przeciągnięcie przenosi (duch pokazuje, gdzie stanie), butelka upuszczona na naczynie przelewa, pierścień czynności przy obiekcie, szuflady ze sprzętem, odczynnikami, pierwiastkami, elektrochemią i pokazami.",
      "kind": "lab",
      "kit": "ChemKit",
      "phrases": ["chemia", "gra", "przelewanie", "zlewki", "reakcje"],
      "saved": ["gameLab.chemistry.play."],
      "art": {
        "bg": ["#1a2a2a", "#0c1414"],
        "svg": "<path d=\"M84 30H116V36H112V62L136 104H64L88 62V36H84Z\" fill=\"none\" stroke=\"#cfe3ee\" stroke-width=\"3\"/><path d=\"M74 88H126L136 104H64Z\" fill=\"#5fd0a0\"/><circle cx=\"100\" cy=\"68\" r=\"34\" fill=\"none\" stroke=\"#f47d50\" stroke-width=\"2\" stroke-dasharray=\"6 8\"/><circle cx=\"100\" cy=\"34\" r=\"6\" fill=\"#f47d50\"/><circle cx=\"134\" cy=\"68\" r=\"6\" fill=\"#f47d50\"/><circle cx=\"66\" cy=\"68\" r=\"6\" fill=\"#f47d50\"/>"
      }
    },
    {
      "file": "labs/chem-models.html",
      "group": "chemistry",
      "tab": "Models",
      "tabPl": "Modele",
      "cat": "matter",
      "name": "Chemistry equipment models lab",
      "namePl": "Laboratorium modeli sprzętu chemicznego",
      "doc": "docs/labs/chem-models.md",
      "desc": "Every model from the chemistry lab on its own, with settings: beakers, flasks, test tube, measuring cylinder, burette, funnel, reagent bottles, metals in jars, thermometer, stoppers, Bunsen burner, stand, stirrer, condenser, electrodes, multimeter, power supply; dimensions, data and the model doctor — or all of them on the bench at once.",
      "descPl": "Każdy model z laboratorium chemicznego osobno, z ustawieniami: zlewki, kolby, probówka, cylinder miarowy, biureta, lejek, butelki z odczynnikami, metale w słoikach, termometr, korki, palnik Bunsena, statyw, mieszadło, chłodnica, elektrody, multimetr, zasilacz; wymiary, dane i doktor modeli — albo wszystkie naraz na stole.",
      "kind": "lab",
      "kit": "ChemKit",
      "phrases": ["modele", "szkło laboratoryjne", "probówka", "zlewka", "kolba", "menzurka", "statyw", "palnik"],
      "saved": ["gameLab.chemmodels."],
      "art": { "bg": ["#1f2a33", "#0e1216"], "svg": "<path d=\"M50 40H70V100H50Z\" fill=\"none\" stroke=\"#cfe3ee\" stroke-width=\"3\"/><path d=\"M96 30H108V60L130 100H74L96 60Z\" fill=\"none\" stroke=\"#cfe3ee\" stroke-width=\"3\"/><path d=\"M140 100V30M140 50H160\" stroke=\"#8e959b\" stroke-width=\"4\"/>" }
    },
    {
      "file": "labs/building-materials.html",
      "cat": "matter",
      "name": "Building materials lab",
      "namePl": "Laboratorium materiałów budowlanych",
      "doc": "docs/labs/building-materials.md",
      "desc": "Brick by brick on mortar: solid, perforated, clinker, calcium silicate and reclaimed bricks in four sizes snap to the masonry grid (65 mm in plan, 75 mm courses) and rotate; mortar fills the bed and head joints. Boards of four woods, floors (porcelain, terracotta, oak floorboards, laminate, parquet). Gypsum plaster applied with a trowel, smoothed while workable, sanded when dry, painted with a roller; drying over time and material quantities.",
      "descPl": "Cegła po cegle na zaprawie: pełna, dziurawka, kratówka, klinkier, silikatowa i rozbiórkowa w czterech formatach przyciągają się do siatki murarskiej (65 mm w planie, warstwy co 75 mm) i obracają; zaprawa wypełnia spoiny wsporne i czołowe. Deski z czterech gatunków drewna, posadzki (gres, terakota, deski dębowe, panele, parkiet). Tynk gipsowy nakładany pacą, wygładzany, póki jest plastyczny, szlifowany suchy, malowany wałkiem; schnięcie w czasie i zużycie materiałów.",
      "kind": "lab",
      "kit": "BuildKit",
      "phrases": ["cegły", "zaprawa", "tynk", "malowanie", "posadzki"],
      "saved": ["gameLab.building."],
      "art": {
        "bg": ["#3a2f2a", "#16120f"],
        "svg": "<path d=\"M40 40H96V56H40ZM100 40H156V56H100ZM70 60H126V76H70ZM40 60H66V76H40ZM130 60H156V76H130ZM40 80H96V96H40ZM100 80H156V96H100Z\" fill=\"#9b4a33\"/><path d=\"M156 40H170V96H156Z\" fill=\"#e9e6de\"/>"
      }
    },
    {
      "file": "labs/art.html",
      "cat": "matter",
      "name": "Art Lab",
      "namePl": "Laboratorium sztuki",
      "doc": "docs/labs/art.md",
      "desc": "2D pictures on a canvas: a subject painted in oil (brush strokes, impasto), watercolour, pencil, ballpoint, ink with a stick, charcoal, pastel, marker, pointillism or engraving, on canvas, paper, wood, parchment or metal lit from the side; conversions and formats (postage stamp, frame). Zoom to the bristles. Examine: paintings, banknotes, coins, stamps and manuscripts — original or forgery — under UV, infrared, X-ray and raking light. Every picture is a JSON spec — for games and AI.",
      "descPl": "Obrazy 2D na płótnie: temat malowany olejem (pociągnięcia pędzla, impast), akwarelą, ołówkiem, długopisem, tuszem patyczkiem, węglem, pastelem, flamastrem, puentylizmem albo rytownictwem, na płótnie, papierze, drewnie, pergaminie lub metalu w świetle bocznym; konwersje i formaty (znaczek pocztowy, rama). Zoom do włosia pędzla. Ekspertyza: obrazy, banknoty, monety, znaczki i rękopisy — oryginał albo fałszerstwo — w UV, podczerwieni, RTG i świetle bocznym. Każdy obraz to spec JSON — dla gier i AI.",
      "kind": "lab",
      "kit": "ArtKit",
      "phrases": ["sztuka", "malarstwo", "obraz", "2D", "znaczki", "ekspertyza", "tekstura", "paleta"],
      "saved": ["gameLab.art."],
      "art": {
        "bg": ["#2b2117", "#120d08"],
        "svg": "<rect x=\"58\" y=\"14\" width=\"84\" height=\"66\" rx=\"2\" fill=\"#d9c7a4\" stroke=\"#d6b25e\" stroke-width=\"4\"/><path d=\"M62 62 Q80 44 98 56 T138 50 V76 H62 Z\" fill=\"#4f6b3a\"/><circle cx=\"120\" cy=\"32\" r=\"8\" fill=\"#f2b84b\"/><path d=\"M66 40 q14 -6 28 0\" stroke=\"#2f5a85\" stroke-width=\"4\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M150 84 L172 60\" stroke=\"#a0522d\" stroke-width=\"4\" stroke-linecap=\"round\"/><path d=\"M146 88 l6 -6 l4 4 z\" fill=\"#e8e1cf\"/>"
      }
    },
    {
      "file": "labs/pixel.html",
      "cat": "matter",
      "name": "Pixel Studio",
      "namePl": "Pixel Studio",
      "doc": "docs/labs/pixel/README.md",
      "desc": "Pixel art with a transparent background: 3D models rendered to pixels, generated sprites and tiles, a pixel editor; palettes, dither, outline; PNG, sprite sheets, GIF. With its own Pixel Doctor.",
      "descPl": "Pixel art z przezroczystym tłem: modele 3D renderowane do pikseli, generowane sprite'y i kafelki, edytor pikseli; palety, dithering, obrys; PNG, arkusze sprite'ów, GIF. Z własnym Pixel Doctorem.",
      "kind": "lab",
      "kit": "Pixel Studio",
      "phrases": ["pixel art", "sprite", "2D", "animacja", "paleta", "GIF"],
      "saved": ["gameLab.pixel."],
      "art": {
        "bg": ["#1d2b22", "#0b120d"],
        "svg": "<rect x=\"80\" y=\"14\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"90\" y=\"14\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"80\" y=\"24\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"90\" y=\"24\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"70\" y=\"34\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"80\" y=\"34\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"90\" y=\"34\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"100\" y=\"34\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"60\" y=\"44\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"70\" y=\"44\" width=\"10\" height=\"10\" fill=\"#13261a\"/><rect x=\"80\" y=\"44\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"90\" y=\"44\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"100\" y=\"44\" width=\"10\" height=\"10\" fill=\"#13261a\"/><rect x=\"110\" y=\"44\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"60\" y=\"54\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"70\" y=\"54\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"80\" y=\"54\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"90\" y=\"54\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"100\" y=\"54\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"110\" y=\"54\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"70\" y=\"64\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"100\" y=\"64\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"60\" y=\"74\" width=\"10\" height=\"10\" fill=\"#8be07a\"/><rect x=\"110\" y=\"74\" width=\"10\" height=\"10\" fill=\"#8be07a\"/>"
      }
    },
    {
      "file": "labs/blocks.html",
      "cat": "voxels",
      "name": "Blocks Lab",
      "namePl": "Laboratorium bloków",
      "doc": "docs/labs/blocks.md",
      "desc": "Bodies built of blocks, from Hive Hunger: rock, iron, ice, sandstone, water, lava and gas in layers (surface, deep, core, veins, pools), solid blocks in materials from the materials lab. Bite a hole: water and lava come loose as droplets that hold together, gas as a drifting cloud — in space, with no gravity.",
      "descPl": "Bryły z bloków, z Hive Hunger: skała, żelazo, lód, piaskowiec, woda, lawa i gaz w warstwach (powierzchnia, głębia, jądro, żyły, jeziorka), bloki stałe w materiałach z laboratorium materiałów. Ugryź dziurę: woda i lawa wypływają kroplami, które trzymają się razem, gaz — dryfującą chmurą, w kosmosie bez grawitacji.",
      "kind": "lab",
      "kit": "BlockKit",
      "phrases": ["bloki", "kosmos", "ciecze", "materiały"],
      "saved": ["gameLab.blocks."],
      "art": {
        "bg": ["#1a1626", "#07060c"],
        "svg": "<rect x=\"70\" y=\"30\" width=\"14\" height=\"14\" fill=\"#8a7d70\"/><rect x=\"84\" y=\"30\" width=\"14\" height=\"14\" fill=\"#7a6e62\"/><rect x=\"98\" y=\"30\" width=\"14\" height=\"14\" fill=\"#8a8f98\"/><rect x=\"70\" y=\"44\" width=\"14\" height=\"14\" fill=\"#3f7fd0\"/><rect x=\"84\" y=\"44\" width=\"14\" height=\"14\" fill=\"#ff5a1f\"/><rect x=\"98\" y=\"44\" width=\"14\" height=\"14\" fill=\"#8a7d70\"/><rect x=\"84\" y=\"58\" width=\"14\" height=\"14\" fill=\"#c4a57c\"/><circle cx=\"128\" cy=\"40\" r=\"4\" fill=\"#3f7fd0\"/><circle cx=\"136\" cy=\"46\" r=\"3\" fill=\"#3f7fd0\"/><circle cx=\"134\" cy=\"62\" r=\"6\" fill=\"#c4a0e8\" opacity=\".6\"/>"
      }
    },
    {
      "file": "labs/effects.html",
      "cat": "effects",
      "group": "effects",
      "tab": "Space",
      "tabPl": "Kosmos",
      "name": "Effects Lab",
      "namePl": "Laboratorium efektów",
      "doc": "docs/labs/effects.md",
      "desc": "Effects from Hive Hunger: a shot with a bow shock, a plasma orb with a fiery tail, debris, lightning, chain lightning, a liquid bubble, a black hole that bends the picture around it, lasers and beams, a tractor beam, a cutting sheet, a force field, a hyperspace jump, a subspace tunnel, the ships' scan wave, and smoke and sparks on land — every number on a slider, saved under a name for the scene editor, where an effect plays on an event.",
      "descPl": "Efekty z Hive Hunger: strzał z falą uderzeniową, kula plazmy z ognistym ogonem, odłamki, błyskawica, piorun łańcuchowy, kula cieczy, czarna dziura zaginająca obraz wokół siebie, lasery i promienie, promień ściągający, promień tnący, pole siłowe, skok w nadprzestrzeń, tunel podprzestrzenny, fala skanu statków oraz dym i iskry na lądzie — każda liczba na suwaku, zapis pod nazwą dla edytora sceny, gdzie efekt gra na zdarzenie.",
      "kind": "lab",
      "kit": "EffectKit",
      "phrases": ["efekty", "kosmos", "wybuchy", "błyskawice"],
      "saved": ["gameLab.effects."],
      "art": {
        "bg": ["#1a1020", "#07050c"],
        "svg": "<path d=\"M40 52 L120 44\" stroke=\"#eaffff\" stroke-width=\"2\"/><circle cx=\"124\" cy=\"44\" r=\"6\" fill=\"#ff9a3c\" opacity=\".85\"/><circle cx=\"62\" cy=\"70\" r=\"5\" fill=\"#ff3ed8\"/><circle cx=\"54\" cy=\"72\" r=\"3\" fill=\"#ff8a3c\" opacity=\".7\"/><circle cx=\"47\" cy=\"74\" r=\"2\" fill=\"#a02010\" opacity=\".6\"/><path d=\"M140 20 L132 36 L142 38 L130 60\" stroke=\"#8fd0ff\" stroke-width=\"2\" fill=\"none\"/><circle cx=\"156\" cy=\"72\" r=\"9\" fill=\"#05030a\" stroke=\"#c9a0ff\" stroke-width=\"1.5\"/>"
      }
    },
    {
      "file": "labs/effects-land.html",
      "cat": "effects",
      "group": "effects",
      "tab": "Land",
      "tabPl": "Ląd",
      "name": "Effects Lab · land",
      "namePl": "Laboratorium efektów · ląd",
      "doc": "docs/labs/effects-land.md",
      "page": "labs/effects.html",
      "desc": "Realistic fire (FireKit): flames coloured by temperature, smoke and sparks driven by the fuel — wood, grass, rubber and tar, paper — and by the wind, flickering firelight; a campfire, a burning plank wall, tyres, a grass fire, paper and a big blaze, by day and by night.",
      "descPl": "Realistyczny ogień (FireKit): płomienie w barwach temperatury, dym i iskry zależne od paliwa — drewno, trawa, guma i papa, papier — i od wiatru, migające światło ognia; ognisko, płonąca ściana z desek, opony, pożar trawy, papier i duży pożar, w dzień i w nocy.",
      "kind": "lab",
      "kit": "FireKit",
      "phrases": ["efekty", "ląd", "ogień", "pożar", "dym"],
      "saved": ["gameLab.effectsLand."],
      "art": {
        "bg": ["#1a1020", "#07050c"],
        "svg": "<path d=\"M44 90 L156 78 M44 78 L156 90\" stroke=\"#6b4426\" stroke-width=\"6\" stroke-linecap=\"round\"/><path d=\"M76 84 Q60 62 78 42 Q82 58 92 54 Q86 34 102 14 Q108 40 122 50 Q138 66 122 84 Z\" fill=\"#ff7a3c\" opacity=\".9\"/><path d=\"M88 84 Q80 70 90 58 Q94 66 100 64 Q98 54 106 46 Q118 62 110 84 Z\" fill=\"#ffd36a\"/><circle cx=\"132\" cy=\"30\" r=\"2\" fill=\"#ffb35a\"/><circle cx=\"64\" cy=\"26\" r=\"1.6\" fill=\"#ffb35a\" opacity=\".8\"/><circle cx=\"142\" cy=\"48\" r=\"1.4\" fill=\"#ff7a3c\"/><path d=\"M118 20 q10 -8 4 -16 q12 4 6 18\" fill=\"none\" stroke=\"#8a8f99\" stroke-width=\"2\" opacity=\".5\"/>"
      }
    },
    {
      "file": "labs/gameui.html",
      "cat": "ui",
      "name": "Game UI Lab",
      "namePl": "Laboratorium UI gry",
      "doc": "docs/labs/gameui.md",
      "desc": "A game's interface as data over a live scene: menu screens, HUD (bars, counters, telegraph, rudder, crosshair, event log, minimap, banners), in-game windows and a dialogue box for characters and the narrator, in skins kept apart from the labs' look — Space, Battle, the engine's, a green terminal, a code editor or your own — with a preview of the basic controls. JSON for AI.",
      "descPl": "Interfejs gry jako dane nad żywą sceną: ekrany menu, HUD (paski, liczniki, telegraf, ster, celownik, dziennik zdarzeń, minimapa, banery), okna w grze i okno dialogowe postaci i narratora, w skórkach oddzielonych od wyglądu laboratoriów — Space, Battle, silnika, zielonego terminala, edytora kodu albo własnych — z podglądem podstawowych kontrolek. JSON dla AI.",
      "kind": "lab",
      "kit": "GameUI",
      "phrases": ["UI", "menu", "HUD", "dialogi", "gra"],
      "saved": ["gameLab.gameui."],
      "art": {
        "bg": ["#13213a", "#060b16"],
        "svg": "<rect x=\"40\" y=\"12\" width=\"120\" height=\"72\" rx=\"6\" fill=\"#0a1430\" stroke=\"#3c55d8\" stroke-width=\"2\"/><rect x=\"48\" y=\"20\" width=\"34\" height=\"6\" fill=\"#0bd99a\"/><rect x=\"48\" y=\"30\" width=\"24\" height=\"6\" fill=\"#f8bb56\"/><rect x=\"128\" y=\"20\" width=\"24\" height=\"24\" rx=\"12\" fill=\"none\" stroke=\"#5f77f7\" stroke-width=\"2\"/><rect x=\"62\" y=\"58\" width=\"76\" height=\"18\" rx=\"3\" fill=\"#050a24\" stroke=\"#e7c27a\" stroke-width=\"1.5\"/><rect x=\"68\" y=\"64\" width=\"40\" height=\"3\" fill=\"#eef1ff\"/><rect x=\"68\" y=\"69\" width=\"28\" height=\"3\" fill=\"#93a6ff\"/>"
      }
    },
    {
      "file": "labs/graphics.html",
      "cat": "ui",
      "name": "Graphics Options Lab",
      "namePl": "Laboratorium opcji grafiki",
      "doc": "docs/labs/graphics.md",
      "desc": "Every graphics option a game on the engine gives its players, from one catalog — presets (AUTO steps down and back up while playing), automatic resolution, frame limiter, anti-aliasing, shadows, detail, effects — on a live game scene, with the cost of each option measured on this computer and the set a game shows saved under a name.",
      "descPl": "Wszystkie opcje grafiki, które gra na silniku daje graczom, z jednego katalogu — presety (AUTO schodzi i wraca w czasie gry), rozdzielczość automatyczna, limit klatek, wygładzanie, cienie, szczegóły, efekty — na żywej scenie gry, z kosztem każdej opcji zmierzonym na tym komputerze i zestawem, który gra pokazuje, zapisanym pod nazwą.",
      "kind": "lab",
      "kit": "GraphicsOptions",
      "phrases": ["grafika", "opcje", "wydajność", "optymalizacja", "cienie", "rozdzielczość"],
      "saved": ["gameLab.graphics."],
      "art": {
        "bg": ["#1b2234", "#090c14"],
        "svg": "<rect x=\"44\" y=\"16\" width=\"112\" height=\"68\" rx=\"6\" fill=\"#0d1424\" stroke=\"#f47d50\" stroke-width=\"2\"/><path d=\"M56 36h56M56 50h40M56 64h66\" stroke=\"#9fb4ff\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".7\"/><circle cx=\"118\" cy=\"36\" r=\"5\" fill=\"#f47d50\"/><circle cx=\"102\" cy=\"50\" r=\"5\" fill=\"#36d6b5\"/><circle cx=\"128\" cy=\"64\" r=\"5\" fill=\"#f2b84b\"/><path d=\"M134 26v18M140 32v12M146 22v22\" stroke=\"#36d6b5\" stroke-width=\"3\"/>"
      }
    },
    {
      "file": "labs/trees.html",
      "cat": "ui",
      "name": "Tech Tree Lab",
      "namePl": "Laboratorium drzewek",
      "doc": "docs/labs/trees.md",
      "desc": "A game's upgrade or research tree as data, from Hive Hunger and Space: branches with colours, nodes with parents (any one or all), cost and levels, effects and texts in English and Polish, in a radial pixel-art view or a circuit board over a planet, with a background from the art lab — edited with the mouse, tried out with points, checked for nodes nobody can reach and for loops, saved under a name, shown as a game UI window. JSON for AI.",
      "descPl": "Drzewko ulepszeń albo badań gry jako dane, z Hive Hunger i Space: gałęzie z kolorami, węzły z rodzicami (którykolwiek albo wszyscy), koszt i poziomy, efekty i teksty po angielsku i polsku, w promienistym widoku pixel art albo jako płytka drukowana nad planetą, z tłem z laboratorium sztuki — edytowane myszą, sprawdzane w próbie z punktami, badane pod kątem nieosiągalnych węzłów i pętli, zapisywane pod nazwą, pokazywane jako okno UI gry. JSON dla AI.",
      "kind": "lab",
      "kit": "TreeKit",
      "phrases": ["drzewko", "ulepszenia", "badania", "gra", "pixel art"],
      "saved": ["gamelab.trees"],
      "art": {
        "bg": ["#140c26", "#07040e"],
        "svg": "<path d=\"M60 84 A40 40 0 0 1 140 84\" fill=\"none\" stroke=\"#2a1d45\" stroke-width=\"1.5\"/><path d=\"M36 84 A64 64 0 0 1 164 84\" fill=\"none\" stroke=\"#2a1d45\" stroke-width=\"1.5\"/><g stroke-width=\"1.5\"><path d=\"M100 84 L70 56 L56 30\" stroke=\"#78ff8c\"/><path d=\"M100 84 L100 50 L100 22\" stroke=\"#ff5a96\"/><path d=\"M100 84 L132 58 L146 32\" stroke=\"#be8cff\"/><path d=\"M100 50 L132 58\" stroke=\"#c9b0ff\" stroke-dasharray=\"3 3\"/></g><path d=\"M100 74 L110 84 L100 94 L90 84 Z\" fill=\"#ffd65c\"/><path d=\"M70 50 L76 56 L70 62 L64 56 Z\" fill=\"#78ff8c\"/><path d=\"M100 44 L106 50 L100 56 L94 50 Z\" fill=\"#ff5a96\"/><path d=\"M132 51 L138 55 L138 62 L132 66 L126 62 L126 55 Z\" fill=\"#140c26\" stroke=\"#be8cff\" stroke-width=\"1.5\"/><circle cx=\"56\" cy=\"30\" r=\"3.5\" fill=\"#140c26\" stroke=\"#78ff8c\"/><circle cx=\"100\" cy=\"22\" r=\"3.5\" fill=\"#ff5a96\"/><circle cx=\"146\" cy=\"32\" r=\"3.5\" fill=\"#140c26\" stroke=\"#46385e\"/>"
      }
    },
    {
      "file": "labs/sound.html",
      "cat": "ui",
      "group": "sound",
      "tab": "Music",
      "tabPl": "Muzyka",
      "name": "Sound lab · music",
      "namePl": "Laboratorium dźwięku · muzyka",
      "doc": "docs/labs/sound.md",
      "desc": "The game's music, made live from layers and a seed: moods and ambient music, songs, drones, pads, chimes, whispers, a robot's voice — through the engine's mixer.",
      "descPl": "Muzyka gry tworzona na żywo z warstw i ziarna: nastroje i muzyka ambientowa, piosenki, burdony, plamy, dzwonki, szepty, głos robota — przez mikser silnika.",
      "kind": "lab",
      "kit": "MusicKit",
      "phrases": ["dźwięk", "muzyka", "ambient"],
      "saved": ["soundLab."],
      "art": {
        "bg": ["#1f1840", "#0b0818"],
        "svg": "<g fill=\"none\" stroke-linecap=\"round\"><path d=\"M18 44 V56\" stroke=\"#36d6b5\" stroke-width=\"2.2\" opacity=\"0.525\"/><path d=\"M22.6 26.61905486672678 V73.38094513327322\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.7422618141659152\"/><path d=\"M27.2 16.33244614410112 V83.66755385589889\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.870844423198736\"/><path d=\"M31.799999999999997 16.613191587785153 V83.38680841221485\" stroke=\"#36d6b5\" stroke-width=\"2.2\" opacity=\"0.8673351051526856\"/><path d=\"M36.4 25.652195991217393 V74.3478040087826\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.7543475501097826\"/><path d=\"M41 37.54328236833426 V62.45671763166574\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.6057089703958218\"/><path d=\"M45.599999999999994 42.359795783242234 V57.640204216757766\" stroke=\"#36d6b5\" stroke-width=\"2.2\" opacity=\"0.5455025527094721\"/><path d=\"M50.199999999999996 41.774032526376715 V58.225967473623285\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.5528245934202911\"/><path d=\"M54.8 40.4737913384299 V59.5262086615701\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.5690776082696263\"/><path d=\"M59.4 33.6302228410456 V66.3697771589544\" stroke=\"#36d6b5\" stroke-width=\"2.2\" opacity=\"0.65462221448693\"/><path d=\"M64 31.889564309920857 V68.11043569007914\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.6763804461259892\"/><path d=\"M68.6 38.7069812597759 V61.2930187402241\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.5911627342528012\"/><path d=\"M73.19999999999999 35.38888167229133 V64.61111832770867\" stroke=\"#36d6b5\" stroke-width=\"2.2\" opacity=\"0.6326389790963584\"/><path d=\"M77.8 20.247264086663645 V79.75273591333635\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.8219091989167044\"/><path d=\"M82.39999999999999 11.082670043112977 V88.91732995688702\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.9364666244610877\"/><path d=\"M87 12.632565464129058 V87.36743453587094\" stroke=\"#36d6b5\" stroke-width=\"2.2\" opacity=\"0.9170929316983868\"/><path d=\"M91.6 24.585259859291735 V75.41474014070826\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.7676842517588534\"/><path d=\"M96.19999999999999 41.68946906627234 V58.31053093372766\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.5538816366715957\"/><path d=\"M100.8 31.50764153167958 V68.49235846832042\" stroke=\"#36d6b5\" stroke-width=\"2.2\" opacity=\"0.6811544808540052\"/><path d=\"M105.39999999999999 24.783365641958092 V75.21663435804192\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.7652079294755239\"/><path d=\"M110 27.33129532012908 V72.66870467987093\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.7333588084983865\"/><path d=\"M114.6 35.39147797834034 V64.60852202165967\" stroke=\"#36d6b5\" stroke-width=\"2.2\" opacity=\"0.6326065252707458\"/><path d=\"M119.19999999999999 42.58956450801383 V57.41043549198617\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.5426304436498272\"/><path d=\"M123.8 43.666744131541456 V56.333255868458544\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.5291656983557318\"/><path d=\"M128.39999999999998 37.52236702106481 V62.47763297893519\" stroke=\"#36d6b5\" stroke-width=\"2.2\" opacity=\"0.6059704122366899\"/><path d=\"M133 27.877806521130463 V72.12219347886953\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.7265274184858692\"/><path d=\"M137.6 21.1895620944689 V78.8104379055311\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.8101304738191388\"/><path d=\"M142.2 22.964536940537663 V77.03546305946233\" stroke=\"#36d6b5\" stroke-width=\"2.2\" opacity=\"0.7879432882432793\"/><path d=\"M146.79999999999998 34.52035507370054 V65.47964492629946\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.6434955615787432\"/><path d=\"M151.39999999999998 36.002456274638206 V63.997543725361794\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.6249692965670224\"/><path d=\"M156 19.802719458157615 V80.19728054184239\" stroke=\"#36d6b5\" stroke-width=\"2.2\" opacity=\"0.8274660067730298\"/><path d=\"M160.6 11.733887612941004 V88.266112387059\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.9283264048382375\"/><path d=\"M165.2 14.768444808650273 V85.23155519134973\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.8903944398918716\"/><path d=\"M169.79999999999998 26.530139473793124 V73.46986052620687\" stroke=\"#36d6b5\" stroke-width=\"2.2\" opacity=\"0.7433732565775859\"/><path d=\"M174.39999999999998 40.68256113662587 V59.31743886337413\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.5664679857921766\"/><path d=\"M179 37.59936975210632 V62.40063024789368\" stroke=\"#9fb4ff\" stroke-width=\"2.2\" opacity=\"0.605007878098671\"/></g><path d=\"M14 50 Q40 20 66 50 T118 50 T170 50 T190 50\" fill=\"none\" stroke=\"#f2b84b\" stroke-width=\"1.8\" opacity=\".8\"/>"
      }
    },
    {
      "file": "labs/sound-effects.html",
      "cat": "ui",
      "group": "sound",
      "tab": "Effects",
      "tabPl": "Efekty",
      "name": "Sound lab · effects and ambience",
      "namePl": "Laboratorium dźwięku · efekty i otoczenie",
      "doc": "docs/labs/sound-effects.md",
      "desc": "Sound effects and the sound of places, made live from code: explosions, shots, thunder, water, impacts, birds, wind, rain, the sea, fire, an engine; ambiences from layers (forest, city park, seaside, storm, night), sound in space.",
      "descPl": "Efekty dźwiękowe i dźwięk miejsc tworzone na żywo z kodu: wybuchy, strzały, grzmot, woda, uderzenia, ptaki, wiatr, deszcz, morze, ogień, silnik; tła miejsc z warstw (las, park, brzeg morza, burza, noc), dźwięk w przestrzeni.",
      "kind": "lab",
      "kit": "SfxKit",
      "phrases": ["dźwięk", "efekty dźwiękowe", "otoczenie", "ptaki", "wybuchy"],
      "saved": ["gameLab.soundFx."],
      "art": {
        "bg": ["#1a2030", "#0b0e16"],
        "svg": "<path d=\"M0 70 Q20 70 30 40 Q40 10 50 60 Q60 95 70 50 Q78 20 88 55 Q96 80 104 62 Q114 45 124 66 Q140 80 200 70\" fill=\"none\" stroke=\"#f2b84b\" stroke-width=\"2\" opacity=\".85\"/><circle cx=\"150\" cy=\"32\" r=\"14\" fill=\"#ff7a5c\" opacity=\".55\"/><circle cx=\"150\" cy=\"32\" r=\"24\" fill=\"none\" stroke=\"#ff7a5c\" stroke-width=\"1.5\" opacity=\".4\"/><path d=\"M40 30 q6 -6 12 0 q6 -6 12 0\" fill=\"none\" stroke=\"#36d6b5\" stroke-width=\"1.6\"/><path d=\"M0 88 Q30 82 60 88 T120 88 T200 88\" fill=\"none\" stroke=\"#5fb8f0\" stroke-width=\"1.6\" opacity=\".7\"/>"
      }
    },
    {
      "file": "labs/sound-speech.html",
      "cat": "ui",
      "group": "sound",
      "tab": "Speech",
      "tabPl": "Mowa",
      "name": "Sound lab · speech",
      "namePl": "Laboratorium dźwięku · mowa",
      "doc": "docs/labs/sound-speech.md",
      "desc": "Speech without recordings: real Polish speech from phonetic rules (SpeechKit: pronunciation, stress, melody, a formant synthesiser; spectrogram, IPA, WAV) and voices for game characters — browser speech, formant babble, whispers, effects; a talking LifeKit head with lip sync.",
      "descPl": "Mowa bez nagrań: prawdziwa polska mowa z reguł fonetyki (SpeechKit: wymowa, akcent, melodia, syntezator formantowy; spektrogram, IPA, WAV) i głosy postaci gry — mowa przeglądarki, bełkot z formantów, szept, efekty; mówiąca głowa LifeKit z ruchem ust.",
      "kind": "lab",
      "kit": "SpeechKit, VoiceKit",
      "phrases": ["dźwięk", "mowa", "głos", "postacie", "usta"],
      "saved": ["gameLab.speech."],
      "art": {
        "bg": ["#22182e", "#0e0a14"],
        "svg": "<path d=\"M60 30 h80 a12 12 0 0 1 12 12 v22 a12 12 0 0 1 -12 12 h-46 l-18 14 v-14 h-16 a12 12 0 0 1 -12 -12 v-22 a12 12 0 0 1 12 -12z\" fill=\"none\" stroke=\"#c68ae8\" stroke-width=\"2\"/><g stroke=\"#f2b84b\" stroke-width=\"3\" stroke-linecap=\"round\"><path d=\"M78 46 v14\"/><path d=\"M90 40 v26\"/><path d=\"M102 44 v18\"/><path d=\"M114 38 v30\"/><path d=\"M126 47 v12\"/></g>"
      }
    },
    {
      "file": "labs/film-camera.html",
      "group": "film",
      "tab": "Camera",
      "tabPl": "Kamera",
      "cat": "film",
      "name": "Film camera lab",
      "namePl": "Laboratorium kamery filmowej",
      "doc": "docs/labs/film-camera.md",
      "desc": "A camera as on a film set: sensor, focal length in mm, aperture and focus from real optics, a shutter with angle and frame rate; motion blur and depth of field from sub-frames; shots from a tripod, dolly, crane, drone, handheld, a tracking car, the bonnet and the driver's eyes; recording to MP4.",
      "descPl": "Kamera jak na planie: sensor, ogniskowa w mm, przysłona i ostrość z prawdziwej optyki, migawka z kątem i liczbą klatek; rozmycie ruchu i głębia ostrości z podklatek; ujęcia ze statywu, wózka, kranu, drona, z ręki, z auta obok, z maski i z oczu kierowcy; nagrywanie do MP4.",
      "kind": "lab",
      "kit": "LensKit, ShootKit, RigKit",
      "phrases": ["film", "kamera", "obiektyw", "nagranie", "mp4"],
      "saved": ["gameLab.filmCamera."],
      "art": {
        "img": "assets/labs/film-camera.jpg"
      }
    },
    {
      "file": "labs/film-studio.html",
      "group": "film",
      "tab": "Studio",
      "tabPl": "Studio",
      "cat": "film",
      "name": "Film studio",
      "namePl": "Studio filmowe",
      "doc": "docs/labs/film-studio.md",
      "desc": "Editing a film on a timeline: shots on the road or an episode in our studio with hosts at a table; transitions, colour grading, titles, keyframes, the cast in the car with dialogue and lip sync, sound tracks; a screenplay in JSON for AI, self-framing, a storyboard and a film doctor; the whole film to MP4.",
      "descPl": "Montaż filmu na osi czasu: ujęcia na drodze albo odcinek w naszym studiu z prowadzącymi przy stole; przejścia, korekcja barwna, napisy, klatki kluczowe, obsada w aucie z dialogiem i ruchem ust, ścieżki dźwięku; scenariusz w JSON dla AI, samokadrowanie, storyboard i lekarz filmu; cały film do MP4.",
      "kind": "lab",
      "kit": "EditKit, CompositeKit, ScriptKit",
      "phrases": ["film", "montaż", "napisy", "dialog", "nagranie", "mp4"],
      "saved": ["gameLab.filmStudio."],
      "art": {
        "img": "assets/labs/film-studio.jpg"
      }
    },
    {
      "file": "labs/lang.html",
      "cat": "ai",
      "name": "Language lab",
      "namePl": "Laboratorium języka",
      "doc": "docs/labs/walkers/README.md",
      "desc": "A network learns Polish from zero, letter by letter, on your texts: bigram, a window with embeddings, RNN and GRU, a transformer — on the CPU, in WebAssembly or WebGPU; BPE tokens, tuning for a conversation.",
      "descPl": "Sieć uczy się polskiego od zera, litera po literze, na Twoich tekstach: bigram, okno z embeddingami, RNN i GRU, transformer — na procesorze, w WebAssembly albo WebGPU; tokeny BPE, dostrajanie do rozmowy.",
      "kind": "lab",
      "kit": "own JS engine",
      "phrases": ["język", "tekst", "sieć neuronowa", "transformer", "WebGPU"],
      "art": {
        "bg": ["#1b2030", "#11141d"],
        "svg": "<text x=\"100\" y=\"44\" text-anchor=\"middle\" font-family=\"monospace\" font-size=\"20\" fill=\"#9cac70\">ą ę ł ó ś ż</text><rect x=\"30\" y=\"76\" width=\"20\" height=\"6\" fill=\"#f2b84b\" opacity=\"0.4\"/><rect x=\"60\" y=\"68.8\" width=\"20\" height=\"13.2\" fill=\"#f2b84b\" opacity=\"0.52\"/><rect x=\"90\" y=\"61.6\" width=\"20\" height=\"20.4\" fill=\"#f2b84b\" opacity=\"0.64\"/><rect x=\"120\" y=\"54.400000000000006\" width=\"20\" height=\"27.599999999999998\" fill=\"#f2b84b\" opacity=\"0.76\"/><rect x=\"150\" y=\"47.2\" width=\"20\" height=\"34.8\" fill=\"#f2b84b\" opacity=\"0.88\"/>"
      }
    },
    {
      "file": "labs/img.html",
      "cat": "ai",
      "name": "Image lab",
      "namePl": "Laboratorium obrazów",
      "doc": "docs/labs/walkers/README.md",
      "desc": "A network learns to draw from zero: 16×16 drawings in 16 shades from 12 categories (Quick, Draw!), or 64×40 pictures in 256 colours from 10 categories (CIFAR-10). Pixel statistics, pixel by pixel (a transformer, like ImageGPT), VAE, GAN, diffusion with guidance; imagination (mixed categories) and “Guess what I drew” — a classifier.",
      "descPl": "Sieć uczy się rysować od zera: rysunki 16×16 w 16 odcieniach z 12 kategorii (Quick, Draw!) albo obrazki 64×40 w 256 kolorach z 10 kategorii (CIFAR-10). Statystyka pikseli, piksel po pikselu (transformer, jak ImageGPT), VAE, GAN, dyfuzja z podpowiedzią; wyobraźnia (mieszanie kategorii) i „Zgadnij, co narysowałem” — klasyfikator.",
      "kind": "lab",
      "kit": "own JS engine",
      "phrases": ["obraz", "rysowanie", "sieć neuronowa", "dyfuzja", "transformer", "WebGPU"],
      "art": {
        "bg": ["#1b2030", "#11141d"],
        "svg": "<rect x=\"90\" y=\"14\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.47\"/><rect x=\"100\" y=\"14\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.57\"/><rect x=\"70\" y=\"24\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.15\"/><rect x=\"80\" y=\"24\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.26\"/><rect x=\"90\" y=\"24\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.36\"/><rect x=\"100\" y=\"24\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.47\"/><rect x=\"110\" y=\"24\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.57\"/><rect x=\"120\" y=\"24\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.68\"/><rect x=\"70\" y=\"34\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"1.00\"/><rect x=\"80\" y=\"34\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.15\"/><rect x=\"90\" y=\"34\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.26\"/><rect x=\"100\" y=\"34\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.36\"/><rect x=\"110\" y=\"34\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.47\"/><rect x=\"120\" y=\"34\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.57\"/><rect x=\"60\" y=\"44\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.79\"/><rect x=\"70\" y=\"44\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.89\"/><rect x=\"80\" y=\"44\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"1.00\"/><rect x=\"90\" y=\"44\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.15\"/><rect x=\"100\" y=\"44\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.26\"/><rect x=\"110\" y=\"44\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.36\"/><rect x=\"120\" y=\"44\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.47\"/><rect x=\"130\" y=\"44\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.57\"/><rect x=\"60\" y=\"54\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.68\"/><rect x=\"70\" y=\"54\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.79\"/><rect x=\"80\" y=\"54\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.89\"/><rect x=\"90\" y=\"54\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"1.00\"/><rect x=\"100\" y=\"54\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.15\"/><rect x=\"110\" y=\"54\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.26\"/><rect x=\"120\" y=\"54\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.36\"/><rect x=\"130\" y=\"54\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.47\"/><rect x=\"70\" y=\"64\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.68\"/><rect x=\"80\" y=\"64\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.79\"/><rect x=\"90\" y=\"64\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.89\"/><rect x=\"100\" y=\"64\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"1.00\"/><rect x=\"110\" y=\"64\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.15\"/><rect x=\"120\" y=\"64\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.26\"/><rect x=\"70\" y=\"74\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.57\"/><rect x=\"80\" y=\"74\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.68\"/><rect x=\"90\" y=\"74\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.79\"/><rect x=\"100\" y=\"74\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.89\"/><rect x=\"110\" y=\"74\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"1.00\"/><rect x=\"120\" y=\"74\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.15\"/><rect x=\"90\" y=\"84\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.68\"/><rect x=\"100\" y=\"84\" width=\"10\" height=\"10\" fill=\"#f2b84b\" opacity=\"0.79\"/>"
      }
    },
    {
      "file": "labs/birds.html",
      "cat": "poligon",
      "name": "Birds lab",
      "namePl": "Laboratorium ptaków",
      "doc": "docs/labs/birds.md",
      "desc": "A rock dove, a Polish green-legged hen and a mallard drake, chosen on the bar. Real flight feathers on a wing that folds at its joints, neck gloss from thin-film interference; they stand, peck and walk bobbing the head, the pigeon and the duck take off, fly, glide and land, and the duck swims. Sizes, masses, gaits and wingbeats from published measurements.",
      "descPl": "Gołąb skalny, kura zielononóżka i kaczor krzyżówki, wybierane na pasku. Prawdziwe lotki na skrzydle składanym w stawach, połysk szyi liczony z interferencji; ptaki stoją, dziobią i idą, gołąb i kaczka startują, lecą, szybują i lądują, a kaczka pływa. Wymiary, masy, chód i uderzenia skrzydeł z opublikowanych pomiarów.",
      "kind": "lab",
      "kit": "BirdKit",
      "phrases": ["zwierzęta", "ptak", "gołąb", "kura", "kaczka", "pióra", "skrzydła", "lot", "pływanie"],
      "saved": ["gameLab.birds."],
      "art": { "bg": ["#b8c2c8", "#8a7656"], "svg": "<path d=\"M70 60Q96 48 134 82L166 104L128 100Q96 112 74 94Z\" fill=\"#9aa3af\"/><path d=\"M104 70L116 94M122 78L132 96\" stroke=\"#1c1e22\" stroke-width=\"6\"/><path d=\"M64 44Q78 52 80 78Q70 84 66 72Z\" fill=\"#3f8a5a\"/><path d=\"M66 66Q74 78 72 92Q64 84 66 66Z\" fill=\"#7a4a94\"/><circle cx=\"66\" cy=\"40\" r=\"12\" fill=\"#4d5662\"/><circle cx=\"63\" cy=\"38\" r=\"2.6\" fill=\"#d9541a\"/><path d=\"M55 40L42 44L55 45Z\" fill=\"#33363b\"/><path d=\"M88 104V122M100 104V122M80 122H94M92 122H108\" stroke=\"#b5493f\" stroke-width=\"3\"/>" }
    },
    {
      "file": "labs/rodents.html",
      "cat": "poligon",
      "name": "Rodents lab",
      "namePl": "Laboratorium gryzoni",
      "doc": "docs/labs/rodents.md",
      "desc": "A Syrian hamster and a Eurasian red squirrel, chosen on the bar. Layered fur that moves with the body, coat colours, hair length; the hamster sleeps, sniffs, walks and trots, the squirrel sits up and runs in bounds, flexing its back. Stride length and rate follow from the speed.",
      "descPl": "Chomik syryjski i wiewiórka pospolita, wybierane na pasku. Sierść warstwowa poruszająca się z ciałem, umaszczenia, długość włosa; chomik śpi, węszy, idzie i biegnie kłusem, wiewiórka siada słupka i biega skokami, zginając grzbiet. Długość i częstość kroku wynikają z prędkości.",
      "kind": "lab",
      "kit": "MammalKit",
      "phrases": ["zwierzęta", "gryzoń", "chomik", "wiewiórka", "sierść", "futro", "chód"],
      "saved": ["gameLab.rodents."],
      "art": { "bg": ["#b9c4a4", "#5d6a3e"], "svg": "<path d=\"M112 108Q150 96 138 58Q132 32 152 24Q118 20 112 52Q108 84 104 106Z\" fill=\"#8a3d1c\"/><path d=\"M74 52Q104 62 108 108H72Q62 80 74 52Z\" fill=\"#a34e22\"/><path d=\"M72 62Q80 82 76 106H70Q62 82 72 62Z\" fill=\"#efe8da\"/><ellipse cx=\"70\" cy=\"44\" rx=\"16\" ry=\"13\" fill=\"#a34e22\"/><path d=\"M74 34L78 14L84 34Z\" fill=\"#7a3418\"/><circle cx=\"64\" cy=\"42\" r=\"3.4\" fill=\"#100b09\"/>" }
    },
    {
      "file": "labs/reptiles.html",
      "cat": "poligon",
      "name": "Reptiles lab",
      "namePl": "Laboratorium gadów",
      "doc": "docs/labs/reptiles.md",
      "desc": "A sand lizard, a slow worm and a panther chameleon, chosen on the bar. A sprawling trot with the trunk bending as a wave, legless crawling along one path, and a chameleon on a branch whose skin colour is computed from nanocrystal spacing, yellow pigment and melanin and moves towards the surroundings its eyes measure.",
      "descPl": "Jaszczurka zwinka, padalec i kameleon lamparci, wybierane na pasku. Kłus na nogach wystających w bok z falą tułowia, pełzanie bez nóg po jednym torze i kameleon na gałęzi: barwę skóry liczą odstęp nanokryształów, żółty barwnik i melanina, a skóra dochodzi do otoczenia zmierzonego oczami.",
      "kind": "lab",
      "kit": "HerpKit",
      "phrases": ["zwierzęta", "gad", "jaszczurka", "zwinka", "padalec", "kameleon", "łuski", "pełzanie", "zmiana koloru"],
      "saved": ["gameLab.reptiles."],
      "art": { "bg": ["#c9b04a", "#5d6f2a"], "svg": "<path d=\"M10 104H190V112H10Z\" fill=\"#5a4028\"/><path d=\"M52 62Q90 32 128 62Q150 78 146 96Q138 104 134 94Q138 80 120 80H66Z\" fill=\"#6f9a2e\"/><path d=\"M30 66Q44 36 62 46L70 78H46Z\" fill=\"#6f9a2e\"/><circle cx=\"50\" cy=\"60\" r=\"6\" fill=\"#a9b84a\"/><circle cx=\"49\" cy=\"60\" r=\"2\" fill=\"#0b0b0b\"/><path d=\"M72 78L68 104H76L82 80ZM112 78L108 104H116L122 80Z\" fill=\"#5d8428\"/>" }
    },
    {
      "file": "labs/frogs.html",
      "cat": "poligon",
      "name": "Frogs lab",
      "namePl": "Laboratorium żab",
      "doc": "docs/labs/frogs.md",
      "desc": "A common frog and a European tree frog about 4 cm long, chosen on the bar. Moist skin, a dark side stripe, toe pads and a jump computed from mechanics: its length sets the take-off speed, then a flight along a parabola and a landing on the front legs.",
      "descPl": "Żaba trawna i rzekotka drzewna mierząca ok. 4 cm, wybierane na pasku. Wilgotna skóra, ciemna smuga boczna, przylgi na palcach i skok liczony z mechaniki: długość skoku wyznacza prędkość odbicia, dalej jest lot po paraboli i lądowanie na przednich nogach.",
      "kind": "lab",
      "kit": "HerpKit",
      "phrases": ["zwierzęta", "płaz", "żaba", "rzekotka", "skok"],
      "saved": ["gameLab.frogs."],
      "art": { "bg": ["#b8c98a", "#4f6b34"], "svg": "<path d=\"M46 68Q60 42 92 48Q138 56 144 90Q120 82 78 82Q52 80 46 68Z\" fill=\"#6fb02e\"/><path d=\"M46 68Q56 82 78 82Q120 82 144 90Q120 104 78 96Q50 88 46 68Z\" fill=\"#ece8d6\"/><path d=\"M46 68Q80 72 144 90\" fill=\"none\" stroke=\"#3a2616\" stroke-width=\"4\"/><circle cx=\"74\" cy=\"52\" r=\"8\" fill=\"#b9863a\"/><ellipse cx=\"74\" cy=\"52\" rx=\"5\" ry=\"3\" fill=\"#0b0b0b\"/><path d=\"M72 90L64 108H80L84 92ZM118 92L112 108H130L132 92Z\" fill=\"#5f9a28\"/>" }
    },
    {
      "file": "labs/animal-genetics.html",
      "cat": "poligon",
      "name": "Animal genetics",
      "namePl": "Genetyka zwierząt",
      "doc": "docs/labs/animal-genetics.md",
      "desc": "One DNA for ten animals: body plan, limbs or wings, head, tail, fur, feathers or scales, colours, gait and size, each gene whole from one species. Posture follows from the legs and the centre of mass, the gait is rescaled to the new legs, and the animal does what its body allows: scratches, washes, stands up, flaps.",
      "descPl": "Jedno DNA dziesięciu zwierząt: pokrój, nogi albo skrzydła, głowa, ogon, sierść, pióra lub łuski, barwy, chód i wielkość — każdy gen w całości od jednego gatunku. Postawa wynika z nóg i środka masy, chód jest przeliczany na nowe nogi, a zwierzę robi to, na co pozwala mu ciało: drapie się, myje, staje słupka, trzepocze.",
      "kind": "lab",
      "kit": "GeneKit",
      "phrases": ["zwierzęta", "genetyka", "dna", "skrzydła", "chód", "chimera"],
      "saved": ["gameLab.animal-genetics."],
      "art": { "bg": ["#cdbb8d", "#6d5c3c"], "svg": "<path d=\"M136 84Q176 70 168 34Q160 20 150 30Q158 60 128 72Z\" fill=\"#6fae3a\"/><path d=\"M50 66Q60 50 78 58Q112 50 138 74Q140 90 120 92H78Q62 86 50 74Z\" fill=\"#7fc044\"/><path d=\"M52 72Q70 72 84 88H78Q62 86 50 74Z\" fill=\"#efece0\"/><path d=\"M66 54L68 30L76 52Z\" fill=\"#8a4a2a\"/><circle cx=\"64\" cy=\"62\" r=\"3.4\" fill=\"#0b0b0b\"/><path d=\"M84 66Q110 60 150 92Q112 96 90 84Z\" fill=\"#9aa8ba\"/><path d=\"M112 90L104 108H122L126 88Z\" fill=\"#c0622f\"/>" }
    },
    {
      "file": "labs/oak.html",
      "cat": "poligon",
      "name": "Oak from the simulation",
      "namePl": "Dąb z symulacji",
      "doc": "docs/labs/oak.md",
      "desc": "An oak on a meadow from the acorn to 70 years: every branch and every leaf comes from the growth simulation of the biology lab, the look from the “Oak” show. Seasons, falling leaves, snow, bark drawn for every pixel.",
      "descPl": "Dąb na łące od żołędzia do 70 lat: każda gałąź i każdy liść pochodzą z symulacji wzrostu z laboratorium biologicznego, a wygląd z pokazu „Dąb”. Pory roku, opadanie liści, śnieg, kora liczona dla każdego piksela.",
      "kind": "lab",
      "kit": "GrowKit",
      "phrases": ["dąb", "drzewo", "wzrost", "żołądź", "pory roku", "kora", "liście"],
      "saved": ["gameLab.oak."],
      "art": {
        "bg": ["#d9a866", "#4a3a22"],
        "svg": "<path d=\"M92 104Q98 80 94 56H108Q104 80 112 104Z\" fill=\"#4e3a28\"/><circle cx=\"100\" cy=\"38\" r=\"26\" fill=\"#7a8a34\"/><circle cx=\"72\" cy=\"50\" r=\"18\" fill=\"#a8802c\"/><circle cx=\"130\" cy=\"48\" r=\"19\" fill=\"#93852f\"/><ellipse cx=\"156\" cy=\"94\" rx=\"7\" ry=\"9\" fill=\"#a8683a\"/><path d=\"M147 89Q156 78 165 89Z\" fill=\"#5c4228\"/>"
      }
    },
    {
      "file": "labs/oak-beauty.html",
      "cat": "poligon",
      "name": "Our oak, beautified",
      "namePl": "Nasz dąb z upiększeniami",
      "doc": "docs/labs/oak-beauty.md",
      "desc": "The oak of the biology lab — the same tree from the growth simulation, with pruning and charts — plus nine graphic extras switched one by one: furrowed bark, leaves in wind and light, a meadow, sun shafts, dust and snow, contact shadows, depth of field, warm colours.",
      "descPl": "Dąb z laboratorium biologicznego — to samo drzewo z symulacji wzrostu, z przycinaniem i wykresem — i dziewięć upiększeń włączanych osobno: kora z bruzdami, liście na wietrze i w świetle, łąka, smugi słońca, pył i śnieg, cienie w zakamarkach, głębia ostrości, ciepłe barwy.",
      "kind": "lab",
      "kit": "GrowKit",
      "phrases": ["dąb", "drzewo", "wzrost", "pory roku", "kora", "liście", "łąka"],
      "saved": ["gameLab.oak-beauty."],
      "art": {
        "bg": ["#a9cfe6", "#6f9a34"],
        "svg": "<path d=\"M0 84Q60 66 110 80T200 76V120H0Z\" fill=\"#8fae3c\"/><path d=\"M94 100Q98 78 95 54H107Q104 78 110 100Z\" fill=\"#6a5038\"/><circle cx=\"101\" cy=\"36\" r=\"25\" fill=\"#5fa03a\"/><circle cx=\"76\" cy=\"50\" r=\"17\" fill=\"#4c8a30\"/><circle cx=\"128\" cy=\"48\" r=\"18\" fill=\"#74b545\"/><path d=\"M150 0L96 120H128L196 0Z\" fill=\"#fff3c4\" opacity=\".28\"/><circle cx=\"40\" cy=\"98\" r=\"3\" fill=\"#e4371c\"/><circle cx=\"58\" cy=\"106\" r=\"3\" fill=\"#e4371c\"/><circle cx=\"152\" cy=\"102\" r=\"3\" fill=\"#8a6be0\"/>"
      }
    },
    {
      "file": "labs/city-pigeon.html",
      "cat": "poligon",
      "name": "City pigeon from data",
      "namePl": "Gołąb miejski z danych",
      "doc": "docs/labs/city-pigeon.md",
      "desc": "A pigeon and its small flock on a square with a fountain. The look comes from the “City pigeon” show; the size, feathers, colours, neck gloss, head-bobbing walk and flight come from the data of the birds lab. It walks, pecks crumbs, coos, preens, bathes, dozes and flies.",
      "descPl": "Gołąb i jego stadko na rynku z fontanną. Wygląd pochodzi z pokazu „Gołąb miejski”, a wymiary, pióra, barwy, połysk szyi, chód z kiwaniem głową i lot z danych laboratorium ptaków. Chodzi, je okruszki, grucha, czyści pióra, kąpie się, drzemie i lata.",
      "kind": "lab",
      "kit": "BirdKit",
      "phrases": ["zwierzęta", "ptak", "gołąb", "pióra", "lot", "gruchanie", "stado", "rynek"],
      "saved": ["gameLab.city-pigeon."],
      "art": {
        "bg": ["#e0b873", "#7a5a44"],
        "svg": "<path d=\"M0 92H200V120H0Z\" fill=\"#6d5a50\"/><path d=\"M20 98H60M80 104H130M150 98H190\" stroke=\"#54443c\" stroke-width=\"3\"/><path d=\"M150 20H186V92H150Z\" fill=\"#c97b57\"/><path d=\"M158 32H166V46H158ZM172 32H180V46H172Z\" fill=\"#fff3c4\"/><path d=\"M70 58Q96 46 130 76L158 94L124 92Q96 104 74 90Z\" fill=\"#a3abb6\"/><path d=\"M104 66L114 88M120 74L130 90\" stroke=\"#1c1e22\" stroke-width=\"6\"/><path d=\"M64 42Q78 50 80 76Q70 82 66 70Z\" fill=\"#2f8f6a\"/><path d=\"M66 66Q76 74 78 84Q70 86 66 76Z\" fill=\"#8b4a94\"/><circle cx=\"66\" cy=\"38\" r=\"10\" fill=\"#4d5662\"/><circle cx=\"63\" cy=\"36\" r=\"2.6\" fill=\"#e8701a\"/><path d=\"M57 38L46 42L57 42Z\" fill=\"#33363b\"/><path d=\"M94 98V110M108 98V110\" stroke=\"#c4484c\" stroke-width=\"4\"/>"
      }
    },
    {
      "file": "labs/pigeon-beauty.html",
      "cat": "poligon",
      "name": "Our pigeon, beautified",
      "namePl": "Nasz gołąb z upiększeniami",
      "doc": "docs/labs/pigeon-beauty.md",
      "desc": "The rock dove of the birds lab — the same bird, walk and flight from published data — plus eleven graphic extras switched one by one: barbed feathers, down and breeze, smooth neck gloss, a living eye, scaly legs, a town square, sun shafts, dust, contact shade, depth of field, warm colours.",
      "descPl": "Gołąb skalny z laboratorium ptaków — ten sam ptak, chód i lot z danych — i jedenaście upiększeń włączanych osobno: pióra z promieniami, puch i wiatr, gładki połysk szyi, żywe oko, łuski na nogach, rynek, smugi słońca, pył, cienie w zakamarkach, głębia ostrości, ciepłe barwy.",
      "kind": "lab",
      "kit": "BirdKit",
      "phrases": ["zwierzęta", "ptak", "gołąb", "pióra", "skrzydła", "lot", "rynek"],
      "saved": ["gameLab.pigeon-beauty."],
      "art": {
        "bg": ["#9cc0de", "#8f8478"],
        "svg": "<path d=\"M0 90H200V120H0Z\" fill=\"#a59a8c\"/><path d=\"M150 0L90 120H124L196 0Z\" fill=\"#fff3c4\" opacity=\".28\"/><path d=\"M70 58Q96 46 134 80L166 102L128 98Q96 110 74 92Z\" fill=\"#c3cad2\"/><path d=\"M104 68L116 92M122 76L132 94\" stroke=\"#24262c\" stroke-width=\"6\"/><path d=\"M64 42Q78 50 80 76Q70 82 66 70Z\" fill=\"#3fae5a\"/><path d=\"M66 64Q78 72 79 86Q70 88 66 76Z\" fill=\"#b06ab8\"/><circle cx=\"66\" cy=\"38\" r=\"10\" fill=\"#5b6572\"/><circle cx=\"63\" cy=\"36\" r=\"3\" fill=\"#ff8a2a\"/><circle cx=\"62.4\" cy=\"35.4\" r=\"1\" fill=\"#fff\"/><path d=\"M57 38L46 42L57 42Z\" fill=\"#33363b\"/><path d=\"M96 102V113M110 102V113\" stroke=\"#d9564c\" stroke-width=\"4\"/>"
      }
    },
    {
      "file": "labs/rocket.html",
      "cat": "poligon",
      "name": "Model rocket",
      "namePl": "Rakieta modelarska",
      "doc": "docs/labs/rocket.md",
      "desc": "Build a model rocket from parts in a hangar and launch it in Earth's atmosphere: certified thrust curves, drag and stability, wind, stress, fin flutter, heat and thermal expansion, breakage and a parachute. The camera flies behind the rocket.",
      "descPl": "Złóż rakietę modelarską z części w hangarze i odpal ją w ziemskiej atmosferze: certyfikowane krzywe ciągu, opór i stateczność, wiatr, naprężenia, trzepotanie stateczników, ciepło i rozszerzalność, zniszczenia i spadochron. Kamera leci za rakietą.",
      "kind": "lab",
      "kit": "RocketKit",
      "phrases": ["rakieta", "silnik", "lot", "spadochron", "hangar"],
      "saved": ["gameLab.rocket."],
      "art": {
        "bg": ["#9cc3dd", "#3f6f8f"],
        "svg": "<path d=\"M100 14Q114 34 114 52V86H86V52Q86 34 100 14Z\" fill=\"#f3efe6\"/><path d=\"M100 14Q110 28 112.5 42H87.5Q90 28 100 14Z\" fill=\"#d8472b\"/><path d=\"M86 66L68 94H86ZM114 66L132 94H114Z\" fill=\"#d8472b\"/><path d=\"M93 88H107L103 108L100 116L97 108Z\" fill=\"#ffb454\"/>"
      }
    },
    {
      "file": "labs/sounding-rocket.html",
      "cat": "poligon",
      "name": "Sounding rocket",
      "namePl": "Rakieta sondażowa",
      "doc": "docs/labs/launch.md",
      "desc": "A rocket modelled on the Polish AMBER 2K: solid boosters, a hybrid motor, fins, Mach 4 heating, weightlessness above 100 km and a parachute landing. The sky is computed from the ground to the blackness of space.",
      "descPl": "Rakieta na wzór polskiego Bursztyna 2K: silniki pomocnicze, silnik hybrydowy, stateczniki, nagrzewanie przy Mach 4, nieważkość nad 100 km i powrót na spadochronie. Niebo liczone od ziemi po czerń kosmosu.",
      "kind": "lab",
      "kit": "LaunchKit",
      "phrases": ["rakieta", "kosmos", "nieważkość", "atmosfera", "spadochron"],
      "saved": ["gameLab.launch.sounding."],
      "art": {
        "bg": ["#0b1a3a", "#5d97cf"],
        "svg": "<path d=\"M0 100Q100 62 200 100V120H0Z\" fill=\"#2d6fa8\"/><path d=\"M0 100Q100 62 200 100\" fill=\"none\" stroke=\"#bfe0ff\" stroke-width=\"2.5\"/><g transform=\"rotate(14 100 56)\"><path d=\"M100 8Q106 20 106 30V78H94V30Q94 20 100 8Z\" fill=\"#f1eee6\"/><path d=\"M100 8Q106 20 106 30H94Q94 20 100 8Z\" fill=\"#d0432a\"/><path d=\"M94 62L84 80H94ZM106 62L116 80H106Z\" fill=\"#c9c6bd\"/><path d=\"M96 79H104L100 106Z\" fill=\"#ffc163\"/></g>"
      }
    },
    {
      "file": "labs/orbital-rocket.html",
      "cat": "poligon",
      "name": "Orbital rocket",
      "namePl": "Rakieta orbitalna",
      "doc": "docs/labs/launch.md",
      "desc": "A two-stage rocket modelled on Electron puts a satellite into orbit: nine engines, steering by nozzles, stage separation, fairing, orbit circularisation above a turning Earth with real continents and city lights.",
      "descPl": "Rakieta dwuczłonowa na wzór Electrona wynosi satelitę: dziewięć silników, sterowanie dyszami, rozdzielenie członów, osłona ładunku i ukołowienie orbity nad obracającą się Ziemią z prawdziwymi kontynentami i światłami miast.",
      "kind": "lab",
      "kit": "LaunchKit",
      "phrases": ["rakieta", "orbita", "satelita", "kosmos", "Ziemia"],
      "saved": ["gameLab.launch.orbital."],
      "art": {
        "bg": ["#050914", "#0e1f3f"],
        "svg": "<circle cx=\"100\" cy=\"150\" r=\"84\" fill=\"#2766a0\"/><path d=\"M52 92Q74 78 92 86T118 96Q104 112 84 108T52 92ZM128 76Q146 80 158 96Q142 100 128 90Z\" fill=\"#5f8a4e\"/><circle cx=\"100\" cy=\"150\" r=\"85\" fill=\"none\" stroke=\"#a9d6ff\" stroke-width=\"2.5\"/><path d=\"M14 74Q100 -14 186 74\" fill=\"none\" stroke=\"#ffb454\" stroke-width=\"2\" stroke-dasharray=\"5 5\"/><g transform=\"translate(100 31) rotate(8)\"><rect x=\"-7\" y=\"-7\" width=\"14\" height=\"14\" rx=\"2\" fill=\"#d9a441\"/><rect x=\"-33\" y=\"-5\" width=\"23\" height=\"10\" fill=\"#3f6fd0\"/><rect x=\"10\" y=\"-5\" width=\"23\" height=\"10\" fill=\"#3f6fd0\"/></g>"
      }
    },
    {
      "file": "labs/fireworks.html",
      "cat": "poligon",
      "name": "Fireworks",
      "namePl": "Fajerwerki",
      "doc": "docs/labs/fireworks.md",
      "desc": "A night show from a barge by the sea: fifteen ready-made fireworks, colours from chemical elements, stars with drag and wind, shadows and light on the beach, reflections in the waves and a bang that arrives late.",
      "descPl": "Nocny pokaz z barki nad morzem: piętnaście gotowych fajerwerków, barwy z pierwiastków, gwiazdki z oporem i wiatrem, światło i cienie na plaży, odbicia w falach i huk, który dociera z opóźnieniem.",
      "kind": "lab",
      "kit": "FireworksKit",
      "phrases": ["fajerwerki", "pokaz", "noc", "sylwester", "morze"],
      "saved": ["gameLab.fireworks."],
      "art": {
        "bg": ["#050a1c", "#1a2747"],
        "svg": "<g stroke-width=\"2.4\" stroke-linecap=\"round\"><path d=\"M89.2 42.0L110.0 42.0\" stroke=\"#ff5a4a\"/><path d=\"M88.3 46.3L107.6 54.2\" stroke=\"#ff5a4a\"/><path d=\"M85.9 49.9L100.6 64.6\" stroke=\"#ff5a4a\"/><path d=\"M82.3 52.3L90.2 71.6\" stroke=\"#ff5a4a\"/><path d=\"M78.0 53.2L78.0 74.0\" stroke=\"#ff5a4a\"/><path d=\"M73.7 52.3L65.8 71.6\" stroke=\"#ff5a4a\"/><path d=\"M70.1 49.9L55.4 64.6\" stroke=\"#ff5a4a\"/><path d=\"M67.7 46.3L48.4 54.2\" stroke=\"#ff5a4a\"/><path d=\"M66.8 42.0L46.0 42.0\" stroke=\"#ff5a4a\"/><path d=\"M67.7 37.7L48.4 29.8\" stroke=\"#ff5a4a\"/><path d=\"M70.1 34.1L55.4 19.4\" stroke=\"#ff5a4a\"/><path d=\"M73.7 31.7L65.8 12.4\" stroke=\"#ff5a4a\"/><path d=\"M78.0 30.8L78.0 10.0\" stroke=\"#ff5a4a\"/><path d=\"M82.3 31.7L90.2 12.4\" stroke=\"#ff5a4a\"/><path d=\"M85.9 34.1L100.6 19.4\" stroke=\"#ff5a4a\"/><path d=\"M88.3 37.7L107.6 29.8\" stroke=\"#ff5a4a\"/><path d=\"M84.0 42.0L95.0 42.0\" stroke=\"#fff1c9\"/><path d=\"M82.8 45.5L91.8 52.0\" stroke=\"#fff1c9\"/><path d=\"M79.8 47.7L83.3 58.2\" stroke=\"#fff1c9\"/><path d=\"M76.2 47.7L72.7 58.2\" stroke=\"#fff1c9\"/><path d=\"M73.2 45.5L64.2 52.0\" stroke=\"#fff1c9\"/><path d=\"M72.0 42.0L61.0 42.0\" stroke=\"#fff1c9\"/><path d=\"M73.2 38.5L64.2 32.0\" stroke=\"#fff1c9\"/><path d=\"M76.2 36.3L72.7 25.8\" stroke=\"#fff1c9\"/><path d=\"M79.8 36.3L83.3 25.8\" stroke=\"#fff1c9\"/><path d=\"M82.8 38.5L91.8 32.0\" stroke=\"#fff1c9\"/><path d=\"M149.3 34.0L163.0 34.0\" stroke=\"#5fa0ff\"/><path d=\"M148.4 37.7L160.2 44.5\" stroke=\"#5fa0ff\"/><path d=\"M145.7 40.4L152.5 52.2\" stroke=\"#5fa0ff\"/><path d=\"M142.0 41.4L142.0 55.0\" stroke=\"#5fa0ff\"/><path d=\"M138.3 40.4L131.5 52.2\" stroke=\"#5fa0ff\"/><path d=\"M135.6 37.7L123.8 44.5\" stroke=\"#5fa0ff\"/><path d=\"M134.7 34.0L121.0 34.0\" stroke=\"#5fa0ff\"/><path d=\"M135.6 30.3L123.8 23.5\" stroke=\"#5fa0ff\"/><path d=\"M138.3 27.6L131.5 15.8\" stroke=\"#5fa0ff\"/><path d=\"M142.0 26.6L142.0 13.0\" stroke=\"#5fa0ff\"/><path d=\"M145.7 27.6L152.5 15.8\" stroke=\"#5fa0ff\"/><path d=\"M148.4 30.3L160.2 23.5\" stroke=\"#5fa0ff\"/></g><path d=\"M0 96H200V120H0Z\" fill=\"#0d2036\"/><path d=\"M78 94V74M142 94V58\" stroke=\"#ffb454\" stroke-width=\"1.5\" stroke-dasharray=\"2 4\"/><g fill=\"#ff5a4a\" opacity=\".55\"><rect x=\"62\" y=\"101\" width=\"32\" height=\"2\"/><rect x=\"68\" y=\"107\" width=\"20\" height=\"2\"/></g><rect x=\"133\" y=\"102\" width=\"19\" height=\"2\" fill=\"#5fa0ff\" opacity=\".6\"/><path d=\"M88 94H134L128 100H94Z\" fill=\"#c9d2da\"/>"
      }
    },
    {
      "file": "labs/forge.html",
      "cat": "poligon",
      "name": "Forge",
      "namePl": "Kuźnia",
      "doc": "docs/labs/forge.md",
      "desc": "First-person view in a forge: steel made of elements from the periodic table (iron with carbon, manganese, silicon, nickel, chromium, molybdenum, vanadium), a gas forge, an anvil, a hammer and tongs. The glow colour comes from Planck's law, the flow stress under the hammer from Shida's equation, the hardness from the cooling rate. Pattern-welded damascus: forge welding with borax, cut and stack, twisting, grinding and etching; quench in oil or water, temper in the oven with temper colours.",
      "descPl": "Z widoku pierwszej osoby w kuźni: stal z pierwiastków z tablicy okresowej (żelazo z węglem, manganem, krzemem, niklem, chromem, molibdenem, wanadem), piec gazowy, kowadło, młot i kleszcze. Barwa żaru z prawa Plancka, opór pod młotem ze wzoru Shidy, twardość z szybkości chłodzenia. Damast: zgrzewanie z boraksem, cięcie i składanie, skręcanie, szlif i trawienie; hartowanie w oleju albo wodzie, odpuszczanie w piekarniku z barwami nalotowymi.",
      "kind": "lab",
      "kit": "ForgeKit, HandKit",
      "phrases": ["kuźnia", "młot", "stal", "hartowanie", "pierwiastki"],
      "saved": ["gameLab.forge."],
      "art": {
        "bg": ["#2a1a12", "#0e0a08"],
        "svg": "<path d=\"M50 86H150V96H50ZM70 74H140V86H70Z\" fill=\"#45494c\"/><path d=\"M40 74Q60 70 70 74\" stroke=\"#45494c\" stroke-width=\"8\" fill=\"none\"/><rect x=\"78\" y=\"66\" width=\"56\" height=\"8\" rx=\"2\" fill=\"#ff8a2a\"/><path d=\"M120 30L150 52\" stroke=\"#b98d5a\" stroke-width=\"5\"/><rect x=\"108\" y=\"36\" width=\"18\" height=\"28\" fill=\"#9da2a6\" transform=\"rotate(-35 117 50)\"/>"
      }
    },
    {
      "file": "labs/terrarium.html",
      "cat": "poligon",
      "name": "Closed jar terrarium",
      "namePl": "Terrarium w słoiku",
      "doc": "docs/labs/terrarium.md",
      "desc": "A closed jar on a table, seen from the height of the lid: choose the jar, the layers (clay pebbles with a little water, charcoal, separator, substrate), the plants (cushion moss, spleenwort, fittonia), springtails and isopods, the lid and the light, and the inside is generated. The water circulates — evaporation, dew on the glass at night, drops that grow and slide down; plants take up CO₂ in the light and the soil breathes at night; plants grow, shed leaves, mould and springtails live on them. Numbers from sources or stated assumptions.",
      "descPl": "Zamknięty słoik na stole, widziany z wysokości zakrętki: wybierasz słoik, warstwy (keramzyt z odrobiną wody, węgiel, separator, podłoże), rośliny (mech poduszkowy, zanokcica, fitonia), skoczogonki i równonogi, zakrętkę i światło — wnętrze generuje się z wyboru. Krąży woda: parowanie, nocą rosa na szkle, krople, które rosną i spływają; rośliny w świetle pobierają CO₂, nocą oddycha ziemia; rośliny rosną, gubią liście, żyją na nich pleśń i skoczogonki. Liczby ze źródeł albo jawne założenia.",
      "kind": "lab",
      "kit": "TerrariumKit",
      "phrases": ["terrarium", "słoik", "ekosystem", "mech", "paproć", "obieg wody"],
      "saved": ["gameLab.terrarium."],
      "art": {
        "bg": ["#1c2a20", "#0b100c"],
        "svg": "<rect x=\"62\" y=\"26\" width=\"76\" height=\"14\" rx=\"3\" fill=\"#c9a54a\"/><rect x=\"56\" y=\"40\" width=\"88\" height=\"86\" rx=\"12\" fill=\"#9fb8b0\" fill-opacity=\"0.25\" stroke=\"#cfe0da\" stroke-width=\"2\"/><rect x=\"58\" y=\"108\" width=\"84\" height=\"16\" fill=\"#8a5436\"/><rect x=\"58\" y=\"90\" width=\"84\" height=\"18\" fill=\"#3a2a1c\"/><ellipse cx=\"80\" cy=\"88\" rx=\"14\" ry=\"5\" fill=\"#5f8f3a\"/><path d=\"M110 90Q104 66 96 58M110 90Q116 66 126 60M110 90Q110 70 112 54\" stroke=\"#3f7a2a\" stroke-width=\"3\" fill=\"none\"/><circle cx=\"74\" cy=\"52\" r=\"2\" fill=\"#e8f0ee\"/><circle cx=\"128\" cy=\"64\" r=\"2.5\" fill=\"#e8f0ee\"/><circle cx=\"66\" cy=\"70\" r=\"1.6\" fill=\"#e8f0ee\"/>"
      }
    },
    {
      "file": "labs/engine.html",
      "cat": "poligon",
      "name": "Combustion engine",
      "namePl": "Silnik spalinowy",
      "doc": "docs/labs/engine.md",
      "desc": "Build a single-cylinder four-stroke engine from 22 parts and start it with a rope: rigid-body crank, rod and piston, valves with springs, burning gas, heat and leaks. Adjustable section and X-ray planes show the inside while it runs; change the piston diameter, valve gaps, spark and load.",
      "descPl": "Złóż jednocylindrowy silnik czterosuwowy z 22 części i uruchom go linką: wał, korbowód i tłok jako osobne bryły, zawory ze sprężynami, spalanie, ciepło i nieszczelności. Regulowany przekrój i prześwietlenie pokazują wnętrze w trakcie pracy; zmieniasz średnicę tłoka, luzy zaworów, zapłon i obciążenie.",
      "kind": "lab",
      "kit": "EngineKit",
      "phrases": ["silnik", "tłok", "przekrój", "mechanizm"],
      "saved": ["gameLab.engine."],
      "art": {
        "bg": ["#3a3f45", "#14171b"],
        "svg": "<rect x=\"72\" y=\"16\" width=\"56\" height=\"52\" rx=\"4\" fill=\"#a5140f\"/><rect x=\"82\" y=\"16\" width=\"36\" height=\"56\" fill=\"#1b1e22\"/><rect x=\"82\" y=\"30\" width=\"36\" height=\"22\" rx=\"2\" fill=\"#d4d5d4\"/><path d=\"M98 44L88 84H100L104 44Z\" fill=\"#9da2a6\"/><circle cx=\"100\" cy=\"92\" r=\"22\" fill=\"#7c7f82\"/><circle cx=\"94\" cy=\"84\" r=\"6\" fill=\"#c9ccd0\"/><circle cx=\"100\" cy=\"92\" r=\"6\" fill=\"#ffb454\"/>"
      }
    },
    {
      "file": "labs/randomness.html",
      "cat": "poligon",
      "name": "Randomness",
      "namePl": "Laboratorium losowości",
      "doc": "docs/labs/randomness.md",
      "desc": "Is a dice throw random? A rigid-body die flies through air onto a table with friction; set its place, direction, force, attitude and spin, cut its sides and watch the centre of gravity, throw series, compare tables and draw a map of results. Drop toothpicks on ruled lines and get π.",
      "descPl": "Czy rzut kostką jest losowy? Kostka jako bryła sztywna leci przez powietrze na stół z tarciem: ustawiasz miejsce, kierunek, siłę, ułożenie i podkręcenie, ścinasz boki i widzisz środek ciężkości, rzucasz serie, porównujesz stoły i rysujesz mapę wyników. Z wykałaczek upuszczonych na linie wychodzi π.",
      "kind": "lab",
      "kit": "RandomKit",
      "phrases": ["losowość", "kostka", "prawdopodobieństwo", "liczba pi"],
      "saved": ["gameLab.randomness."],
      "art": {
        "bg": ["#2f7a4b", "#123421"],
        "svg": "<path d=\"M30 100L70 16M150 104L178 40\" stroke=\"#e9efe6\" stroke-width=\"2\"/><rect x=\"72\" y=\"34\" width=\"52\" height=\"52\" rx=\"8\" fill=\"#f3efe4\" transform=\"rotate(-12 98 60)\"/><g fill=\"#111214\" transform=\"rotate(-12 98 60)\"><circle cx=\"86\" cy=\"48\" r=\"5\"/><circle cx=\"110\" cy=\"48\" r=\"5\"/><circle cx=\"98\" cy=\"60\" r=\"5\"/><circle cx=\"86\" cy=\"72\" r=\"5\"/><circle cx=\"110\" cy=\"72\" r=\"5\"/></g><path d=\"M138 82L186 66\" stroke=\"#d9b56e\" stroke-width=\"4\" stroke-linecap=\"round\"/>"
      }
    },
    {
      "file": "labs/blackjack.html",
      "cat": "poligon",
      "name": "Blackjack: learn to count cards",
      "namePl": "Blackjack: nauka liczenia kart",
      "doc": "docs/labs/blackjack.md",
      "desc": "Card counting explained the easy way: ten short lessons with analogies, examples and formulas, prepared shuffles, a 3D table to play or reveal cards, live chances computed from the cards left in the shoe, and a simulation of a counter against a flat bettor. Points only.",
      "descPl": "Liczenie kart najprościej, jak się da: dziesięć krótkich lekcji z analogiami, przykładami i wzorami, przygotowane tasowania, stół 3D do gry i odkrywania kart, szanse liczone na żywo z kart w bucie oraz symulacja liczącego i gracza ze stałą stawką. Same punkty.",
      "kind": "lab",
      "kit": "CardKit",
      "phrases": ["karty", "liczenie kart", "prawdopodobieństwo"],
      "saved": ["gameLab.blackjack."],
      "art": {
        "bg": ["#2f7a4b", "#123421"],
        "svg": "<rect x=\"62\" y=\"24\" width=\"46\" height=\"66\" rx=\"5\" fill=\"#f1ede1\" transform=\"rotate(-10 85 57)\"/><path d=\"M84 42C74 54 70 58 76 64C80 67 84 63 84 61C83 68 81 70 79 72H89C87 70 85 68 84 61C84 63 88 67 92 64C98 58 94 54 84 42Z\" fill=\"#15171c\" transform=\"rotate(-10 85 57)\"/><rect x=\"96\" y=\"28\" width=\"46\" height=\"66\" rx=\"5\" fill=\"#f1ede1\" transform=\"rotate(8 119 61)\"/><path d=\"M119 76C105 64 105 50 113 50C117 50 119 54 119 56C119 54 121 50 125 50C133 50 133 64 119 76Z\" fill=\"#b3121d\" transform=\"rotate(8 119 61)\"/>"
      }
    },
    {
      "file": "labs/war.html",
      "cat": "poligon",
      "name": "Strategy game",
      "namePl": "Gra strategiczna",
      "doc": "docs/labs/war.md",
      "desc": "A war that runs by itself on a real map: six countries with 100,000 soldiers each, real distances, roads, railways and time, limited supplies, and enemies you see only when someone actually spots them.",
      "descPl": "Wojna, która toczy się sama na prawdziwej mapie: sześć krajów po 100 tysięcy żołnierzy, prawdziwe odległości, drogi, tory i czas, ograniczone zapasy, a przeciwnika widać dopiero, gdy ktoś go zobaczy.",
      "kind": "lab",
      "kit": "WarKit",
      "phrases": ["strategia", "armia", "Europa", "mapa"],
      "saved": ["gameLab.war."],
      "art": {
        "bg": ["#071018", "#17324a"],
        "svg": "<circle cx=\"100\" cy=\"186\" r=\"142\" fill=\"#23567f\"/><path d=\"M34 74Q58 54 84 56L92 84L70 112H30Z\" fill=\"#3f78e0\"/><path d=\"M88 54L116 48L122 72L108 100L94 86Z\" fill=\"#d8a92c\"/><path d=\"M120 48L160 56L166 86L128 82Z\" fill=\"#d9435a\"/><path d=\"M112 82L142 86L134 100L112 100Z\" fill=\"#2fa8a0\"/><path d=\"M42 98L74 82L106 72L140 66\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2\" stroke-dasharray=\"5 4\"/><g stroke=\"#0b0f13\" stroke-width=\"1.6\"><rect x=\"28\" y=\"24\" width=\"30\" height=\"20\" fill=\"#3f78e0\"/><path d=\"M28 24L58 44M58 24L28 44\"/><rect x=\"142\" y=\"18\" width=\"30\" height=\"20\" fill=\"#d9435a\"/><path d=\"M142 18L172 38M172 18L142 38\"/></g>"
      }
    },
    {
      "file": "kraina-wulkanu/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Volcano land",
      "namePl": "Kraina wulkanu",
      "doc": "kraina-wulkanu/README.md",
      "desc": "A true-scale landscape, 49 × 98 km: eroded mountains, a lake, a river, a desert, a glacier, a canyon and an erupting volcano with lava and an ash column. Day cycle, seasons, weather and caves. Needs a browser with WebGPU.",
      "descPl": "Krajobraz w skali 1:1, 49 × 98 km: góry z erozji, jezioro, rzeka, pustynia, lodowiec, kanion i wybuchający wulkan z lawą i słupem popiołu. Doba, pory roku, pogoda i jaskinie. Potrzebna przeglądarka z WebGPU.",
      "kind": "lab",
      "kit": "WebGPU",
      "phrases": [
        "wulkan",
        "krajobraz",
        "góry",
        "lodowiec",
        "kanion",
        "jaskinie",
        "pogoda",
        "WebGPU"
      ],
      "saved": [
        "gameLab.kraina."
      ],
      "art": {
        "bg": [
          "#3a2a30",
          "#0f0c12"
        ],
        "svg": "<path d=\"M20 104L82 38H112L182 104Z\" fill=\"#4a3d42\"/><path d=\"M82 38H112L104 52L98 46L92 58L88 48Z\" fill=\"#ff7a2a\"/><path d=\"M96 50Q94 74 108 104\" stroke=\"#ff9a3c\" stroke-width=\"4\" fill=\"none\"/><path d=\"M97 36Q80 26 94 18Q90 4 108 8Q126 2 124 16Q138 22 122 30Q112 36 97 36Z\" fill=\"#8d8790\"/>"
      }
    },
    {
      "file": "pokazy/ziemia/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Earth",
      "namePl": "Ziemia",
      "doc": "pokazy/README.md",
      "desc": "The Earth at true scale: a NASA map, city lights, a physical atmosphere, clouds moved by winds from NOAA data, the true positions of the Sun and Moon. A view from the ISS and from behind the Moon.",
      "descPl": "Ziemia w prawdziwej skali: mapa NASA, światła miast, fizyczna atmosfera, chmury poruszane wiatrem z danych NOAA, prawdziwe położenie Słońca i Księżyca. Widok z ISS i zza Księżyca.",
      "kind": "lab",
      "kit": "WebGL 2",
      "phrases": [
        "Ziemia",
        "planeta",
        "atmosfera",
        "chmury",
        "Księżyc",
        "orbita"
      ],
      "saved": [
        "gameLab.pokazy.ziemia."
      ],
      "art": {
        "bg": [
          "#0c1526",
          "#020409"
        ],
        "svg": "<circle cx=\"96\" cy=\"52\" r=\"38\" fill=\"#2f6aa8\"/><path d=\"M74 28Q92 20 100 32Q92 44 80 42Q70 40 74 28ZM92 50Q112 46 116 60Q110 80 100 82Q92 66 92 50Z\" fill=\"#7a9a54\"/><path d=\"M62 52Q86 46 104 56M84 24Q110 30 128 42\" stroke=\"#ffffff\" stroke-width=\"4\" fill=\"none\" opacity=\".75\"/><circle cx=\"96\" cy=\"52\" r=\"41\" fill=\"none\" stroke=\"#8fc7ff\" stroke-width=\"2\" opacity=\".6\"/><circle cx=\"166\" cy=\"24\" r=\"7\" fill=\"#cfcfca\"/>"
      }
    },
    {
      "file": "pokazy/skraj-lasu/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Edge of the forest",
      "namePl": "Skraj lasu",
      "doc": "pokazy/README.md",
      "desc": "A walk on a summer day, seen through a body camera: a forest path, a meadow, a wooden house and an old red off-road car. A see-through slime hops along the path, and faces push out of the tree bark. WASD and mouse, or thumbs on a phone. Needs a browser with WebGPU.",
      "descPl": "Spacer letnim dniem w widoku z kamery nasobnej: leśna ścieżka, łąka, drewniany domek i stara czerwona terenówka. Ścieżką skacze przezroczysty slajm, a z kory drzew wyłaniają się twarze. WASD i mysz, a na telefonie kciuki. Potrzebna przeglądarka z WebGPU.",
      "kind": "lab",
      "kit": "WebGPU",
      "phrases": [
        "las",
        "spacer",
        "łąka",
        "domek",
        "pierwsza osoba",
        "bodycam",
        "WebGPU"
      ],
      "saved": [
        "gameLab.pokazy.skraj-lasu."
      ],
      "art": {
        "bg": [
          "#9fb872",
          "#2c3a1c"
        ],
        "svg": "<path d=\"M0 104H200V88Q120 74 0 90Z\" fill=\"#6f8a3c\"/><path d=\"M22 96V34M44 96V24M66 94V38\" stroke=\"#4a3826\" stroke-width=\"5\"/><circle cx=\"22\" cy=\"30\" r=\"18\" fill=\"#3f5a26\"/><circle cx=\"46\" cy=\"22\" r=\"20\" fill=\"#4c6b2c\"/><circle cx=\"68\" cy=\"34\" r=\"16\" fill=\"#3f5a26\"/><path d=\"M118 88V64L138 50L158 64V88Z\" fill=\"#8a5f3c\"/><path d=\"M112 66L138 46L164 66\" stroke=\"#3a2a20\" stroke-width=\"5\" fill=\"none\"/><rect x=\"134\" y=\"72\" width=\"10\" height=\"16\" fill=\"#3a2a20\"/>"
      }
    },
    {
      "file": "pokazy/dab/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Oak",
      "namePl": "Dąb",
      "doc": "pokazy/README.md",
      "desc": "An oak from an acorn to a four-hundred-year-old tree. Time runs from one day to 60 years a second, with seasons, falling leaves and snow.",
      "descPl": "Dąb od żołędzia do czterystuletniego drzewa. Czas płynie od jednego dnia do 60 lat na sekundę, są pory roku, opadanie liści i śnieg.",
      "kind": "lab",
      "kit": "three.js",
      "phrases": [
        "dąb",
        "drzewo",
        "wzrost",
        "żołądź",
        "pory roku"
      ],
      "saved": [
        "gameLab.pokazy.dab."
      ],
      "art": {
        "bg": [
          "#d9a866",
          "#4a3a22"
        ],
        "svg": "<path d=\"M92 104Q98 80 94 56H108Q104 80 112 104Z\" fill=\"#4e3a28\"/><circle cx=\"100\" cy=\"38\" r=\"26\" fill=\"#7a8a34\"/><circle cx=\"72\" cy=\"50\" r=\"18\" fill=\"#a8802c\"/><circle cx=\"130\" cy=\"48\" r=\"19\" fill=\"#93852f\"/><ellipse cx=\"156\" cy=\"94\" rx=\"7\" ry=\"9\" fill=\"#a8683a\"/><path d=\"M147 89Q156 78 165 89Z\" fill=\"#5c4228\"/>"
      }
    },
    {
      "file": "pokazy/pszczola/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Flight of a bee",
      "namePl": "Lot pszczoły",
      "doc": "pokazy/README.md",
      "desc": "A film computed live: a bee takes off from a flower, flies through grass, over a pond and into a street between tenement houses. You can scrub the film or fly the bee yourself.",
      "descPl": "Film liczony na żywo: pszczoła startuje z kwiatu, leci przez trawę, nad stawem i ulicą między kamienicami. Film można przewijać albo samemu sterować lotem.",
      "kind": "lab",
      "kit": "three.js",
      "phrases": [
        "pszczoła",
        "owad",
        "lot",
        "łąka",
        "film"
      ],
      "saved": [
        "gameLab.pokazy.pszczola."
      ],
      "art": {
        "bg": [
          "#8fc1e0",
          "#5f8a3a"
        ],
        "svg": "<ellipse cx=\"88\" cy=\"38\" rx=\"24\" ry=\"12\" transform=\"rotate(-28 88 38)\" fill=\"#ffffff\" opacity=\".7\"/><ellipse cx=\"112\" cy=\"36\" rx=\"22\" ry=\"11\" transform=\"rotate(24 112 36)\" fill=\"#ffffff\" opacity=\".7\"/><ellipse cx=\"102\" cy=\"62\" rx=\"34\" ry=\"19\" fill=\"#e8a92c\"/><path d=\"M92 44V80M106 43V81M120 46V78\" stroke=\"#2a2018\" stroke-width=\"7\"/><circle cx=\"66\" cy=\"60\" r=\"13\" fill=\"#3a2c1c\"/><path d=\"M60 50L50 40M66 48L62 36\" stroke=\"#2a2018\" stroke-width=\"2.5\"/>"
      }
    },
    {
      "file": "pokazy/pelikan/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Great white pelican",
      "namePl": "Pelikan różowy",
      "doc": "pokazy/README.md",
      "desc": "A pelican (Pelecanus onocrotalus) by a lagoon: it walks, preens, stretches its pouch, swims, catches a fish, takes off and lands on water. Buttons choose the behaviour.",
      "descPl": "Pelikan różowy (Pelecanus onocrotalus) nad laguną: chodzi, czyści pióra, rozciąga worek, pływa, łowi rybę, startuje i woduje. Zachowanie wybiera się przyciskami.",
      "kind": "lab",
      "kit": "three.js",
      "phrases": [
        "pelikan",
        "ptak",
        "pióra",
        "zwierzęta",
        "lot"
      ],
      "saved": [
        "gameLab.pokazy.pelikan."
      ],
      "art": {
        "bg": [
          "#9cc4cf",
          "#c9b184"
        ],
        "svg": "<path d=\"M110 84Q92 60 118 52Q160 48 176 84Q144 102 110 84Z\" fill=\"#f4e6dc\"/><path d=\"M116 66Q96 60 102 38Q106 24 92 24\" stroke=\"#f4e6dc\" stroke-width=\"11\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M88 22L26 42L84 34Z\" fill=\"#e0a23c\"/><path d=\"M84 33Q58 58 34 41Z\" fill=\"#f0bf5a\"/><circle cx=\"92\" cy=\"22\" r=\"2.5\" fill=\"#30241c\"/><path d=\"M134 92V106M148 92V106\" stroke=\"#d98a5a\" stroke-width=\"4\"/>"
      }
    },
    {
      "file": "pokazy/golab/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "City pigeon",
      "namePl": "Gołąb miejski",
      "doc": "pokazy/README.md",
      "desc": "A city pigeon in a square with a fountain and a small flock: it walks bobbing its head, pecks, coos, preens, bathes in a puddle, dozes and flies. A click on the paving scatters crumbs.",
      "descPl": "Gołąb miejski na rynku z fontanną i małym stadkiem: chodzi kiwając głową, dziobie, grucha, czyści pióra, kąpie się w kałuży, drzemie i lata. Kliknięcie w bruk sypie okruszki.",
      "kind": "lab",
      "kit": "three.js",
      "phrases": [
        "gołąb",
        "ptak",
        "pióra",
        "zwierzęta",
        "lot"
      ],
      "saved": [
        "gameLab.pokazy.golab."
      ],
      "art": {
        "bg": [
          "#c9a57c",
          "#7c6a5c"
        ],
        "svg": "<path d=\"M0 104H200V94H0Z\" fill=\"#5c5048\"/><path d=\"M130 48Q104 40 74 70L36 88L74 86Q106 100 126 78Z\" fill=\"#8f98a6\"/><path d=\"M96 58L82 80M80 66L66 82\" stroke=\"#23262c\" stroke-width=\"6\"/><path d=\"M136 36Q124 42 120 66Q132 72 136 60Z\" fill=\"#5a4a94\"/><circle cx=\"134\" cy=\"32\" r=\"11\" fill=\"#4d5662\"/><circle cx=\"137\" cy=\"30\" r=\"2.5\" fill=\"#e8641e\"/><path d=\"M144 32L156 36L144 37Z\" fill=\"#33363b\"/><path d=\"M104 88V98M92 88V98\" stroke=\"#c0443a\" stroke-width=\"3\"/>"
      }
    },
    {
      "file": "pokazy/czlowiek/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Human",
      "namePl": "Człowiek",
      "doc": "pokazy/README.md",
      "desc": "A human figure: a skeleton of 76 bones, movement from motion capture, inverse kinematics, cloth simulation, skin and facial expressions. A film and 13 animations, from walking to a somersault.",
      "descPl": "Postać człowieka: szkielet 76 kości, ruch z motion capture, odwrotna kinematyka, symulacja tkaniny, skóra i mimika. Film i 13 animacji, od chodu po salto.",
      "kind": "lab",
      "kit": "three.js",
      "phrases": [
        "człowiek",
        "szkielet",
        "ruch",
        "animacja",
        "tkanina"
      ],
      "saved": [
        "gameLab.pokazy.czlowiek."
      ],
      "art": {
        "bg": [
          "#5f7f9a",
          "#1c2733"
        ],
        "svg": "<circle cx=\"100\" cy=\"24\" r=\"10\" fill=\"#f0c9a4\"/><path d=\"M100 36V68M100 42L78 56L66 46M100 42L122 54L136 64M100 68L84 86L70 104M100 68L118 84L122 106\" stroke=\"url(#g)\" stroke-width=\"8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/>"
      }
    },
    {
      "file": "pokazy/twarz/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Face",
      "namePl": "Twarz",
      "doc": "pokazy/README.md",
      "desc": "A head of an invented person: skin with pores and light scattering, eyes, hair and stubble. Twelve expressions, blinking and eyes that follow the pointer.",
      "descPl": "Głowa wymyślonej osoby: skóra z porami i rozpraszaniem światła, oczy, włosy i zarost. Dwanaście min, mruganie i wzrok śledzący kursor.",
      "kind": "lab",
      "kit": "three.js",
      "phrases": [
        "twarz",
        "mimika",
        "skóra",
        "oczy"
      ],
      "saved": [
        "gameLab.pokazy.twarz."
      ],
      "art": {
        "bg": [
          "#6a5a58",
          "#1d1818"
        ],
        "svg": "<path d=\"M70 44Q70 14 100 14Q130 14 130 44Q132 84 100 98Q68 84 70 44Z\" fill=\"#e2b592\"/><path d=\"M68 46Q64 8 100 8Q136 8 132 46Q126 26 100 26Q74 26 68 46Z\" fill=\"#3a2a22\"/><circle cx=\"87\" cy=\"50\" r=\"4\" fill=\"#24384a\"/><circle cx=\"113\" cy=\"50\" r=\"4\" fill=\"#24384a\"/><path d=\"M100 52L96 66H103M88 77Q100 85 112 77\" stroke=\"#9a5a48\" stroke-width=\"3\" fill=\"none\"/>"
      }
    },
    {
      "file": "pokazy/mikroskop/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Under the microscope",
      "namePl": "Pod mikroskopem",
      "doc": "pokazy/README.md",
      "desc": "Living cells across the whole screen: they divide and build six tissues.",
      "descPl": "Żywe komórki na cały ekran: dzielą się i budują sześć tkanek.",
      "kind": "lab",
      "kit": "WebGL 2",
      "phrases": [
        "komórki",
        "mikroskop",
        "podział komórki",
        "tkanki",
        "biologia"
      ],
      "saved": [
        "gameLab.pokazy.mikroskop."
      ],
      "art": {
        "bg": [
          "#8d9490",
          "#454c4a"
        ],
        "svg": "<circle cx=\"100\" cy=\"52\" r=\"44\" fill=\"none\" stroke=\"#dfe6e2\" stroke-width=\"4\"/><circle cx=\"84\" cy=\"44\" r=\"21\" fill=\"#b9c4be\" stroke=\"#eef3f0\" stroke-width=\"2\"/><circle cx=\"114\" cy=\"62\" r=\"21\" fill=\"#b9c4be\" stroke=\"#eef3f0\" stroke-width=\"2\"/><path d=\"M78 38L90 50M108 56L120 68\" stroke=\"#3a4a54\" stroke-width=\"4\" stroke-linecap=\"round\"/>"
      }
    },
    {
      "file": "pokazy/krew/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Blood, magnified",
      "namePl": "Krew w powiększeniu",
      "doc": "pokazy/README.md",
      "desc": "Inside a tiny vein: red cells, white cells and platelets at true scale, flowing to the heartbeat, and the proteins of blood plasma.",
      "descPl": "Wnętrze małej żyłki: krwinki czerwone, białe i trombocyty w prawdziwej skali, płynące w rytmie serca, i białka osocza.",
      "kind": "lab",
      "kit": "WebGL 2",
      "phrases": [
        "krew",
        "krwinki",
        "osocze",
        "białka",
        "serce",
        "komórki",
        "mikroskop",
        "biologia"
      ],
      "saved": [
        "gameLab.pokazy.krew."
      ],
      "art": {
        "bg": [
          "#a8443a",
          "#4a1210"
        ],
        "svg": "<g transform=\"rotate(-18 48 34)\"><ellipse cx=\"48\" cy=\"34\" rx=\"25\" ry=\"20.0\" fill=\"#d8322a\"/><ellipse cx=\"48\" cy=\"34\" rx=\"12.5\" ry=\"10.0\" fill=\"#b3201c\"/></g><g transform=\"rotate(14 154 78)\"><ellipse cx=\"154\" cy=\"78\" rx=\"26\" ry=\"21.3\" fill=\"#d8322a\"/><ellipse cx=\"154\" cy=\"78\" rx=\"13.0\" ry=\"10.7\" fill=\"#b3201c\"/></g><g transform=\"rotate(24 60 88)\"><ellipse cx=\"60\" cy=\"88\" rx=\"22\" ry=\"13.2\" fill=\"#d8322a\"/><ellipse cx=\"60\" cy=\"88\" rx=\"11.0\" ry=\"6.6\" fill=\"#b3201c\"/></g><g transform=\"rotate(10 112 24)\"><ellipse cx=\"112\" cy=\"24\" rx=\"18\" ry=\"9.9\" fill=\"#d8322a\"/><ellipse cx=\"112\" cy=\"24\" rx=\"9.0\" ry=\"5.0\" fill=\"#b3201c\"/></g><circle cx=\"104\" cy=\"62\" r=\"23\" fill=\"#f3e8df\"/><path d=\"M92 58q6-9 13-2t12-1q5 8-3 13t-14 5-8-15Z\" fill=\"#b79ac0\"/><circle cx=\"150\" cy=\"40\" r=\"5\" fill=\"#f3e8df\"/><circle cx=\"28\" cy=\"66\" r=\"5\" fill=\"#f3e8df\"/>"
      }
    },
    {
      "file": "pokazy/scp/index.html",
      "blank": true,
      "cat": "shows",
      "name": "SCP in containment",
      "namePl": "SCP w celi",
      "doc": "pokazy/README.md",
      "desc": "SCP-953, a vixen with nine tails, SCP-999, a friendly orange slime, SCP-096, whose face you should not see, and SCP-131, two teardrops on wheels. Based on the SCP Wiki.",
      "descPl": "SCP-953, lisica z dziewięcioma ogonami, SCP-999, przyjazny pomarańczowy śluz, SCP-096, którego twarzy lepiej nie oglądać, i SCP-131, dwie krople na kółku. Na podstawie SCP Wiki.",
      "kind": "lab",
      "kit": "WebGL 2",
      "phrases": [
        "SCP",
        "lis",
        "śluz",
        "potwory",
        "horror"
      ],
      "saved": [
        "gameLab.pokazy.scp."
      ],
      "art": {
        "bg": [
          "#8a8f88",
          "#33383a"
        ],
        "svg": "<g transform=\"rotate(-80 100 88)\"><ellipse cx=\"100\" cy=\"46\" rx=\"7.5\" ry=\"30\" fill=\"#c4541c\"/><ellipse cx=\"100\" cy=\"23\" rx=\"5.5\" ry=\"9\" fill=\"#efe8dc\"/></g><g transform=\"rotate(-60 100 88)\"><ellipse cx=\"100\" cy=\"46\" rx=\"7.5\" ry=\"30\" fill=\"#c4541c\"/><ellipse cx=\"100\" cy=\"23\" rx=\"5.5\" ry=\"9\" fill=\"#efe8dc\"/></g><g transform=\"rotate(-40 100 88)\"><ellipse cx=\"100\" cy=\"46\" rx=\"7.5\" ry=\"30\" fill=\"#c4541c\"/><ellipse cx=\"100\" cy=\"23\" rx=\"5.5\" ry=\"9\" fill=\"#efe8dc\"/></g><g transform=\"rotate(-20 100 88)\"><ellipse cx=\"100\" cy=\"46\" rx=\"7.5\" ry=\"30\" fill=\"#c4541c\"/><ellipse cx=\"100\" cy=\"23\" rx=\"5.5\" ry=\"9\" fill=\"#efe8dc\"/></g><g transform=\"rotate(0 100 88)\"><ellipse cx=\"100\" cy=\"46\" rx=\"7.5\" ry=\"30\" fill=\"#c4541c\"/><ellipse cx=\"100\" cy=\"23\" rx=\"5.5\" ry=\"9\" fill=\"#efe8dc\"/></g><g transform=\"rotate(20 100 88)\"><ellipse cx=\"100\" cy=\"46\" rx=\"7.5\" ry=\"30\" fill=\"#c4541c\"/><ellipse cx=\"100\" cy=\"23\" rx=\"5.5\" ry=\"9\" fill=\"#efe8dc\"/></g><g transform=\"rotate(40 100 88)\"><ellipse cx=\"100\" cy=\"46\" rx=\"7.5\" ry=\"30\" fill=\"#c4541c\"/><ellipse cx=\"100\" cy=\"23\" rx=\"5.5\" ry=\"9\" fill=\"#efe8dc\"/></g><g transform=\"rotate(60 100 88)\"><ellipse cx=\"100\" cy=\"46\" rx=\"7.5\" ry=\"30\" fill=\"#c4541c\"/><ellipse cx=\"100\" cy=\"23\" rx=\"5.5\" ry=\"9\" fill=\"#efe8dc\"/></g><g transform=\"rotate(80 100 88)\"><ellipse cx=\"100\" cy=\"46\" rx=\"7.5\" ry=\"30\" fill=\"#c4541c\"/><ellipse cx=\"100\" cy=\"23\" rx=\"5.5\" ry=\"9\" fill=\"#efe8dc\"/></g><path d=\"M84 100V66q0-10 16-10t16 10v34Z\" fill=\"#d8622a\"/><path d=\"M92 100V70q8 8 16 0v30Z\" fill=\"#efe8dc\"/><path d=\"M82 38l4-16 10 9h8l10-9 4 16-10 18q-8 7-16 0Z\" fill=\"#d8622a\"/><path d=\"M88 46q12 6 24 0l-5 9q-7 6-14 0Z\" fill=\"#efe8dc\"/><path d=\"M90 40l6 2M110 40l-6 2\" stroke=\"#1a1210\" stroke-width=\"2.2\"/><circle cx=\"100\" cy=\"55\" r=\"2.4\" fill=\"#1a1210\"/>"
      }
    },
    {
      "file": "pokazy/fobie/index.html",
      "blank": true,
      "cat": "shows",
      "name": "Phobias",
      "namePl": "Fobie",
      "doc": "pokazy/README.md",
      "desc": "Monsters made of fears: the Hollower (trypophobia, clustered holes), the Snuffer, who puts out the light, the One Outside, whose eye fills the window, and the Seamstress, who moves when you blink.",
      "descPl": "Potwory zrobione z lęków: Dziuplak (trypofobia, skupiska otworów), Gaśnik, który gasi światło, Zaokienny, którego oko nie mieści się w oknie, i Krawcowa, która rusza się, gdy mrugniesz.",
      "kind": "lab",
      "kit": "WebGL 2",
      "phrases": [
        "fobie",
        "potwory",
        "horror",
        "strach",
        "ciemność"
      ],
      "saved": [
        "gameLab.pokazy.fobie."
      ],
      "art": {
        "bg": [
          "#4a3a22",
          "#0d0a08"
        ],
        "svg": "<path d=\"M100 34L36 104h128Z\" fill=\"#e8c473\" opacity=\".38\"/><path d=\"M84 36q3-12 16-14 13 2 16 14Z\" fill=\"#2c3a34\"/><path d=\"M100 0v22\" stroke=\"#2c3a34\" stroke-width=\"2\"/><path d=\"M84 104l5-34-6-6-10 26-3 12M89 70l4-32h7l5 32 5 34M105 62l8 18-2 12\" fill=\"none\" stroke=\"#0d0b0b\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"74\" cy=\"15\" r=\"3\" fill=\"#eef0d0\"/><circle cx=\"84\" cy=\"13\" r=\"2\" fill=\"#eef0d0\"/>"
      }
    },
    {
      "file": "pokazy/swiat-z-funkcji/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "A World of Functions, Angles and Surfaces",
      "namePl": "Świat z funkcji, kątów i powierzchni",
      "doc": "pokazy/README.md",
      "desc": "A lizard and a tree in 3D made only of mathematical formulas, step by step: a logarithmic spiral, Gaussian curves, a honeycomb of scales and a cellular automaton for the skin, the golden angle, Leonardo's rule, bark from noise and leaves that change with the season. The tree can topple over and turn into a lizard of bark and leaves. Sliders change the formulas, and the zoom goes down to a single scale.",
      "descPl": "Jaszczurka i drzewo w 3D z samych wzorów matematycznych, krok po kroku: spirala logarytmiczna, krzywe Gaussa, plaster miodu z łusek i automat komórkowy na skórze, złoty kąt, reguła Leonarda, kora z szumu i liście zmieniające się z porą roku. Drzewo potrafi się przewrócić i zamienić w jaszczurkę z kory i liści. Suwaki zmieniają wzory, a zoom sięga pojedynczej łuski.",
      "kind": "lab",
      "kit": "WebGL 2",
      "phrases": [
        "matematyka",
        "wzory",
        "jaszczurka",
        "drzewo",
        "złoty kąt",
        "automat komórkowy",
        "pory roku"
      ],
      "saved": [
        "gameLab.pokazy.swiat-z-funkcji."
      ],
      "art": {
        "bg": [
          "#e2dba8",
          "#7f9a45"
        ],
        "svg": "<path d=\"M0 104H200V74Q110 62 0 78Z\" fill=\"#8fae48\"/><path d=\"M146 90Q150 70 148 48\" stroke=\"#4a3826\" stroke-width=\"7\" fill=\"none\"/><g fill=\"#3f7a2a\"><circle cx=\"132\" cy=\"40\" r=\"16\"/><circle cx=\"164\" cy=\"40\" r=\"16\"/><circle cx=\"148\" cy=\"24\" r=\"18\"/><circle cx=\"148\" cy=\"46\" r=\"14\"/></g><path d=\"M44 62Q34 56 30 64Q28 74 40 74Q18 82 16 64Q18 46 38 50Q58 56 74 78\" stroke=\"#2c3a1c\" stroke-width=\"5\" fill=\"none\"/><path d=\"M60 66Q76 70 90 82Q104 82 116 90Q106 98 92 94Q74 90 60 66Z\" fill=\"#6f9a2c\"/><path d=\"M72 80L62 92M84 78L92 68M90 92L84 102M98 84L108 74\" stroke=\"#6f9a2c\" stroke-width=\"4\"/><g fill=\"#2f8fe0\"><circle cx=\"74\" cy=\"78\" r=\"2.6\"/><circle cx=\"82\" cy=\"84\" r=\"2.6\"/><circle cx=\"91\" cy=\"88\" r=\"2.6\"/></g><circle cx=\"107\" cy=\"88\" r=\"1.8\" fill=\"#1c1a10\"/>"
      }
    },
    {
      "file": "pokazy/siedem-sposobow/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Seven Ways to a Shape",
      "namePl": "Siedem sposobów na kształt",
      "doc": "pokazy/README.md",
      "desc": "Seven ways to make 3D shapes without modelling by hand: a bridge from forces, lettuce and coral from a growing edge, patterns from two reacting substances, a castle from rules, bred creatures, a drawing inflated like a balloon and an object carved from photos.",
      "descPl": "Siedem sposobów na bryły 3D bez ręcznego modelowania: most z sił, sałata i koralowiec z rosnącego brzegu, wzory z dwóch reagujących substancji, zamek z reguł, hodowane istoty, rysunek nadmuchany jak balon i przedmiot wycięty ze zdjęć.",
      "kind": "lab",
      "kit": "WebGL 2",
      "phrases": [
        "kształt",
        "siły",
        "wzrost",
        "koralowiec",
        "zamek",
        "rysunek",
        "zdjęcia"
      ],
      "saved": [
        "gameLab.pokazy.siedem-sposobow."
      ],
      "art": {
        "bg": [
          "#b9d3ee",
          "#5f86bd"
        ],
        "svg": "<path d=\"M0 104H200V86H0Z\" fill=\"#8fae48\"/><path d=\"M10 62H92V68Q80 70 88 88H78Q70 70 51 70Q32 70 24 88H14Q22 70 10 68Z\" fill=\"#f1ede2\"/><path d=\"M51 34V54M44 48L51 57L58 48\" stroke=\"#d4552a\" stroke-width=\"4\" fill=\"none\"/><path d=\"M108 46H124V90H108ZM140 56H176V90H140Z\" fill=\"#ece4d2\"/><path d=\"M104 46L116 20L128 46Z\" fill=\"#3f8fae\"/><path d=\"M134 58L158 38L182 58Z\" fill=\"#cf6a3c\"/><path d=\"M113 56h5v9h-5ZM147 66h6v9h-6ZM162 66h6v9h-6Z\" fill=\"#33414f\"/><path d=\"M116 20V10L125 14L116 17\" fill=\"#d4552a\"/>"
      }
    },
    {
      "file": "pokazy/pikselowy-spacer/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Pixel walk",
      "namePl": "Pikselowy spacer",
      "doc": "pokazy/README.md",
      "desc": "A small pixel-art hero on a meadow seen from above. The left button makes him walk, the right one swings his sword. The camera follows him or stays put. The panels change shadows, size and pixels, and a generator makes a transparent PNG sprite sheet in 4, 8, 12 or 16 directions, tests it in the game and saves chosen frames as separate, named files. The hero can be drawn with depth or in isometric view.",
      "descPl": "Mały pikselowy bohater na łące widzianej z góry. Lewy przycisk prowadzi go po trawie, prawy to zamach mieczem. Kamera idzie za nim albo stoi. Panele zmieniają cienie, wielkość i piksele, a generator robi przezroczysty arkusz PNG w 4, 8, 12 lub 16 kierunkach, testuje go w grze i zapisuje wybrane klatki jako osobne, podpisane pliki. Bohater może być w głębi albo w izo.",
      "kind": "lab",
      "kit": "WebGL 2",
      "phrases": [
        "pixel art",
        "piksele",
        "bohater",
        "miecz",
        "sprite",
        "arkusz",
        "animacje",
        "SDF"
      ],
      "art": {
        "bg": [
          "#6f9a3a",
          "#2c4a1c"
        ],
        "svg": "<g fill=\"#3d6426\"><path d=\"M22 26h36v8h8v24h-8v8H22v-8h-8V34h8Z\"/><path d=\"M150 44h28v8h8v20h-8v8h-28v-8h-8V52h8Z\"/></g><path d=\"M36 66h8v16h-8ZM160 80h8v12h-8Z\" fill=\"#5a4028\"/><path d=\"M104 92h44v6h-44Z\" fill=\"#213a16\"/><path d=\"M90 20h20v6h4v14H86V26h4Z\" fill=\"#8a5630\"/><path d=\"M90 30h20v14H90Z\" fill=\"#f0c8a4\"/><path d=\"M93 34h4v4h-4ZM103 34h4v4h-4Z\" fill=\"#1c1a28\"/><path d=\"M84 44h32v26H84Z\" fill=\"#2f62b4\"/><path d=\"M98 48h4v4h-4ZM98 56h4v4h-4ZM98 64h4v4h-4Z\" fill=\"#ffd257\"/><path d=\"M86 70h12v22H86ZM102 70h12v22h-12Z\" fill=\"#c8b488\"/><path d=\"M84 92h14v6H84ZM102 92h14v6h-14Z\" fill=\"#7a4526\"/><path d=\"M116 50h12v6h-12Z\" fill=\"#f0c8a4\"/><path d=\"M128 44h4v18h-4Z\" fill=\"#c98a1c\"/><path d=\"M132 50h34v6h-34Z\" fill=\"#d5deea\"/>"
      },
      "saved": [
        "gameLab.pokazy.pikselowy-spacer."
      ]
    },
    {
      "file": "pokazy/kreska/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Kreska: A One-Line Character",
      "namePl": "Kreska: ludzik z jednej linii",
      "doc": "pokazy/README.md",
      "desc": "An animated character drawn with one unbroken line that rises from the ground and returns to it. A one-minute looping film: stairs, a pit that turns into a trampoline, a flower and a wave. In play mode you draw her path and tell her what to do.",
      "descPl": "Animowana postać z jednej nieprzerwanej linii, która wyrasta z podłoża i w nie wraca. Minutowy film w pętli: schody, dziura zamieniona w trampolinę, kwiatek i fala. W zabawie rysujesz jej drogę i mówisz, co ma robić.",
      "kind": "lab",
      "kit": "Canvas 2D",
      "phrases": [
        "animacja",
        "film",
        "linia",
        "rysunek",
        "ruch"
      ],
      "saved": [
        "gameLab.pokazy.kreska."
      ],
      "art": {
        "bg": [
          "#d85a40",
          "#b8402a"
        ],
        "svg": "<path d=\"M0 90H84Q88 90 88 84L90 68H78L88 44L70 54L64 50M88 44Q78 34 82 24Q70 34 62 30Q66 18 82 18Q94 8 106 18L112 14L110 24Q118 28 110 32Q106 40 100 42L122 34L126 26M122 34L130 32M122 34L128 40M104 46L112 68H102L104 84H112Q116 90 122 90H150V80H166V70H200\" fill=\"none\" stroke=\"#fff6e6\" stroke-width=\"5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/>"
      }
    },
    {
      "file": "pokazy/miod-i-sruby/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Honey and Screws",
      "namePl": "Miód i Śruby",
      "doc": "pokazy/README.md",
      "desc": "An animated film computed live: Pola, a fluffy bee, and Trybik, a robot who used to be a coffee machine, host an episode of their channel and wonder whether they are real. In Polish, with subtitles.",
      "descPl": "Film animowany liczony na żywo: puchata pszczoła Pola i robot Trybik, dawniej ekspres do kawy, prowadzą odcinek swojego kanału i zastanawiają się, czy są prawdziwi. Dialogi z napisami.",
      "kind": "lab",
      "kit": "three.js",
      "phrases": [
        "film",
        "animacja",
        "robot",
        "pszczoła",
        "napisy",
        "kreskówka"
      ],
      "saved": [
        "gameLab.pokazy.miod."
      ],
      "art": {
        "bg": [
          "#f3a11c",
          "#7a3a10"
        ],
        "svg": "<circle cx=\"68\" cy=\"56\" r=\"26\" fill=\"#ffd257\"/><path d=\"M50 48H86M46 62H90\" stroke=\"#3a1a0a\" stroke-width=\"6\"/><circle cx=\"60\" cy=\"40\" r=\"4\" fill=\"#3a1a0a\"/><circle cx=\"76\" cy=\"40\" r=\"4\" fill=\"#3a1a0a\"/><rect x=\"112\" y=\"32\" width=\"46\" height=\"46\" rx=\"8\" fill=\"#cfd6da\"/><circle cx=\"126\" cy=\"50\" r=\"6\" fill=\"#1f5a70\"/><circle cx=\"145\" cy=\"50\" r=\"6\" fill=\"#1f5a70\"/><path d=\"M124 66H147M135 32V20\" stroke=\"#5a656c\" stroke-width=\"4\"/><circle cx=\"135\" cy=\"17\" r=\"5\" fill=\"#d9541a\"/>"
      }
    }
  ],
  "tools": [
    {
      "file": "editor/index.html",
      "cat": "tools",
      "name": "Scene editor",
      "namePl": "Edytor sceny",
      "doc": "editor/README.md",
      "desc": "The workshop: a scene built from the labs' models — ships, cars, a tank, a bus, a tram, a train, an aircraft, structures — on the sea or on land. Move, turn and scale with a gizmo, swap a model in one click, choose the light and a camera look from the filters lab. The scene is plain JSON data.",
      "descPl": "Warsztat: scena złożona z modeli laboratoriów — okręty, samochody, czołg, autobus, tramwaj, pociąg, samolot, budowle — na morzu albo na lądzie. Przesuwanie, obracanie i skalowanie uchwytem, zamiana modelu jednym kliknięciem, światło i wygląd kamery z laboratorium filtrów. Scena to zwykłe dane JSON.",
      "kind": "tool",
      "kit": "Scene · prefabs · StageKit",
      "phrases": ["scena", "edytor", "pojazdy", "okręty", "woda", "ląd"],
      "saved": ["gameLab.scene."],
      "art": {
        "bg": ["#1d2b33", "#0b1216"],
        "svg": "<rect x=\"18\" y=\"18\" width=\"46\" height=\"64\" rx=\"4\" fill=\"none\" stroke=\"#9fb4ff\" stroke-width=\"2\" opacity=\".6\"/><path d=\"M25 30h30M31 40h24M31 50h24M25 60h30\" stroke=\"#9fb4ff\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".55\"/><path d=\"M74 70 L120 70 L132 62 L170 62 L182 70 L74 70 Z\" fill=\"url(#g)\" opacity=\".95\"/><path d=\"M110 62 V48 H128 V62\" fill=\"#9fb4ff\" opacity=\".6\"/><path d=\"M70 78 Q100 74 130 78 T190 78\" stroke=\"#5be0ff\" stroke-width=\"2\" fill=\"none\" opacity=\".5\"/><path d=\"M150 30 v18 M150 30 l-5 7 M150 30 l5 7\" stroke=\"#f2b84b\" stroke-width=\"2.4\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M150 48 h18 M168 48 l-7 -5 M168 48 l-7 5\" stroke=\"#e04b50\" stroke-width=\"2.4\" fill=\"none\" stroke-linecap=\"round\"/>"
      }
    },
    {
      "file": "play.html",
      "cat": "tools",
      "name": "Game",
      "namePl": "Gra",
      "doc": "docs/guides/engine-api.md",
      "desc": "The engine without the labs: a scene from the scene editor (or a ready scene, or a .json file) played as a game — models, behaviours, physics, sound and the scene's game UI, no editor.",
      "descPl": "Silnik bez laboratoriów: scena z edytora sceny (albo gotowa scena, albo plik .json) grana jako gra — modele, zachowania, fizyka, dźwięk i UI gry sceny, bez edytora.",
      "kind": "tool",
      "kit": "Engine · game",
      "phrases": ["gra", "silnik", "scena"],
      "saved": [],
      "art": {
        "bg": ["#1d2430", "#0d1118"],
        "svg": "<rect x=\"58\" y=\"30\" width=\"84\" height=\"56\" rx=\"8\" fill=\"none\" stroke=\"#f47d50\" stroke-width=\"4\"/><path d=\"M90 46 L114 58 L90 70 Z\" fill=\"#f47d50\"/><path d=\"M70 98 h60\" stroke=\"#8a91a0\" stroke-width=\"4\" stroke-linecap=\"round\"/>"
      }
    },
    {
      "file": "editor/index.html?doctor",
      "cat": "tools",
      "name": "Scene doctor",
      "namePl": "Lekarz sceny",
      "doc": "docs/scene/doctor.md",
      "desc": "The whole scene examined for what a single model cannot show: a model in the wrong environment (a ship on land, a tree at sea, a rover in space), under the ground or in the air, objects inside each other, missing assets, unfitting behaviours, the cost over the budget — each with a proposed fix. Opens the scene editor with its window.",
      "descPl": "Cała scena badana pod kątem tego, czego nie widać w pojedynczym modelu: model w złym środowisku (okręt na lądzie, drzewo na morzu, łazik w kosmosie), pod gruntem albo w powietrzu, obiekty wchodzące w siebie, brakujące zasoby, niepasujące zachowania, koszt ponad budżet — każdy problem z proponowaną poprawką. Otwiera edytor sceny z jego oknem.",
      "kind": "tool",
      "kit": "SceneDoctor",
      "phrases": ["narzędzie", "scena", "błędy"],
      "art": {
        "bg": ["#1d2a1f", "#0a100b"],
        "svg": "<rect x=\"46\" y=\"16\" width=\"108\" height=\"64\" rx=\"6\" fill=\"#0d1a12\" stroke=\"#6fcf8e\" stroke-width=\"2\"/><path d=\"M54 66 L80 44 L98 58 L118 36 L146 62\" fill=\"none\" stroke=\"#7aa6c9\" stroke-width=\"3\"/><circle cx=\"118\" cy=\"36\" r=\"9\" fill=\"none\" stroke=\"#e0675f\" stroke-width=\"3\"/><path d=\"M92 22 v16 M84 30 h16\" stroke=\"#6fcf8e\" stroke-width=\"5\" stroke-linecap=\"round\"/>"
      }
    },
    {
      "file": "tools/doctor.html",
      "cat": "tools",
      "name": "Model doctor",
      "namePl": "Doktor modeli",
      "doc": "docs/tools/doctor.md",
      "desc": "Every model of every lab — space, sea, land, rail — examined for the repeating mistakes: inside-out shapes, holes, flicker, floating pieces, guns firing into their own ship, fittings through the hull.",
      "descPl": "Każdy model każdego laboratorium — kosmos, morze, ląd, kolej — badany pod kątem powtarzających się błędów: odwrócone bryły, dziury, migotanie, wiszące części, działa strzelające we własny okręt, okucia przez kadłub.",
      "kind": "tool",
      "kit": "ModelDoctor",
      "phrases": ["narzędzie", "modele", "błędy", "kosmos", "woda", "ląd"],
      "art": {
        "img": "assets/labs/doctor.jpg"
      }
    },
    {
      "file": "tools/graphics-options.html",
      "cat": "tools",
      "name": "Graphics options table",
      "namePl": "Tabela opcji grafiki",
      "doc": "docs/tools/graphics-options.md",
      "desc": "The engine's graphics options for games in one table — values, presets, cost, when each makes sense, the cost measured in the lab — and the list for a game's UI, ready to copy or save as a set.",
      "descPl": "Opcje grafiki silnika dla gier w jednej tabeli — wartości, presety, koszt, kiedy mają sens, koszt zmierzony w laboratorium — i lista dla UI gry, gotowa do skopiowania albo zapisania jako zestaw.",
      "kind": "tool",
      "kit": "GraphicsOptions",
      "phrases": ["narzędzie", "grafika", "opcje"],
      "art": {
        "bg": ["#1b2234", "#090c14"],
        "svg": "<rect x=\"40\" y=\"18\" width=\"120\" height=\"64\" rx=\"5\" fill=\"#0d1424\" stroke=\"#9fb4ff\" stroke-width=\"2\"/><path d=\"M40 34h120M40 50h120M40 66h120M84 18v64M126 18v64\" stroke=\"#9fb4ff\" stroke-width=\"1.2\" opacity=\".55\"/><rect x=\"48\" y=\"40\" width=\"7\" height=\"7\" rx=\"1.5\" fill=\"#f47d50\"/><rect x=\"48\" y=\"56\" width=\"7\" height=\"7\" rx=\"1.5\" fill=\"#f47d50\"/><rect x=\"48\" y=\"72\" width=\"7\" height=\"7\" rx=\"1.5\" fill=\"none\" stroke=\"#f47d50\"/>"
      }
    },
    {
      "file": "tools/kitcheck.html",
      "cat": "tools",
      "name": "Kit check",
      "namePl": "Kontrola kitów",
      "doc": "CLAUDE.md",
      "desc": "The safety net: every model's fingerprint against the golden file, every lab for errors.",
      "descPl": "Siatka bezpieczeństwa: odcisk każdego modelu porównany ze wzorcem, każde laboratorium sprawdzone pod kątem błędów.",
      "kind": "tool",
      "kit": "kitcheck",
      "phrases": ["narzędzie", "testy"],
      "art": {
        "bg": ["#123024", "#08140f"],
        "svg": "<rect x=\"58\" y=\"24\" width=\"12\" height=\"12\" rx=\"3\" fill=\"none\" stroke=\"#36d6b5\" stroke-width=\"2\"/><path d=\"M61 30 l3 3 l6 -7\" stroke=\"#36d6b5\" stroke-width=\"2.4\" fill=\"none\" stroke-linecap=\"round\"/><rect x=\"80\" y=\"27\" width=\"70\" height=\"6\" rx=\"3\" fill=\"#9fe8de\" opacity=\".5\"/><rect x=\"58\" y=\"44\" width=\"12\" height=\"12\" rx=\"3\" fill=\"none\" stroke=\"#36d6b5\" stroke-width=\"2\"/><path d=\"M61 50 l3 3 l6 -7\" stroke=\"#36d6b5\" stroke-width=\"2.4\" fill=\"none\" stroke-linecap=\"round\"/><rect x=\"80\" y=\"47\" width=\"56\" height=\"6\" rx=\"3\" fill=\"#9fe8de\" opacity=\".5\"/><rect x=\"58\" y=\"64\" width=\"12\" height=\"12\" rx=\"3\" fill=\"none\" stroke=\"#36d6b5\" stroke-width=\"2\"/><path d=\"M61 70 l3 3 l6 -7\" stroke=\"#36d6b5\" stroke-width=\"2.4\" fill=\"none\" stroke-linecap=\"round\"/><rect x=\"80\" y=\"67\" width=\"42\" height=\"6\" rx=\"3\" fill=\"#9fe8de\" opacity=\".5\"/>"
      }
    },
    {
      "file": "tools/player.html",
      "cat": "tools",
      "name": "Film player",
      "namePl": "Player filmów",
      "doc": "docs/tools/player.md",
      "desc": "Plays MP4 recordings from the film studio (they land in the gallery by themselves) and files from disk, and studio projects live in 3D with the same engine as the studio, sound computed before the start; controls like a video site.",
      "descPl": "Odtwarza nagrania MP4 ze studia filmowego (same trafiają do galerii) i pliki z dysku, a projekty studia — na żywo w 3D, tym samym silnikiem co studio, z dźwiękiem policzonym przed startem; sterowanie jak w serwisie z filmami.",
      "kind": "tool",
      "kit": "FilmLibrary",
      "phrases": ["narzędzie", "film", "odtwarzacz", "mp4"],
      "saved": ["gameLab.player."],
      "art": {
        "img": "assets/labs/player.jpg"
      }
    },
    {
      "file": "labs/transform.html",
      "cat": "tools",
      "name": "Transformer",
      "namePl": "Transformator",
      "doc": "docs/labs/transform.md",
      "desc": "A lab model made game-ready: levels of detail, hitboxes, fleet performance test — ORP Błyskawica with shader damage, RoadKit vehicles with a far version that follows the moving parts and the collision boxes from the model data.",
      "descPl": "Model z laboratorium przygotowany do gry: poziomy szczegółów, hitboxy, test wydajności — ORP Błyskawica z uszkodzeniami w shaderze, pojazdy RoadKit z wersją daleką, która powtarza ruch części, i bryłami zderzeń z danych modelu.",
      "kind": "tool",
      "kit": "transform",
      "phrases": ["narzędzie", "LOD", "hitboxy", "wydajność", "bryły zderzeń"],
      "art": {
        "img": "assets/labs/transform.jpg"
      }
    },
    {
      "file": "wiki/index.html",
      "cat": "wiki",
      "name": "Wiki",
      "namePl": "Wiki",
      "doc": "docs/tools/wiki.md",
      "desc": "The GameLaboratory wiki: every model, material, body surface, camera filter, weather, water look, biome, effect, behaviour, sound, kit and technology — with screenshots from the engine and links to the lab where you find it.",
      "descPl": "Wiki GameLaboratory: każdy model, materiał, powierzchnia ciała, filtr kamery, pogoda, wygląd wody, biom, efekt, zachowanie, dźwięk, kit i technologia — ze zrzutami z silnika i linkami do laboratorium, w którym to znajdziesz.",
      "kind": "wiki",
      "kit": "Wiki",
      "phrases": ["wiki", "encyklopedia", "spis", "technologie"],
      "art": {
        "bg": ["#2a2414", "#14110a"],
        "svg": "<g fill=\"none\" stroke=\"#f2c94c\" stroke-width=\"3\" stroke-linejoin=\"round\"><path d=\"M50 22 h45 v62 h-45 z\"/><path d=\"M105 22 h45 v62 h-45 z\"/><path d=\"M95 26 q5 -6 10 0\"/></g><g stroke=\"#f2c94c\" stroke-width=\"2\" opacity=\".7\"><path d=\"M57 36 h31 M57 46 h31 M57 56 h24 M112 36 h31 M112 46 h31 M112 56 h20\"/></g><rect x=\"112\" y=\"62\" width=\"30\" height=\"16\" rx=\"2\" fill=\"#f2c94c\" opacity=\".45\"/><rect x=\"57\" y=\"62\" width=\"30\" height=\"16\" rx=\"2\" fill=\"#f2c94c\" opacity=\".3\"/>"
      }
    },
    {
      "file": "blog/index.html",
      "cat": "wiki",
      "name": "Blog",
      "namePl": "Blog",
      "doc": "docs/tools/blog.md",
      "desc": "The GameLaboratory journal: how the engine is made — new labs, models and tools, the bugs found on the way, the collaboration of the owner, Claude and GPT, with real screenshots from the engine.",
      "descPl": "Dziennik GameLaboratory: jak powstaje silnik — nowe laboratoria, modele i narzędzia, błędy znalezione po drodze, współpraca właściciela, Claude'a i GPT, z prawdziwymi zrzutami z silnika.",
      "kind": "blog",
      "kit": "Blog",
      "phrases": [
        "blog",
        "dziennik",
        "wpisy",
        "współpraca"
      ],
      "art": {
        "bg": [
          "#2a1d16",
          "#120d0a"
        ],
        "svg": "<g fill=\"none\" stroke=\"#f47d50\" stroke-width=\"3\" stroke-linejoin=\"round\"><rect x=\"58\" y=\"18\" width=\"84\" height=\"66\" rx=\"6\"/></g><rect x=\"66\" y=\"26\" width=\"68\" height=\"22\" rx=\"3\" fill=\"#f47d50\" opacity=\".45\"/><g stroke=\"#f47d50\" stroke-width=\"2.5\" stroke-linecap=\"round\" opacity=\".8\"><path d=\"M66 56 h68 M66 64 h60 M66 72 h44\"/></g><path d=\"M146 70 l14 -14 l6 6 l-14 14 l-8 2 z\" fill=\"#f2c94c\" opacity=\".9\"/>"
      }
    }
  ],
  "phraseEn": {
    "kuźnia": "forge",
    "młot": "hammer",
    "stal": "steel",
    "hartowanie": "quenching",
    "terrarium": "terrarium",
    "słoik": "jar",
    "ekosystem": "ecosystem",
    "mech": "moss",
    "paproć": "fern",
    "obieg wody": "water cycle",
    "tłok": "piston",
    "przekrój": "section",
    "mechanizm": "mechanism",
    "losowość": "randomness",
    "kostka": "dice",
    "prawdopodobieństwo": "probability",
    "liczba pi": "pi",
    "karty": "cards",
    "liczenie kart": "card counting",
    "strategia": "strategy",
    "armia": "army",
    "Europa": "Europe",
    "mapa": "map",
    "rakieta": "rocket",
    "spadochron": "parachute",
    "hangar": "hangar",
    "nieważkość": "weightlessness",
    "satelita": "satellite",
    "fajerwerki": "fireworks",
    "pokaz": "show",
    "noc": "night",
    "sylwester": "New Year’s Eve",
    "kora": "bark",
    "liście": "leaves",
    "rynek": "town square",
    "gruchanie": "cooing",
    "stado": "flock",
    "skrzydła": "wings",
    "pływanie": "swimming",
    "kura": "hen",
    "kaczka": "duck",
    "chomik": "hamster",
    "wiewiórka": "squirrel",
    "gryzoń": "rodent",
    "futro": "coat",
    "zwinka": "sand lizard",
    "padalec": "slow worm",
    "gad": "reptile",
    "pełzanie": "crawling",
    "kameleon": "chameleon",
    "zmiana koloru": "colour change",
    "żaba": "frog",
    "rzekotka": "tree frog",
    "płaz": "amphibian",
    "skok": "jump",
    "chimera": "chimera",
    "robot": "robot",
    "zegarek": "watch",
    "wychwyt": "escapement",
    "składanie": "assembly",
    "film": "film",
    "montaż": "editing",
    "nagranie": "recording",
    "obiektyw": "lens",
    "mp4": "MP4",
    "napisy": "titles",
    "dialog": "dialogue",
    "odtwarzacz": "player",
    "usta": "mouth",
    "genetyka": "genetics",
    "dna": "DNA",
    "wzrost": "growth",
    "przycinanie": "pruning",
    "biologia": "biology",
    "wiki": "wiki",
    "blog": "blog",
    "dziennik": "journal",
    "wpisy": "posts",
    "współpraca": "collaboration",
    "technologie": "technologies",
    "spis": "index",
    "encyklopedia": "encyclopedia",
    "łuski": "scales",
    "pióra": "feathers",
    "sierść": "fur",
    "skóra": "skin",
    "atomy": "atoms",
    "pierwiastki": "elements",
    "tablica Mendelejewa": "periodic table",
    "izotopy": "isotopes",
    "akcelerator": "accelerator",
    "fizyka jądrowa": "nuclear physics",
    "opcje": "options",
    "optymalizacja": "optimisation",
    "cienie": "shadows",
    "rozdzielczość": "resolution",
    "2D": "2D",
    "wnętrza": "interiors",
    "pokój": "room",
    "kafelki": "tiles",
    "glazura": "glaze",
    "ciecze": "liquids",
    "bloki": "blocks",
    "skała": "rock",
    "drewno": "wood",
    "metal": "metal",
    "UI": "UI",
    "menu": "menu",
    "HUD": "HUD",
    "dialogi": "dialogues",
    "gra": "game",
    "drzewko": "tech tree",
    "przedmioty": "items",
    "śmieci": "junk",
    "złom": "scrap",
    "opony": "tyres",
    "deformacja": "deformation",
    "zniszczenie": "destruction",
    "mechanika": "mechanics",
    "maszyny": "machines",
    "zębatki": "gears",
    "napęd": "drive",
    "elektryka": "electrics",
    "ulice": "streets",
    "drogi": "roads",
    "skrzyżowania": "crossings",
    "wiadukty": "viaducts",
    "ulepszenia": "upgrades",
    "badania": "research",
    "sztuka": "art",
    "malarstwo": "painting",
    "znaczki": "stamps",
    "ekspertyza": "examination",
    "GIF": "GIF",
    "LOD": "LOD",
    "Orzeł": "Orzeł",
    "Unity": "Unity",
    "animacja": "animation",
    "baza": "base",
    "budowle": "structures",
    "ambient": "ambient",
    "postacie": "characters",
    "głos": "voice",
    "mowa": "speech",
    "ptaki": "birds",
    "otoczenie": "ambience",
    "efekty dźwiękowe": "sound effects",
    "paralaksa": "parallax",
    "fasady": "facades",
    "miasto": "city",
    "Warszawa": "Warsaw",
    "budynki": "buildings",
    "błędy": "errors",
    "chód": "gait",
    "czarne dziury": "black holes",
    "człowiek": "human",
    "dron": "drone",
    "drzewa": "trees",
    "dźwięk": "sound",
    "efekty": "effects",
    "erozja": "erosion",
    "fale": "waves",
    "filtry": "filters",
    "grafika": "graphics",
    "gwiazdy": "stars",
    "gąsienice": "tracks",
    "hitboxy": "hitboxes",
    "bryły zderzeń": "collision boxes",
    "interfejs": "interface",
    "kamera": "camera",
    "kilwater": "wake",
    "komety": "comets",
    "kosmos": "space",
    "koła": "wheels",
    "ląd": "land",
    "lądowanie": "landing",
    "modele": "models",
    "moduły": "modules",
    "morze": "sea",
    "muzyka": "music",
    "nabrzeże": "quay",
    "narzędzie": "tool",
    "niebo": "sky",
    "nogi": "legs",
    "obraz": "image",
    "okręt podwodny": "submarine",
    "okręty": "warships",
    "orbity": "orbits",
    "paleta": "palette",
    "piana": "foam",
    "pixel art": "pixel art",
    "planeta": "planet",
    "planety": "planets",
    "platforma": "platform",
    "pociąg": "train",
    "pod wodą": "underwater",
    "pogoda": "weather",
    "pojazdy": "vehicles",
    "scena": "scene",
    "edytor": "editor",
    "pora dnia": "time of day",
    "postać": "character",
    "proporcje": "proportions",
    "rośliny": "plants",
    "skala": "scale",
    "sprite": "sprite",
    "stacja": "station",
    "starzenie": "ageing",
    "statki": "ships",
    "stwory": "creatures",
    "słońca": "suns",
    "tekstura": "texture",
    "teren": "terrain",
    "testy": "tests",
    "tone mapping": "tone mapping",
    "tor": "track",
    "trawa": "grass",
    "twarz": "face",
    "układy": "systems",
    "wiatr": "wind",
    "woda": "water",
    "wybrzeże": "coast",
    "wydajność": "performance",
    "wygląd": "look",
    "wyspy": "islands",
    "zombie": "zombie",
    "shader": "shader",
    "SDF": "SDF",
    "zwierzęta": "animals",
    "sieć neuronowa": "neural network",
    "język": "language",
    "tekst": "text",
    "transformer": "transformer",
    "WebGPU": "WebGPU",
    "łaziki": "rovers",
    "światła": "lights",
    "życie": "life",
    "jaskinie": "caves",
    "skały": "rocks",
    "kamienie": "stones",
    "głazy": "boulders",
    "geologia": "geology",
    "minerały": "minerals",
    "agat": "agate",
    "geody": "geodes",
    "kryształy": "crystals",
    "materiały": "materials",
    "światło": "light",
    "latarka": "flashlight",
    "noktowizor": "night vision",
    "lornetka": "binoculars",
    "ekwipunek": "gear",
    "rysowanie": "drawing",
    "dyfuzja": "diffusion",
    "wybuchy": "explosions",
    "błyskawice": "lightning",
    "ogień": "fire",
    "pożar": "blaze",
    "dym": "smoke",
    "zniszczenia": "destruction",
    "pękanie": "fracture",
    "gruz": "rubble",
    "chodniki": "sidewalks",
    "zgniatanie": "crushing",
    "blacha": "sheet metal",
    "beczki": "drums",
    "przekładnie": "gearboxes",
    "łańcuch": "chain",
    "pas": "belt",
    "sprzęgła": "couplings",
    "cegły": "bricks",
    "zaprawa": "mortar",
    "tynk": "plaster",
    "malowanie": "painting",
    "posadzki": "floors",
    "chemia": "chemistry",
    "reakcje": "reactions",
    "zlewki": "beakers",
    "palnik": "burner",
    "osady": "precipitates",
    "silnik": "engine",
    "wulkan": "volcano",
    "krajobraz": "landscape",
    "góry": "mountains",
    "lodowiec": "glacier",
    "kanion": "canyon",
    "Ziemia": "Earth",
    "atmosfera": "atmosphere",
    "chmury": "clouds",
    "Księżyc": "Moon",
    "orbita": "orbit",
    "las": "forest",
    "spacer": "walk",
    "łąka": "meadow",
    "domek": "cabin",
    "pierwsza osoba": "first person",
    "bodycam": "bodycam",
    "dąb": "oak",
    "drzewo": "tree",
    "żołądź": "acorn",
    "pory roku": "seasons",
    "pszczoła": "bee",
    "owad": "insect",
    "lot": "flight",
    "pelikan": "pelican",
    "ptak": "bird",
    "gołąb": "pigeon",
    "szkielet": "skeleton",
    "ruch": "motion",
    "tkanina": "cloth",
    "mimika": "expressions",
    "oczy": "eyes",
    "komórki": "cells",
    "mikroskop": "microscope",
    "podział komórki": "cell division",
    "tkanki": "tissues",
    "matematyka": "mathematics",
    "wzory": "formulas",
    "jaszczurka": "lizard",
    "złoty kąt": "golden angle",
    "automat komórkowy": "cellular automaton",
    "kształt": "shape",
    "siły": "forces",
    "koralowiec": "coral",
    "zamek": "castle",
    "rysunek": "drawing",
    "zdjęcia": "photos",
    "piksele": "pixels",
    "bohater": "hero",
    "miecz": "sword",
    "arkusz": "sheet",
    "animacje": "animations",
    "linia": "line",
    "kreskówka": "cartoon",
    "krew": "blood",
    "SCP": "SCP",
    "lis": "fox",
    "śluz": "slime",
    "potwory": "monsters",
    "horror": "horror",
    "fobie": "phobias",
    "strach": "fear",
    "ciemność": "darkness",
    "osocze": "plasma",
    "białka": "proteins",
    "serce": "heart",
    "krwinki": "blood cells"
  }
}/*END*/;
