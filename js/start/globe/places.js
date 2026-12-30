// Glob — miejsca (js/start/globe/places.js): co stoi na planecie i gdzie. Kula nie jest prawdziwą Ziemią (właściciel, 2026-12-30: jak na
// poligonie): szerokość i długość w stopniach to tylko miejsce na niej. Grupy leżą obok siebie, a delikatna linia łączy ich miejsca
// w kolejności z listy. Nowe laboratorium, pokaz albo scena = wpis tutaj pod plikiem z katalogu (scena: editor/index.html?scene=<id>):
//   [plik, szerokość, długość, { model, … }]
// model — plik z ./models/ (bez modelu stoi kropka z nazwą), size — promień podstawy w km (zwykle 500), reszta pól to ustawienia modelu:
// bin — plik z assets/globe/, soil — grunt (./models/ground.js), y — wysokość, kind — odmiana. Miejsca liczy i wpisuje tutaj
// node tools/globe/layout.mjs --write. Wpis bez miejsca w tej liście nie ginie: staje jako kropka w wolnym miejscu planety („do decyzji”).
const baked = (bin, soil, o) => ({ model: 'baked', bin, soil, ...o });
const scene = (id) => `editor/index.html?scene=${id}`;

export const GROUPS = {
  vehicles: [
    ['labs/vehicles-space.html', -23.7, -88.8, baked('codewing', 'dark')],
    ['labs/vehicles-land.html', -8.1, -96, baked('polonez', 'dark')],
    ['labs/vehicles-water.html', -26.4, -109.2, baked('blyskawica', null, { y: -0.045 })],
    [scene('harbour'), -11.9, -114.6, { model: 'harbour' }],
    ['labs/structures.html', -21.7, -127.2, baked('super300', null, { y: -0.2 })],
  ],
  space: [
    ['labs/scale.html', -32.3, -43.8, { model: 'scale' }],
    ['labs/bodies.html', -54.4, -46.4, { model: 'saturn' }],
    ['labs/systems.html', -41.7, -60.1, { model: 'orrery' }],
    ['pokazy/ziemia/index.html', -40.4, -80.9, { model: 'earth' }],
    ['labs/effects.html', -57.4, -78.9, { model: 'blast' }],
    ['labs/buildings.html', -71.2, -54.8, baked('base', 'mars')],
    ['labs/surface.html', -63.7, -21.4, baked('scout', 'mars')],
  ],
  rockets: [
    ['labs/orbital-rocket.html', -30.4, 143.7, baked('orbital-rocket', 'stone')],
    ['labs/sounding-rocket.html', -9.7, 135.5, baked('sounding-rocket', 'grass')],
    ['labs/rocket.html', -27.3, 121.4, baked('rocket', 'grass')],
    ['labs/fireworks.html', -37.6, 109.1, { model: 'fireworks', y: -0.045 }],
    ['labs/effects-land.html', -45.2, 129.6, { model: 'campfire' }],
  ],
  landscapes: [
    ['labs/water.html', 17, -8.3, { model: 'wave' }],
    ['labs/land.html', 27.9, 12.6, { model: 'mountain' }],
    ['kraina-wulkanu/index.html', 12, 6, { model: 'volcano', size: 575 }],
    ['pokazy/billboard/index.html', 1.8, -7.8, { model: 'billboard' }],
    ['labs/caves.html', 12.6, -23.7, { model: 'cave' }],
    ['labs/look.html', 27.5, -24.6, { model: 'weather' }],
    ['pokazy/skraj-lasu/index.html', 33.2, -9.1, { model: 'forest' }],
    ['pokazy/pikselowy-spacer/index.html', 42.6, 4.9, { model: 'hero' }],
  ],
  city: [
    ['labs/interiors.html', -10, -71.6, { model: 'room', kind: 'living' }],
    ['labs/streets.html', 3.6, -66.4, { model: 'city', kind: 'street' }],
    ['labs/city.html', -17.1, -58.5, { model: 'city', kind: 'city' }],
    ['pokazy/szkola/index.html', -14.7, -42.7, { model: 'school' }],
    [scene('tornadoWarsaw'), -1.2, -35, { model: 'tornado' }],
    ['labs/building-materials.html', -3.6, -50.6, baked('masonry', 'grass')],
    [scene('tiledRoom'), 17.1, -58.6, { model: 'room', kind: 'tiles' }],
  ],
  scrap: [
    ['labs/items.html', 82.4, -55, baked('items', 'dark')],
    [scene('junkyard'), 66.8, -24.5, baked('junkyard', 'dark')],
    [scene('tippingSite'), 51.2, -38.4, baked('garbage', 'dark')],
    ['labs/war.html', 60.2, -59.4, { model: 'war' }],
  ],
  plants: [
    ['pokazy/dab/index.html', 20.1, -154.9, baked('dab', 'grass')],
    ['labs/oak-beauty.html', 36.3, -149, baked('oak-beauty', 'meadow')],
    ['labs/oak.html', 40.3, -170.2, baked('oak', 'litter')],
    ['labs/biology.html', 21.5, -173.7, baked('birch', 'meadow')],
    ['labs/plants.html', 1.6, -163.7, baked('plants', 'sand')],
    ['labs/genetics.html', 4, -149.3, { model: 'helix' }],
    [scene('genetics'), -10.4, -142.6, baked('dna-plants', 'meadow')],
    ['labs/terrarium.html', 4.2, -133.9, { model: 'terrarium', soil: 'wood' }],
  ],
  geology: [
    ['labs/rocks.html', -38.4, 66.1, baked('rocks', 'grass')],
    ['labs/minerals.html', -24.6, 54.3, baked('agate', 'wood')],
    [scene('stoneCut'), -18.9, 77.4, baked('stone-saw', 'stone')],
    ['labs/blocks.html', -2.1, 80.4, { model: 'blocks' }],
  ],
  machines: [
    ['labs/forge.html', -44.9, -109.6, { model: 'forge', soil: 'dark' }],
    ['labs/engine.html', -37.5, -137.5, baked('engine', 'wood')],
    ['labs/mechanics.html', -52.7, -141.2, { model: 'gears' }],
    [scene('engine'), -64.1, -120.8, baked('engine-layout', 'stone')],
    [scene('workshop'), -66.8, -162.1, { model: 'workbench' }],
    ['labs/watchmaker.html', -48.1, 174.8, baked('watch', 'wood')],
    [scene('pascaline'), -43.1, -163.7, baked('pascaline', 'wood')],
    [scene('strandbeest'), -28.5, -157.1, baked('strandbeest', 'sand')],
  ],
  birds: [
    ['pokazy/pszczola/index.html', -28.9, -15.2, baked('pszczola', 'meadow')],
    ['pokazy/pelikan/index.html', -18.4, -4.2, baked('pelikan', 'sand')],
    ['labs/birds.html', -11.2, 9.5, { model: 'group', soil: 'grass', bins: [['hen', -0.34, -0.1, 25, 0.62], ['mallard', 0.36, 0.34, -20, 0.55], ['pigeon', 0.3, -0.4, -50, 0.42]] }],
    ['labs/pigeon-beauty.html', -25.8, 18.9, baked('pigeon-fly', 'stone', { y: 0.35 })],
    ['labs/city-pigeon.html', -40.8, 28.6, baked('pigeon-peck', 'stone')],
    ['pokazy/golab/index.html', -33.3, 2.4, baked('golab-pokaz', 'stone')],
  ],
  animals: [
    ['labs/frogs.html', 47, -88.8, { model: 'group', soil: 'meadow', bins: [['common-frog', -0.26, 0.16, 25, 0.7], ['tree-frog', 0.4, -0.22, -30, 0.55]] }],
    ['labs/reptiles.html', 30.3, -76.7, { model: 'group', soil: 'sand', bins: [['chameleon', 0.16, -0.26, 60, 0.68], ['sand-lizard', -0.4, 0.06, 20, 0.58], ['slow-worm', 0.32, 0.5, 80, 0.5]] }],
    ['labs/rodents.html', 32.7, -102.6, { model: 'group', soil: 'litter', bins: [['squirrel', -0.3, -0.12, 25, 0.76], ['hamster', 0.36, 0.26, -30, 0.55]] }],
    ['labs/animal-genetics.html', 10.6, -103.6, baked('animal-genetics', 'meadow')],
    ['labs/life.html', 7.1, -84.6, baked('strider', 'grass')],
    ['labs/skin.html', 20, -93.3, { model: 'skin' }],
  ],
  people: [
    ['labs/gear.html', 26.3, 76.9, baked('lantern', 'stone')],
    ['labs/human.html', 13.8, 92.2, baked('bust', 'wood')],
    ['pokazy/czlowiek/index.html', 23.4, 107.1, baked('czlowiek', 'stone')],
    ['pokazy/twarz/index.html', 8.4, 111.6, baked('twarz', 'wood')],
    ['pokazy/krew/index.html', -0.6, 98.9, { model: 'blood' }],
    ['pokazy/mikroskop/index.html', -13.6, 107.4, { model: 'embryo' }],
  ],
  creatures: [
    ['labs/creator.html', 41, 37.5, baked('hosts', 'wood')],
    ['labs/zombies.html', 40.2, 60, { model: 'undead', kind: 'generator' }],
    ['labs/walkers.html', 47.5, 77.5, { model: 'undead', kind: 'walkers' }],
    ['labs/morgue.html', 49.3, 100.8, { model: 'undead', kind: 'morgue' }],
    ['pokazy/scp/index.html', 65.3, 89.7, { model: 'monsters', kind: 'cell' }],
    ['pokazy/fobie/index.html', 57.2, 52.9, { model: 'monsters', kind: 'window' }],
  ],
  pictures: [
    ['labs/pixel.html', -14.1, 173.8, { model: 'pixels' }],
    ['labs/art.html', -7.6, 155.5, { model: 'easel' }],
    ['labs/material-stack.html', 2.6, 167.3, { model: 'layers' }],
    ['labs/materials.html', 10.1, 154.5, baked('material-balls', 'stone')],
    ['labs/filters.html', 8.4, 138.8, { model: 'lenses' }],
  ],
  atoms: [
    ['labs/chem-models.html', -61, 81.3, { model: 'glassware', kind: 'distil' }],
    ['labs/chemistry.html', -65.3, 113.1, { model: 'glassware', kind: 'lab' }],
    ['labs/chem-play.html', -67.6, 151.1, { model: 'glassware', kind: 'play' }],
    ['labs/atoms.html', -83.5, 120.8, { model: 'atom' }],
    [scene('accelerator'), -71.2, 37.9, baked('accelerator', 'stone')],
  ],
  interface: [
    ['labs/trees.html', 50.3, -130.6, { model: 'skill-tree' }],
    ['labs/gameui.html', 61.6, -107.3, { model: 'screen', kind: 'hud' }],
    ['labs/graphics.html', 64, -144.9, { model: 'screen', kind: 'options' }],
    ['labs/randomness.html', 62.4, -179.7, { model: 'dice' }],
    ['labs/blackjack.html', 72.3, 148, { model: 'cards' }],
  ],
  sound: [
    ['labs/sound-effects.html', 24.9, 126.8, { model: 'sound', kind: 'effects' }],
    ['labs/sound.html', 30, 143.4, { model: 'sound', kind: 'music' }],
    ['labs/sound-speech.html', 42.6, 129.1, { model: 'sound', kind: 'speech' }],
    ['labs/lang.html', 43.6, 155.3, { model: 'letters', kind: 'language' }],
    ['labs/img.html', 54.6, 138.9, { model: 'letters', kind: 'images' }],
  ],
  film: [
    ['pokazy/kreska/index.html', -16.9, 36.7, { model: 'kreska' }],
    ['pokazy/miod-i-sruby/index.html', -3.4, 28.7, baked('miod-i-sruby', 'wood')],
    ['labs/film-studio.html', -1.6, 43.2, baked('studio', 'dark')],
    ['labs/film-camera.html', -3.8, 58.7, baked('camera', 'dark')],
    ['pokazy/siedem-sposobow/index.html', 16.8, 50.4, baked('siedem-sposobow')],
    ['pokazy/swiat-z-funkcji/index.html', 21.8, 30.9, baked('swiat-z-funkcji', 'sand')],
  ],
};

