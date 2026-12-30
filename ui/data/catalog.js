/* =======================================================================
   GAMELABORATORY · CATALOG — every lab and tool, in one place
   =======================================================================
   A classic script, before ui/shell/menubar.js (and the start page). Read by the
   menu bar (lists, names, Help → this lab's notes, Options → reset saved
   settings), the start page and tools/sitemap.mjs (sitemap.xml). Every page loads this
   file, so it holds only what every page needs; descriptions, phrases and tile
   pictures are in ui/data/catalog-details.js (the start page, the wiki and the blog
   builder). A new lab: one entry here, one there and its version in
   ui/data/versions.js (then node tools/sitemap.mjs).
   Fields: file, name / namePl, doc, page (another page of a lab — the lab's
   file), kind ("lab" | "tool"), kit,
   blank (a separate project with its own look and no menu bar — opens in a new window),
   saved (localStorage key prefixes),
   group + tab / tabPl (labs that belong together — one background, one glow in the menu, a switch on the bar:
   "vehicles": space · water · land, "space": bodies · systems · scale, "terrain": land · caves · surface, "sound": music · effects · speech,
   "effects": space · land, "life": life · creature editor · human, "sdf": morgue · walkers · zombie generator,
   "geology": rocks · minerals, "chemistry": lab · play mode · models, "biology": biology · genetics,
   "film": camera · studio),
   cat (the category: a coloured dot in the menu and on the tile; "cats" — their names, in order; colours:
   ui/style/tokens.css --cat-<id>), also (further categories the filters find it in: "shows" — a separate project in a
   new window, "poligon" — came from the proving ground Tornado.io; a lab from there with our UI has "poligon" as its cat).
   The labs are listed in category order (the menu and the start page follow it).
   "scenes" — the scene editor's ready scenes (js/scene/ready/scenes.js, the same ids): the menu bar's SCENES and the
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
      "img": "assets/scenes/harbour.jpg"
    },
    {
      "id": "tornadoWarsaw",
      "name": "Tornado over Warsaw",
      "namePl": "Tornado nad Warszawą",
      "img": "assets/scenes/tornado-warsaw.jpg"
    },
    {
      "id": "engine",
      "name": "Engine layout",
      "namePl": "Układ silnika",
      "img": "assets/scenes/engine.jpg"
    },
    {
      "id": "workshop",
      "name": "Workshop",
      "namePl": "Warsztat",
      "img": "assets/scenes/workshop.jpg"
    },
    {
      "id": "strandbeest",
      "name": "Strandbeest",
      "namePl": "Strandbeest",
      "img": "assets/scenes/strandbeest.jpg"
    },
    {
      "id": "pascaline",
      "name": "Pascaline",
      "namePl": "Pascaline",
      "img": "assets/scenes/pascaline.jpg"
    },
    {
      "id": "stoneCut",
      "name": "Stone cutting",
      "namePl": "Cięcie kamienia",
      "img": "assets/scenes/stone-cut.jpg"
    },
    {
      "id": "genetics",
      "name": "Genetics",
      "namePl": "Genetyka",
      "img": "assets/scenes/genetics.jpg"
    },
    {
      "id": "tiledRoom",
      "name": "Tiled room with water",
      "namePl": "Pokój z kafelkami i wodą",
      "img": "assets/scenes/tiled-room.jpg"
    },
    {
      "id": "accelerator",
      "name": "Accelerator laboratory",
      "namePl": "Laboratorium akceleratora",
      "img": "assets/scenes/accelerator.jpg"
    },
    {
      "id": "junkyard",
      "name": "Junkyard",
      "namePl": "Złomowisko",
      "img": "assets/scenes/junkyard.jpg"
    },
    {
      "id": "tippingSite",
      "name": "Tipping site on a bank",
      "namePl": "Wysypisko na skarpie",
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
      "kind": "game",
      "kit": "ShipKit",
      "saved": ["shipLab."]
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
      "kind": "game",
      "kit": "ShipKit (sea) · MarineKit"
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
      "kind": "game",
      "kit": "VehicleKit · TrainKit"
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
      "kind": "game",
      "kit": "BodyKit"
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
      "kind": "lab",
      "kit": "SystemKit"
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
      "kind": "lab",
      "kit": "scale"
    },
    {
      "file": "labs/buildings.html",
      "cat": "space",
      "name": "Building lab",
      "namePl": "Laboratorium budynków",
      "doc": "docs/labs/buildings.md",
      "kind": "game",
      "kit": "BaseKit"
    },
    {
      "file": "labs/water.html",
      "cat": "world",
      "name": "Water lab",
      "namePl": "Laboratorium wody",
      "doc": "docs/labs/water.md",
      "kind": "game",
      "kit": "WaterKit",
      "saved": ["gameLab.water."]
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
      "kind": "game",
      "kit": "LandKit",
      "saved": ["gameLab.land."]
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
      "kind": "lab",
      "kit": "CaveKit",
      "saved": ["gameLab.caves."]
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
      "kind": "game",
      "kit": "SurfaceKit",
      "saved": ["gameLab.bases"]
    },
    {
      "file": "labs/look.html",
      "cat": "world",
      "name": "Look lab",
      "namePl": "Laboratorium wyglądu",
      "doc": "docs/labs/look.md",
      "kind": "game",
      "kit": "SkyKit",
      "saved": ["gameLab.look."]
    },
    {
      "file": "labs/filters.html",
      "cat": "world",
      "name": "Filters lab",
      "namePl": "Laboratorium filtrów",
      "doc": "docs/labs/filters.md",
      "kind": "lab",
      "kit": "LookPipeline",
      "saved": ["gameLab.filters."]
    },
    {
      "file": "labs/structures.html",
      "cat": "world",
      "name": "Structures lab",
      "namePl": "Laboratorium budowli",
      "doc": "docs/labs/structures.md",
      "kind": "lab",
      "kit": "StructKit",
      "saved": ["gameLab.structures."]
    },
    {
      "file": "labs/city.html",
      "cat": "world",
      "name": "City lab",
      "namePl": "Laboratorium miasta",
      "doc": "docs/labs/city.md",
      "kind": "lab",
      "kit": "CityKit",
      "saved": ["gameLab.city."]
    },
    {
      "file": "labs/streets.html",
      "cat": "world",
      "name": "Streets lab",
      "namePl": "Laboratorium ulic",
      "doc": "docs/labs/streets.md",
      "kind": "lab",
      "kit": "StreetKit",
      "saved": ["gameLab.streets."]
    },
    {
      "file": "labs/interiors.html",
      "cat": "world",
      "name": "Interiors Lab",
      "namePl": "Laboratorium wnętrz",
      "doc": "docs/labs/interiors.md",
      "kind": "lab",
      "kit": "tiled-room",
      "saved": ["gameLab.interiors."]
    },
    {
      "file": "labs/plants.html",
      "cat": "world",
      "name": "Plants lab",
      "namePl": "Laboratorium roślin",
      "doc": "docs/labs/plants.md",
      "kind": "lab",
      "kit": "PlantKit",
      "saved": ["gameLab.plants."]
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
      "kind": "lab",
      "kit": "GrowKit",
      "saved": ["gameLab.biology."]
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
      "kind": "lab",
      "kit": "GrowKit",
      "saved": ["gameLab.genetics."]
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
      "kind": "lab",
      "kit": "RockKit",
      "saved": ["gameLab.rocks."]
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
      "kind": "lab",
      "kit": "AgateKit",
      "saved": ["gameLab.minerals."]
    },
    {
      "file": "labs/items.html",
      "cat": "world",
      "name": "Items lab",
      "namePl": "Laboratorium przedmiotów",
      "doc": "docs/labs/items.md",
      "kind": "lab",
      "kit": "JunkKit",
      "saved": ["gameLab.items."]
    },
    {
      "file": "labs/mechanics.html",
      "cat": "machines",
      "name": "Mechanics lab",
      "namePl": "Laboratorium mechaniki",
      "doc": "docs/labs/mechanics.md",
      "kind": "lab",
      "kit": "MechKit",
      "saved": ["gameLab.mechanics."]
    },
    {
      "file": "labs/watchmaker.html",
      "cat": "machines",
      "name": "Watchmaker lab",
      "namePl": "Laboratorium zegarmistrza",
      "doc": "docs/labs/watchmaker.md",
      "kind": "lab",
      "kit": "WatchKit, ClockKit",
      "saved": ["gameLab.watchmaker."]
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
      "kind": "lab",
      "kit": "LifeKit"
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
      "kind": "lab",
      "kit": "LifeKit",
      "saved": ["creatorLab."]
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
      "kind": "lab",
      "kit": "LifeKit · human"
    },
    {
      "file": "labs/gear.html",
      "cat": "life",
      "name": "Hero's gear lab",
      "namePl": "Laboratorium przedmiotów bohatera",
      "doc": "docs/labs/gear.md",
      "kind": "lab",
      "kit": "GearKit",
      "saved": ["gameLab.gear."]
    },
    {
      "file": "labs/skin.html",
      "cat": "life",
      "name": "Body Surface Lab",
      "namePl": "Laboratorium powierzchni ciała",
      "doc": "docs/labs/skin.md",
      "kind": "lab",
      "kit": "SkinKit",
      "saved": ["gameLab.skin."]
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
      "kind": "lab",
      "kit": "SDF head"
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
      "kind": "lab",
      "kit": "SDF Walkers",
      "saved": ["sdf-walkers-hud"]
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
      "kind": "lab",
      "kit": "Pixel Studio",
      "saved": ["gameLab.zombies."]
    },
    {
      "file": "labs/materials.html",
      "cat": "matter",
      "name": "Materials Lab",
      "namePl": "Laboratorium materiałów",
      "doc": "docs/labs/materials.md",
      "kind": "lab",
      "kit": "MatKit",
      "saved": ["gameLab.materials."]
    },
    {
      "file": "labs/material-stack.html",
      "cat": "matter",
      "name": "Material from Blocks (test)",
      "namePl": "Materiał z klocków (test)",
      "doc": "docs/labs/material-stack.md",
      "kind": "lab",
      "kit": "StackKit",
      "saved": ["gameLab.materialStack."]
    },
    {
      "file": "labs/atoms.html",
      "cat": "matter",
      "name": "Atom Lab",
      "namePl": "Laboratorium atomowe",
      "doc": "docs/labs/atoms.md",
      "kind": "lab",
      "kit": "AtomKit",
      "saved": ["gameLab.atoms."]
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
      "kind": "lab",
      "kit": "ChemKit",
      "saved": ["gameLab.chemistry."]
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
      "kind": "lab",
      "kit": "ChemKit",
      "saved": ["gameLab.chemistry.play."]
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
      "kind": "lab",
      "kit": "ChemKit",
      "saved": ["gameLab.chemmodels."]
    },
    {
      "file": "labs/building-materials.html",
      "cat": "matter",
      "name": "Building materials lab",
      "namePl": "Laboratorium materiałów budowlanych",
      "doc": "docs/labs/building-materials.md",
      "kind": "lab",
      "kit": "BuildKit",
      "saved": ["gameLab.building."]
    },
    {
      "file": "labs/art.html",
      "cat": "matter",
      "name": "Art Lab",
      "namePl": "Laboratorium sztuki",
      "doc": "docs/labs/art.md",
      "kind": "lab",
      "kit": "ArtKit",
      "saved": ["gameLab.art."]
    },
    {
      "file": "labs/pixel.html",
      "cat": "matter",
      "name": "Pixel Studio",
      "namePl": "Pixel Studio",
      "doc": "docs/labs/pixel/README.md",
      "kind": "lab",
      "kit": "Pixel Studio",
      "saved": ["gameLab.pixel."]
    },
    {
      "file": "labs/blocks.html",
      "cat": "voxels",
      "name": "Blocks Lab",
      "namePl": "Laboratorium bloków",
      "doc": "docs/labs/blocks.md",
      "kind": "lab",
      "kit": "BlockKit",
      "saved": ["gameLab.blocks."]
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
      "kind": "lab",
      "kit": "EffectKit",
      "saved": ["gameLab.effects."]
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
      "kind": "lab",
      "kit": "FireKit",
      "saved": ["gameLab.effectsLand."]
    },
    {
      "file": "labs/gameui.html",
      "cat": "ui",
      "name": "Game UI Lab",
      "namePl": "Laboratorium UI gry",
      "doc": "docs/labs/gameui.md",
      "kind": "lab",
      "kit": "GameUI",
      "saved": ["gameLab.gameui."]
    },
    {
      "file": "labs/graphics.html",
      "cat": "ui",
      "name": "Graphics Options Lab",
      "namePl": "Laboratorium opcji grafiki",
      "doc": "docs/labs/graphics.md",
      "kind": "lab",
      "kit": "GraphicsOptions",
      "saved": ["gameLab.graphics."]
    },
    {
      "file": "labs/trees.html",
      "cat": "ui",
      "name": "Tech Tree Lab",
      "namePl": "Laboratorium drzewek",
      "doc": "docs/labs/trees.md",
      "kind": "lab",
      "kit": "TreeKit",
      "saved": ["gamelab.trees"]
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
      "kind": "lab",
      "kit": "MusicKit",
      "saved": ["soundLab."]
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
      "kind": "lab",
      "kit": "SfxKit",
      "saved": ["gameLab.soundFx."]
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
      "kind": "lab",
      "kit": "SpeechKit, VoiceKit",
      "saved": ["gameLab.speech."]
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
      "kind": "lab",
      "kit": "LensKit, ShootKit, RigKit",
      "saved": ["gameLab.filmCamera."]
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
      "kind": "lab",
      "kit": "EditKit, CompositeKit, ScriptKit",
      "saved": ["gameLab.filmStudio."]
    },
    {
      "file": "labs/lang.html",
      "cat": "ai",
      "name": "Language lab",
      "namePl": "Laboratorium języka",
      "doc": "docs/labs/walkers/README.md",
      "kind": "lab",
      "kit": "own JS engine"
    },
    {
      "file": "labs/img.html",
      "cat": "ai",
      "name": "Image lab",
      "namePl": "Laboratorium obrazów",
      "doc": "docs/labs/walkers/README.md",
      "kind": "lab",
      "kit": "own JS engine"
    },
    {
      "file": "labs/birds.html",
      "cat": "poligon",
      "name": "Birds lab",
      "namePl": "Laboratorium ptaków",
      "doc": "docs/labs/birds.md",
      "kind": "lab",
      "kit": "BirdKit",
      "saved": ["gameLab.birds."]
    },
    {
      "file": "labs/rodents.html",
      "cat": "poligon",
      "name": "Rodents lab",
      "namePl": "Laboratorium gryzoni",
      "doc": "docs/labs/rodents.md",
      "kind": "lab",
      "kit": "MammalKit",
      "saved": ["gameLab.rodents."]
    },
    {
      "file": "labs/reptiles.html",
      "cat": "poligon",
      "name": "Reptiles lab",
      "namePl": "Laboratorium gadów",
      "doc": "docs/labs/reptiles.md",
      "kind": "lab",
      "kit": "HerpKit",
      "saved": ["gameLab.reptiles."]
    },
    {
      "file": "labs/frogs.html",
      "cat": "poligon",
      "name": "Frogs lab",
      "namePl": "Laboratorium żab",
      "doc": "docs/labs/frogs.md",
      "kind": "lab",
      "kit": "HerpKit",
      "saved": ["gameLab.frogs."]
    },
    {
      "file": "labs/animal-genetics.html",
      "cat": "poligon",
      "name": "Animal genetics",
      "namePl": "Genetyka zwierząt",
      "doc": "docs/labs/animal-genetics.md",
      "kind": "lab",
      "kit": "GeneKit",
      "saved": ["gameLab.animal-genetics."]
    },
    {
      "file": "labs/oak.html",
      "cat": "poligon",
      "name": "Oak from the simulation",
      "namePl": "Dąb z symulacji",
      "doc": "docs/labs/oak.md",
      "kind": "lab",
      "kit": "GrowKit",
      "saved": ["gameLab.oak."]
    },
    {
      "file": "labs/oak-beauty.html",
      "cat": "poligon",
      "name": "Our oak, beautified",
      "namePl": "Nasz dąb z upiększeniami",
      "doc": "docs/labs/oak-beauty.md",
      "kind": "lab",
      "kit": "GrowKit",
      "saved": ["gameLab.oak-beauty."]
    },
    {
      "file": "labs/city-pigeon.html",
      "cat": "poligon",
      "name": "City pigeon from data",
      "namePl": "Gołąb miejski z danych",
      "doc": "docs/labs/city-pigeon.md",
      "kind": "lab",
      "kit": "BirdKit",
      "saved": ["gameLab.city-pigeon."]
    },
    {
      "file": "labs/pigeon-beauty.html",
      "cat": "poligon",
      "name": "Our pigeon, beautified",
      "namePl": "Nasz gołąb z upiększeniami",
      "doc": "docs/labs/pigeon-beauty.md",
      "kind": "lab",
      "kit": "BirdKit",
      "saved": ["gameLab.pigeon-beauty."]
    },
    {
      "file": "labs/rocket.html",
      "cat": "poligon",
      "name": "Model rocket",
      "namePl": "Rakieta modelarska",
      "doc": "docs/labs/rocket.md",
      "kind": "lab",
      "kit": "RocketKit",
      "saved": ["gameLab.rocket."]
    },
    {
      "file": "labs/sounding-rocket.html",
      "cat": "poligon",
      "name": "Sounding rocket",
      "namePl": "Rakieta sondażowa",
      "doc": "docs/labs/launch.md",
      "kind": "lab",
      "kit": "LaunchKit",
      "saved": ["gameLab.launch.sounding."]
    },
    {
      "file": "labs/orbital-rocket.html",
      "cat": "poligon",
      "name": "Orbital rocket",
      "namePl": "Rakieta orbitalna",
      "doc": "docs/labs/launch.md",
      "kind": "lab",
      "kit": "LaunchKit",
      "saved": ["gameLab.launch.orbital."]
    },
    {
      "file": "labs/fireworks.html",
      "cat": "poligon",
      "name": "Fireworks",
      "namePl": "Fajerwerki",
      "doc": "docs/labs/fireworks.md",
      "kind": "lab",
      "kit": "FireworksKit",
      "saved": ["gameLab.fireworks."]
    },
    {
      "file": "labs/forge.html",
      "cat": "poligon",
      "name": "Forge",
      "namePl": "Kuźnia",
      "doc": "docs/labs/forge.md",
      "kind": "lab",
      "kit": "ForgeKit, HandKit",
      "saved": ["gameLab.forge."]
    },
    {
      "file": "labs/terrarium.html",
      "cat": "poligon",
      "name": "Closed jar terrarium",
      "namePl": "Terrarium w słoiku",
      "doc": "docs/labs/terrarium.md",
      "kind": "lab",
      "kit": "TerrariumKit",
      "saved": ["gameLab.terrarium."]
    },
    {
      "file": "labs/engine.html",
      "cat": "poligon",
      "name": "Combustion engine",
      "namePl": "Silnik spalinowy",
      "doc": "docs/labs/engine.md",
      "kind": "lab",
      "kit": "EngineKit",
      "saved": ["gameLab.engine."]
    },
    {
      "file": "labs/randomness.html",
      "cat": "poligon",
      "name": "Randomness",
      "namePl": "Laboratorium losowości",
      "doc": "docs/labs/randomness.md",
      "kind": "lab",
      "kit": "RandomKit",
      "saved": ["gameLab.randomness."]
    },
    {
      "file": "labs/blackjack.html",
      "cat": "poligon",
      "name": "Blackjack: learn to count cards",
      "namePl": "Blackjack: nauka liczenia kart",
      "doc": "docs/labs/blackjack.md",
      "kind": "lab",
      "kit": "CardKit",
      "saved": ["gameLab.blackjack."]
    },
    {
      "file": "labs/war.html",
      "cat": "poligon",
      "name": "Strategy game",
      "namePl": "Gra strategiczna",
      "doc": "docs/labs/war.md",
      "kind": "lab",
      "kit": "WarKit",
      "saved": ["gameLab.war."]
    },
    {
      "file": "kraina-wulkanu/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Volcano land",
      "namePl": "Kraina wulkanu",
      "doc": "kraina-wulkanu/README.md",
      "kind": "lab",
      "kit": "WebGPU",
      "saved": ["gameLab.kraina."]
    },
    {
      "file": "pokazy/ziemia/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Earth",
      "namePl": "Ziemia",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "WebGL 2",
      "saved": ["gameLab.pokazy.ziemia."]
    },
    {
      "file": "pokazy/skraj-lasu/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Edge of the forest",
      "namePl": "Skraj lasu",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "WebGPU",
      "saved": ["gameLab.pokazy.skraj-lasu."]
    },
    {
      "file": "pokazy/dab/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Oak",
      "namePl": "Dąb",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "three.js",
      "saved": ["gameLab.pokazy.dab."]
    },
    {
      "file": "pokazy/pszczola/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Flight of a bee",
      "namePl": "Lot pszczoły",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "three.js",
      "saved": ["gameLab.pokazy.pszczola."]
    },
    {
      "file": "pokazy/pelikan/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Great white pelican",
      "namePl": "Pelikan różowy",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "three.js",
      "saved": ["gameLab.pokazy.pelikan."]
    },
    {
      "file": "pokazy/golab/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "City pigeon",
      "namePl": "Gołąb miejski",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "three.js",
      "saved": ["gameLab.pokazy.golab."]
    },
    {
      "file": "pokazy/czlowiek/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Human",
      "namePl": "Człowiek",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "three.js",
      "saved": ["gameLab.pokazy.czlowiek."]
    },
    {
      "file": "pokazy/twarz/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Face",
      "namePl": "Twarz",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "three.js",
      "saved": ["gameLab.pokazy.twarz."]
    },
    {
      "file": "pokazy/mikroskop/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Under the microscope",
      "namePl": "Pod mikroskopem",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "WebGL 2",
      "saved": ["gameLab.pokazy.mikroskop."]
    },
    {
      "file": "pokazy/krew/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Blood, magnified",
      "namePl": "Krew w powiększeniu",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "WebGL 2",
      "saved": ["gameLab.pokazy.krew."]
    },
    {
      "file": "pokazy/scp/index.html",
      "blank": true,
      "cat": "shows",
      "name": "SCP in containment",
      "namePl": "SCP w celi",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "WebGL 2",
      "saved": ["gameLab.pokazy.scp."]
    },
    {
      "file": "pokazy/fobie/index.html",
      "blank": true,
      "cat": "shows",
      "name": "Phobias",
      "namePl": "Fobie",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "WebGL 2",
      "saved": ["gameLab.pokazy.fobie."]
    },
    {
      "file": "pokazy/szkola/index.html",
      "blank": true,
      "cat": "shows",
      "name": "School: one day",
      "namePl": "Szkoła: jeden dzień",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "three.js",
      "saved": ["gameLab.pokazy.szkola."]
    },
    {
      "file": "pokazy/studia/index.html",
      "blank": true,
      "cat": "shows",
      "name": "Final deadline (18+)",
      "namePl": "Ostatni termin (18+)",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "three.js",
      "saved": ["gameLab.pokazy.studia."]
    },
    {
      "file": "pokazy/billboard/index.html",
      "blank": true,
      "cat": "shows",
      "name": "Billboard: 365 days of winter",
      "namePl": "Billboard: 365 dni zimy",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "WebGL 2",
      "saved": ["gameLab.pokazy.billboard."]
    },
    {
      "file": "pokazy/swiat-z-funkcji/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "A World of Functions, Angles and Surfaces",
      "namePl": "Świat z funkcji, kątów i powierzchni",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "WebGL 2",
      "saved": ["gameLab.pokazy.swiat-z-funkcji."]
    },
    {
      "file": "pokazy/siedem-sposobow/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Seven Ways to a Shape",
      "namePl": "Siedem sposobów na kształt",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "WebGL 2",
      "saved": ["gameLab.pokazy.siedem-sposobow."]
    },
    {
      "file": "pokazy/pikselowy-spacer/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Pixel walk",
      "namePl": "Pikselowy spacer",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "WebGL 2",
      "saved": ["gameLab.pokazy.pikselowy-spacer."]
    },
    {
      "file": "pokazy/kreska/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Kreska: A One-Line Character",
      "namePl": "Kreska: ludzik z jednej linii",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "Canvas 2D",
      "saved": ["gameLab.pokazy.kreska."]
    },
    {
      "file": "pokazy/miod-i-sruby/index.html",
      "blank": true,
      "cat": "shows",
      "also": ["poligon"],
      "name": "Honey and Screws",
      "namePl": "Miód i Śruby",
      "doc": "pokazy/README.md",
      "kind": "lab",
      "kit": "three.js",
      "saved": ["gameLab.pokazy.miod."]
    }
  ],
  "tools": [
    {
      "file": "editor/index.html",
      "cat": "tools",
      "name": "Scene editor",
      "namePl": "Edytor sceny",
      "doc": "editor/README.md",
      "kind": "tool",
      "kit": "Scene · prefabs · StageKit",
      "saved": ["gameLab.scene."]
    },
    {
      "file": "play.html",
      "cat": "tools",
      "name": "Game",
      "namePl": "Gra",
      "doc": "docs/guides/engine-api.md",
      "kind": "tool",
      "kit": "Engine · game",
      "saved": []
    },
    {
      "file": "editor/index.html?doctor",
      "cat": "tools",
      "name": "Scene doctor",
      "namePl": "Lekarz sceny",
      "doc": "docs/scene/doctor.md",
      "kind": "tool",
      "kit": "SceneDoctor"
    },
    {
      "file": "tools/doctor.html",
      "cat": "tools",
      "name": "Model doctor",
      "namePl": "Doktor modeli",
      "doc": "docs/tools/doctor.md",
      "kind": "tool",
      "kit": "ModelDoctor"
    },
    {
      "file": "tools/graphics-options.html",
      "cat": "tools",
      "name": "Graphics options table",
      "namePl": "Tabela opcji grafiki",
      "doc": "docs/tools/graphics-options.md",
      "kind": "tool",
      "kit": "GraphicsOptions"
    },
    {
      "file": "tools/kitcheck.html",
      "cat": "tools",
      "name": "Kit check",
      "namePl": "Kontrola kitów",
      "doc": "CLAUDE.md",
      "kind": "tool",
      "kit": "kitcheck"
    },
    {
      "file": "tools/player.html",
      "cat": "tools",
      "name": "Film player",
      "namePl": "Player filmów",
      "doc": "docs/tools/player.md",
      "kind": "tool",
      "kit": "FilmLibrary",
      "saved": ["gameLab.player."]
    },
    {
      "file": "labs/transform.html",
      "cat": "tools",
      "name": "Transformer",
      "namePl": "Transformator",
      "doc": "docs/labs/transform.md",
      "kind": "tool",
      "kit": "transform"
    },
    {
      "file": "wiki/index.html",
      "cat": "wiki",
      "name": "Wiki",
      "namePl": "Wiki",
      "doc": "docs/tools/wiki.md",
      "kind": "wiki",
      "kit": "Wiki"
    },
    {
      "file": "blog/index.html",
      "cat": "wiki",
      "name": "Blog",
      "namePl": "Blog",
      "doc": "docs/tools/blog.md",
      "kind": "blog",
      "kit": "Blog"
    }
  ]
}/*END*/;
