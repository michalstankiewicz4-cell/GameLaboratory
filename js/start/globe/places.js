// Glob — miejsca (js/start/globe/places.js): każde laboratorium i każda gotowa scena z katalogu ma jedno miejsce na
// prawdziwej Ziemi. Nowe miejsce = wpis w PLACES pod plikiem z katalogu:
//   'labs/<nazwa>.html': [szerokość, długość, miejsce EN, miejsce PL, dlaczego tu EN, dlaczego tu PL, widok]
// Widok — co tam stoi (js/start/globe/sight.js): modele silnika jako dane.
//   d — odległość kamery (m), up — wysokość celu (m), soil — grunt: grass | sand | stone | asphalt | water | snow
//   items — [prefabrykat (js/scene/prefabs.js), x, z, obrót w stopniach, skala, wysokość]; x — wschód, z — południe (m);
//     skala: liczba albo { fit: największy wymiar w metrach }
//   fire — [x, z, szerokość, wysokość płomienia] — ogień (FireKit)
//   scatter — [[prefabrykaty], ile, od, do] — rośliny albo skały wokół, w pierścieniu od…do metrów
// Laboratorium albo scena bez wpisu nie ginie: trafia na kosmodrom w Rosji — tam trzymamy rzeczy do decyzji (właściciel,
// 2026-12-23: „będzie nasze miejsce, w którym będziemy trzymać rzeczy do decyzji”), razem ze sceną kosmosu.

// powtarzalne widoki
const WOOD = ['plants/oak', 'plants/birch'], CONIFER = ['plants/spruce', 'plants/pine'];
const house = (id = 'city/tenement', trees = WOOD, soil = 'grass') => ({ d: id === 'city/office' ? 105 : id === 'city/house' ? 34 : 66, up: id === 'city/house' ? 4 : 8, soil, items: [[id, 0, 0, 200]], scatter: trees.length ? [[trees, 22, id === 'city/house' ? 15 : 28, 90]] : [] });
const works = (soil = 'asphalt', trees = WOOD) => ({ d: 112, up: 5, soil, items: [['city/market', 0, 0, 198], ['road/garbage', 6, 34, 70]], scatter: [[trees, 20, 58, 130]] });
const downtown = (ids) => ({ d: 330, up: 34, soil: 'asphalt', items: ids.map((id, i) => [id, (i % 3 - 1) * 58, (Math.floor(i / 3) - 0.5) * 62, (i % 2) * 90]) });
const thing = (id, d, up, soil = 'grass', o = {}) => ({ d, up, soil, items: [[id, 0, 0, o.turn ?? 35, o.scale ?? 1, o.y ?? 0], ...(o.more || [])], scatter: o.scatter || [] });

