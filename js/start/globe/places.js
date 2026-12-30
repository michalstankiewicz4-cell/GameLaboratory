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
    ['labs/vehicles-space.html', 47.1, 113.1, baked('codewing', 'dark')],
    ['labs/vehicles-land.html', 36.8, 97.4, baked('polonez', 'dark')],
    ['labs/vehicles-water.html', 32, 77.5, baked('blyskawica', null, { y: -0.045 })],
    [scene('harbour'), 46.9, 83.4, { model: 'harbour' }],
    ['labs/structures.html', 62.8, 102, baked('super300', null, { y: -0.2 })],
  ],
  space: [
    ['labs/scale.html', 9.4, 162.5, { model: 'scale' }],
    ['labs/bodies.html', 24.9, 161.9, { model: 'saturn' }],
    ['labs/systems.html', 39, 141.7, { model: 'orrery' }],
    ['pokazy/ziemia/index.html', 17.2, 146.3, { model: 'earth' }],
    ['labs/effects.html', 25.4, 130.2, { model: 'blast' }],
    ['labs/buildings.html', 25.5, 114.1, baked('base', 'mars')],
    ['labs/surface.html', 9.7, 125.5, baked('scout', 'mars')],
  ],
  rockets: [
    ['labs/orbital-rocket.html', -13.3, -87.4, baked('orbital-rocket', 'stone')],
    ['labs/sounding-rocket.html', -26.1, -99.4, baked('sounding-rocket', 'grass')],
    ['labs/rocket.html', -10.3, -115.9, baked('rocket', 'grass')],
    ['labs/fireworks.html', 5.9, -110.6, { model: 'fireworks', y: -0.045 }],
    ['labs/effects-land.html', -4.2, -100.2, { model: 'campfire' }],
  ],
  landscapes: [
    ['labs/water.html', 42.2, 8.8, { model: 'wave' }],
    ['labs/land.html', 26.7, 11.3, { model: 'mountain' }],
    ['kraina-wulkanu/index.html', 12, 6, { model: 'volcano', size: 575 }],
    ['pokazy/billboard/index.html', 21.7, -6.7, { model: 'billboard' }],
    ['labs/caves.html', 29.8, -20.3, { model: 'cave' }],
    ['labs/look.html', 10.8, -21.5, { model: 'weather' }],
    ['pokazy/skraj-lasu/index.html', 5.2, -7.9, { model: 'forest' }],
    ['pokazy/pikselowy-spacer/index.html', -5.5, -21.2, { model: 'hero' }],
  ],
  city: [
    ['labs/interiors.html', 7.6, -60.5, { model: 'room', kind: 'living' }],
    ['labs/streets.html', 18.8, -70.5, { model: 'city', kind: 'street' }],
    ['labs/city.html', 29.5, -55.9, { model: 'city', kind: 'city' }],
    ['pokazy/szkola/index.html', 20.3, -40.1, { model: 'school' }],
    ['pokazy/studia/index.html', 5, -39, { model: 'university' }],
    [scene('tornadoWarsaw'), -12, -37.7, { model: 'tornado' }],
    ['labs/building-materials.html', -8.2, -59.9, baked('masonry', 'grass')],
    [scene('tiledRoom'), -0.6, -73.9, { model: 'room', kind: 'tiles' }],
  ],
  scrap: [
    ['labs/items.html', -32.5, -140.8, baked('items', 'dark')],
    [scene('junkyard'), -47.3, -162.5, baked('junkyard', 'dark')],
    [scene('tippingSite'), -48.4, -139.3, baked('garbage', 'dark')],
    ['labs/war.html', -66.7, -115, { model: 'war' }],
  ],
  plants: [
    ['pokazy/dab/index.html', -26.8, 85.4, baked('dab', 'grass')],
    ['labs/oak-beauty.html', -11.9, 98.1, baked('oak-beauty', 'meadow')],
    ['labs/oak.html', 1.6, 89.9, baked('oak', 'litter')],
    ['labs/biology.html', -10.8, 80.9, baked('birch', 'meadow')],
    ['labs/plants.html', 3, 73.8, baked('plants', 'sand')],
    ['labs/genetics.html', 16.6, 87.5, { model: 'helix' }],
    [scene('genetics'), 8.4, 105.2, baked('dna-plants', 'meadow')],
    ['labs/terrarium.html', -8.4, 114.5, { model: 'terrarium', soil: 'wood' }],
  ],
  geology: [
    ['labs/rocks.html', -46.3, 134.3, baked('rocks', 'grass')],
    ['labs/minerals.html', -32.9, 111.2, baked('agate', 'wood')],
    [scene('stoneCut'), -20.9, 132.2, baked('stone-saw', 'stone')],
    ['labs/blocks.html', -31, 145.3, { model: 'blocks' }],
  ],
  machines: [
    ['labs/forge.html', -32, -41.8, { model: 'forge', soil: 'dark' }],
    ['labs/engine.html', -32, -23.7, baked('engine', 'wood')],
    ['labs/mechanics.html', -21.3, -5.9, { model: 'gears' }],
    [scene('engine'), -21.9, 10.8, baked('engine-layout', 'stone')],
    [scene('workshop'), -24.6, 29.1, { model: 'workbench' }],
    ['labs/watchmaker.html', -36.4, 11.6, baked('watch', 'wood')],
    [scene('pascaline'), -51.6, -11, baked('pascaline', 'wood')],
    [scene('strandbeest'), -35.1, -5, baked('strandbeest', 'sand')],
  ],
  birds: [
    ['pokazy/pszczola/index.html', 33, -168.3, baked('pszczola', 'meadow')],
    ['pokazy/pelikan/index.html', 18.8, -175.5, baked('pelikan', 'sand')],
    ['labs/birds.html', 19.9, -160.1, { model: 'group', soil: 'grass', bins: [['hen', -0.34, -0.1, 25, 0.62], ['mallard', 0.36, 0.34, -20, 0.55], ['pigeon', 0.3, -0.4, -50, 0.42]] }],
    ['labs/pigeon-beauty.html', 5.3, -158.5, baked('pigeon-fly', 'stone', { y: 0.35 })],
    ['labs/city-pigeon.html', 22.3, -143.9, baked('pigeon-peck', 'stone')],
    ['pokazy/golab/index.html', 0.2, -145.2, baked('golab-pokaz', 'stone')],
  ],
  animals: [
    ['labs/frogs.html', 25.5, -95.3, { model: 'group', soil: 'meadow', bins: [['common-frog', -0.26, 0.16, 25, 0.7], ['tree-frog', 0.4, -0.22, -30, 0.55]] }],
    ['labs/reptiles.html', 34.8, -82.4, { model: 'group', soil: 'sand', bins: [['chameleon', 0.16, -0.26, 60, 0.68], ['sand-lizard', -0.4, 0.06, 20, 0.58], ['slow-worm', 0.32, 0.5, 80, 0.5]] }],
    ['labs/rodents.html', 45.7, -65, { model: 'group', soil: 'litter', bins: [['squirrel', -0.3, -0.12, 25, 0.76], ['hamster', 0.36, 0.26, -30, 0.55]] }],
    ['labs/animal-genetics.html', 50.9, -92.8, baked('animal-genetics', 'meadow')],
    ['labs/life.html', 35.8, -115.4, baked('strider', 'grass')],
    ['labs/skin.html', 52.9, -115.9, { model: 'skin' }],
  ],
  people: [
    ['labs/gear.html', 42.7, 172.8, baked('lantern', 'stone')],
    ['labs/human.html', 53.8, 156.3, baked('bust', 'wood')],
    ['pokazy/czlowiek/index.html', 61, -170.4, baked('czlowiek', 'stone')],
    ['pokazy/twarz/index.html', 71.6, -135.8, baked('twarz', 'wood')],
    ['pokazy/krew/index.html', 76, 138.5, { model: 'blood' }],
    ['pokazy/mikroskop/index.html', 86.5, -130.1, { model: 'embryo' }],
  ],
  creatures: [
    ['labs/creator.html', 13, 25.5, baked('hosts', 'wood')],
    ['labs/zombies.html', 25.7, 33, { model: 'undead', kind: 'generator' }],
    ['labs/walkers.html', 30.3, 50.2, { model: 'undead', kind: 'walkers' }],
    ['labs/morgue.html', 11.9, 44.5, { model: 'undead', kind: 'morgue' }],
    ['pokazy/scp/index.html', -2.3, 37.3, { model: 'monsters', kind: 'cell' }],
    ['pokazy/fobie/index.html', 0.1, 54.2, { model: 'monsters', kind: 'window' }],
  ],
  pictures: [
    ['labs/pixel.html', -45.4, -96.5, { model: 'pixels' }],
    ['labs/art.html', -55.5, -77.8, { model: 'easel' }],
    ['labs/material-stack.html', -36.4, -78.1, { model: 'layers' }],
    ['labs/materials.html', -26.7, -61.6, baked('material-balls', 'stone')],
    ['labs/filters.html', -48.3, -55, { model: 'lenses' }],
  ],
  atoms: [
    ['labs/chem-models.html', -16.6, -161.9, { model: 'glassware', kind: 'distil' }],
    ['labs/chemistry.html', -8.2, -177.2, { model: 'glassware', kind: 'lab' }],
    ['labs/chem-play.html', -15.9, 167.2, { model: 'glassware', kind: 'play' }],
    ['labs/atoms.html', -34.9, 168.6, { model: 'atom' }],
    [scene('accelerator'), -24.5, -178.5, baked('accelerator', 'stone')],
  ],
  interface: [
    ['labs/trees.html', -46.6, 81.7, { model: 'skill-tree' }],
    ['labs/gameui.html', -35.4, 67.2, { model: 'screen', kind: 'hud' }],
    ['labs/graphics.html', -16.7, 63.5, { model: 'screen', kind: 'options' }],
    ['labs/randomness.html', -26.2, 50.3, { model: 'dice' }],
    ['labs/blackjack.html', -48.2, 46.9, { model: 'cards' }],
  ],
  sound: [
    ['labs/sound-effects.html', 74.4, 10.2, { model: 'sound', kind: 'effects' }],
    ['labs/sound.html', 56.7, -8.4, { model: 'sound', kind: 'music' }],
    ['labs/sound-speech.html', 47.8, -29.5, { model: 'sound', kind: 'speech' }],
    ['labs/lang.html', 59.9, -46.3, { model: 'letters', kind: 'language' }],
    ['labs/img.html', 69.7, -80.1, { model: 'letters', kind: 'images' }],
  ],
  film: [
    ['pokazy/kreska/index.html', -71.2, 132.9, { model: 'kreska' }],
    ['pokazy/miod-i-sruby/index.html', -66.2, 93.1, baked('miod-i-sruby', 'wood')],
    ['labs/film-studio.html', -84.9, 73.4, baked('studio', 'dark')],
    ['labs/film-camera.html', -70.8, 51.1, baked('camera', 'dark')],
    ['pokazy/siedem-sposobow/index.html', -66.1, 10.5, baked('siedem-sposobow')],
    ['pokazy/swiat-z-funkcji/index.html', -74.5, -26.1, baked('swiat-z-funkcji', 'sand')],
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
