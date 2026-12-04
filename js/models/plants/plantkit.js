// PlantKit: procedural plants at real scale (metres, y up, the base at the origin) — trees, palms and shrubs grown from
// a seed by species rules (trunk, branch whorls or limbs, twigs), dressed with bark and foliage drawn on canvases (no
// image files), and moved by the wind in the vertex shader (the trunk bends with height, leaves flutter).
//  SPECIES                      what each plant is (botanical name, heights, biomes) — sources in docs/labs/plants.md
//  growPlant(id, { seed, size }) → { bark, leaf: BufferGeometry, height, radius, crown } (merged, one per material)
//  plantMaterials(id, wind)     bark and foliage materials (+ shadow-casting depth materials) sharing the wind uniforms
//  windUniforms()               uWind (strength 0..1.5), uWindDir (xz), uTime, uSeason (0 summer … 1 autumn)
// Every vertex carries aWind = (sway in metres per unit wind, flutter 0..1, phase); the same attribute drives the
// impostors' baking (none) and the shadow pass (same sway), so shadows move with the trees.
import * as THREE from '../../../vendor/three/three.module.js';

import { lcg as rng } from '../../core/rng.js';   // generator z ziarnem (js/core/rng.js)
import { translucent } from '../../render/translucency.js';
export { rng };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* ---------------- species ---------------- */
// leaf: which canvas foliage; bark: which canvas bark; deciduous: autumn colours; heights in metres (mature trees)
export const SPECIES = {
  spruce: { name: 'Norway spruce', latin: 'Picea abies', kind: 'conifer', height: [18, 32], biomes: ['temperate', 'taiga', 'alpine'], leaf: 'spruce', bark: 'spruce', note: 'Conical crown of whorled branches that droop and turn up at the tips; the commonest tree of northern and mountain forests.' },
  pine: { name: 'Scots pine', latin: 'Pinus sylvestris', kind: 'conifer', height: [15, 28], biomes: ['temperate', 'plains', 'taiga', 'alpine', 'wetland'], leaf: 'pine', bark: 'pine', note: 'Tall bare trunk, grey-brown and furrowed below, thin orange flaking bark above; an irregular, flat-topped crown of needle tufts.' },
  birch: { name: 'Silver birch', latin: 'Betula pendula', kind: 'broadleaf', deciduous: true, height: [14, 24], biomes: ['temperate', 'plains', 'taiga', 'steppe', 'wetland'], leaf: 'birch', bark: 'birch', note: 'White bark with black lenticels, dark and fissured at the base; ascending branches with hanging twigs.' },
  oak: { name: 'Pedunculate oak', latin: 'Quercus robur', kind: 'broadleaf', deciduous: true, height: [16, 28], biomes: ['plains', 'temperate', 'steppe'], leaf: 'oak', bark: 'oak', note: 'Short massive trunk dividing into a few heavy limbs; a broad, open, rounded crown of lobed leaves; deeply furrowed grey bark.' },
  palm: { name: 'Date palm', latin: 'Phoenix dactylifera', kind: 'palm', height: [12, 22], biomes: ['desert', 'savanna'], leaf: 'frond', bark: 'palm', note: 'A single trunk patterned by old leaf bases; a crown of 20–30 pinnate fronds 4–6 m long, the old ones hanging dry below.' },
  acacia: { name: 'Umbrella thorn acacia', latin: 'Vachellia tortilis', kind: 'broadleaf', height: [5, 11], biomes: ['desert', 'savanna'], leaf: 'acacia', bark: 'acacia', note: 'A short trunk splitting into ascending limbs that end in a wide, flat, umbrella-shaped crown of tiny leaflets.' },
  juniper: { name: 'Common juniper', latin: 'Juniperus communis', kind: 'shrub', height: [1.5, 4], biomes: ['temperate', 'plains', 'taiga', 'tundra', 'alpine'], leaf: 'juniper', bark: 'juniper', note: 'An evergreen shrub of several stems, columnar or spreading, with prickly blue-green needles; on heaths and dry slopes.' },
  saltbush: { name: 'Desert saltbush', latin: 'Atriplex sp.', kind: 'shrub', height: [0.6, 1.4], biomes: ['desert', 'savanna'], leaf: 'saltbush', bark: 'acacia', note: 'A low, rounded grey-green bush of small fleshy leaves; tolerates salt and drought.' },
};
// krzewy, krzewinki, paprocie, trawy kępowe i kaktusy (etap 4, 0.105.0)
Object.assign(SPECIES, {
  hazel: { name: 'Common hazel', latin: 'Corylus avellana', kind: 'shrub', deciduous: true, height: [3, 6], biomes: ['temperate', 'plains'], leaf: 'hazel', bark: 'hazel', note: 'A shrub of many straight stems from one base, arching outwards; smooth, shiny grey-brown bark with pale lenticels; round, doubly toothed leaves. Forest edges and understorey.' },
  hawthorn: { name: 'Common hawthorn', latin: 'Crataegus monogyna', kind: 'shrub', deciduous: true, height: [3, 7], biomes: ['plains', 'temperate', 'steppe'], leaf: 'hawthorn', bark: 'hawthorn', note: 'A dense, thorny shrub or small tree with a rounded crown; small, deeply lobed leaves and dark red haws in autumn. Hedges and field edges.' },
  blackthorn: { name: 'Blackthorn', latin: 'Prunus spinosa', kind: 'shrub', deciduous: true, height: [1.5, 4], biomes: ['plains', 'temperate', 'steppe'], leaf: 'blackthorn', bark: 'blackthorn', note: 'A low, dense thicket of dark, spiny stems; small oval leaves and blue-black sloes with a pale bloom. Spreads by suckers along hedges and edges.' },
  blueberry: { name: 'Bilberry', latin: 'Vaccinium myrtillus', kind: 'dwarf', deciduous: true, height: [0.2, 0.5], biomes: ['temperate', 'taiga', 'tundra', 'alpine', 'wetland'], leaf: 'blueberry', bark: null, note: 'A dwarf shrub of green, angled stems and small bright oval leaves, with dark blue berries; carpets the floor of conifer forests, red in autumn.' },
  heather: { name: 'Common heather', latin: 'Calluna vulgaris', kind: 'dwarf', height: [0.25, 0.6], biomes: ['temperate', 'taiga', 'tundra', 'alpine', 'wetland'], leaf: 'heather', bark: null, note: 'A low evergreen dwarf shrub of tiny scale-like leaves, covered in pale purple flower spikes in late summer; heaths and sandy pine woods.' },
  fern: { name: 'Bracken', latin: 'Pteridium aquilinum', kind: 'fern', deciduous: true, height: [0.6, 1.6], biomes: ['temperate', 'plains', 'taiga', 'alpine', 'wetland'], leaf: 'fern', bark: null, note: 'Large, finely divided fronds rising from creeping roots, held almost level; turns rust-brown in autumn. Forest floors, clearings and heaths.' },
  mugo: { name: 'Mountain pine', latin: 'Pinus mugo', kind: 'shrub', height: [1.5, 4], biomes: ['temperate', 'taiga', 'tundra', 'alpine'], leaf: 'pine', bark: 'mugo', note: 'A creeping pine: stems lie along the ground and turn up at the ends, forming a dense thicket in the subalpine belt above the forest.' },
  creosote: { name: 'Creosote bush', latin: 'Larrea tridentata', kind: 'shrub', height: [1, 3], biomes: ['desert'], leaf: 'creosote', bark: 'creosote', note: 'An open, vase-shaped shrub of many slender grey stems from the base; tiny dark olive, resinous leaflets and small yellow flowers. The commonest desert shrub.' },
  thornbush: { name: 'Desert thorn', latin: 'Lycium sp.', kind: 'shrub', height: [0.8, 2], biomes: ['desert', 'savanna'], leaf: 'thornbush', bark: 'thornbush', note: 'A tangled, spiny shrub of zigzag grey stems with sparse small fleshy leaves; drops them in drought.' },
  spinifex: { name: 'Spinifex', latin: 'Triodia sp.', kind: 'grass', height: [0.4, 1], biomes: ['desert'], leaf: 'spinifex', bark: null, note: 'A hummock grass: a dense dome of rolled, needle-sharp leaves, dying in the middle as it grows into a ring on sand and stony plains.' },
  saguaro: { name: 'Saguaro', latin: 'Carnegiea gigantea', kind: 'cactus', height: [4, 12], biomes: ['desert'], leaf: 'saguaro', bark: 'saguaro', note: 'A columnar cactus, ribbed and lined with spines; the first arms grow out and turn upwards after 75–100 years (some never grow any); white, waxy flowers at the tips from April to June.' },
  opuntia: { name: 'Prickly pear', latin: 'Opuntia sp.', kind: 'cactus', height: [0.8, 2.2], biomes: ['desert'], leaf: 'opuntia', bark: 'opuntia', note: 'A cactus of flat oval pads, one growing from the edge of another, dotted with areoles of spines; yellow flowers and red fruit on the pad rims.' },
});
// rośliny nowych biomów (0.150.0): tajga i góry, tundra i mokradła, step, sawanna
Object.assign(SPECIES, {
  larch: { name: 'Siberian larch', latin: 'Larix sibirica', kind: 'conifer', deciduous: true, height: [20, 40], biomes: ['taiga', 'alpine'], leaf: 'larch', bark: 'larch', note: 'A deciduous conifer: a narrow, airy conical crown of level branches turning up at the tips, soft light green needles in rosettes on short shoots, golden in autumn before they fall; red-brown, deeply furrowed bark.' },
  dwarfbirch: { name: 'Dwarf birch', latin: 'Betula nana', kind: 'dwarf', deciduous: true, height: [0.3, 1], biomes: ['tundra', 'wetland'], leaf: 'dwarfbirch', bark: 'dwarfbirch', note: 'A low, spreading shrub of thin red-brown stems with small round, scalloped, glossy leaves; bright red and orange in autumn. Tundra, bogs and moorland.' },
  stipa: { name: 'Feather grass', latin: 'Stipa pennata', kind: 'grass', height: [0.4, 1], biomes: ['steppe'], leaf: 'stipa', bark: null, note: 'A tussock of narrow rolled grey-green leaves; in early summer long feathery, silvery awns (25–40 cm) wave over it — the silver of the steppe in the wind.' },
  baobab: { name: 'Baobab', latin: 'Adansonia digitata', kind: 'broadleaf', deciduous: true, height: [8, 25], biomes: ['savanna'], leaf: 'baobab', bark: 'baobab', note: 'A massive, bottle-shaped trunk (often 5–10 m across) of smooth grey bark, with a sparse crown of thick, crooked branches like roots; palmate leaves of 5–7 leaflets, bare most of the dry season.' },
  coconut: { name: 'Coconut palm', latin: 'Cocos nucifera', kind: 'palm', height: [15, 28], biomes: ['tropical'], leaf: 'coconut', bark: 'coconut', note: 'A slender, grey, ringed trunk, often curving and leaning towards the sea; a crown of 25–30 feather leaves 4–6 m long, their leaflets hanging, and clusters of coconuts beneath.' },
  banana: { name: 'Banana', latin: 'Musa acuminata', kind: 'herb', height: [3, 6], biomes: ['tropical'], leaf: 'banana', bark: 'banana', note: 'A giant herb, not a tree: a false stem of rolled leaf sheaths and a crown of huge paddle leaves 2–3 m long, torn into strips by the wind; young shoots grow around the base.' },
  treefern: { name: 'Tree fern', latin: 'Cyathea sp.', kind: 'fern', height: [3, 9], biomes: ['tropical'], leaf: 'fern', bark: 'treefern', note: 'A fern with a trunk: a slender stem of matted roots and old frond bases, topped by a shuttlecock of finely divided fronds 2–4 m long arching out.' },
  kapok: { name: 'Kapok tree', latin: 'Ceiba pentandra', kind: 'broadleaf', height: [30, 55], biomes: ['tropical'], leaf: 'baobab', bark: 'kapok', note: 'An emergent of the rainforest: a straight grey trunk on tall plank buttresses, bare to high up, and a wide, flat-topped crown of near-level branches in tiers, with palmate leaves.' },
  reed: { name: 'Common reed', latin: 'Phragmites australis', kind: 'grass', deciduous: true, height: [1.5, 4], biomes: ['wetland'], leaf: 'reed', bark: null, note: 'Dense stands of tall hollow stems with long, flat, grey-green leaves, topped by a purplish-brown, silky plume; straw-coloured in autumn and winter. Shores, marshes and fens.' },
});
export const SPECIES_IDS = Object.keys(SPECIES);

/* ---------------- canvas textures ---------------- */
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, repeat) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
function stroke(g, x0, y0, x1, y1, w, col) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }

// Foliage cards: v (the canvas y, top = 0) runs along the twig from its base (bottom of the canvas) to its tip (top).
const LEAF_DRAW = {
  spruce(g, W, H, r) {                                                  // a hanging spray: twig, side twigs, dense short needles
    const twig = (x0, y0, x1, y1, n) => {
      stroke(g, x0, y0, x1, y1, 3, '#3b2a1c');
      for (let i = 0; i < n; i++) {
        const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, a = Math.atan2(y1 - y0, x1 - x0);
        for (const s of [-1, 1]) for (let q = 0; q < 2; q++) {
          const b = a + s * (0.8 + r() * 0.9), L = 14 + r() * 12;
          stroke(g, x, y, x + Math.cos(b) * L, y + Math.sin(b) * L, 4, hsl(105 + r() * 25, 30 + r() * 15, 12 + r() * 12));
        }
      }
    };
    for (let k = 0; k < 3; k++) {
      const x = W * (0.3 + 0.2 * k), sway = (r() - 0.5) * 60;
      twig(x, H * 0.98, x + sway, H * 0.05, 120);
      for (let j = 1; j < 12; j++) { const y = H * (0.97 - j * 0.075), s = j % 2 ? 1 : -1, wd = (60 + r() * 50) * (1 - j / 14); twig(x + sway * (1 - y / H), y, x + sway * (1 - y / H) + s * wd, y - 50 - r() * 40, 30); }
    }
  },
  pine(g, W, H, r) {                                                    // tufts of long needles in pairs at the twig ends
    for (let k = 0; k < 14; k++) {
      const x = W * (0.15 + r() * 0.7), y = H * (0.12 + r() * 0.72);
      stroke(g, W / 2, H, x, y, 5, '#4a3524');
      for (let i = 0; i < 90; i++) {
        const a = -Math.PI / 2 + (r() - 0.5) * 3.0, L = 36 + r() * 46;
        stroke(g, x, y, x + Math.cos(a) * L, y + Math.sin(a) * L * 0.9, 3.2, hsl(110 + r() * 25, 26 + r() * 12, 16 + r() * 14));
      }
    }
  },
  birch(g, W, H, r) {                                                   // hanging twigs with small ovate leaves
    for (let k = 0; k < 11; k++) {
      let x = W * (0.06 + k * 0.088 + (r() - 0.5) * 0.04), y = H * (0.02 + r() * 0.1);
      const n = 24 - Math.floor(r() * 8);
      for (let s = 0; s < n; s++) {
        const nx = x + (r() - 0.5) * 12, ny = y + H / 26;
        stroke(g, x, y, nx, ny, 1.6, '#3a3128'); x = nx; y = ny;
        for (const side of [-1, 1]) for (let q = 0; q < 2; q++) {
          g.save(); g.translate(x + side * (8 + q * 7), y + 4 + q * 6); g.rotate(side * 0.6 + (r() - 0.5) * 0.8);
          g.fillStyle = hsl(78 + r() * 22, 40 + r() * 20, 24 + r() * 18); g.beginPath(); g.ellipse(0, 0, 8, 12, 0, 0, 7); g.fill(); g.restore();
        }
      }
    }
  },
  oak(g, W, H, r) {                                                     // clusters of lobed leaves
    for (let i = 0; i < 420; i++) {
      const x = W * (0.06 + r() * 0.88), y = H * (0.06 + r() * 0.88), a = r() * 6.28, L = 26 + r() * 16;
      const dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.46) ** 2) continue;
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = hsl(80 + r() * 20, 30 + r() * 18, 18 + r() * 14);
      for (let l = 0; l < 4; l++) { g.beginPath(); g.ellipse(0, -L * 0.45 + l * L * 0.3, L * (0.22 + 0.06 * (l % 2)), L * 0.2, 0, 0, 7); g.fill(); }
      g.beginPath(); g.ellipse(0, 0, L * 0.18, L * 0.62, 0, 0, 7); g.fill(); g.restore();
    }
  },
  acacia(g, W, H, r) {                                                  // feathery twigs of tiny leaflets
    for (let k = 0; k < 34; k++) {
      const x0 = W * (0.1 + r() * 0.8), y0 = H * (0.1 + r() * 0.8), a = r() * 6.28, L = 70 + r() * 70;
      for (let i = 0; i < 24; i++) {
        const t = i / 24, x = x0 + Math.cos(a) * L * t, y = y0 + Math.sin(a) * L * t;
        for (const s of [-1, 1]) for (let q = 1; q <= 2; q++) { g.fillStyle = hsl(70 + r() * 20, 25 + r() * 15, 22 + r() * 14); g.beginPath(); g.ellipse(x + Math.cos(a + s * 1.57) * 6 * q, y + Math.sin(a + s * 1.57) * 6 * q, 5, 3.5, a, 0, 7); g.fill(); }
      }
    }
  },
  juniper(g, W, H, r) {
    for (let i = 0; i < 2600; i++) {
      const x = W * (0.05 + r() * 0.9), y = H * (0.05 + r() * 0.9), dx = x - W / 2, dy = y - H / 2;
      if (dx * dx + dy * dy > (W * 0.47) ** 2) continue;
      const a = r() * 6.28, L = 10 + r() * 10;
      stroke(g, x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, 3.4, hsl(130 + r() * 30, 14 + r() * 14, 22 + r() * 14));
    }
  },
  saltbush(g, W, H, r) {
    for (let i = 0; i < 1500; i++) {
      const x = W * (0.05 + r() * 0.9), y = H * (0.05 + r() * 0.9), dx = x - W / 2, dy = y - H / 2;
      if (dx * dx + dy * dy > (W * 0.46) ** 2) continue;
      g.fillStyle = hsl(85 + r() * 25, 10 + r() * 10, 42 + r() * 16); g.beginPath(); g.ellipse(x, y, 4 + r() * 3, 3 + r() * 2, r() * 3, 0, 7); g.fill();
    }
  },
  hazel(g, W, H, r) {                                                   // sprays of round, toothed leaves
    for (let i = 0; i < 230; i++) {
      const x = W * (0.08 + r() * 0.84), y = H * (0.08 + r() * 0.84), L = 22 + r() * 14, dx = W / 2 - x, dy = H / 2 - y;
      if (dx * dx + dy * dy > (W * 0.45) ** 2) continue;
      g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = hsl(82 + r() * 18, 36 + r() * 16, 20 + r() * 16);
      g.beginPath(); for (let a = 0; a <= 6.3; a += 0.25) { const rr = L * (0.5 + 0.06 * (Math.round(a * 4) % 2)) * (1 - 0.25 * Math.max(0, Math.sin(a))); g.lineTo(Math.cos(a) * rr * 0.9, Math.sin(a) * rr); } g.fill();
      g.strokeStyle = hsl(80, 30, 32, 0.6); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, L * 0.5); g.lineTo(0, -L * 0.45); g.stroke(); g.restore();
    }
  },
  hawthorn(g, W, H, r) {                                                // small lobed leaves, twigs with thorns, a few dark red haws
    for (let k = 0; k < 18; k++) { const x = W * (0.1 + r() * 0.8), y = H * (0.1 + r() * 0.8), a = r() * 6.28; stroke(g, x, y, x + Math.cos(a) * 60, y + Math.sin(a) * 60, 2.4, '#3b3029'); }
    for (let i = 0; i < 520; i++) {
      const x = W * (0.06 + r() * 0.88), y = H * (0.06 + r() * 0.88), dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.46) ** 2) continue;
      const L = 11 + r() * 7; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = hsl(90 + r() * 25, 32 + r() * 18, 18 + r() * 14);
      for (const [ox, oy, s] of [[0, -L * 0.45, 0.32], [-L * 0.3, -L * 0.1, 0.28], [L * 0.3, -L * 0.1, 0.28], [-L * 0.22, L * 0.25, 0.24], [L * 0.22, L * 0.25, 0.24]]) { g.beginPath(); g.ellipse(ox, oy, L * s, L * s * 0.8, 0, 0, 7); g.fill(); }
      g.restore();
    }
    for (let i = 0; i < 46; i++) { const x = W * (0.15 + r() * 0.7), y = H * (0.15 + r() * 0.7); g.fillStyle = hsl(355 + r() * 8, 65, 26 + r() * 10); g.beginPath(); g.arc(x, y, 4 + r() * 2, 0, 7); g.fill(); }
  },
  blackthorn(g, W, H, r) {                                              // dark spiny twigs, small oval leaves, blue-black sloes
    for (let k = 0; k < 26; k++) { let x = W * (0.1 + r() * 0.8), y = H * (0.1 + r() * 0.8); for (let s = 0; s < 4; s++) { const a = r() * 6.28, nx = x + Math.cos(a) * 34, ny = y + Math.sin(a) * 34; stroke(g, x, y, nx, ny, 2.6, '#241c1a'); stroke(g, nx, ny, nx + Math.cos(a + 0.9) * 12, ny + Math.sin(a + 0.9) * 12, 1.4, '#241c1a'); x = nx; y = ny; } }
    for (let i = 0; i < 700; i++) {
      const x = W * (0.06 + r() * 0.88), y = H * (0.06 + r() * 0.88), dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.46) ** 2) continue;
      g.fillStyle = hsl(85 + r() * 25, 28 + r() * 16, 17 + r() * 12); g.beginPath(); g.ellipse(x, y, 4 + r() * 3, 8 + r() * 4, r() * 6.28, 0, 7); g.fill();
    }
    for (let i = 0; i < 40; i++) { const x = W * (0.15 + r() * 0.7), y = H * (0.15 + r() * 0.7); g.fillStyle = hsl(235 + r() * 15, 25, 22 + r() * 8); g.beginPath(); g.arc(x, y, 5 + r() * 2, 0, 7); g.fill(); g.fillStyle = 'rgba(190,200,220,0.35)'; g.beginPath(); g.arc(x - 1.5, y - 1.5, 2.5, 0, 7); g.fill(); }
  },
  blueberry(g, W, H, r) {                                               // green angled stems, small bright oval leaves, a few dark blue berries
    for (let k = 0; k < 40; k++) { const x = W * (0.1 + r() * 0.8), y = H * (0.1 + r() * 0.8), a = r() * 6.28; stroke(g, x, y, x + Math.cos(a) * 40, y + Math.sin(a) * 40, 2, hsl(100, 40, 28)); }
    for (let i = 0; i < 900; i++) {
      const x = W * (0.06 + r() * 0.88), y = H * (0.06 + r() * 0.88), dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.46) ** 2) continue;
      g.fillStyle = hsl(95 + r() * 20, 45 + r() * 15, 26 + r() * 14); g.beginPath(); g.ellipse(x, y, 4 + r() * 2, 7 + r() * 3, r() * 6.28, 0, 7); g.fill();
    }
    for (let i = 0; i < 60; i++) { const x = W * (0.12 + r() * 0.76), y = H * (0.12 + r() * 0.76); g.fillStyle = hsl(232 + r() * 12, 35, 18 + r() * 8); g.beginPath(); g.arc(x, y, 3.5 + r() * 1.5, 0, 7); g.fill(); }
  },
  heather(g, W, H, r) {                                                 // fine scale-leaved shoots, pale purple flower spikes at the tips
    for (let k = 0; k < 120; k++) {
      const x = W * (0.08 + r() * 0.84), y0 = H * (0.95 - r() * 0.15), y1 = H * (0.1 + r() * 0.4), sway = (r() - 0.5) * 40;
      for (let i = 0; i < 26; i++) { const t = i / 26, xx = x + sway * t, yy = y0 + (y1 - y0) * t; stroke(g, xx, yy, xx + (r() - 0.5) * 10, yy - 6, 2.4, hsl(110 + r() * 30, 22 + r() * 14, 16 + r() * 12)); }
      for (let i = 0; i < 9; i++) { const t = 0.75 + i / 36, xx = x + sway * t, yy = y0 + (y1 - y0) * t; g.fillStyle = hsl(300 + r() * 20, 30 + r() * 20, 48 + r() * 14); g.beginPath(); g.arc(xx + (r() - 0.5) * 6, yy, 2.6, 0, 7); g.fill(); }
    }
  },
  fern(g, W, H, r) {                                                    // one bipinnate frond: rachis up the middle, pinnae with pinnules
    const cx = W / 2; stroke(g, cx, H, cx, H * 0.02, 4, '#5b6b30');
    for (let y = H * 0.9; y > H * 0.04; y -= 18) {
      const t = 1 - y / H, L = W * 0.46 * Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.92) + 6;
      for (const s of [-1, 1]) {
        const ex = cx + s * L, ey = y - L * 0.35; stroke(g, cx, y, ex, ey, 2.2, '#56682e');
        for (let q = 0.12; q < 1; q += 0.09) { const px = cx + (ex - cx) * q, py = y + (ey - y) * q, pl = (1 - q) * 14 + 4; for (const s2 of [-1, 1]) { g.fillStyle = hsl(85 + r() * 20, 40 + r() * 15, 24 + r() * 12); g.beginPath(); g.ellipse(px, py + s2 * pl * 0.5, 3, pl * 0.55, s * 0.4, 0, 7); g.fill(); } }
      }
    }
  },
  creosote(g, W, H, r) {                                                // thin grey twigs, tiny dark olive leaflets, small yellow flowers
    for (let k = 0; k < 30; k++) { const x = W * (0.1 + r() * 0.8), y = H * (0.1 + r() * 0.8), a = -1.57 + (r() - 0.5) * 1.6; stroke(g, x, y, x + Math.cos(a) * 70, y + Math.sin(a) * 70, 1.6, '#5e5a52'); }
    for (let i = 0; i < 1100; i++) {
      const x = W * (0.06 + r() * 0.88), y = H * (0.06 + r() * 0.88), dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.46) ** 2) continue;
      g.fillStyle = hsl(70 + r() * 20, 30 + r() * 15, 18 + r() * 10); g.beginPath(); g.ellipse(x, y, 2.4, 4.2, r() * 6.28, 0, 7); g.fill();
    }
    for (let i = 0; i < 50; i++) { g.fillStyle = hsl(50 + r() * 8, 85, 55); g.beginPath(); g.arc(W * (0.12 + r() * 0.76), H * (0.12 + r() * 0.76), 3, 0, 7); g.fill(); }
  },
  thornbush(g, W, H, r) {                                               // zigzag grey stems with thorns, sparse fleshy leaves
    for (let k = 0; k < 22; k++) { let x = W * (0.1 + r() * 0.8), y = H * (0.1 + r() * 0.8), a = r() * 6.28; for (let s = 0; s < 6; s++) { a += (s % 2 ? 0.7 : -0.7); const nx = x + Math.cos(a) * 26, ny = y + Math.sin(a) * 26; stroke(g, x, y, nx, ny, 2.2, '#6d665c'); stroke(g, nx, ny, nx + Math.cos(a + 1.5) * 9, ny + Math.sin(a + 1.5) * 9, 1.2, '#8a8070'); x = nx; y = ny; } }
    for (let i = 0; i < 300; i++) { const x = W * (0.08 + r() * 0.84), y = H * (0.08 + r() * 0.84), dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.45) ** 2) continue; g.fillStyle = hsl(90 + r() * 25, 22 + r() * 12, 30 + r() * 12); g.beginPath(); g.ellipse(x, y, 2.5, 6, r() * 6.28, 0, 7); g.fill(); }
  },
  spinifex(g, W, H, r) {                                                // a fan of rolled, needle-sharp blades from the base
    for (let i = 0; i < 260; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 2.4, L = H * (0.55 + r() * 0.4), x0 = W / 2 + (r() - 0.5) * W * 0.25;
      stroke(g, x0, H, x0 + Math.cos(a) * L, H + Math.sin(a) * L, 3, hsl(55 + r() * 30, 25 + r() * 20, 36 + r() * 18));
    }
  },
  saguaro(g, W, H, r) {                                                 // a crown of white flowers with yellow centres
    for (let i = 0; i < 9; i++) {
      const x = W * (0.2 + r() * 0.6), y = H * (0.2 + r() * 0.6);
      for (let p = 0; p < 7; p++) { const a = p / 7 * 6.28; g.fillStyle = hsl(50, 30, 90 + r() * 6); g.beginPath(); g.ellipse(x + Math.cos(a) * 13, y + Math.sin(a) * 13, 10, 6, a, 0, 7); g.fill(); }
      g.fillStyle = hsl(48, 80, 55); g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill();
    }
  },
  opuntia(g, W, H, r) {                                                 // one oval pad: green, areoles with spines; a few red fruits on the rim
    g.fillStyle = hsl(95, 32, 34); g.beginPath(); g.ellipse(W / 2, H / 2, W * 0.42, H * 0.47, 0, 0, 7); g.fill();
    const gr = g.createRadialGradient(W * 0.45, H * 0.4, 10, W / 2, H / 2, W * 0.48); gr.addColorStop(0, 'rgba(170,200,110,0.25)'); gr.addColorStop(1, 'rgba(20,40,10,0.35)'); g.fillStyle = gr; g.beginPath(); g.ellipse(W / 2, H / 2, W * 0.42, H * 0.47, 0, 0, 7); g.fill();
    for (let j = 0; j < 9; j++) for (let i = 0; i < 7; i++) {
      const x = W * (0.2 + i * 0.1 + (j % 2) * 0.05), y = H * (0.1 + j * 0.1), dx = (x - W / 2) / (W * 0.4), dy = (y - H / 2) / (H * 0.45); if (dx * dx + dy * dy > 1) continue;
      g.fillStyle = hsl(45, 40, 70); g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
      for (let s = 0; s < 3; s++) { const a = r() * 6.28; stroke(g, x, y, x + Math.cos(a) * 14, y + Math.sin(a) * 14, 1.2, 'rgba(235,225,190,0.9)'); }
    }
    for (let i = 0; i < 3; i++) { const a = -1.2 + i * 0.6; g.fillStyle = hsl(345, 65, 38); g.beginPath(); g.ellipse(W / 2 + Math.cos(a - 1.57) * W * 0.4, H / 2 + Math.sin(a - 1.57) * H * 0.44, 16, 22, a, 0, 7); g.fill(); }
  },
  frond(g, W, H, r) {                                                   // two pinnate fronds side by side: live (left half), dry (right half)
    for (const [x0, dead] of [[0, false], [W / 2, true]]) {
      const cx = x0 + W / 4;
      stroke(g, cx, H, cx, 0, 5, dead ? '#6b5233' : '#5d6b3a');
      for (let y = H * 0.97; y > H * 0.02; y -= 7) {
        const t = 1 - y / H, L = W * 0.24 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.95) + 4;
        for (const s of [-1, 1]) {
          const col = dead ? hsl(30 + r() * 10, 30 + r() * 15, 26 + r() * 14) : hsl(85 + r() * 20, 20 + r() * 14, 30 + r() * 12);
          stroke(g, cx, y, cx + s * L, y - L * 0.55, 3, col);
        }
      }
    }
  },
  larch(g, W, H, r) {                                                   // a twig with short shoots: rosettes of soft, light green needles
    for (let k = 0; k < 6; k++) {
      const x0 = W * (0.14 + 0.145 * k + (r() - 0.5) * 0.05), sway = (r() - 0.5) * 70;
      stroke(g, x0, H * 0.98, x0 + sway, H * 0.04, 3, '#5a3a26');
      for (let i = 0; i < 18; i++) {
        const t = 0.06 + i / 18 * 0.9, x = x0 + sway * t + (r() - 0.5) * 30, y = H * (0.98 - t * 0.94);
        g.fillStyle = '#4a3020'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
        for (let q = 0; q < 34; q++) { const a = r() * 6.28, L = 14 + r() * 16; stroke(g, x, y, x + Math.cos(a) * L, y + Math.sin(a) * L * 0.8, 2.4, hsl(88 + r() * 22, 42 + r() * 18, 34 + r() * 16)); }
      }
    }
  },
  dwarfbirch(g, W, H, r) {                                              // thin red-brown twigs, small round scalloped glossy leaves
    for (let k = 0; k < 30; k++) { const x = W * (0.1 + r() * 0.8), y = H * (0.1 + r() * 0.8), a = r() * 6.28; stroke(g, x, y, x + Math.cos(a) * 50, y + Math.sin(a) * 50, 2, '#5c2e22'); }
    for (let i = 0; i < 620; i++) {
      const x = W * (0.06 + r() * 0.88), y = H * (0.06 + r() * 0.88), dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.46) ** 2) continue;
      const L = 7 + r() * 4; g.fillStyle = hsl(95 + r() * 25, 38 + r() * 18, 18 + r() * 14);
      g.beginPath(); for (let a = 0; a <= 6.3; a += 0.4) { const rr = L * (0.92 + 0.12 * (Math.round(a * 2.5) % 2)); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill();
      g.fillStyle = 'rgba(255,255,240,0.18)'; g.beginPath(); g.arc(x - L * 0.3, y - L * 0.3, L * 0.3, 0, 7); g.fill();   // the glossy surface
    }
  },
  stipa(g, W, H, r) {                                                   // a tussock: narrow grey-green blades below, long feathery silvery awns arching over
    for (let i = 0; i < 160; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 1.4, L = H * (0.25 + r() * 0.2), x0 = W / 2 + (r() - 0.5) * W * 0.16;
      stroke(g, x0, H, x0 + Math.cos(a) * L, H + Math.sin(a) * L, 2.6, hsl(70 + r() * 25, 18 + r() * 12, 34 + r() * 14));
    }
    for (let k = 0; k < 34; k++) {
      const x0 = W / 2 + (r() - 0.5) * W * 0.12, side = r() < 0.5 ? -1 : 1, lean = side * (0.2 + r() * 0.9), L = H * (0.62 + r() * 0.34);
      let x = x0, y = H * 0.82, a = -Math.PI / 2 + lean * 0.35;
      stroke(g, x0, H, x, y, 2, hsl(60, 20, 40));
      for (let s = 0; s < 40; s++) {
        a += lean * 0.018; const nx = x + Math.cos(a) * L / 40, ny = y + Math.sin(a) * L / 40;
        if (nx < 4 || nx > W - 4 || ny < 4) break;
        const hw = 3 + 9 * Math.sin(Math.min(1, s / 34) * Math.PI);   // the feathery plume: fine silky hairs on both sides of the awn
        for (const q of [-1, 1]) stroke(g, nx, ny, nx + Math.cos(a + q * 1.3) * hw, ny + Math.sin(a + q * 1.3) * hw, 1.1, `rgba(${228 + r() * 20},${226 + r() * 20},${214 + r() * 20},0.55)`);
        stroke(g, x, y, nx, ny, 1.2, 'rgba(210,205,180,0.9)'); x = nx; y = ny;
      }
    }
  },
  baobab(g, W, H, r) {                                                  // palmate leaves: 5–7 leaflets from one point
    for (let k = 0; k < 16; k++) { const x = W * (0.12 + r() * 0.76), y = H * (0.12 + r() * 0.76), a = r() * 6.28; stroke(g, x, y, x + Math.cos(a) * 46, y + Math.sin(a) * 46, 2.6, '#6e5a4a'); }
    for (let i = 0; i < 70; i++) {
      const x = W * (0.1 + r() * 0.8), y = H * (0.1 + r() * 0.8), dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.44) ** 2) continue;
      const n = 5 + Math.floor(r() * 3), rot = r() * 6.28, L = 18 + r() * 10;
      for (let q = 0; q < n; q++) {
        const a = rot + (q - (n - 1) / 2) * 0.55; g.save(); g.translate(x + Math.cos(a) * L * 0.55, y + Math.sin(a) * L * 0.55); g.rotate(a + Math.PI / 2);
        g.fillStyle = hsl(85 + r() * 20, 36 + r() * 16, 22 + r() * 14); g.beginPath(); g.ellipse(0, 0, L * 0.18, L * 0.55, 0, 0, 7); g.fill(); g.restore();
      }
    }
  },
  reed(g, W, H, r) {                                                    // a few stems: long flat leaves angled out, a silky purplish-brown plume on top
    for (let k = 0; k < 5; k++) {
      const x0 = W * (0.14 + 0.18 * k + (r() - 0.5) * 0.06), lean = (r() - 0.5) * 50, top = H * (0.03 + r() * 0.12), px = (t) => x0 + lean * t * t;
      stroke(g, x0, H, px(1), top + H * 0.2, 4, hsl(65 + r() * 15, 28, 46));
      for (let j = 0; j < 7; j++) {
        const t = 0.18 + j * 0.1, y = H - (H - top) * t, side = j % 2 ? 1 : -1, L = 90 + r() * 70, a = -Math.PI / 2 + side * (0.5 + r() * 0.5), col = hsl(80 + r() * 25, 22 + r() * 12, 36 + r() * 12);
        g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = 9 + r() * 4; g.beginPath(); g.moveTo(px(t), y);
        g.quadraticCurveTo(px(t) + Math.cos(a) * L * 0.6, y + Math.sin(a) * L * 0.6, px(t) + Math.cos(a) * L + side * 30, y + Math.sin(a) * L * 0.5 + 40); g.stroke();
      }
      for (let i = 0; i < 140; i++) {                                   // the panicle: fine branches with silky spikelets, nodding
        const t = r(), y = top + H * 0.2 * t, x = px(1) + (r() - 0.5) * 34 * Math.sin(t * Math.PI) + lean * 0.15 * (1 - t);
        stroke(g, px(1), y + 6, x, y, 1.6, hsl(10 + r() * 25, 22 + r() * 18, 30 + r() * 18, 0.85));
      }
    }
  },
};
// tropiki (0.152.0)
Object.assign(LEAF_DRAW, {
  coconut(g, W, H, r) {                                                 // left half: a feather leaf with hanging leaflets; right half: a cluster of coconuts
    const cx = W / 4; stroke(g, cx, H, cx, 0, 5, '#7a7a3a');
    for (let y = H * 0.97; y > H * 0.02; y -= 9) {
      const t = 1 - y / H, L = W * 0.23 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.95) + 4;
      for (const s of [-1, 1]) stroke(g, cx, y, cx + s * L, y + L * 0.35, 3.2, hsl(75 + r() * 18, 45 + r() * 15, 32 + r() * 12));   // leaflets hang down from the rachis
    }
    for (let i = 0; i < 9; i++) {
      const x = W * (0.62 + r() * 0.26), y = H * (0.3 + r() * 0.4), rr = W * 0.05;
      g.fillStyle = hsl(60 + r() * 30, 40, 28 + r() * 10); g.beginPath(); g.ellipse(x, y, rr, rr * 1.15, r(), 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,220,0.15)'; g.beginPath(); g.arc(x - rr * 0.3, y - rr * 0.3, rr * 0.4, 0, 7); g.fill();
    }
  },
  banana(g, W, H, r) {                                                  // one paddle leaf: a pale midrib, fine parallel veins, torn into strips at the edges
    const cx = W / 2;
    for (let y = H * 0.99; y > H * 0.01; y -= 3) {
      const t = 1 - y / H, w = W * 0.47 * Math.sin(Math.min(1, t * 1.02) * Math.PI * 0.97) + 2;
      const tear = Math.floor(y / 20) % 7 === 0 && r() < 0.6;          // splits between the veins, from the edge in
      g.fillStyle = hsl(95 + r() * 8, 48, 30 + 4 * Math.sin(y * 0.6)); g.fillRect(cx - w, y, w * (tear ? 0.55 : 1), 3); g.fillRect(cx + (tear && r() < 0.5 ? w * 0.45 : 0), y, w * (tear ? 0.55 : 1), 3);
    }
    stroke(g, cx, H, cx, 0, 9, hsl(80, 30, 62));
  },
});
const LEAF_SIZE = { frond: [512, 1024], coconut: [512, 1024], banana: [256, 1024], fern: [512, 1024], spinifex: [512, 512], stipa: [512, 1024], reed: [512, 1024] };
const LEAF_OWN_OUTLINE = new Set(['frond', 'fern', 'spinifex', 'opuntia', 'saguaro', 'stipa', 'reed', 'coconut', 'banana']);   // drawn with their own outline: no round cut
const _leafTex = {};
export function leafTexture(kind) {
  if (_leafTex[kind]) return _leafTex[kind];
  const [W, H] = LEAF_SIZE[kind] || [512, 512], [c, g] = cnv(W, H);
  LEAF_DRAW[kind](g, W, H, rng(kind.length * 977));
  if (!LEAF_OWN_OUTLINE.has(kind)) {                                    // an irregular, rounded outline: no card edges in the silhouette
    const d = g.getImageData(0, 0, W, H), r = rng(kind.length * 31), N = 16, nz = Array.from({ length: N * N }, () => r());
    const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, a = (i, j) => nz[((j % N + N) % N) * N + ((i % N + N) % N)];
      return (a(xi, yi) * (1 - fx) + a(xi + 1, yi) * fx) * (1 - fy) + (a(xi, yi + 1) * (1 - fx) + a(xi + 1, yi + 1) * fx) * fy; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W - 0.5, v = y / H - 0.5, rr = Math.hypot(u, v * (kind === 'spruce' || kind === 'birch' ? 0.75 : 1)) + (vn(x / W * 7, y / H * 7) - 0.5) * 0.22;
      const k = Math.min(1, Math.max(0, (0.47 - rr) / 0.07)), i = (y * W + x) * 4 + 3; d.data[i] = d.data[i] * k;
    }
    g.putImageData(d, 0, 0);
  }
  const t = tex(c, false); t.generateMipmaps = true;
  return (_leafTex[kind] = t);
}