const D2R = Math.PI / 180, unit = (lat, lon) => [Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R)];
/** najdalej od wszystkich zajętych miejsc: punkty spirali na kuli */
function freeSpot(taken) {
  let best = [0, 0], far = 2; const N = 700;
  for (let i = 0; i < N; i++) { const z = 1 - 2 * (i + 0.5) / N, lat = Math.asin(z) / D2R, lon = (i * 137.50776) % 360 - 180, p = unit(lat, lon); if (Math.abs(lat) > 80) continue; let near = -1; for (const q of taken) near = Math.max(near, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]); if (near < far) { far = near; best = [lat, lon]; } }
  return best;
}
/** miejsca dla plików z katalogu, w tej samej kolejności: { file, lat, lon, group, order, size, model, o — ustawienia modelu, parked — bez wpisu } */
export function placesFor(files) {
  const known = new Map(); Object.entries(GROUPS).forEach(([group, list]) => list.forEach(([file, lat, lon, o], order) => known.set(file, { file, lat, lon, group, order, size: 500, model: null, ...o, o, parked: false })));
  const taken = [...known.values()].map((p) => unit(p.lat, p.lon));
  return files.map((file) => { if (known.has(file)) return known.get(file); const [lat, lon] = freeSpot(taken); taken.push(unit(lat, lon)); return { file, lat, lon, group: null, order: 0, size: 500, model: null, o: {}, parked: true }; });
}
