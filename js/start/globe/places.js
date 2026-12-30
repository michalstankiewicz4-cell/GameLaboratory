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
    ['labs/vehicles-space.html', 2.2, 57.3, baked('codewing', 'dark')],
    ['labs/vehicles-land.html', -1, 35.4, baked('polonez', 'dark')],
    ['labs/vehicles-water.html', -13.5, 53.9, baked('blyskawica', null, { y: -0.045 })],
    [scene('harbour'), -8.5, 75.9, { model: 'harbour' }],
    ['labs/structures.html', -24.6, 70.1, baked('super300', null, { y: -0.2 })],
  ],
  space: [
    ['labs/scale.html', 48.2, -37.6, { model: 'scale' }],
    ['labs/bodies.html', 52.9, -66.9, { model: 'saturn' }],
    ['labs/systems.html', 71.4, -94.8, { model: 'orrery' }],
    ['pokazy/ziemia/index.html', 68.7, -51.8, { model: 'earth' }],
    ['labs/effects.html', 61.5, -18.3, { model: 'blast' }],
    ['labs/buildings.html', 65.6, 19.6, baked('base', 'mars')],
    ['labs/surface.html', 77.9, -6.9, baked('scout', 'mars')],
  ],
  rockets: [
    ['labs/orbital-rocket.html', 48.6, 61.6, baked('orbital-rocket', 'stone')],
    ['labs/sounding-rocket.html', 31.8, 64.9, baked('sounding-rocket', 'grass')],
    ['labs/rocket.html', 31.3, 46.7, baked('rocket', 'grass')],
    ['labs/fireworks.html', 16.8, 47, { model: 'fireworks', y: -0.045 }],
    ['labs/effects-land.html', 23.7, 30.3, { model: 'campfire' }],
  ],
  landscapes: [
    ['labs/water.html', 4.8, -12, { model: 'wave' }],
    ['labs/land.html', -2.3, 3.5, { model: 'mountain' }],
    ['kraina-wulkanu/index.html', 12, 6, { model: 'volcano', size: 575 }],
    ['pokazy/billboard/index.html', 31.1, 5.2, { model: 'billboard' }],
    ['labs/caves.html', 35.8, -17, { model: 'cave' }],
    ['labs/look.html', 22.2, -7.5, { model: 'weather' }],
    ['pokazy/skraj-lasu/index.html', 22, -25.9, { model: 'forest' }],
    ['pokazy/pikselowy-spacer/index.html', 7.8, -29.8, { model: 'hero' }],
  ],
  city: [
    ['labs/interiors.html', 55, 145.3, { model: 'room', kind: 'living' }],
    ['labs/streets.html', 41.4, 118.6, { model: 'city', kind: 'street' }],
    ['labs/city.html', 45.7, 95.8, { model: 'city', kind: 'city' }],
    [scene('tornadoWarsaw'), 61.3, 83.8, { model: 'tornado' }],
    ['labs/building-materials.html', 72.3, 108.6, baked('masonry', 'grass')],
    [scene('tiledRoom'), 57.3, 110.3, { model: 'room', kind: 'tiles' }],
  ],
  scrap: [
    ['labs/items.html', -11.1, 169, baked('items', 'dark')],
    [scene('junkyard'), -24.8, 162.9, baked('junkyard', 'dark')],
    [scene('tippingSite'), -34.6, -174.2, baked('garbage', 'dark')],
    ['labs/war.html', -19.1, -175.1, { model: 'war' }],
  ],
  plants: [
    ['pokazy/dab/index.html', -17.9, -77, baked('dab', 'grass')],
    ['labs/oak-beauty.html', -34.5, -81.4, baked('oak-beauty', 'meadow')],
    ['labs/oak.html', -25.6, -96.3, baked('oak', 'litter')],
    ['labs/biology.html', -39.5, -104.7, baked('birch', 'meadow')],
    ['labs/plants.html', -35.9, -132.4, baked('plants', 'sand')],
    ['labs/genetics.html', -25.2, -114, { model: 'helix' }],
    [scene('genetics'), -12.8, -105.9, baked('dna-plants', 'meadow')],
    ['labs/terrarium.html', -7.2, -119.8, { model: 'terrarium', soil: 'wood' }],
  ],
  geology: [
    ['labs/rocks.html', 24.5, 179.2, baked('rocks', 'grass')],
    ['labs/minerals.html', 8, 163.8, baked('agate', 'wood')],
    [scene('stoneCut'), 12.4, 149.2, baked('stone-saw', 'stone')],
    ['labs/blocks.html', 24, 159.2, { model: 'blocks' }],
  ],
  machines: [
    ['labs/forge.html', 21.8, -126.2, { model: 'forge', soil: 'dark' }],
    ['labs/engine.html', 9.9, -145.7, baked('engine', 'wood')],
    ['labs/mechanics.html', 23.5, -159.7, { model: 'gears' }],
    [scene('engine'), 5.7, -166.8, baked('engine-layout', 'stone')],
    [scene('workshop'), -8.5, -153.9, { model: 'workbench' }],
    ['labs/watchmaker.html', -4, -137.3, baked('watch', 'wood')],
    [scene('pascaline'), -18.8, -138.5, baked('pascaline', 'wood')],
    [scene('strandbeest'), -27.5, -154.5, baked('strandbeest', 'sand')],
  ],
  birds: [
    ['pokazy/pszczola/index.html', 29, -72.6, baked('pszczola', 'meadow')],
    ['pokazy/pelikan/index.html', 10, -73.9, baked('pelikan', 'sand')],
    ['labs/birds.html', 17.3, -89.8, { model: 'group', soil: 'grass', bins: [['hen', -0.34, -0.1, 25, 0.62], ['mallard', 0.36, 0.34, -20, 0.55], ['pigeon', 0.3, -0.4, -50, 0.42]] }],
    ['labs/pigeon-beauty.html', 30.6, -109.2, baked('pigeon-fly', 'stone', { y: 0.35 })],
    ['labs/city-pigeon.html', 52.1, -102.1, baked('pigeon-peck', 'stone')],
    ['pokazy/golab/index.html', 31.6, -90.6, baked('golab-pokaz', 'stone')],
  ],
  animals: [
    ['labs/frogs.html', -20.9, 32, { model: 'group', soil: 'meadow', bins: [['common-frog', -0.26, 0.16, 25, 0.7], ['tree-frog', 0.4, -0.22, -30, 0.55]] }],
    ['labs/reptiles.html', -31.7, 19.5, { model: 'group', soil: 'sand', bins: [['chameleon', 0.16, -0.26, 60, 0.68], ['sand-lizard', -0.4, 0.06, 20, 0.58], ['slow-worm', 0.32, 0.5, 80, 0.5]] }],
    ['labs/rodents.html', -9.6, 19.8, { model: 'group', soil: 'litter', bins: [['squirrel', -0.3, -0.12, 25, 0.76], ['hamster', 0.36, 0.26, -30, 0.55]] }],
    ['labs/animal-genetics.html', -21.6, 4.4, baked('animal-genetics', 'meadow')],
    ['labs/life.html', -28.3, -10.9, baked('strider', 'grass')],
    ['labs/skin.html', -39.8, 1.9, { model: 'skin' }],
  ],
  people: [
    ['labs/gear.html', -66.8, 1.2, baked('lantern', 'stone')],
    ['labs/human.html', -54.2, 20.2, baked('bust', 'wood')],
    ['pokazy/czlowiek/index.html', -65.1, 40.8, baked('czlowiek', 'stone')],
    ['pokazy/twarz/index.html', -52.7, 59.4, baked('twarz', 'wood')],
    ['pokazy/krew/index.html', -72.7, 81.6, { model: 'blood' }],
    ['pokazy/mikroskop/index.html', -57.7, 92.1, { model: 'embryo' }],
  ],
  creatures: [
    ['labs/creator.html', -68.4, -73.9, baked('hosts', 'wood')],
    ['labs/zombies.html', -61.8, -39.8, { model: 'undead', kind: 'generator' }],
    ['labs/walkers.html', -51.6, -69.8, { model: 'undead', kind: 'walkers' }],
    ['labs/morgue.html', -43.4, -47.5, { model: 'undead', kind: 'morgue' }],
    ['pokazy/scp/index.html', -31.6, -36.8, { model: 'monsters', kind: 'cell' }],
    ['pokazy/fobie/index.html', -48.3, -24.7, { model: 'monsters', kind: 'window' }],
  ],
  pictures: [
    ['labs/pixel.html', -11.3, -29.5, { model: 'pixels' }],
    ['labs/art.html', -3, -44.5, { model: 'easel' }],
    ['labs/material-stack.html', -21.2, -57.6, { model: 'layers' }],
    ['labs/materials.html', -4.5, -61.4, baked('material-balls', 'stone')],
    ['labs/filters.html', 10.6, -53.4, { model: 'lenses' }],
  ],
  atoms: [
    ['labs/chem-models.html', 3.4, 113.2, { model: 'glassware', kind: 'distil' }],
    ['labs/chemistry.html', 14.5, 126.4, { model: 'glassware', kind: 'lab' }],
    ['labs/chem-play.html', 15.5, 103.5, { model: 'glassware', kind: 'play' }],
    ['labs/atoms.html', -0.9, 93.5, { model: 'atom' }],
    [scene('accelerator'), 12.6, 88, baked('accelerator', 'stone')],
  ],
  interface: [
    ['labs/trees.html', -84.2, -156.9, { model: 'skill-tree' }],
    ['labs/gameui.html', -70.2, -136.5, { model: 'screen', kind: 'hud' }],
    ['labs/graphics.html', -70.2, 154.5, { model: 'screen', kind: 'options' }],
    ['labs/randomness.html', -51.1, 156.2, { model: 'dice' }],
    ['labs/blackjack.html', -59.5, -173.2, { model: 'cards' }],
  ],
  sound: [
    ['labs/sound-effects.html', -54, 126.8, { model: 'sound', kind: 'effects' }],
    ['labs/sound.html', -34.3, 112.5, { model: 'sound', kind: 'music' }],
    ['labs/sound-speech.html', -21.2, 104.1, { model: 'sound', kind: 'speech' }],
    ['labs/lang.html', -23.4, 124.7, { model: 'letters', kind: 'language' }],
    ['labs/img.html', -38.9, 137.9, { model: 'letters', kind: 'images' }],
  ],
  film: [
    ['pokazy/kreska/index.html', 40.4, -170.3, { model: 'kreska' }],
    ['pokazy/miod-i-sruby/index.html', 53, -153.4, baked('miod-i-sruby', 'wood')],
    ['labs/film-studio.html', 47.8, 172.5, baked('studio', 'dark')],
    ['labs/film-camera.html', 65.1, -172.5, baked('camera', 'dark')],
    ['pokazy/siedem-sposobow/index.html', 60.6, -131, baked('siedem-sposobow')],
    ['pokazy/swiat-z-funkcji/index.html', 41.7, -135.2, baked('swiat-z-funkcji', 'sand')],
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