export const PLACES = {
  // pojazdy
  'labs/vehicles-water.html': [54.52, 18.55, 'Gdynia, Poland', 'Gdynia', 'home of ORP Błyskawica', 'tu cumuje ORP Błyskawica', thing('sea/blyskawica', 130, 9, 'water', { turn: 105 })],
  'labs/vehicles-land.html': [52.30, 20.99, 'Żerań, Warsaw, Poland', 'Warszawa, Żerań', 'the Polonez was built here', 'tu powstawał Polonez', thing('road/polonez', 8.5, 0.7, 'asphalt', { turn: 40 })],
  // świat
  'labs/water.html': [39.60, -9.07, 'Nazaré, Portugal', 'Nazaré, Portugalia', 'some of the tallest waves on Earth', 'jedne z najwyższych fal na świecie', thing('marine/skimmer', 13, 1.2, 'water')],
  'labs/land.html': [62.10, 7.20, 'Geiranger, Norway', 'Geiranger, Norwegia', 'fjords cut by ice', 'fiordy wyżłobione przez lód', { d: 46, up: 5, soil: 'grass', items: [], scatter: [[CONIFER, 40, 8, 80], [['rocks/granite'], 12, 5, 40]] }],
  'labs/caves.html': [50.83, 20.50, 'Raj Cave, Poland', 'Jaskinia Raj', 'known for its dripstones', 'słynie z nacieków', { d: 26, up: 2.5, soil: 'stone', items: [], scatter: [[['rocks/limestone'], 22, 2, 16], [WOOD, 20, 20, 60]] }],
  'labs/surface.html': [-24.50, -69.25, 'Atacama Desert, Chile', 'Pustynia Atakama, Chile', 'rovers bound for Mars are tested here', 'tu ćwiczą łaziki przed lotem na Marsa', thing('rovers/scout', 11, 1.4, 'sand', { scatter: [[['rocks/basalt'], 14, 6, 40]] })],
  'labs/look.html': [57.30, -6.20, 'Isle of Skye, Scotland', 'Wyspa Skye, Szkocja', 'four seasons in one day', 'cztery pory roku jednego dnia', { d: 30, up: 3, soil: 'grass', items: [['houses/cottage', 0, 0, 30]], scatter: [[['rocks/basalt'], 14, 12, 45]] }],
  'labs/filters.html': [34.10, -118.33, 'Hollywood, USA', 'Hollywood, USA', 'the look of film', 'stąd pochodzi wygląd filmu', { d: 105, up: 9, soil: 'grass', items: [['city/office', 0, 0, 200]], scatter: [[['plants/palm'], 22, 34, 80]] }],
  'labs/structures.html': [56.55, 3.21, 'Ekofisk, North Sea', 'Ekofisk, Morze Północne', 'an oil field at sea', 'pole naftowe na morzu', thing('structures/super300', 260, 45, 'water')],
  'labs/city.html': [41.88, -87.63, 'Chicago, USA', 'Chicago, USA', 'where the first skyscrapers rose', 'tu wyrosły pierwsze wieżowce', downtown(['city/tower', 'city/office', 'city/tower', 'city/office', 'city/tower', 'city/office'])],
  'labs/streets.html': [50.06, 19.94, 'Kraków, Poland', 'Kraków', 'a 13th-century street grid', 'siatka ulic z XIII wieku', downtown(['city/tenement', 'city/tenement', 'city/tenement', 'city/tenement', 'city/house', 'city/tenement'])],
  'labs/interiors.html': [38.72, -9.14, 'Lisbon, Portugal', 'Lizbona, Portugalia', 'the city of tiles', 'miasto glazury', house()],
  'labs/plants.html': [51.479, -0.295, 'Kew Gardens, London', 'Ogrody Kew, Londyn', 'plants from the whole world', 'rośliny z całego świata', { d: 40, up: 5, soil: 'grass', items: [['plants/palm', 0, 0], ['plants/banana', 5, 4], ['plants/treefern', -6, 5]], scatter: [[['plants/oak', 'plants/larch', 'plants/hazel'], 26, 14, 70]] }],
  'labs/biology.html': [52.70, 23.87, 'Białowieża, Poland', 'Białowieża', 'a forest of old oaks', 'puszcza starych dębów', { d: 52, up: 8, soil: 'grass', items: [], scatter: [[['plants/oak', 'plants/spruce'], 60, 4, 90]] }],
  'labs/genetics.html': [49.19, 16.59, 'Brno, Czechia', 'Brno, Czechy', 'Mendel’s garden', 'ogród Mendla', house('city/house')],
  'labs/items.html': [41.08, -81.52, 'Akron, USA', 'Akron, USA', 'the world capital of tyres', 'światowa stolica opon', thing('junkyard/tire-car', 3.4, 0.25, 'asphalt', { more: [['junkyard/barrel', 0.9, -0.5], ['junkyard/tire-tractor', -1.3, -1.1], ['junkyard/box', 0.5, 0.7, 20]] })],
  // geologia
  'labs/rocks.html': [55.24, -6.51, 'Giant’s Causeway, N. Ireland', 'Grobla Olbrzyma, Irlandia Płn.', 'forty thousand basalt columns', 'czterdzieści tysięcy bazaltowych słupów', { d: 15, up: 1, soil: 'stone', items: [], scatter: [[['rocks/basalt'], 40, 0.5, 18]] }],
  'labs/minerals.html': [49.71, 7.31, 'Idar-Oberstein, Germany', 'Idar-Oberstein, Niemcy', 'the capital of agates', 'stolica agatów', house('city/house', CONIFER)],
  // maszyny
  'labs/mechanics.html': [37.07, 15.28, 'Syracuse, Italy', 'Syrakuzy, Włochy', 'the city of Archimedes', 'miasto Archimedesa', house('city/house', ['plants/juniper'], 'stone')],
  'labs/watchmaker.html': [47.19, 7.40, 'Grenchen, Switzerland', 'Grenchen, Szwajcaria', 'home of ETA, the movement maker', 'siedziba firmy ETA, która robi mechanizmy zegarków', works('grass', CONIFER)],
  // życie
  'labs/life.html': [-0.74, -90.31, 'Galápagos, Ecuador', 'Galapagos, Ekwador', 'Darwin’s islands', 'wyspy Darwina', thing('creatures/strider', 9, 1.2, 'stone', { scatter: [[['plants/opuntia'], 14, 6, 30], [['rocks/basalt'], 12, 5, 30]] })],
  'labs/creator.html': [57.32, -4.42, 'Loch Ness, Scotland', 'Loch Ness, Szkocja', 'the best-known made-up creature', 'najsłynniejszy wymyślony stwór', { d: 30, up: 3, soil: 'grass', items: [['houses/cottage', 0, 0, 200]], scatter: [[CONIFER, 26, 14, 60]] }],
  'labs/human.html': [-2.99, 35.35, 'Olduvai Gorge, Tanzania', 'Wąwóz Olduvai, Tanzania', 'the cradle of humankind', 'kolebka człowieka', { d: 34, up: 4, soil: 'sand', items: [['plants/acacia', 0, 0]], scatter: [[['plants/acacia'], 12, 14, 70], [['rocks/basalt'], 10, 5, 40]] }],
  'labs/gear.html': [49.62, 21.71, 'Bóbrka, Poland', 'Bóbrka', 'the oil field of Łukasiewicz, who gave us the kerosene lamp', 'kopalnia Łukasiewicza, twórcy lampy naftowej', thing('gear/lantern', 0.95, 0.17, 'grass')],
  'labs/skin.html': [-24.00, 31.50, 'Kruger Park, South Africa', 'Park Krugera, RPA', 'fur, scales and feathers in one place', 'sierść, łuski i pióra w jednym miejscu', { d: 34, up: 4, soil: 'sand', items: [['plants/baobab', 0, 0]], scatter: [[['plants/acacia', 'plants/thornbush'], 18, 14, 70]] }],
  'labs/morgue.html': [49.962, 15.288, 'Sedlec, Czechia', 'Sedlec, Czechy', 'an ossuary decorated with bones', 'kostnica ozdobiona kośćmi', house('city/house')],
  'labs/walkers.html': [40.43, -79.79, 'Monroeville, USA', 'Monroeville, USA', 'the shopping mall from “Dawn of the Dead”', 'centrum handlowe z filmu „Świt żywych trupów”', works()],
  'labs/zombies.html': [40.77, -80.06, 'Evans City, USA', 'Evans City, USA', 'the cemetery from “Night of the Living Dead”', 'cmentarz z filmu „Noc żywych trupów”', { d: 34, up: 4, soil: 'grass', items: [['houses/cottage', 0, 0, 20]], scatter: [[WOOD, 16, 16, 60]] }],
  // materiały i grafika
  'labs/materials.html': [45.458, 12.353, 'Murano, Venice', 'Murano, Wenecja', 'glass made here since the 13th century', 'szkło powstaje tu od XIII wieku', house('city/tenement', [], 'stone')],
  'labs/atoms.html': [53.47, -2.23, 'Manchester, England', 'Manchester, Anglia', 'where Rutherford found the nucleus', 'tu Rutherford odkrył jądro atomu', house()],
  'labs/chemistry.html': [59.94, 30.30, 'Saint Petersburg, Russia', 'Petersburg, Rosja', 'where Mendeleev drew up the periodic table', 'tu Mendelejew ułożył tablicę pierwiastków', house('city/tenement', WOOD, 'stone')],
  'labs/chem-play.html': [48.85, 2.35, 'Paris, France', 'Paryż, Francja', 'the city of Lavoisier', 'miasto Lavoisiera', house('city/tenement', WOOD, 'stone')],
  'labs/chem-models.html': [50.93, 11.59, 'Jena, Germany', 'Jena, Niemcy', 'the cradle of laboratory glass', 'kolebka szkła laboratoryjnego', works('grass')],
  'labs/building-materials.html': [54.03, 19.03, 'Malbork, Poland', 'Malbork', 'the largest brick castle', 'największy zamek z cegły', thing('building/masonry', 4.6, 0.6, 'grass', { scatter: [[WOOD, 14, 16, 50]] })],
  'labs/art.html': [43.77, 11.26, 'Florence, Italy', 'Florencja, Włochy', 'the city of the Renaissance', 'miasto renesansu', house('city/tenement', ['plants/juniper'], 'stone')],
  'labs/pixel.html': [34.97, 135.76, 'Kyoto, Japan', 'Kioto, Japonia', 'many classic games come from here', 'stąd pochodzi wiele klasycznych gier', house('city/office')],
  'labs/blocks.html': [55.73, 9.11, 'Billund, Denmark', 'Billund, Dania', 'the town of building bricks', 'miasto klocków', thing('blocks/pair', 26, 6, 'grass', { scale: { fit: 12 } })],
  // efekty
  'labs/effects-land.html': [40.50, 49.89, 'Yanar Dag, Azerbaijan', 'Yanar Dag, Azerbejdżan', 'a hillside that burns by itself', 'zbocze, które płonie samo z siebie', { d: 24, up: 2, soil: 'sand', items: [], scatter: [[['rocks/sandstone'], 26, 3, 24]], fire: [[0, 0, 2.6, 2.2], [2.2, -0.8, 1.6, 1.4], [-2.4, 0.5, 1.8, 1.7], [-4.4, -0.6, 1.2, 1]] }],
  // UI i dźwięk
  'labs/gameui.html': [45.52, -73.60, 'Montreal, Canada', 'Montreal, Kanada', 'a city of game studios', 'miasto studiów gier', house('city/office')],
  'labs/graphics.html': [37.35, -121.95, 'Santa Clara, USA', 'Santa Clara, USA', 'home of the graphics card', 'ojczyzna kart graficznych', { d: 105, up: 9, soil: 'grass', items: [['city/office', 0, 0, 200]], scatter: [[['plants/palm'], 18, 34, 80]] }],
  'labs/trees.html': [39.49, -76.66, 'Hunt Valley, USA', 'Hunt Valley, USA', 'birthplace of the game Civilization', 'tu powstała gra Civilization', house('city/office')],
  'labs/sound.html': [48.21, 16.37, 'Vienna, Austria', 'Wiedeń, Austria', 'the capital of music', 'stolica muzyki', house('city/tenement', WOOD, 'stone')],
  'labs/sound-effects.html': [-6.10, 105.42, 'Krakatoa, Indonesia', 'Krakatau, Indonezja', 'the loudest sound on record, 1883', 'najgłośniejszy odnotowany dźwięk, rok 1883', { d: 26, up: 2.5, soil: 'stone', items: [], scatter: [[['rocks/basalt'], 26, 3, 26], [['plants/coconut'], 10, 12, 40]] }],
  'labs/sound-speech.html': [48.15, 17.11, 'Bratislava, Slovakia', 'Bratysława, Słowacja', 'birthplace of Kempelen, who built a speaking machine', 'tu urodził się Kempelen, twórca mówiącej maszyny', house()],
  // film
  'labs/film-camera.html': [45.745, 4.87, 'Lyon, France', 'Lyon, Francja', 'the city of the Lumière brothers', 'miasto braci Lumière', house()],
  'labs/film-studio.html': [51.76, 19.46, 'Łódź, Poland', 'Łódź', 'known as HollyŁódź', 'HollyŁódź', works()],
  // sieci
  'labs/lang.html': [50.68, 20.11, 'Nagłowice, Poland', 'Nagłowice', 'home of Mikołaj Rej, who wrote in Polish on purpose', 'dom Mikołaja Reja: „iż Polacy nie gęsi…”', house('city/house')],
  'labs/img.html': [43.70, -72.29, 'Hanover, USA', 'Hanover, USA', 'the 1956 Dartmouth workshop on artificial intelligence', 'tu w 1956 roku ruszyły badania nad sztuczną inteligencją', house('city/house')],

  // zwierzęta z poligonu
  'labs/birds.html': [53.87, 21.70, 'Masuria, Poland', 'Mazury', 'the lake district', 'kraina jezior', { d: 40, up: 4, soil: 'grass', items: [], scatter: [[WOOD, 30, 10, 80]] }],
  'labs/rodents.html': [50.78, 15.60, 'Giant Mountains, Poland', 'Karkonosze', 'spruce forests', 'świerkowe lasy', { d: 40, up: 4, soil: 'grass', items: [], scatter: [[CONIFER, 36, 10, 80], [['rocks/granite'], 10, 5, 40]] }],
  'labs/reptiles.html': [-13.32, 48.27, 'Nosy Be, Madagascar', 'Nosy Be, Madagaskar', 'the island of panther chameleons', 'wyspa kameleonów lamparcich', { d: 40, up: 4, soil: 'grass', items: [], scatter: [[['plants/palm', 'plants/banana', 'plants/treefern'], 30, 10, 80]] }],
  'labs/frogs.html': [51.55, 17.35, 'Barycz Valley, Poland', 'Dolina Baryczy', 'ponds full of tree frogs', 'stawy pełne rzekotek', { d: 40, up: 4, soil: 'grass', items: [], scatter: [[WOOD, 24, 10, 80]] }],
  'labs/animal-genetics.html': [55.86, -3.20, 'Roslin, Scotland', 'Roslin, Szkocja', 'where Dolly the sheep was made', 'tu powstała owca Dolly', works('grass')],
  // dęby i gołębie z poligonu
  'labs/oak.html': [52.234, 16.936, 'Rogalin, Poland', 'Rogalin', 'the Rogalin oaks on the meadows by the Warta', 'dęby rogalińskie na nadwarciańskich łąkach', { d: 52, up: 8, soil: 'grass', items: [], scatter: [[['plants/oak'], 30, 4, 90]] }],
  'labs/oak-beauty.html': [50.988, 20.650, 'Zagnańsk, Poland', 'Zagnańsk', 'home of the Bartek oak', 'tu rośnie dąb Bartek', { d: 52, up: 8, soil: 'grass', items: [], scatter: [[['plants/oak'], 24, 4, 90]] }],
  'labs/city-pigeon.html': [45.434, 12.338, 'Venice, Italy', 'Wenecja, Włochy', 'the pigeons of St Mark’s Square', 'gołębie z placu św. Marka', { d: 90, up: 8, soil: 'stone', items: [['city/tenement', -26, -22, 40], ['city/tenement', 26, -22, 320], ['city/tenement', 0, 34, 180]], scatter: [] }],
  'labs/pigeon-beauty.html': [51.508, -0.128, 'London, England', 'Londyn, Anglia', 'Trafalgar Square was famous for its pigeons', 'plac Trafalgar słynął z gołębi', { d: 90, up: 8, soil: 'stone', items: [['city/tenement', -26, -22, 40], ['city/tenement', 26, -22, 320], ['city/tenement', 0, 34, 180]], scatter: [] }],
  // rakiety i fajerwerki z poligonu
  'labs/rocket.html': [50.35, 19.52, 'Błędów Desert, Poland', 'Pustynia Błędowska', 'plenty of room to land', 'dużo miejsca na lądowanie', { d: 40, up: 4, soil: 'sand', items: [], scatter: [[['plants/pine', 'plants/birch'], 26, 14, 90]] }],
  'labs/sounding-rocket.html': [69.294, 16.02, 'Andøya, Norway', 'Andøya, Norwegia', 'a sounding-rocket range', 'poligon rakiet sondażowych', { d: 34, up: 3, soil: 'stone', items: [], scatter: [[['rocks/granite'], 26, 4, 50]] }],
  'labs/orbital-rocket.html': [-39.262, 177.864, 'Māhia, New Zealand', 'Māhia, Nowa Zelandia', 'where Electron lifts off', 'stąd startuje Electron', { d: 40, up: 4, soil: 'grass', items: [], scatter: [[['plants/treefern'], 24, 12, 80]] }],
  'labs/fireworks.html': [54.58, 16.86, 'Ustka, Poland', 'Ustka', 'the show over the Baltic', 'pokaz nad Bałtykiem', thing('marine/barge', 34, 3, 'water')],
  // warsztat, przyroda w szkle, przypadek i mapa z poligonu
  'labs/forge.html': [39.86, -4.02, 'Toledo, Spain', 'Toledo, Hiszpania', 'famous for its swords', 'słynne z mieczy', house('city/house', WOOD, 'stone')],
  'labs/terrarium.html': [51.51, -0.06, 'Wellclose Square, London', 'Wellclose Square, Londyn', 'where Ward first sealed a plant under glass', 'tu Ward zamknął pierwszą roślinę w szkle', house('city/tenement')],
  'labs/engine.html': [50.94, 6.97, 'Cologne, Germany', 'Kolonia, Niemcy', 'the city of the Otto engine', 'miasto silnika Otto', works()],
  'labs/randomness.html': [47.62, 4.34, 'Montbard, France', 'Montbard, Francja', 'home of Buffon and his needle problem', 'miasto Buffona, autora zadania z igłą', house('city/house')],
  'labs/blackjack.html': [36.11, -115.17, 'Las Vegas, USA', 'Las Vegas, USA', 'the city of casinos', 'miasto kasyn', downtown(['city/tower', 'city/office', 'city/tower', 'city/office'])],
  'labs/war.html': [50.08, 14.43, 'Prague, Czechia', 'Praga, Czechy', 'the middle of the theatre, from France to Hungary', 'środek pola gry, od Francji po Węgry', downtown(['city/tenement', 'city/tenement', 'city/tenement', 'city/tenement'])],
  // pokazy (pokazy/, kraina-wulkanu/): osobne projekty, otwierają się w nowym oknie; miejsca z globu Tornado.io
  'kraina-wulkanu/index.html': [63.63, -19.62, 'Eyjafjallajökull, Iceland', 'Eyjafjallajökull, Islandia', 'a volcano under a glacier', 'wulkan pod lodowcem', { d: 26, up: 2.5, soil: 'stone', items: [], scatter: [[['rocks/basalt'], 30, 2, 26]] }],
  'pokazy/ziemia/index.html': [31.20, 29.92, 'Alexandria, Egypt', 'Aleksandria, Egipt', 'where Eratosthenes worked out the Earth’s circumference', 'tu Eratostenes obliczył obwód Ziemi', house('city/tenement', ['plants/palm'], 'sand')],
  'pokazy/skraj-lasu/index.html': [50.60, 23.02, 'Roztocze, Poland', 'Roztocze', 'forest paths and wooden houses', 'leśne ścieżki i drewniane domy', { d: 34, up: 3.2, soil: 'grass', items: [['houses/cottage', 0, 0, 30]], scatter: [[[...WOOD, ...CONIFER], 34, 13, 70]] }],
  'pokazy/dab/index.html': [50.988, 20.650, 'Zagnańsk, Poland', 'Zagnańsk', 'where the oak Bartek grows', 'tu rośnie dąb Bartek', { d: 40, up: 7, soil: 'grass', items: [['plants/oak', 0, 0, 0, 1.6]], scatter: [[WOOD, 30, 26, 90]] }],
  'pokazy/pszczola/index.html': [47.774, 13.376, 'Brunnwinkl, Austria', 'Brunnwinkl, Austria', 'where Karl von Frisch decoded the dance of the bees', 'tu Karl von Frisch odczytał taniec pszczół', house('city/house')],
  'pokazy/pelikan/index.html': [45.08, 29.50, 'Danube Delta, Romania', 'Delta Dunaju, Rumunia', 'a refuge of great white pelicans', 'ostoja pelikanów różowych', { d: 34, up: 3.2, soil: 'sand', items: [['houses/cottage', 0, 0, 30]], scatter: [[['plants/hazel'], 22, 13, 60]] }],
  'pokazy/golab/index.html': [41.387, 2.170, 'Barcelona, Spain', 'Barcelona, Hiszpania', 'the pigeons of Plaça de Catalunya', 'gołębie z placu Katalońskiego', house('city/tenement', ['plants/palm'], 'stone')],
  'pokazy/czlowiek/index.html': [-3.22, 35.19, 'Laetoli, Tanzania', 'Laetoli, Tanzania', 'human footprints 3.6 million years old', 'ludzkie ślady stóp sprzed 3,6 mln lat', { d: 34, up: 3, soil: 'sand', items: [], scatter: [[['plants/acacia'], 14, 6, 60], [['rocks/sandstone'], 12, 4, 40]] }],
  'pokazy/twarz/index.html': [-6.53, 145.62, 'Okapa, Papua New Guinea', 'Okapa, Papua-Nowa Gwinea', 'where Ekman studied whether facial expressions are universal', 'tu Ekman badał, czy mimika jest wspólna wszystkim ludziom', { d: 34, up: 3.2, soil: 'grass', items: [['houses/cottage', 0, 0, 30]], scatter: [[['plants/banana', 'plants/treefern'], 26, 12, 55]] }],
  'pokazy/mikroskop/index.html': [54.33, 10.14, 'Kiel, Germany', 'Kilonia, Niemcy', 'where Flemming described cell division', 'tu Flemming opisał podział komórki', house()],
  'pokazy/krew/index.html': [52.03, 4.40, 'Delft, Netherlands', 'Delft, Holandia', 'where Leeuwenhoek studied blood cells with his microscopes', 'tu Leeuwenhoek oglądał krwinki przez swoje mikroskopy', house()],
  'pokazy/scp/index.html': [35.84, 129.21, 'Gyeongju, South Korea', 'Gyeongju, Korea Południowa', 'the country of tales about the kumiho, the nine-tailed fox', 'kraj opowieści o kumiho, dziewięcioogonowym lisie', house()],
  'pokazy/fobie/index.html': [48.22, 16.36, 'Vienna, Austria', 'Wiedeń, Austria', 'where Sigmund Freud wrote about phobias', 'tu Sigmund Freud pisał o fobiach', house()],
  'pokazy/swiat-z-funkcji/index.html': [37.176, -3.588, 'Granada, Spain', 'Grenada, Hiszpania', 'the geometric mosaics of the Alhambra, in ocellated lizard country', 'geometryczne mozaiki Alhambry, a w okolicy żyje jaszczurka perłowa', house('city/tenement', ['plants/juniper'], 'sand')],
  'pokazy/siedem-sposobow/index.html': [56.340, -2.797, 'St Andrews, Scotland', 'St Andrews, Szkocja', 'where D’Arcy Thompson, author of On Growth and Form, taught', 'tu uczył D’Arcy Thompson, autor książki „O wzroście i kształcie”', house('city/tenement', [], 'stone')],
  'pokazy/pikselowy-spacer/index.html': [34.916, 135.784, 'Uji near Kyoto, Japan', 'Uji koło Kioto, Japonia', 'the Nintendo Museum, home of many pixel heroes', 'muzeum Nintendo, dom wielu pikselowych bohaterów', house('city/office')],
  'pokazy/kreska/index.html': [-14.739, -75.130, 'Nazca, Peru', 'Nazca, Peru', 'giant desert drawings, many of them made with a single line', 'wielkie rysunki na pustyni, wiele z nich z jednej linii', { d: 26, up: 2, soil: 'sand', items: [], scatter: [[['rocks/sandstone'], 24, 3, 30]] }],
  'pokazy/miod-i-sruby/index.html': [37.628, -122.426, 'San Bruno, USA', 'San Bruno, USA', 'the home of YouTube', 'siedziba YouTube’a', house('city/office')],

  // gotowe sceny edytora
  'editor/index.html?scene=harbour': [54.40, 18.67, 'Gdańsk, Poland', 'Gdańsk', 'a port on the Baltic', 'port nad Bałtykiem', thing('sea/orzel', 88, 4, 'water', { turn: 110 })],
  'editor/index.html?scene=tornadoWarsaw': [52.232, 21.006, 'Warsaw, Poland', 'Warszawa', 'the scene shows this very place', 'scena pokazuje właśnie to miejsce', downtown(['city/tower', 'city/block', 'city/tower', 'city/block', 'city/office', 'city/block'])],
  'editor/index.html?scene=engine': [52.48, -1.90, 'Birmingham, England', 'Birmingham, Anglia', 'the works of Watt and Boulton', 'manufaktura Watta i Boultona', works()],
  'editor/index.html?scene=workshop': [53.38, -1.47, 'Sheffield, England', 'Sheffield, Anglia', 'the city of steel and tools', 'miasto stali i narzędzi', works()],
  'editor/index.html?scene=strandbeest': [52.11, 4.27, 'Scheveningen, Netherlands', 'Scheveningen, Holandia', 'Theo Jansen was born here', 'tu urodził się Theo Jansen', thing('mech/strandbeest', 9, 1.2, 'sand')],
  'editor/index.html?scene=pascaline': [49.44, 1.10, 'Rouen, France', 'Rouen, Francja', 'where Pascal built his machine', 'tu Pascal zbudował swoją maszynę', house()],
  'editor/index.html?scene=stoneCut': [44.08, 10.10, 'Carrara, Italy', 'Carrara, Włochy', 'marble quarries', 'kamieniołomy marmuru', { d: 18, up: 1.5, soil: 'stone', items: [], scatter: [[['rocks/limestone'], 34, 1, 22]] }],
  'editor/index.html?scene=genetics': [52.205, 0.12, 'Cambridge, England', 'Cambridge, Anglia', 'where the structure of DNA was worked out', 'tu poznano budowę DNA', house('city/house')],
  'editor/index.html?scene=tiledRoom': [52.01, 4.36, 'Delft, Netherlands', 'Delft, Holandia', 'famous for its tiles', 'słynie z kafli', house()],
  'editor/index.html?scene=accelerator': [46.234, 6.053, 'CERN, Geneva', 'CERN, Genewa', 'the largest accelerator in the world', 'największy akcelerator świata', works('grass')],
  'editor/index.html?scene=junkyard': [32.17, -110.86, 'Tucson, USA', 'Tucson, USA', 'the largest aircraft boneyard', 'największe złomowisko samolotów', thing('junkyard/grapple-truck', 17, 2.4, 'sand', { scatter: [[['junkyard/barrel', 'junkyard/tire-car'], 40, 7, 26]] })],
  'editor/index.html?scene=tippingSite': [41.876, 12.476, 'Monte Testaccio, Rome', 'Monte Testaccio, Rzym', 'a hill made of broken amphorae', 'wzgórze z rozbitych amfor', { d: 14, up: 1, soil: 'sand', items: [], scatter: [[['junkyard/tire-car', 'junkyard/box', 'junkyard/barrel', 'junkyard/pot'], 60, 1, 14]] }],
};