// Bark: tileable 256 × 512, u around the stem, v up it.
const BARK_DRAW = {
  spruce: { base: [52, 30, 22], plates: true, contrast: 0.45 },
  pine: { base: [70, 52, 40], furrows: true, contrast: 0.55 },
  birch: { base: [222, 220, 210], lenticels: true, contrast: 0.12 },
  oak: { base: [72, 66, 58], furrows: true, contrast: 0.7 },
  palm: { base: [104, 84, 60], diamonds: true, contrast: 0.5 },
  acacia: { base: [70, 58, 48], furrows: true, contrast: 0.45 },
  juniper: { base: [92, 58, 40], shreds: true, contrast: 0.5 },
  hazel: { base: [112, 92, 72], lenticels: true, contrast: 0.2 },
  hawthorn: { base: [96, 88, 78], furrows: true, contrast: 0.45 },
  blackthorn: { base: [44, 36, 34], plates: true, contrast: 0.4 },
  mugo: { base: [78, 72, 66], plates: true, contrast: 0.5 },
  creosote: { base: [112, 106, 96], furrows: true, contrast: 0.3 },
  thornbush: { base: [118, 110, 98], shreds: true, contrast: 0.35 },
  saguaro: { base: [70, 100, 58], ribs: 16, contrast: 0.35 },
  opuntia: { base: [74, 108, 56], contrast: 0.2 },
  larch: { base: [96, 56, 40], furrows: true, plates: true, contrast: 0.55 },
  dwarfbirch: { base: [92, 50, 40], lenticels: true, contrast: 0.25 },
  baobab: { base: [148, 132, 120], furrows: true, contrast: 0.22 },
  coconut: { base: [128, 120, 106], rings: true, contrast: 0.3 },
  banana: { base: [104, 112, 58], streaks: true, contrast: 0.35 },
  treefern: { base: [62, 44, 32], shreds: true, diamonds: true, contrast: 0.5 },
  kapok: { base: [112, 110, 100], furrows: true, contrast: 0.2 },
};
const _barkTex = {};
export function barkTexture(kind) {
  kind = kind || 'juniper';   // plants without woody stems (ferns, dwarf shrubs, grass): their few stems take juniper bark
  if (_barkTex[kind]) return _barkTex[kind];
  const W = 256, H = 512, [c, g] = cnv(W, H), d = g.createImageData(W, H), r = rng(kind.length * 131 + 7), B = BARK_DRAW[kind];
  const N = 64, n1 = Array.from({ length: N * N }, () => r());
  const vn = (x, y, s) => { x = x / s; y = y / s; const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, a = (i, j) => n1[(((j % N) + N) % N) * N + (((i % N) + N) % N)];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (a(xi, yi) * (1 - sx) + a(xi + 1, yi) * sx) * (1 - sy) + (a(xi, yi + 1) * (1 - sx) + a(xi + 1, yi + 1) * sx) * sy; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0.5 + (vn(x, y, 16) - 0.5) * 0.5 + (vn(x, y, 5) - 0.5) * 0.3;
    if (B.furrows) { const f = Math.abs(Math.sin((x + vn(x, y, 40) * 60) / W * Math.PI * 7)); v *= 0.45 + 0.75 * Math.pow(f, 0.6); }
    if (B.plates) { const f = vn(x * 1.4, y * 0.8, 9); v *= 0.6 + 0.6 * f; }
    if (B.shreds) { const f = Math.abs(Math.sin((x + vn(x, y, 60) * 40) / W * Math.PI * 14)); v *= 0.6 + 0.5 * f; }
    if (B.rings) { const f = (y % 26) / 26; v *= 0.72 + 0.35 * Math.min(1, Math.abs(f - 0.5) * 4); }   // coconut: leaf scars ringing the trunk
    if (B.streaks) { const f = vn(x * 3, y * 0.15, 8); v *= 0.6 + 0.6 * f; if (vn(x, y, 30) > 0.68) v *= 0.55; }   // banana: lengthwise streaks, brown blotches
    if (B.ribs) { const f = Math.cos(x / W * Math.PI * 2 * B.ribs); v *= 0.62 + 0.38 * (0.5 + 0.5 * f); if (f > 0.85 && (y % 22) < 3) v = 1.6; }   // ribs, the areoles on their crests
    if (B.diamonds) { const u = ((x / W * 6 + y / H * 4) % 1 + 1) % 1, w = ((x / W * 6 - y / H * 4) % 1 + 1) % 1; v *= 0.45 + 0.9 * Math.min(1, Math.min(u, 1 - u, w, 1 - w) * 5); }
    let [R, G, Bc] = B.base, k = 1 + (v - 0.5) * 2 * B.contrast;
    if (B.lenticels && kind === 'birch') {                              // birch: black horizontal lenticels and dark patches
      const l = vn(x * 0.25, y * 3, 6), p = vn(x, y, 50);
      if (l > 0.72) k *= 0.25; if (p > 0.7) k *= 0.35 + (1 - p) * 1.5;
    } else if (B.lenticels) { if (vn(x * 0.3, y * 2.5, 5) > 0.78) k *= 1.5; }   // hazel: pale lenticels on smooth bark
    const i = (y * W + x) * 4; d.data[i] = Math.min(255, R * k); d.data[i + 1] = Math.min(255, G * k); d.data[i + 2] = Math.min(255, Bc * k); d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return (_barkTex[kind] = tex(c, true));
}

/* ---------------- geometry builder ---------------- */
class Geo {
  constructor() { this.p = []; this.n = []; this.uv = []; this.w = []; this.i = []; }
  get count() { return this.p.length / 3; }
  vert(p, n, u, v, w) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.uv.push(u, v); this.w.push(w[0], w[1], w[2]); return this.count - 1; }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aWind', new THREE.Float32BufferAttribute(this.w, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}
// A tapered tube along a polyline (parallel-transport frames); wind(t 0..1 along it) → [sway, flutter, phase]
// ribs: n ribs along the tube, depth (share of the radius) — cacti
function tube(G, pts, rads, segs, wind, texW = 0.6, texH = 1.6, ribs = 0, ribDepth = 0) {
  const n = pts.length, T = [];
  for (let i = 0; i < n; i++) T.push(pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize());
  let N = Math.abs(T[0].y) < 0.9 ? V(0, 1, 0).cross(T[0]).normalize() : V(1, 0, 0).cross(T[0]).normalize();
  const reps = Math.max(1, Math.round(2 * Math.PI * rads[0] / texW)); let len = 0;
  const base = G.count;
  for (let i = 0; i < n; i++) {
    if (i > 0) { const ax = T[i - 1].clone().cross(T[i]); if (ax.lengthSq() > 1e-10) N.applyAxisAngle(ax.normalize(), Math.acos(Math.min(1, Math.max(-1, T[i - 1].dot(T[i]))))); len += pts[i].distanceTo(pts[i - 1]); }
    const Bn = T[i].clone().cross(N).normalize(), w = wind(i / (n - 1));
    for (let s = 0; s <= segs; s++) {
      const a = s / segs * Math.PI * 2, d = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(Bn, Math.sin(a));
      const rr = ribs ? rads[i] * (1 - ribDepth * (0.5 - 0.5 * Math.cos(a * ribs))) : rads[i];
      G.vert(pts[i].clone().addScaledVector(d, rr), d, s / segs * reps, len / texH, w);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < segs; s++) {
    const a = base + i * (segs + 1) + s, b = a + 1, c = a + segs + 1, d = c + 1;
    G.i.push(a, b, c, b, d, c);   // na zewnątrz (normalna ściany zgodna z normalną wierzchołka — doktor: facing)
  }
}
// A foliage card: base at c, extends along ax by h, across side by w; nrm is the shading normal (outward from the crown)
function card(G, c, ax, side, w, h, nrm, wind, uv = [0, 0, 1, 1]) {
  const [u0, v0, u1, v1] = uv, b = G.count;
  const p = (sx, t) => c.clone().addScaledVector(side, sx * w / 2).addScaledVector(ax, t * h);
  G.vert(p(-1, 0), nrm, u0, v0, wind); G.vert(p(1, 0), nrm, u1, v0, wind); G.vert(p(-1, 1), nrm, u0, v1, wind); G.vert(p(1, 1), nrm, u1, v1, wind);
  G.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
}
// a tuft: three crossed cards around c in a random orientation — reads as a volume of leaves from any side
function tuft(G, c, size, nrm, wind, r) {
  const a = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), b = perp(a), e = a.clone().cross(b).normalize();
  for (const [ax, sd] of [[a, b], [b, e], [e, a]]) card(G, c.clone().addScaledVector(ax, -size / 2), ax, sd, size, size, nrm, wind);
}
const perp = (d) => (Math.abs(d.y) < 0.95 ? V(0, 1, 0).cross(d) : V(1, 0, 0).cross(d)).normalize();
const dirAt = (yaw, pitch) => V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
// a curved limb: from p0 along d, length L, bending by `bend` per unit length towards `pull` (gravity or light)
function limb(p0, d, L, n, pull, bend) {
  const pts = [p0.clone()], dir = d.clone(); let p = p0.clone();
  for (let i = 1; i <= n; i++) { dir.addScaledVector(pull, bend * L / n).normalize(); p = p.clone().addScaledVector(dir, L / n); pts.push(p); }
  return pts;
}

/* ---------------- growers ---------------- */
// sway in metres at full wind for a point at height y of a tree H tall, plus how far out along a branch it is
const swayAt = (y, H, out = 0) => 0.035 * H * Math.pow(Math.max(0, y) / H, 1.6) + out * 0.08;

const GROW = {
  spruce(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), R0 = H * 0.017, lean = V((r() - 0.5) * 0.02, 1, (r() - 0.5) * 0.02).normalize();
    const trunk = []; for (let i = 0; i <= 10; i++) trunk.push(lean.clone().multiplyScalar(H * i / 10));
    tube(bark, trunk, trunk.map((_, i) => R0 * (1 - i / 10) + 0.02), Math.max(5, Math.round(9 * d)), (t) => [swayAt(t * H, H), 0, r()]);
    const cb = H * (0.08 + r() * 0.06), step = 0.55 / Math.max(0.6, d); let rot = r() * 6;
    for (let y = cb; y < H - 0.4; y += step * (0.85 + r() * 0.3)) {
      const rel = (y - cb) / (H - cb), L = Math.min(5, (H - y) * 0.36 + 0.4) * (0.85 + r() * 0.3), n = 4 + Math.floor(r() * 2);
      rot += 0.9;
      for (let k = 0; k < n; k++) {
        const yaw = rot + k / n * 6.283 + (r() - 0.5) * 0.4, pitch = -0.25 + rel * 0.55 + (r() - 0.5) * 0.15;
        const p0 = lean.clone().multiplyScalar(y), d0 = dirAt(yaw, pitch);
        const pts = limb(p0, d0, L, 3, V(0, -1, 0), 0.18 * (1 - rel));
        const tip = pts[pts.length - 1], w = (t) => [swayAt(y, H, t * L), 0, r()];
        if (d >= 0.75 || L > 1.6) tube(bark, pts, pts.map((_, i) => 0.06 * (1 - i / pts.length) * (0.5 + 0.5 * (1 - rel)) + 0.01), 3, w);
        // hanging sprays along the outer two thirds, one lying along the branch, one hanging below it
        const sp = Math.max(0.4, 0.5 / Math.max(0.6, d));
        for (let s = L * 0.2; s < L; s += sp) {
          const t = s / L, c = pts[0].clone().lerp(tip, t), side = perp(d0), nrm = V(d0.x, 0.35, d0.z).normalize(), size = 1.3 + 0.8 * (1 - rel);
          card(leaf, c.clone().addScaledVector(d0, -size * 0.3), d0, side, size * 0.9, size * 1.1, nrm, [swayAt(y, H, s), 1, r()]);
          card(leaf, c.clone().add(V(0, 0.1, 0)), V(d0.x * 0.4, -1, d0.z * 0.4).normalize(), side, size * 0.8, size * 0.9, nrm, [swayAt(y, H, s), 1, r()]);
        }
      }
    }
    for (let k = 0; k < 3; k++) card(leaf, lean.clone().multiplyScalar(H - 1.4), V(0, 1, 0), dirAt(k * 2.1, 0), 0.9, 1.6, V(0, 1, 0), [swayAt(H, H), 1, r()]);
    return { bark, leaf, H, R: H * 0.2, crown: V(0, H * 0.45, 0) };
  },
  pine(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), R0 = H * 0.016, trunk = [];
    let p = V(), dir = V((r() - 0.5) * 0.06, 1, (r() - 0.5) * 0.06).normalize();
    for (let i = 0; i <= 12; i++) { trunk.push(p.clone()); if (i % 4 === 3) dir.add(V((r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.12)).normalize(); p = p.clone().addScaledVector(dir, H * 0.92 / 12); }
    tube(bark, trunk, trunk.map((_, i) => R0 * (1 - i / 13) + 0.03), Math.max(5, Math.round(9 * d)), (t) => [swayAt(t * H, H), 0, r()]);
    const top = trunk[trunk.length - 1], crownC = V(top.x, H * 0.8, top.z);
    for (let i = 1; i < 5; i++) { const y = H * (0.15 + i * 0.1), at = trunk[Math.round(y / H * 12)]; tube(bark, [at, at.clone().add(dirAt(r() * 6.28, -0.2).multiplyScalar(0.4))], [0.05, 0.02], 3, () => [swayAt(y, H), 0, 0]); }   // dead stubs
    const nb = 6 + Math.floor(r() * 4);
    const clump = (c, rad, n, out) => { for (let k = 0; k < n; k++) { const nd = dirAt(r() * 6.28, (r() - 0.3) * 1.2), p = c.clone().addScaledVector(nd, rad * r() * 0.6), sz = 1.3 + r() * 0.7; tuft(leaf, p, sz, p.clone().sub(crownC).add(V(0, 1.2, 0)).normalize(), [swayAt(c.y, H, out), 1, r()], r); } };
    for (let k = 0; k < nb; k++) {
      const y = H * (0.6 + 0.35 * (k / nb)) , at = trunk[Math.min(12, Math.round(y / H * 12))], yaw = r() * 6.28, L = H * (0.18 + 0.12 * r()) * (1 - (k / nb) * 0.5);
      const pts = limb(at, dirAt(yaw, 0.5 + r() * 0.5), L, 4, V(0, 1, 0), 0.25);
      tube(bark, pts, pts.map((_, i) => 0.11 * (1 - i / 5) + 0.02), 4, (t) => [swayAt(y, H, t * L), 0, r()]);
      for (let s = 0; s < 3; s++) {
        const a0 = pts[2 + (s % 3)], sub = limb(a0, dirAt(yaw + (r() - 0.5) * 1.8, 0.3 + r() * 0.4), L * 0.45, 2, V(0, 1, 0), 0.3);
        if (d >= 0.75) tube(bark, sub, [0.05, 0.03, 0.015], 3, (t) => [swayAt(a0.y, H, L * 0.5 + t * L * 0.4), 0, r()]);
        clump(sub[2], 1.2, Math.round(5 * Math.min(1.3, d)), L);
      }
      clump(pts[pts.length - 1], 1.4, Math.round(6 * Math.min(1.3, d)), L);
    }
    clump(top, 1.3, 8, 0);
    return { bark, leaf, H, R: H * 0.22, crown: crownC };
  },
  birch(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), R0 = H * 0.012, trunk = [];
    const bend = V((r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8);
    for (let i = 0; i <= 10; i++) { const t = i / 10; trunk.push(V(bend.x * Math.sin(t * Math.PI), H * t, bend.z * Math.sin(t * Math.PI))); }
    tube(bark, trunk, trunk.map((_, i) => R0 * (1 - i / 11) + 0.02), Math.max(5, Math.round(8 * d)), (t) => [swayAt(t * H, H), 0, r()], 0.8, 2.4);
    const crownC = V(0, H * 0.62, 0), nb = Math.round(16 * Math.min(1.2, d) + r() * 6);
    for (let k = 0; k < nb; k++) {
      const y = H * (0.3 + 0.62 * k / nb), at = trunk[Math.round(y / H * 10)], rel = (y - H * 0.3) / (H * 0.7);
      const yaw = k * 2.4 + r() * 0.6, L = (H * 0.32 * (1 - rel * 0.75) + 1) * (0.8 + 0.4 * r());
      const pts = limb(at, dirAt(yaw, 0.75 + r() * 0.25), L, 4, V(0, -1, 0), 0.22);
      tube(bark, pts, pts.map((_, i) => 0.06 * (1 - i / 5) + 0.012), 3, (t) => [swayAt(y, H, t * L), 0, r()], 0.8, 2.4);
      for (let s = 0.15; s < 1.0; s += 0.07 / Math.max(0.6, d)) {
        const i0 = Math.min(pts.length - 2, Math.floor(s * (pts.length - 1))), c = pts[i0].clone().lerp(pts[i0 + 1], s * (pts.length - 1) - i0).add(V((r() - 0.5) * 1.2, (r() - 0.5) * 0.6, (r() - 0.5) * 1.2));
        const nrm = c.clone().sub(crownC).normalize(), side = perp(V(0, -1, 0)).applyAxisAngle(V(0, 1, 0), r() * 6.28), sz = 1.2 + r() * 0.6;
        if (r() < 0.55) card(leaf, c.clone().add(V(0, 0.3, 0)), V((r() - 0.5) * 0.4, -1, (r() - 0.5) * 0.4).normalize(), side, sz * 0.55, sz * 1.5, nrm, [swayAt(c.y, H, s * L), 1, r()]);
        else tuft(leaf, c, sz, nrm, [swayAt(c.y, H, s * L), 1, r()], r);
      }
    }
    return { bark, leaf, H, R: H * 0.25, crown: crownC };
  },
  oak(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), R0 = H * 0.034, crownC = V(0, H * 0.6, 0);
    const split = H * (0.22 + 0.1 * r()), trunk = [V(), V((r() - 0.5) * 0.3, split * 0.5, (r() - 0.5) * 0.3), V((r() - 0.5) * 0.4, split, (r() - 0.5) * 0.4)];
    tube(bark, trunk, [R0 * 1.25, R0, R0 * 0.85], Math.max(6, Math.round(10 * d)), (t) => [swayAt(t * split, H), 0, r()]);
    const grow = (p0, dir, L, rad, lvl, out) => {
      const pts = limb(p0, dir, L, 3, V(0, 1, 0), 0.12 + lvl * 0.04);
      tube(bark, pts, pts.map((_, i) => rad * (1 - i / 4 * 0.55)), Math.max(3, Math.round((7 - lvl * 2) * d)), (t) => [swayAt(p0.y, H, out + t * L), 0, r()]);
      const end = pts[pts.length - 1];
      if (lvl >= 2 || rad < 0.05) {                                    // leaf clusters at the twig ends
        const n = Math.round(6 * Math.min(1.3, d));
        for (let k = 0; k < n; k++) {
          const nd = dirAt(r() * 6.28, (r() - 0.3) * 1.4), c = end.clone().addScaledVector(nd, r() * 2.2), sz = 2.2 + r() * 1.0;
          tuft(leaf, c, sz, c.clone().sub(crownC).add(V(0, H * 0.15, 0)).normalize(), [swayAt(c.y, H, out + L), 1, r()], r);
        }
        return;
      }
      const kids = 2 + Math.floor(r() * 2);
      for (let k = 0; k < kids; k++) {
        const nd = dir.clone().applyAxisAngle(perp(dir), (r() - 0.5) * 1.3).applyAxisAngle(V(0, 1, 0), (k - (kids - 1) / 2) * 1.0 + (r() - 0.5) * 0.4);
        nd.y = Math.max(-0.2, nd.y); nd.normalize();
        grow(end, nd, L * (0.6 + r() * 0.2), rad * 0.55, lvl + 1, out + L);
      }
      // a few twig clusters along the limb too, to fill the crown
      if (lvl >= 1) for (let k = 0; k < 3; k++) { const c = pts[1 + (k % 3)].clone().add(V((r() - 0.5) * 1.5, (r() - 0.5), (r() - 0.5) * 1.5)), sz = 2.0 + r() * 0.8; tuft(leaf, c, sz, c.clone().sub(crownC).add(V(0, H * 0.15, 0)).normalize(), [swayAt(c.y, H, out), 1, r()], r); }
    };
    const limbs = 3 + Math.floor(r() * 3), top = trunk[2];
    for (let k = 0; k < limbs; k++) grow(top, dirAt(k / limbs * 6.28 + r() * 0.5, 0.5 + r() * 0.45), H * (0.3 + 0.1 * r()), R0 * 0.6, 0, 0);
    return { bark, leaf, H, R: H * 0.45, crown: crownC };
  },
  palm(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), lean = (r() - 0.5) * 0.25, ly = r() * 6.28, trunk = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; trunk.push(V(Math.sin(ly) * lean * H * t * t, H * t, Math.cos(ly) * lean * H * t * t)); }
    tube(bark, trunk, trunk.map((_, i) => (i === 0 ? 0.48 : 0.34 - 0.04 * i / 12)), Math.max(6, Math.round(10 * d)), (t) => [swayAt(t * H, H) * 1.3, 0, r()], 0.7, 1.4);
    const top = trunk[12], crownC = top.clone().add(V(0, 0.5, 0));
    // a frond: a ribbon along an arching rachis, folded in a shallow V (two halves)
    const frond = (yaw, pitch, L, dead) => {
      const n = Math.max(5, Math.round(9 * d)), dir = dirAt(yaw, pitch), pts = limb(top.clone().add(V(0, 0.3, 0)), dir, L, n, V(0, -1, 0), dead ? 0.1 : 0.32);
      const uv0 = dead ? 0.5 : 0;
      for (const side of [-1, 1]) {
        const b = leaf.count;
        for (let i = 0; i <= n; i++) {
          const p = pts[i], t = i / n, tg = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), sd = perp(tg), up = tg.clone().cross(sd).normalize();
          if (up.y < 0) up.negate();
          const w = 0.5 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.95) + 0.06, fold = sd.clone().multiplyScalar(side * w).addScaledVector(up, w * 0.35), wind = [swayAt(H, H) * 1.2 + t * L * 0.05, 0.6 + t * 0.4, r()];
          const nrm = up.clone().add(V(0, 0.5, 0)).normalize();
          leaf.vert(p, nrm, uv0 + 0.25, t, wind); leaf.vert(p.clone().add(fold), nrm, uv0 + 0.25 + side * 0.25, t, wind);
        }
        for (let i = 0; i < n; i++) { const a = b + i * 2; leaf.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
    };
    const nf = Math.round(24 + r() * 8);
    for (let k = 0; k < nf; k++) frond(k * 2.4 + r() * 0.3, 1.1 - 1.3 * (k / nf) + (r() - 0.5) * 0.2, 4 + r() * 1.5, false);
    for (let k = 0; k < 10; k++) frond(k * 0.63 + r() * 0.3, -1.25 + (r() - 0.5) * 0.25, 2.8 + r(), true);      // the dry skirt
    return { bark, leaf, H: H + 2.5, R: 5.5, crown: crownC };
  },
  acacia(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), R0 = 0.16 + H * 0.02, split = 1.2 + r() * 1.2, top = H - 0.6, crownC = V(0, top, 0);
    tube(bark, [V(), V((r() - 0.5) * 0.3, split, (r() - 0.5) * 0.3)], [R0, R0 * 0.85], Math.max(5, Math.round(8 * d)), (t) => [swayAt(t * split, H), 0, r()]);
    const base = V(0, split, 0), limbs = 3 + Math.floor(r() * 3), CR = H * (0.85 + r() * 0.3);
    for (let k = 0; k < limbs; k++) {
      const yaw = k / limbs * 6.28 + r() * 0.6, out = CR * (0.35 + r() * 0.35), end = V(Math.sin(yaw) * out, top - 0.5 - r() * 0.8, Math.cos(yaw) * out);
      const mid = base.clone().lerp(end, 0.5).add(V(0, -0.4, 0)), pts = [base.clone(), base.clone().lerp(mid, 0.5), mid, mid.clone().lerp(end, 0.5), end];
      tube(bark, pts, pts.map((_, i) => R0 * 0.6 * (1 - i / 5)), Math.max(3, Math.round(5 * d)), (t) => [swayAt(split + t * (top - split), H), 0, r()]);
      for (let s = 0; s < 3; s++) { const e2 = end.clone().add(V((r() - 0.5) * CR * 0.5, 0.3 + r() * 0.4, (r() - 0.5) * CR * 0.5)); tube(bark, [end, e2], [R0 * 0.2, 0.02], 3, () => [swayAt(top, H, 1), 0, r()]); }
    }
    // the flat umbrella: overlapping, almost horizontal leaf cards in a thin layer
    const n = Math.round(130 * Math.min(1.3, d) * (CR / 8));
    for (let k = 0; k < n; k++) {
      const a = r() * 6.28, rr = Math.sqrt(r()) * CR, y = top + (r() - 0.5) * 1.5 - (rr / CR) ** 2 * 0.8, c = V(Math.sin(a) * rr, y, Math.cos(a) * rr), sz = 1.6 + r() * 0.8;
      const nd = V((r() - 0.5) * 1.4, 1, (r() - 0.5) * 1.4).normalize(), side = perp(nd), ax = nd.clone().cross(side).normalize();   // a layer about 1.5 m thick, the cards tilted every way
      card(leaf, c.clone().addScaledVector(ax, -sz / 2), ax, side, sz, sz, V(c.x / CR * 0.5, 1, c.z / CR * 0.5).normalize(), [swayAt(y, H, rr * 0.3), 1, r()]);
    }
    return { bark, leaf, H: H + 0.4, R: CR, crown: crownC };
  },
  juniper(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), crownC = V(0, H * 0.5, 0), W = H * (0.25 + r() * 0.35), stems = 4 + Math.floor(r() * 4);
    for (let k = 0; k < stems; k++) {
      const yaw = r() * 6.28, top = V(Math.sin(yaw) * W * 0.5, H * (0.7 + r() * 0.3), Math.cos(yaw) * W * 0.5);
      tube(bark, [V(Math.sin(yaw) * 0.08, 0, Math.cos(yaw) * 0.08), top.clone().multiplyScalar(0.5), top], [0.06, 0.04, 0.01], 3, (t) => [swayAt(t * top.y, H), 0, r()]);
    }
    const n = Math.round(26 * Math.min(1.3, d) * H / 3);
    for (let k = 0; k < n; k++) {
      const a = r() * 6.28, y = H * (0.08 + 0.9 * r()), rr = W * Math.sqrt(1 - ((y - H * 0.5) / (H * 0.55)) ** 2) * (0.5 + 0.5 * r()), c = V(Math.sin(a) * rr, y, Math.cos(a) * rr);
      tuft(leaf, c, 0.6 + r() * 0.5, c.clone().sub(crownC).add(V(0, H * 0.2, 0)).normalize(), [swayAt(y, H), 1, r()], r);
    }
    return { bark, leaf, H, R: W + 0.4, crown: crownC };
  },
  saltbush(r, H, d) {
    const bark = new Geo(), leaf = new Geo(), W = H * (0.9 + r() * 0.6), crownC = V(0, H * 0.3, 0), n = Math.round(34 * Math.min(1.3, d));
    for (let k = 0; k < n; k++) {
      const a = r() * 6.28, e = r() * 1.4, c = V(Math.sin(a) * Math.cos(e) * W, Math.sin(e) * H * 0.9 + 0.05, Math.cos(a) * Math.cos(e) * W).multiplyScalar(0.55 + 0.45 * r());
      tuft(leaf, c, 0.5 + r() * 0.4, c.clone().sub(crownC).add(V(0, 0.3, 0)).normalize(), [swayAt(c.y, H) + 0.03, 1, r()], r);
    }
    return { bark, leaf, H, R: W + 0.3, crown: crownC };
  },
  // a shrub of many stems from one base, arching outwards; leaf tufts along the upper two thirds (hazel, creosote)
  hazel(r, H, d) { return stemShrub(r, H, d, { stems: [7, 14], spread: 0.55, arch: 0.18, tuft: [0.9, 0.6], fill: 1, rad: 0.035 }); },
  creosote(r, H, d) { return stemShrub(r, H, d, { stems: [12, 22], spread: 0.45, arch: 0.02, tuft: [0.5, 0.35], fill: 0.55, rad: 0.015 }); },
  // dense rounded crowns of twiggy, thorny stems (hawthorn: a short trunk; blackthorn and desert thorn: a low thicket)
  hawthorn(r, H, d) { return thicket(r, H, d, { trunk: H * 0.35, width: 0.75, n: 60, tuft: [1.0, 0.6], rad: 0.09 }); },
  blackthorn(r, H, d) { return thicket(r, H, d, { trunk: 0, width: 1.1, n: 46, tuft: [0.8, 0.5], rad: 0.035 }); },
  thornbush(r, H, d) { return thicket(r, H, d, { trunk: 0, width: 1.0, n: 26, tuft: [0.6, 0.4], rad: 0.03 }); },
  // dwarf shrubs: a low mound of leafy tufts (bilberry carpets, heather cushions)
  blueberry(r, H, d) { return mound(r, H, d, { width: 1.6, n: 22, tuft: [0.35, 0.2] }); },
  heather(r, H, d) { return mound(r, H, d, { width: 1.3, n: 20, tuft: [0.4, 0.25] }); },
  fern(r, H, d) {                                                       // bracken: fronds rising from the ground, bending out almost level
    const leaf = new Geo(), n = 6 + Math.floor(r() * 6), crownC = V(0, H * 0.5, 0);
    for (let k = 0; k < n; k++) {
      const yaw = k / n * 6.28 + (r() - 0.5) * 0.6, L = H * (0.9 + r() * 0.5), steps = Math.max(4, Math.round(7 * d));
      const pts = limb(V((r() - 0.5) * 0.15, 0, (r() - 0.5) * 0.15), dirAt(yaw, 1.15 - r() * 0.3), L, steps, V(Math.sin(yaw), -0.6, Math.cos(yaw)).normalize(), 0.55);
      ribbon(leaf, pts, (t) => 0.32 * L * Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.92) + 0.03, (t) => [0.04 * L * t, 0.4 + 0.6 * t, r()], 0.5, true);
    }
    return { bark: new Geo(), leaf, H, R: H * 1.1, crown: crownC };
  },
  spinifex(r, H, d) {                                                   // a hummock: crossed fans of spiky blades, densest in a ring
    const leaf = new Geo(), W = H * (1.4 + r() * 0.8), n = Math.round(14 * Math.min(1.3, d)), crownC = V(0, H * 0.4, 0);
    for (let k = 0; k < n; k++) {
      const a = r() * 6.28, rr = W * 0.5 * Math.sqrt(0.25 + 0.75 * r()), c = V(Math.sin(a) * rr, 0, Math.cos(a) * rr), yaw = r() * 6.28, sz = H * (0.8 + r() * 0.4);
      for (let q = 0; q < 2; q++) card(leaf, c, V(0, 1, 0), dirAt(yaw + q * 1.57, 0), sz * 1.2, sz, V(c.x, W * 0.5, c.z).normalize(), [0.03 * sz, 0.4, r()]);
    }
    return { bark: new Geo(), leaf, H, R: W * 0.6, crown: crownC };
  },
  mugo(r, H, d) {                                                       // a creeping pine: stems along the ground turning up, needle tufts at the ends
    const bark = new Geo(), leaf = new Geo(), W = H * (1.4 + r() * 0.8), stems = 8 + Math.floor(r() * 7), crownC = V(0, H * 0.5, 0);
    for (let k = 0; k < stems; k++) {
      const yaw = k / stems * 6.28 + (r() - 0.5) * 0.7, out = W * (0.15 + r() * 0.3), base = V(Math.sin(yaw) * 0.1, 0.05, Math.cos(yaw) * 0.1);
      const knee = V(Math.sin(yaw) * out, 0.15 + r() * 0.25, Math.cos(yaw) * out), tip = knee.clone().add(V(Math.sin(yaw) * 0.4, H * (0.6 + r() * 0.4), Math.cos(yaw) * 0.4));
      const pts = [base, base.clone().lerp(knee, 0.5).add(V(0, 0.1, 0)), knee, knee.clone().lerp(tip, 0.5), tip];
      tube(bark, pts, [0.06, 0.05, 0.04, 0.03, 0.012], 4, (t) => [swayAt(t * H, H) * 0.6, 0, r()]);
      // needles all along: on the creeping part too, so the thicket is green down to the ground
      for (let q = 0; q < Math.round(12 * Math.min(1.3, d)); q++) {
        const t = r(), c = (t < 0.4 ? base.clone().lerp(knee, 0.3 + t / 0.4 * 0.7) : knee.clone().lerp(tip, (t - 0.4) / 0.6)).add(V((r() - 0.5) * 0.7, (r() - 0.2) * 0.4, (r() - 0.5) * 0.7));
        tuft(leaf, c, 0.9 + r() * 0.5, c.clone().sub(crownC).add(V(0, 1, 0)).normalize(), [swayAt(c.y, H) * 0.6, 1, r()], r);
      }
    }
    return { bark, leaf, H, R: W * 0.8, crown: crownC };
  },
  saguaro(r, H, d) {                                                    // a ribbed column with arms that grow out and turn up; flowers at the tips
    const bark = new Geo(), leaf = new Geo(), R = 0.28 + H * 0.012, segs = Math.max(16, Math.round(32 * d)), crownC = V(0, H * 0.6, 0);
    const col = []; for (let i = 0; i <= 12; i++) { const t = i / 12; col.push(V(0, H * t, 0)); }
    tube(bark, col, col.map((_, i) => R * (i === 12 ? 0.55 : i === 11 ? 0.9 : 1)), segs, (t) => [0.004 * H * t, 0, r()], 0.25, 0.8, 16, 0.14);
    const arms = H < 5.5 || r() < 0.15 ? 0 : 1 + Math.floor(r() * Math.min(4, (H - 5.5) / 1.5 + 1));   // the first arms come late; some saguaros never grow any
    const tips = [col[12]];
    for (let k = 0; k < arms; k++) {
      const yaw = k * 2.3 + r() * 0.8, y0 = H * (0.35 + r() * 0.3), out = R * 2.4 + r() * 0.7, up = H * (0.25 + r() * 0.3), ar = R * (0.65 + r() * 0.15);
      const dir = V(Math.sin(yaw), 0, Math.cos(yaw)), p0 = V(0, y0, 0);
      const pts = [p0.clone().addScaledVector(dir, R * 0.5), p0.clone().addScaledVector(dir, out * 0.6).add(V(0, 0.05, 0)), p0.clone().addScaledVector(dir, out).add(V(0, out * 0.4, 0)),
        p0.clone().addScaledVector(dir, out * 1.05).add(V(0, out * 0.4 + up * 0.5, 0)), p0.clone().addScaledVector(dir, out * 1.05).add(V(0, out * 0.4 + up, 0))];
      tube(bark, pts, pts.map((_, i) => ar * (i === 4 ? 0.55 : 1)), Math.max(12, Math.round(24 * d)), () => [0.004 * H, 0, r()], 0.25, 0.8, 14, 0.14);
      tips.push(pts[4]);
    }
    for (const t of tips) for (let q = 0; q < 2; q++) card(leaf, t.clone().add(V(0, -0.05, 0)), V(0, 1, 0), dirAt(q * 1.57 + r(), 0), 0.45, 0.25, V(0, 1, 0), [0.004 * H, 0.2, r()]);
    return { bark, leaf, H, R: 1.8, crown: crownC };
  },
  larch(r, H, d) {                                                      // a narrow, airy cone: level branches in a loose spiral, upturned tips, sprays of short shoots
    const bark = new Geo(), leaf = new Geo(), R0 = H * 0.016, lean = V((r() - 0.5) * 0.03, 1, (r() - 0.5) * 0.03).normalize(), crownC = V(0, H * 0.55, 0);
    const trunk = []; for (let i = 0; i <= 10; i++) trunk.push(lean.clone().multiplyScalar(H * i / 10));
    tube(bark, trunk, trunk.map((_, i) => R0 * (1 - i / 10) + 0.02), Math.max(5, Math.round(9 * d)), (t) => [swayAt(t * H, H), 0, r()]);
    const cb = H * (0.18 + r() * 0.12), step = 0.42 / Math.max(0.6, d); let rot = r() * 6;
    for (let y = cb; y < H - 0.5; y += step * (0.7 + r() * 0.6)) {
      const rel = (y - cb) / (H - cb), L = Math.min(5.5, (H - y) * 0.3 + 0.5) * (0.75 + r() * 0.5);
      rot += 2.4;                                                       // a loose spiral, not whorls
      const yaw = rot + (r() - 0.5) * 0.5, d0 = dirAt(yaw, -0.18 + rel * 0.45 + (r() - 0.5) * 0.2), p0 = lean.clone().multiplyScalar(y);
      const pts = limb(p0, d0, L, 4, V(0, 1, 0), 0.12), w = (t) => [swayAt(y, H, t * L), 0, r()];
      if (d >= 0.75 || L > 1.6) tube(bark, pts, pts.map((_, i) => 0.055 * (1 - i / pts.length) * (0.5 + 0.5 * (1 - rel)) + 0.01), 3, w);
      // sprays along the outer three quarters: one along the branch, one crossing it (the crown stays see-through)
      const sp = Math.max(0.4, 0.5 / Math.max(0.6, d));
      for (let s = L * 0.2; s < L; s += sp) {
        const i0 = Math.min(pts.length - 2, Math.floor(s / L * (pts.length - 1))), c = pts[i0].clone().lerp(pts[i0 + 1], s / L * (pts.length - 1) - i0), side = perp(d0), size = 1.5 + 0.9 * (1 - rel);
        const nrm = c.clone().sub(crownC).add(V(0, 1, 0)).normalize(), wd = [swayAt(c.y, H, s), 1, r()];
        card(leaf, c.clone().addScaledVector(d0, -size * 0.35), d0, side, size, size * 1.1, nrm, wd);
        card(leaf, c.clone().addScaledVector(d0, -size * 0.35), d0, d0.clone().cross(side).normalize(), size * 0.8, size * 1.1, nrm, wd);
      }
    }
    for (let k = 0; k < 3; k++) card(leaf, lean.clone().multiplyScalar(H - 1.2), V(0, 1, 0), dirAt(k * 2.1, 0), 0.7, 1.4, V(0, 1, 0), [swayAt(H, H), 1, r()]);
    return { bark, leaf, H, R: H * 0.17, crown: crownC };
  },
  // a low, spreading shrub of thin stems lying out from the base, small leaf tufts along them
  dwarfbirch(r, H, d) { return stemShrub(r, H, d, { stems: [8, 16], spread: 0.95, arch: 0.3, tuft: [0.28, 0.2], fill: 1.4, rad: 0.008, wide: 1.6 }); },
  stipa(r, H, d) {                                                      // a tussock: crossed cards bending from the base, the awns swing in the wind
    const leaf = new Geo(), n = Math.round(6 * Math.min(1.3, d)) + 2, crownC = V(0, H * 0.5, 0);
    for (let k = 0; k < n; k++) {
      const yaw = k / n * Math.PI + (r() - 0.5) * 0.4, side = dirAt(yaw, 0), ax = V(0, 1, 0).addScaledVector(side.clone().cross(V(0, 1, 0)), (r() - 0.5) * 0.3).normalize();
      bendCard(leaf, V((r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.06), ax, side, H * 0.9, H, V(side.z, 0.8, -side.x).normalize(), [0, 0.1, r()], [0.07 * H, 0.9, r()]);
    }
    return { bark: new Geo(), leaf, H, R: H * 0.5, crown: crownC };
  },
  baobab(r, H, d) {                                                     // a bottle trunk and a sparse crown of thick crooked branches like roots
    const bark = new Geo(), leaf = new Geo(), R0 = 0.35 + H * 0.085, split = H * (0.42 + r() * 0.15), crownC = V(0, H * 0.82, 0);
    const lean = V((r() - 0.5) * 0.1, 1, (r() - 0.5) * 0.1).normalize(), trunk = [], rads = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; trunk.push(lean.clone().multiplyScalar(split * t)); rads.push(R0 * (i === 0 ? 1.12 : 1 + 0.06 * Math.sin(t * Math.PI * 0.9) - 0.42 * Math.pow(t, 2.2))); }
    tube(bark, trunk, rads, Math.max(10, Math.round(18 * d)), (t) => [swayAt(t * split, H) * 0.2, 0, r()], 1.4, 2.4);
    const top = trunk[8], limbs = 5 + Math.floor(r() * 4), Rt = rads[8];
    const ends = (p, dir, L, rad, lvl) => {
      const pts = limb(p, dir, L, 4, V(0, 1, 0), lvl ? 0.22 : 0.07);
      tube(bark, pts, pts.map((_, i) => rad * (1 - i / 5 * 0.6)), Math.max(4, Math.round((9 - lvl * 3) * d)), (t) => [swayAt(p.y, H, t * L) * 0.4, 0, r()], 0.9, 1.8);
      const end = pts[pts.length - 1];
      if (lvl >= 1) {                                                   // a sparse cluster of leaves at the twig ends
        for (let k = 0; k < Math.round(3 * Math.min(1.3, d)); k++) { const c = end.clone().add(V((r() - 0.5) * 1.6, r() * 0.9, (r() - 0.5) * 1.6)), sz = 1.6 + r() * 0.8; tuft(leaf, c, sz, c.clone().sub(crownC).add(V(0, 2, 0)).normalize(), [swayAt(c.y, H, L) * 0.5, 1, r()], r); }
        return;
      }
      for (let k = 0; k < 2 + Math.floor(r() * 2); k++) { const nd = dir.clone().applyAxisAngle(V(0, 1, 0), (r() - 0.5) * 1.6); nd.y = Math.max(0.05, nd.y + 0.1 + r() * 0.25); nd.normalize(); ends(end, nd, L * (0.45 + r() * 0.2), rad * 0.45, lvl + 1); }
    };
    for (let k = 0; k < limbs; k++) {
      const yaw = k / limbs * 6.28 + (r() - 0.5) * 0.5, d0 = dirAt(yaw, 0.08 + r() * 0.3), p0 = top.clone().addScaledVector(V(d0.x, 0, d0.z).normalize(), Rt * 0.5).add(V(0, -0.2, 0));
      ends(p0, d0, H * (0.22 + r() * 0.14), Rt * (0.32 + r() * 0.12), 0);
    }
    return { bark, leaf, H, R: Math.max(R0 + 1, H * 0.42), crown: crownC };
  },
  reed(r, H, d) {                                                       // a stand: crossed cards of stems bending from the base, densest in the middle
    const leaf = new Geo(), W = 0.4 + r() * 0.7, n = Math.round(9 * Math.min(1.3, d) * (0.6 + W)), crownC = V(0, H * 0.6, 0);
    for (let k = 0; k < n; k++) {
      const a = r() * 6.28, rr = W * Math.sqrt(r()), c = V(Math.sin(a) * rr, 0, Math.cos(a) * rr), yaw = r() * 6.28, h = H * (0.75 + 0.3 * r()) * (1 - 0.25 * rr / W);
      for (let q = 0; q < 2; q++) {
        const side = dirAt(yaw + q * 1.57, 0), ax = V((r() - 0.5) * 0.12, 1, (r() - 0.5) * 0.12).normalize();
        bendCard(leaf, c, ax, side, h * 0.38, h, V(c.x, W, c.z).normalize(), [0, 0.1, r()], [0.05 * h, 0.7, r()]);
      }
    }
    return { bark: new Geo(), leaf, H, R: W + H * 0.2, crown: crownC };
  },
  coconut(r, H, d) {                                                    // a slender ringed trunk curving and leaning; drooping feather leaves; coconuts below the crown
    const bark = new Geo(), leaf = new Geo(), lean = 0.18 + r() * 0.3, ly = r() * 6.28, trunk = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14, k = lean * H * (0.6 * t * t + 0.4 * t) - lean * H * 0.25 * t * t * t; trunk.push(V(Math.sin(ly) * k, H * t * (1 - lean * 0.15), Math.cos(ly) * k)); }   // a bow: leans out, the top turns back up
    tube(bark, trunk, trunk.map((_, i) => (i === 0 ? 0.3 : 0.19 - 0.03 * i / 14)), Math.max(6, Math.round(9 * d)), (t) => [swayAt(t * H, H) * 1.5, 0, r()], 0.6, 1.4);
    const top = trunk[14], crownC = top.clone().add(V(0, 0.3, 0));
    const frond = (yaw, pitch, L) => {
      const n = Math.max(5, Math.round(9 * d)), dir = dirAt(yaw, pitch), pts = limb(top.clone().add(V(0, 0.2, 0)), dir, L, n, V(0, -1, 0), 0.42);
      for (const side of [-1, 1]) {
        const b = leaf.count;
        for (let i = 0; i <= n; i++) {
          const p = pts[i], t = i / n, tg = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), sd = perp(tg), up = tg.clone().cross(sd).normalize();
          if (up.y < 0) up.negate();
          const w = 0.75 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.95) + 0.06, fold = sd.clone().multiplyScalar(side * w).addScaledVector(up, -w * 0.6), wind = [swayAt(H, H) * 1.4 + t * L * 0.06, 0.7 + t * 0.3, r()];
          const nrm = up.clone().add(V(0, 0.5, 0)).normalize();
          leaf.vert(p, nrm, 0.25, t, wind); leaf.vert(p.clone().add(fold), nrm, 0.25 + side * 0.25, t, wind);
        }
        for (let i = 0; i < n; i++) { const a = b + i * 2; leaf.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
    };
    const nf = Math.round(24 + r() * 6);
    for (let k = 0; k < nf; k++) frond(k * 2.4 + r() * 0.3, 0.9 - 1.5 * (k / nf) + (r() - 0.5) * 0.2, 4.6 + r() * 1.6);
    for (let k = 0; k < 3; k++) card(leaf, top.clone().add(V(0, -1.1, 0)), V(0, 1, 0), dirAt(k * 2.1 + r(), 0), 1.2, 1.2, V(0, 1, 0), [swayAt(H, H), 0.2, r()], [0.5, 0.2, 1, 0.8]);   // the coconuts
    return { bark, leaf, H: top.y + 2, R: 6, crown: crownC };
  },
  banana(r, H, d) {                                                     // a clump: a false stem with a crown of paddle leaves, and a few shorter shoots around it
    const bark = new Geo(), leaf = new Geo(), crownC = V(0, H * 0.75, 0), stems = [[V(), H]];
    for (let k = 0, n = Math.floor(r() * 3); k < n; k++) { const a = r() * 6.28, o = 0.4 + r() * 0.4; stems.push([V(Math.sin(a) * o, 0, Math.cos(a) * o), H * (0.35 + r() * 0.4)]); }
    for (const [base, h] of stems) {
      const top = base.clone().add(V((r() - 0.5) * 0.2, h * 0.62, (r() - 0.5) * 0.2)), R0 = 0.08 + h * 0.025;
      tube(bark, [base, base.clone().lerp(top, 0.5), top], [R0 * 1.15, R0, R0 * 0.8], Math.max(6, Math.round(8 * d)), (t) => [swayAt(t * h * 0.62, h) * 0.8, 0, r()], 0.4, 1.0);
      const nl = Math.round((8 + r() * 4) * Math.min(1.2, d) * (h / H + 0.3));
      for (let k = 0; k < nl; k++) {
        const L = h * (0.5 + r() * 0.15) + 0.4, pts = limb(top.clone().add(V(0, 0.1 * k / nl, 0)), dirAt(k * 2.4 + r() * 0.4, 1.25 - 0.9 * (k / nl) + (r() - 0.5) * 0.3), L, Math.max(4, Math.round(7 * d)), V(0, -1, 0), 0.25);
        ribbon(leaf, pts, (t) => (t < 0.18 ? 0.03 : 0.36 * L / 2.5 * Math.sin(Math.min(1, (t - 0.18) / 0.82 * 1.02) * Math.PI * 0.97) + 0.03), (t) => [swayAt(top.y, h) + 0.05 * L * t, 0.5 + 0.5 * t, r()], 0.5);
      }
    }
    return { bark, leaf, H: H * 1.05, R: H * 0.5, crown: crownC };
  },
  treefern(r, H, d) {                                                   // a slender fibrous trunk, a shuttlecock of fronds arching out from the top
    const bark = new Geo(), leaf = new Geo(), lean = V((r() - 0.5) * 0.15, 1, (r() - 0.5) * 0.15).normalize(), trunk = [];
    for (let i = 0; i <= 8; i++) trunk.push(lean.clone().multiplyScalar(H * i / 8).add(V(Math.sin(i * 0.9) * 0.04, 0, 0)));
    tube(bark, trunk, trunk.map((_, i) => 0.16 - 0.04 * i / 8 + (i === 0 ? 0.08 : 0)), Math.max(6, Math.round(8 * d)), (t) => [swayAt(t * H, H), 0, r()], 0.5, 1.0);
    const top = trunk[8], crownC = top.clone(), n = Math.round((12 + r() * 6) * Math.min(1.2, d));
    for (let k = 0; k < n; k++) {
      const L = 2 + H * 0.2 + r() * 1.2, pts = limb(top.clone(), dirAt(k * 2.4 + r() * 0.3, 0.9 - 0.7 * r()), L, Math.max(5, Math.round(8 * d)), V(0, -1, 0), 0.55);
      ribbon(leaf, pts, (t) => 0.28 * L * Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.92) + 0.03, (t) => [swayAt(top.y, H) + 0.04 * L * t, 0.4 + 0.6 * t, r()], 0.5, true);
    }
    return { bark, leaf, H: H + 1, R: 3 + H * 0.15, crown: crownC };
  },
  kapok(r, H, d) {                                                      // a straight trunk on plank buttresses, bare to high up; a wide flat crown in tiers
    const bark = new Geo(), leaf = new Geo(), R0 = 0.5 + H * 0.022, crownB = H * (0.62 + r() * 0.1), crownC = V(0, H * 0.85, 0), trunk = [];
    for (let i = 0; i <= 8; i++) trunk.push(V((r() - 0.5) * 0.15, crownB * i / 8, (r() - 0.5) * 0.15));
    tube(bark, trunk, trunk.map((_, i) => R0 * (1 - 0.35 * i / 8)), Math.max(8, Math.round(12 * d)), (t) => [swayAt(t * crownB, H) * 0.4, 0, r()], 1.0, 2.0);
    const nb = 4 + Math.floor(r() * 3);                                 // the buttresses: thin walls running down and out from the trunk
    for (let k = 0; k < nb; k++) {
      const a = k / nb * 6.28 + (r() - 0.5) * 0.4, dx = Math.sin(a), dz = Math.cos(a), out = R0 * (2.5 + r() * 2), up = 2.5 + r() * 3;
      for (let q = 0; q < 4; q++) { const f = q / 3, o = R0 * 0.6 + (out - R0 * 0.6) * (1 - f); tube(bark, [V(dx * R0 * 0.6, up * f + 0.3, dz * R0 * 0.6), V(dx * o, 0.02 + up * f * 0.15, dz * o)], [0.16, 0.1], 4, () => [0, 0, 0], 0.6, 1.2); }
    }
    const tiers = 2 + Math.floor(r() * 2);
    for (let tq = 0; tq < tiers; tq++) {
      const y = crownB + (H - crownB) * 0.3 * tq, nl = 4 + Math.floor(r() * 3);
      for (let k = 0; k < nl; k++) {
        const yaw = k / nl * 6.28 + tq * 0.7 + (r() - 0.5) * 0.4, L = H * (0.36 - 0.08 * tq) * (0.8 + 0.4 * r()), p0 = V(0, y, 0);
        const pts = limb(p0, dirAt(yaw, 0.12 + r() * 0.18), L, 4, V(0, 1, 0), 0.012);
        tube(bark, pts, pts.map((_, i) => R0 * 0.3 * (1 - i / 5 * 0.7)), Math.max(4, Math.round(6 * d)), (t) => [swayAt(y, H, t * L) * 0.5, 0, r()], 0.8, 1.6);
        for (let s2 = 0.25; s2 <= 1.0; s2 += 0.13 / Math.max(0.6, d)) {   // leaf clusters along the outer part, a flat layer on top
          const i0 = Math.min(pts.length - 2, Math.floor(s2 * (pts.length - 1))), c = pts[i0].clone().lerp(pts[i0 + 1], s2 * (pts.length - 1) - i0).add(V((r() - 0.5) * 2, 0.6 + r() * 1.2, (r() - 0.5) * 2)), sz = 2.4 + r() * 1.2;
          tuft(leaf, c, sz, c.clone().sub(crownC).add(V(0, 4, 0)).normalize(), [swayAt(c.y, H, s2 * L) * 0.6, 1, r()], r);
        }
      }
    }
    return { bark, leaf, H: H + 2, R: H * 0.4, crown: crownC };
  },
  opuntia(r, H, d) {                                                    // pads: each grows from the rim of another, in a loose fan
    const bark = new Geo(), leaf = new Geo(), crownC = V(0, H * 0.5, 0), pads = [];
    tube(bark, [V(), V(0, 0.25, 0)], [0.1, 0.08], 8, () => [0, 0, 0]);     // the woody base
    const grow = (base, yaw, tilt, s, lvl) => {
      const side = V(Math.cos(yaw), 0, -Math.sin(yaw)), up = V(0, Math.cos(tilt), 0).addScaledVector(side, Math.sin(tilt)).normalize(), h = 0.38 * s;   // leans in its own plane: a fan
      card(leaf, base, up, side, h * 0.8, h, side.clone().cross(up).normalize(), [0.01, 0.1, r()]);
      pads.push(1);
      if (lvl >= 4 || base.y + up.y * h > H) return;
      const kids = lvl === 0 ? 2 + (r() < 0.6 ? 1 : 0) : 1 + (r() < 0.75 ? 1 : 0);
      for (let k = 0; k < kids; k++) {
        const along = 0.7 + r() * 0.25, offs = (k - (kids - 1) / 2) * 0.35;
        grow(base.clone().addScaledVector(up, h * along).addScaledVector(side, offs * h * 0.9), yaw + (r() - 0.5) * 1.4, Math.max(-0.9, Math.min(1.2, tilt + (k - (kids - 1) / 2) * 0.8 + (r() - 0.5) * 0.8)), s * (0.85 + r() * 0.2), lvl + 1);
      }
    };
    grow(V(0, 0.2, 0), r() * 6.28, 0.1, 1 + H * 0.2, 0);
    return { bark, leaf, H, R: H * 0.7, crown: crownC };
  },
};
// shrubs from one base: straight stems fanning out and arching, tufts along them
function stemShrub(r, H, d, o) {
  const bark = new Geo(), leaf = new Geo(), crownC = V(0, H * 0.55, 0), n = o.stems[0] + Math.floor(r() * (o.stems[1] - o.stems[0]));
  for (let k = 0; k < n; k++) {
    const yaw = r() * 6.28, L = H * (0.75 + r() * 0.35) * (o.wide || 1), pts = limb(V((r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2), dirAt(yaw, 1.5 - o.spread * (0.4 + r() * 0.8)), L, 4, V(Math.sin(yaw), -0.3, Math.cos(yaw)).normalize(), o.arch);
    tube(bark, pts, pts.map((_, i) => o.rad * (1 - i / 5) + 0.006), 3, (t) => [swayAt(t * L, H) * 1.5, 0, r()]);
    const nt = Math.max(1, Math.round(4 * o.fill * Math.min(1.3, d) * (L / 2.5 + 0.5)));
    for (let q = 0; q < nt; q++) {
      const t = 0.35 + 0.65 * (q + r()) / nt, i0 = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1))), c = pts[i0].clone().lerp(pts[i0 + 1], t * (pts.length - 1) - i0);
      tuft(leaf, c, o.tuft[0] + r() * o.tuft[1], c.clone().sub(crownC).add(V(0, H * 0.3, 0)).normalize(), [swayAt(c.y, H) * 1.5, 1, r()], r);
    }
  }
  return { bark, leaf, H, R: H * 0.6 * (o.wide || 1), crown: crownC };
}
// a dense, rounded crown of short crooked stems (thorny shrubs), optionally on a short trunk
function thicket(r, H, d, o) {
  const bark = new Geo(), leaf = new Geo(), W = H * o.width * (0.8 + r() * 0.4) * 0.5, cy = o.trunk ? o.trunk + (H - o.trunk) * 0.5 : H * 0.5, crownC = V(0, cy, 0);
  if (o.trunk) tube(bark, [V(), V((r() - 0.5) * 0.2, o.trunk * 0.5, 0), V((r() - 0.5) * 0.3, o.trunk, (r() - 0.5) * 0.3)], [o.rad, o.rad * 0.85, o.rad * 0.7], 6, (t) => [swayAt(t * o.trunk, H), 0, r()]);
  const n = Math.round(o.n * Math.min(1.3, d) * Math.max(0.6, H / 3));
  const ry = (H - (o.trunk || 0)) * 0.55;
  for (let k = 0; k < n; k++) {
    const a = r() * 6.28, e = (r() - 0.25) * 1.5, c = V(Math.sin(a) * Math.cos(e) * W, cy + Math.sin(e) * ry, Math.cos(a) * Math.cos(e) * W).multiplyScalar(1).lerp(crownC, 0.25 * r());
    c.y = Math.max(0.15, c.y);
    if (k % 3 === 0) { const from = o.trunk ? V(0, o.trunk, 0) : V((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3); tube(bark, [from, from.clone().lerp(c, 0.5).add(V((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4)), c], [o.rad * 0.5, o.rad * 0.35, 0.008], 3, (t) => [swayAt(c.y * t, H), 0, r()]); }
    tuft(leaf, c, o.tuft[0] + r() * o.tuft[1], c.clone().sub(crownC).add(V(0, H * 0.2, 0)).normalize(), [swayAt(c.y, H) * 1.3, 1, r()], r);
  }
  return { bark, leaf, H, R: W + 0.4, crown: crownC };
}
// a low mound of tufts (dwarf shrubs)
function mound(r, H, d, o) {
  const bark = new Geo(), leaf = new Geo(), W = H * o.width * (0.8 + r() * 0.5), crownC = V(0, H * 0.3, 0), n = Math.round(o.n * Math.min(1.3, d));
  for (let k = 0; k < n; k++) {
    const a = r() * 6.28, rr = W * Math.sqrt(r()), c = V(Math.sin(a) * rr, H * (0.35 + 0.5 * (1 - (rr / W) ** 2)) * (0.7 + 0.3 * r()), Math.cos(a) * rr);
    tuft(leaf, c, H * (o.tuft[0] / 0.35) * (0.8 + r() * 0.5) * 0.5 + o.tuft[1] * r() * H, c.clone().sub(crownC).add(V(0, H, 0)).normalize(), [0.02 + 0.02 * H, 1, r()], r);
  }
  return { bark, leaf, H, R: W + 0.1, crown: crownC };
}
// a card whose base stays put and whose top swings: grass blades, reeds (w0 — wind at the base, w1 — at the top)
function bendCard(G, c, ax, side, w, h, nrm, w0, w1) {
  const b = G.count, p = (sx, t) => c.clone().addScaledVector(side, sx * w / 2).addScaledVector(ax, t * h);
  G.vert(p(-1, 0), nrm, 0, 0, w0); G.vert(p(1, 0), nrm, 1, 0, w0); G.vert(p(-1, 1), nrm, 0, 1, w1); G.vert(p(1, 1), nrm, 1, 1, w1);
  G.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
}
// a leafy ribbon along a curved axis, lying flat (normal up), its width by t — fern fronds; uv across 0…1, along 0…1
function ribbon(G, pts, width, wind, uvW = 1, flat = false) {
  const n = pts.length - 1, b = G.count;
  for (let i = 0; i <= n; i++) {
    const t = i / n, tg = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), sd = perp(tg), up = tg.clone().cross(sd).normalize();
    if (up.y < 0) up.negate();
    const w = width(t), nrm = up.clone().add(V(0, flat ? 0.6 : 0.3, 0)).normalize(), wd = wind(t);
    G.vert(pts[i].clone().addScaledVector(sd, -w), nrm, 0, t, wd); G.vert(pts[i].clone().addScaledVector(sd, w), nrm, uvW * 2 > 1 ? 1 : uvW * 2, t, wd);
  }
  for (let i = 0; i < n; i++) { const a = b + i * 2; G.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
}

// One plant: { bark, leaf: BufferGeometry, height, radius, crown } — size 0.4..1.2 scales a mature height within the species' range
export function growPlant(id, { seed = 1, size = 1, detail = 1 } = {}) {
  const S = SPECIES[id], r = rng(seed * 7919 + id.length * 104729), H = (S.height[0] + (S.height[1] - S.height[0]) * r()) * size;
  const t0 = performance.now(), g = GROW[id](r, H, detail);
  return { bark: g.bark.count ? g.bark.build() : null, leaf: g.leaf.build(), height: g.H, radius: g.R, crown: g.crown, ms: performance.now() - t0 };
}

/* ---------------- materials and wind ---------------- */
export function windUniforms() {
  return { uWind: { value: 0.5 }, uWindDir: { value: new THREE.Vector2(0.8, 0.6) }, uTime: { value: 0 }, uSeason: { value: 0 } };
}
// wind after the instance transform (world space), so instanced trees all bend downwind; gusts travel across the land
const WIND_VERT = /* glsl */`
  vec4 mvPosition = vec4(transformed, 1.0);
  float wsc = 1.0; vec3 ipos = vec3(0.0);
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition; wsc = length(instanceMatrix[0].xyz); ipos = instanceMatrix[3].xyz;
#endif
  {
    vec2 wp = (modelMatrix * vec4(ipos, 1.0)).xz;
    float gust = 0.6 + 0.4 * sin(dot(wp, uWindDir) * 0.035 - uTime * 1.3) * sin(dot(wp, vec2(-uWindDir.y, uWindDir.x)) * 0.02 + uTime * 0.4);
    float sway = aWind.x * wsc * uWind * (gust + 0.25 * sin(uTime * 1.7 + aWind.z * 6.28 + wp.x * 0.1));
    mvPosition.xz += uWindDir * sway;
    mvPosition.y -= 0.15 * sway * sway / max(1.0, aWind.x * 20.0);
    float fl = aWind.y * uWind * 0.06 * wsc;                                  // leaves flutter
    mvPosition.xyz += vec3(sin(uTime * 7.0 + aWind.z * 40.0), sin(uTime * 9.0 + aWind.z * 23.0) * 0.6, cos(uTime * 8.0 + aWind.z * 31.0)) * fl;
  }
  mvPosition = modelViewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;
`;
function addWind(m, wu, leafy, extraFrag = '') {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, wu);
    sh.vertexShader = 'attribute vec3 aWind;\nuniform float uWind, uTime, uSeason; uniform vec2 uWindDir;\nvarying float vPhase;\n' + sh.vertexShader
      .replace('#include <project_vertex>', WIND_VERT + 'vPhase = aWind.z;');
    if (leafy) sh.fragmentShader = 'uniform float uSeason;\nvarying float vPhase;\n' + sh.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);   // foliage: shade by the crown\'s outward normal on both faces')
      .replace('#include <alphatest_fragment>', '  { vec2 tsz = vMapUv * 512.0; float lod = 0.5 * log2(max(dot(dFdx(tsz), dFdx(tsz)), dot(dFdy(tsz), dFdy(tsz)))); diffuseColor.a *= 1.0 + max(0.0, lod) * 0.28; }   // mipmaps thin the cut-out: keep its coverage\n#include <alphatest_fragment>')
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + extraFrag);
  };
  m.customProgramCacheKey = () => 'plant-' + (leafy ? 'leaf' : 'bark') + extraFrag.length;
}
// autumn: deciduous foliage turns yellow (birch) or russet (oak), each leaf cluster at its own pace
const autumn = (r, g, b) => `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${r}, ${g}, ${b}) * (0.7 + 0.5 * dot(diffuseColor.rgb, vec3(1.0))), smoothstep(vPhase * 0.6, vPhase * 0.6 + 0.4, uSeason));`;
const AUTUMN = {
  hazel: autumn(0.8, 0.66, 0.2), hawthorn: autumn(0.62, 0.3, 0.12), blackthorn: autumn(0.7, 0.55, 0.18),
  blueberry: autumn(0.72, 0.16, 0.12), fern: autumn(0.6, 0.34, 0.14),
  larch: autumn(0.86, 0.62, 0.16), dwarfbirch: autumn(0.8, 0.24, 0.1), baobab: autumn(0.72, 0.6, 0.22), reed: autumn(0.74, 0.6, 0.36),
  birch: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85, 0.66, 0.16) * (0.7 + 0.5 * dot(diffuseColor.rgb, vec3(1.0))), smoothstep(vPhase * 0.6, vPhase * 0.6 + 0.4, uSeason));',
  oak: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.36, 0.14) * (0.7 + 0.5 * dot(diffuseColor.rgb, vec3(1.0))), smoothstep(vPhase * 0.6, vPhase * 0.6 + 0.4, uSeason));',
};
export function plantMaterials(id, wu) {
  const S = SPECIES[id], bt = barkTexture(S.bark), lt = leafTexture(S.leaf);
  const bark = new THREE.MeshStandardMaterial({ map: bt, bumpMap: bt, bumpScale: 2.0, roughness: 0.92, metalness: 0 });
  const leaf = new THREE.MeshStandardMaterial({ map: lt, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1, metalness: 0, envMapIntensity: 0.7 });
  addWind(bark, wu, false); addWind(leaf, wu, true, S.deciduous ? AUTUMN[id] : '');
  translucent(leaf, { amount: 0.5, tint: [1.1, 1.25, 0.55] });   // liść pod słońce: żółtozielony (js/render/translucency.js)
  const depth = (map, alphaTest) => { const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest }); addWind(dm, wu, false); return dm; };
  return { bark, leaf, barkDepth: depth(null, 0), leafDepth: depth(lt, 0.42) };
}
