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
    ['labs/vehicles-space.html', 72.8, -59.2, baked('codewing', 'dark')],
    ['labs/vehicles-land.html', 56.9, -20.3, baked('polonez', 'dark')],
    ['labs/vehicles-water.html', 43.3, -41.4, baked('blyskawica', null, { y: -0.045 })],
    [scene('harbour'), 55.6, -53.6, { model: 'harbour' }],
    ['labs/structures.html', 58.2, -84.7, baked('super300', null, { y: -0.2 })],
  ],
  space: [
    ['labs/scale.html', -0.8, -128.4, { model: 'scale' }],
    ['labs/bodies.html', -7.4, -114.3, { model: 'saturn' }],
    ['labs/systems.html', -18.2, -100.7, { model: 'orrery' }],
    ['pokazy/ziemia/index.html', -18.6, -124.1, { model: 'earth' }],
    ['labs/effects.html', -21.1, -139.3, { model: 'blast' }],
    ['labs/buildings.html', -35.9, -134, baked('base', 'mars')],
    ['labs/surface.html', -47.8, -117.3, baked('scout', 'mars')],
  ],
  rockets: [
    ['labs/orbital-rocket.html', -8.7, 145.5, baked('orbital-rocket', 'stone')],
    ['labs/sounding-rocket.html', -16.2, 158.3, baked('sounding-rocket', 'grass')],
    ['labs/rocket.html', 0.9, 159.3, baked('rocket', 'grass')],
    ['labs/fireworks.html', -6.3, 173.1, { model: 'fireworks', y: -0.045 }],
    ['labs/effects-land.html', 14.7, 165.9, { model: 'campfire' }],
  ],
  landscapes: [
    ['labs/water.html', 39.3, -10.8, { model: 'wave' }],
    ['labs/land.html', 30.7, 10.1, { model: 'mountain' }],
    ['kraina-wulkanu/index.html', 12, 6, { model: 'volcano', size: 575 }],
    ['labs/caves.html', 21.7, -11.2, { model: 'cave' }],
    ['labs/look.html', 5.5, -21.5, { model: 'weather' }],
    ['pokazy/skraj-lasu/index.html', -11.4, -19, { model: 'forest' }],
    ['pokazy/pikselowy-spacer/index.html', -9.9, -1.7, { model: 'hero' }],
  ],
  city: [
    ['labs/interiors.html', -57, 145.4, { model: 'room', kind: 'living' }],
    ['labs/streets.html', -77.8, 167.2, { model: 'city', kind: 'street' }],
    ['labs/city.html', -75.5, 101.5, { model: 'city', kind: 'city' }],
    [scene('tornadoWarsaw'), -63.5, 71.7, { model: 'tornado' }],
    ['labs/building-materials.html', -70.5, 30.6, baked('masonry', 'grass')],
    [scene('tiledRoom'), -85, 29.5, { model: 'room', kind: 'tiles' }],
  ],
  scrap: [
    ['labs/items.html', -49.6, 44.3, baked('items', 'dark')],
    [scene('junkyard'), -38.4, 62.3, baked('junkyard', 'dark')],
    [scene('tippingSite'), -33.3, 44.1, baked('garbage', 'dark')],
    ['labs/war.html', -19.8, 63.9, { model: 'war' }],
  ],
  plants: [
    ['pokazy/dab/index.html', -1.2, -75, baked('dab', 'grass')],
    ['labs/oak-beauty.html', -1, -97.2, baked('oak-beauty', 'meadow')],
    ['labs/oak.html', 12.8, -79.8, baked('oak', 'litter')],
    ['labs/biology.html', 10.5, -64.1, baked('birch', 'meadow')],
    ['labs/plants.html', -4.9, -56.8, baked('plants', 'sand')],
    ['labs/genetics.html', -0.5, -42.9, { model: 'helix' }],
    [scene('genetics'), -14.9, -37.7, baked('dna-plants', 'meadow')],
    ['labs/terrarium.html', -24.4, -59, { model: 'terrarium', soil: 'wood' }],
  ],
  geology: [
    ['labs/rocks.html', 29.7, 77.9, baked('rocks', 'grass')],
    ['labs/minerals.html', 13.2, 73.1, baked('agate', 'wood')],
    [scene('stoneCut'), 15.4, 90.6, baked('stone-saw', 'stone')],
    ['labs/blocks.html', -5.7, 83.8, { model: 'blocks' }],
  ],
  machines: [
    ['labs/forge.html', 43.7, -146.9, { model: 'forge', soil: 'dark' }],
    ['labs/engine.html', 47, -168.6, baked('engine', 'wood')],
    ['labs/mechanics.html', 47.7, 166.2, { model: 'gears' }],
    [scene('engine'), 56, 145.5, baked('engine-layout', 'stone')],
    [scene('workshop'), 67.5, 168.8, { model: 'workbench' }],
    ['labs/watchmaker.html', 62.8, -157.4, baked('watch', 'wood')],
    [scene('pascaline'), 83.9, 172.4, baked('pascaline', 'wood')],
    [scene('strandbeest'), 71.4, -121.2, baked('strandbeest', 'sand')],
  ],
  birds: [
    ['pokazy/pszczola/index.html', -35.7, -95.7, baked('pszczola', 'meadow')],
    ['pokazy/pelikan/index.html', -31.6, -79, baked('pelikan', 'sand')],
    ['labs/birds.html', -49.4, -88.1, { model: 'group', soil: 'grass', bins: [['hen', -0.34, -0.1, 25, 0.62], ['mallard', 0.36, 0.34, -20, 0.55], ['pigeon', 0.3, -0.4, -50, 0.42]] }],
    ['labs/pigeon-beauty.html', -44.1, -56.5, baked('pigeon-fly', 'stone', { y: 0.35 })],
    ['labs/city-pigeon.html', -64.1, -73.4, baked('pigeon-peck', 'stone')],
    ['pokazy/golab/index.html', -57.2, -44.5, baked('golab-pokaz', 'stone')],
  ],
  animals: [
    ['labs/frogs.html', 17.3, -97.6, { model: 'group', soil: 'meadow', bins: [['common-frog', -0.26, 0.16, 25, 0.7], ['tree-frog', 0.4, -0.22, -30, 0.55]] }],
    ['labs/reptiles.html', 11.3, -114.1, { model: 'group', soil: 'sand', bins: [['chameleon', 0.16, -0.26, 60, 0.68], ['sand-lizard', -0.4, 0.06, 20, 0.58], ['slow-worm', 0.32, 0.5, 80, 0.5]] }],
    ['labs/rodents.html', 27.5, -124.8, { model: 'group', soil: 'litter', bins: [['squirrel', -0.3, -0.12, 25, 0.76], ['hamster', 0.36, 0.26, -30, 0.55]] }],
    ['labs/animal-genetics.html', 35.9, -100.6, baked('animal-genetics', 'meadow')],
    ['labs/life.html', 40.4, -81.6, baked('strider', 'grass')],
    ['labs/skin.html', 48.9, -110.6, { model: 'skin' }],
  ],
  people: [
    ['labs/gear.html', 28.7, 111.2, baked('lantern', 'stone')],
    ['labs/human.html', 37, 125.9, baked('bust', 'wood')],
    ['pokazy/czlowiek/index.html', 22.3, 127.1, baked('czlowiek', 'stone')],
    ['pokazy/twarz/index.html', 3.4, 130, baked('twarz', 'wood')],
    ['pokazy/krew/index.html', 13.7, 141.8, { model: 'blood' }],
    ['pokazy/mikroskop/index.html', 28.6, 146.7, { model: 'embryo' }],
  ],
  creatures: [
    ['labs/creator.html', 72.9, 7.6, baked('hosts', 'wood')],
    ['labs/zombies.html', 57.8, 48.9, { model: 'undead', kind: 'generator' }],
    ['labs/walkers.html', 41.8, 32.3, { model: 'undead', kind: 'walkers' }],
    ['labs/morgue.html', 42.1, 62.3, { model: 'undead', kind: 'morgue' }],
    ['pokazy/scp/index.html', 49.8, 84.3, { model: 'monsters', kind: 'cell' }],
    ['pokazy/fobie/index.html', 64.8, 76.5, { model: 'monsters', kind: 'window' }],
  ],
  pictures: [
    ['labs/pixel.html', -22.8, -159.5, { model: 'pixels' }],
    ['labs/art.html', -34, -177.1, { model: 'easel' }],
    ['labs/material-stack.html', -45.9, -160.9, { model: 'layers' }],
    ['labs/materials.html', -61.3, -157.3, baked('material-balls', 'stone')],
    ['labs/filters.html', -46.2, 174.6, { model: 'lenses' }],
  ],
  atoms: [
    ['labs/chem-models.html', 15.1, 25.3, { model: 'glassware', kind: 'distil' }],
    ['labs/chemistry.html', -3, 31.7, { model: 'glassware', kind: 'lab' }],
    ['labs/chem-play.html', -5, 50.7, { model: 'glassware', kind: 'play' }],
    ['labs/atoms.html', 9.4, 52.9, { model: 'atom' }],
    [scene('accelerator'), 22.7, 41.8, baked('accelerator', 'stone')],
  ],
  interface: [
    ['labs/trees.html', -29, 94.1, { model: 'skill-tree' }],
    ['labs/gameui.html', -18.7, 108.9, { model: 'screen', kind: 'hud' }],
    ['labs/graphics.html', -24.5, 126.2, { model: 'screen', kind: 'options' }],
    ['labs/randomness.html', -40.5, 133, { model: 'dice' }],
    ['labs/blackjack.html', -39.2, 112.4, { model: 'cards' }],
  ],
  sound: [
    ['labs/sound-effects.html', 10.2, -143.7, { model: 'sound', kind: 'effects' }],
    ['labs/sound.html', 26.3, -159.8, { model: 'sound', kind: 'music' }],
    ['labs/sound-speech.html', 24.5, -178.6, { model: 'sound', kind: 'speech' }],
    ['labs/lang.html', 12.3, -159, { model: 'letters', kind: 'language' }],
    ['labs/img.html', 9.9, -176.3, { model: 'letters', kind: 'images' }],
  ],
  film: [
    ['pokazy/kreska/index.html', -60.3, -10.6, { model: 'kreska' }],
    ['pokazy/miod-i-sruby/index.html', -46.3, 0.9, baked('miod-i-sruby', 'wood')],
    ['labs/film-studio.html', -32.8, -16.7, baked('studio', 'dark')],
    ['labs/film-camera.html', -30.9, 1.5, baked('camera', 'dark')],
    ['pokazy/siedem-sposobow/index.html', -31.2, 19.9, baked('siedem-sposobow')],
    ['pokazy/swiat-z-funkcji/index.html', -14.6, 15.7, baked('swiat-z-funkcji', 'sand')],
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