// Kosmodrom Wostocznyj: kosmos i wszystko, co czeka na decyzję. Rzeczy stoją w pierścieniu wokół środka, żeby z bliska
// dało się je rozdzielić; kolejność jak w katalogu.
export const PARKING = { lat: 51.884, lon: 128.334, ring: 0.32, en: 'Vostochny Cosmodrome, Russia', pl: 'Kosmodrom Wostocznyj, Rosja', whyEn: 'no place on Earth yet: to be decided', whyPl: 'jeszcze bez miejsca na Ziemi: do decyzji' };
const pad = (items, d = 34, up = 5) => ({ d, up, soil: 'asphalt', items: [['base/pad', 0, 0], ...items], scatter: [[CONIFER, 24, 34, 90]] });
const PARKED = {
  'labs/vehicles-space.html': pad([['space/codewing', 0, 0, 30, 1, 0]]),
  'labs/buildings.html': { d: 46, up: 4, soil: 'asphalt', items: [['base/hab', 0, 0, 20], ['base/solar', 16, 6, 0], ['base/depot', -16, 8, 0], ['base/drill', 4, -18, 0]], scatter: [[CONIFER, 20, 40, 90]] },
};

/** [{ file, lat, lon, en, pl, whyEn, whyPl, sight, parked }] dla plików z katalogu, w ich kolejności */
export function placesFor(files) {
  const waiting = files.filter((f) => !Object.hasOwn(PLACES, f));
  return files.map((file) => {
    if (Object.hasOwn(PLACES, file)) { const [lat, lon, en, pl, whyEn, whyPl, sight] = PLACES[file]; return { file, lat, lon, en, pl, whyEn, whyPl, sight, parked: false }; }
    const a = waiting.indexOf(file) / waiting.length * Math.PI * 2, P = PARKING;
    return { file, lat: P.lat + P.ring * Math.cos(a), lon: P.lon + P.ring * Math.sin(a) / Math.cos(P.lat * Math.PI / 180), en: P.en, pl: P.pl, whyEn: P.whyEn, whyPl: P.whyPl, sight: PARKED[file] || pad([]), parked: true };
  });
}
