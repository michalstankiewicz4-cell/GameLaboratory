// Roślinność krajobrazu: lasy, zagajniki, oazy, zarośla i trawa na terenie z RegionKit/LandKit — gatunek z biomu
// (północny, równiny, pustynia, tajga, tundra, góry, step, sawanna, mokradła, tropiki, wulkany), miejsce z gruntu (woda, wysokość, nachylenie). Reguły z laboratorium roślin (widok
// Krajobraz); rysuje ForestKit (pełne modele blisko kamery, impostory dalej, trawa wokół kamery).
//
// VEG_DEFAULTS — ustawienia (zasób „vegetation” z laboratorium roślin): density — gęstość drzew (0.05…2), grass —
//   gęstość trawy (0…1), grassR — promień trawy wokół kamery [m], lod — odległość pełnych modeli [m], impostors,
//   season (0 lato … 1 jesień), seed — rozmieszczenie, radius — promień lasu wokół kamery [m] (kafelki 256 m)
// scatterArea(T, x0, z0, x1, z1, { density, forestSeed }, seed) → [{ id, x, y, z, yaw, s, v }] — rośliny w prostokącie
//   mapy; forestSeed — ziarno pola lasów na całą mapę (bez niego: seed; kafelki z różnym seed miały różne lasy i lasy
//   urywały się na brzegach kafelków 256 m)
// forestCover(T, { forestSeed }) → { data: Uint8Array RGBA M×M (r — pokrycie lasem, g — udział iglastych), M } — te same
//   reguły co scatterArea; forestTexture(T, def) — tekstura dla terenu (ściółka pod drzewami, LandKit setForest)
// createVegetation(renderer, scene) → { set(land, def) — land: { T, uniforms, btex } (teren sceny) albo null,
//   update(camera, dt), light(sun, hemi, fog, env), fog(gęstość), wind(m/s, kierunek° — dokąd wieje: 0° +z, 90° +x;
//   siła PlantKit 0…1,5 — pełna przy 24 m/s), visible, counts (rośliny, blisko, daleko, kafelki, trawa, species —
//   rośliny według gatunku), dispose() }; zmiana samych lod, impostors i season — w miejscu, bez nowego rozmieszczenia
import * as THREE from '../../../vendor/three/three.module.js';
import { sampleHeight, fbm } from '../../envs/land/landkit.js';
import { biomeAt } from '../../envs/land/regionkit.js';
import { windUniforms } from './plantkit.js';
import { Forest, grassField, plantLight } from './forestkit.js';

export const VEG_DEFAULTS = { density: 1, grass: 0.8, grassR: 45, lod: 110, impostors: true, season: 0, seed: 7, radius: 1200 };
const TILE = 256;

// odległość do wody (oazy, brzegi jezior): siatka 96 × 96 na mapę, liczona raz na teren
const WATER = new WeakMap();
function waterGrid(T) {
  if (WATER.has(T)) return WATER.get(T);
  const G = 96, cellG = T.size / G, wd = new Float32Array(G * G).fill(1e9), q = [];
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) if (sampleHeight(T, (i + 0.5) * cellG, (j + 0.5) * cellG) < 0) { wd[j * G + i] = 0; q.push(j * G + i); }
  for (let qi = 0; qi < q.length; qi++) {
    const p = q[qi], pi = p % G, pj = (p / G) | 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = pi + a, z = pj + b; if (x < 0 || z < 0 || x >= G || z >= G) continue;
      const k = z * G + x; if (wd[k] > wd[p] + cellG) { wd[k] = wd[p] + cellG; q.push(k); }
    }
  }
  const at = (x, z) => wd[Math.min(G - 1, Math.max(0, Math.floor(z / cellG))) * G + Math.min(G - 1, Math.max(0, Math.floor(x / cellG)))];
  WATER.set(T, at); return at;
}

// Gdzie stoi każda roślina: siatka z rozrzutem; biom wybiera gatunki, grunt decyduje (woda, wysokość, nachylenie)
export function scatterArea(T, x0, z0, x1, z1, { density = 1, forestSeed } = {}, seed = 1) {
  const fs = forestSeed ?? seed;
  const out = [], size = T.size, rel = (h) => h / Math.max(1, T.relief);
  let s = seed >>> 0; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const water = waterGrid(T);
  const step = 7 / Math.sqrt(Number.isFinite(density) ? Math.min(4, Math.max(0.05, density)) : 1);   // gęstość 0,05–4 (zły zapis — 1): krok zawsze dodatni
  const pick = (tab) => { let t = r() * tab.reduce((a, b) => a + b[1], 0); for (const [id, w] of tab) { t -= w; if (t <= 0) return id; } return tab[0][0]; };
  const wrap = (v) => (T.wrap ? ((v % size) + size) % size : v);
  for (let z = z0; z < z1; z += step) for (let x = x0; x < x1; x += step) {
    const px = x + (r() - 0.5) * step * 0.9, pz = z + (r() - 0.5) * step * 0.9, mx = wrap(px), mz = wrap(pz);
    if (!T.wrap && (mx < 0 || mz < 0 || mx >= size || mz >= size)) continue;
    const h = sampleHeight(T, mx, mz);
    if (h < 0.6) continue;
    const e = 3, sl = Math.hypot(sampleHeight(T, wrap(mx + e), mz) - h, sampleHeight(T, mx, wrap(mz + e)) - h) / e;
    if (sl > 0.7) continue;
    const b = biomeAt(T, mx, mz), u = mx / size, v = mz / size, dw = water(mx, mz);
    const forestN = forestNoise(u, v, fs);
    let id = null, under = null;                                        // under: runo (krzewinki, paprocie) obok drzewa w lesie
    const roll = r();
    if (roll < b.temperate) {                                            // północ: lasy świerkowe i sosnowe, brzozy na skrajach, jałowiec na wrzosowisku
      if (rel(h) > 0.55 || sl > 0.55) {                                 // nad granicą lasu: kosodrzewina, wyżej wrzos
        if (sl < 0.62 && rel(h) < 0.8 && r() < 0.35) id = rel(h) < 0.7 ? 'mugo' : 'heather';
      } else if (forestN > 0.0) {
        id = pick([['spruce', 0.55 - rel(h) * 0.4], ['pine', 0.3 + rel(h) * 0.4 + (sl > 0.3 ? 0.3 : 0)], ['birch', forestN < 0.12 ? 0.35 : 0.1], ['hazel', forestN < 0.06 ? 0.25 : 0.03]]);
        if (r() < 0.6) under = pick([['blueberry', 0.55], ['fern', 0.3], ['heather', id === 'pine' ? 0.25 : 0.03]]);
      } else if (r() < (forestN > -0.06 ? 0.2 : 0.12)) id = pick([['birch', 0.5], ['juniper', 0.8], ['pine', 0.2], ['heather', 1.2], ['hazel', forestN > -0.06 ? 0.6 : 0.05], ['fern', 0.3]]);
    } else if (roll < b.temperate + b.plains) {                         // równiny: zagajniki dębów i brzóz, samotne dęby w polach, brzozy nad wodą, krzewy na skrajach
      if (forestN > 0.18) { id = pick([['oak', 0.5], ['birch', 0.3], ['pine', 0.2], ['hazel', 0.15]]); if (r() < 0.35) under = pick([['fern', 0.6], ['hazel', 0.2]]); }
      else if (forestN > 0.1 && r() < 0.25) id = pick([['hawthorn', 0.4], ['blackthorn', 0.4], ['hazel', 0.2]]);   // skraj zagajnika: żywopłot krzewów
      else if (dw < 60 && r() < 0.3) id = 'birch';
      else if (r() < 0.02) id = 'oak';
      else if (r() < 0.02) id = 'juniper';
      else if (r() < 0.015) id = pick([['hawthorn', 0.5], ['blackthorn', 0.5]]);
    } else if (roll < b.temperate + b.plains + b.desert) {              // pustynia: palmy w oazach przy wodzie, akacje, krzewy kreozotowe, kępy, kaktusy
      if (dw < 110 && h < 8) { if (r() < 0.3) id = 'palm'; }
      else if (r() < 0.03 && sl < 0.3) id = 'acacia';
      else if (r() < 0.012 && sl > 0.05 && sl < 0.45) id = 'saguaro';   // na kamienistych stokach
      else if (r() < 0.1 && sl < 0.35) id = pick([['saltbush', 0.35], ['creosote', 0.4], ['spinifex', 0.35], ['thornbush', 0.12], ['opuntia', 0.12]]);
    } else if (roll < b.temperate + b.plains + b.desert + b.taiga) {    // tajga: gęsty las świerkowy z sosną i modrzewiem, brzozy na skrajach i nad wodą, borówka w runie
      if (rel(h) > 0.5 || sl > 0.55) { if (sl < 0.6 && r() < 0.25) id = pick([['mugo', 0.4], ['juniper', 0.4], ['heather', 0.6], ['larch', rel(h) < 0.6 ? 0.3 : 0]]); }
      else if (forestN > -0.12) {
        id = pick([['spruce', 0.6], ['pine', 0.3 + (sl > 0.3 ? 0.3 : 0)], ['larch', 0.2 + rel(h) * 0.4], ['birch', forestN < 0 ? 0.3 : 0.08]]);
        if (r() < 0.7) under = pick([['blueberry', 0.6], ['heather', 0.25], ['fern', 0.12]]);
      } else if (dw < 80 && r() < 0.3) id = 'birch';
      else if (r() < 0.15) id = pick([['heather', 1], ['blueberry', 0.6], ['juniper', 0.4]]);
    } else if (roll < b.temperate + b.plains + b.desert + b.taiga + b.tundra) {   // tundra: bez drzew — krzewinki i płożący jałowiec
      if (r() < 0.2 && sl < 0.5) id = pick([['dwarfbirch', 0.8], ['heather', 0.45], ['blueberry', 0.55], ['juniper', 0.3], ['mugo', 0.05]]);
    } else if (roll < b.temperate + b.plains + b.desert + b.taiga + b.tundra + b.alpine) {   // góry: las do granicy, wyżej kosodrzewina i hale, szczyty nagie
      if (rel(h) < 0.42 && sl < 0.6) {
        if (forestN > 0.05) { id = pick([['spruce', 0.6], ['pine', 0.3], ['larch', 0.1 + rel(h) * 0.8]]); if (r() < 0.4) under = pick([['blueberry', 0.6], ['fern', 0.3]]); }   // modrzew wyżej, pod granicą lasu
        else if (r() < 0.04) id = pick([['juniper', 0.6], ['spruce', 0.3]]);
      } else if (rel(h) < 0.64 && sl < 0.62 && r() < 0.3) id = pick([['mugo', 0.6], ['juniper', 0.3], ['heather', 0.5]]);
    } else if (roll < b.temperate + b.plains + b.desert + b.taiga + b.tundra + b.alpine + b.steppe) {   // step: trawa; krzewy w jarach i nad wodą, rzadko drzewo
      if (dw < 70 && r() < 0.2) id = pick([['birch', 0.4], ['blackthorn', 0.4], ['hawthorn', 0.3]]);
      else if (sl > 0.12 && r() < 0.05) id = pick([['blackthorn', 0.5], ['hawthorn', 0.4]]);
      else if (r() < 0.004) id = 'oak';
      else if (sl < 0.3 && r() < 0.14) id = 'stipa';                     // kępy ostnicy w trawie
    } else if (roll < b.temperate + b.plains + b.desert + b.taiga + b.tundra + b.alpine + b.steppe + b.savanna) {   // sawanna: samotne akacje, palmy przy wodzie, kolczaste krzewy
      if (dw < 90 && h < 10 && r() < 0.12) id = pick([['palm', 0.4], ['acacia', 0.6]]);
      else if (r() < 0.035 && sl < 0.35) id = 'acacia';
      else if (r() < 0.004 && sl < 0.3) id = 'baobab';                   // samotne baobaby
      else if (r() < 0.03 && sl < 0.4) id = pick([['thornbush', 0.6], ['saltbush', 0.2]]);
    } else if (b.wetland > 0 && (roll < b.temperate + b.plains + b.desert + b.taiga + b.tundra + b.alpine + b.steppe + b.savanna + b.wetland || !(b.tropical || b.volcanic))) {   // mokradła: trzcina przy wodzie i w łanach, brzozy i sosny na kępach, wrzos, brzoza karłowata
      if (dw < 45 && r() < 0.55) id = 'reed';
      else if (forestN < -0.1 && r() < 0.4) id = 'reed';                 // łany trzciny
      else if (forestN > 0.15 && r() < 0.6) { id = pick([['birch', 0.6], ['pine', 0.4]]); if (r() < 0.5) under = pick([['blueberry', 0.4], ['fern', 0.4], ['heather', 0.3]]); }
      else if (r() < 0.2) id = pick([['heather', 0.5], ['fern', 0.4], ['blueberry', 0.3], ['dwarfbirch', 0.45], ['birch', 0.1]]);
    } else if (roll < b.temperate + b.plains + b.desert + b.taiga + b.tundra + b.alpine + b.steppe + b.savanna + b.wetland + b.tropical) {   // tropiki: palmy kokosowe na wybrzeżu; las — puchowce nad paprociami drzewiastymi i bananowcami, paprocie w runie
      if (sl > 0.65) { if (r() < 0.2) id = pick([['treefern', 0.5], ['fern', 0.5]]); }
      else if (dw < 120 && h < 12 && r() < 0.35) id = 'coconut';
      else if (forestN > -0.05) { if (r() < 0.55) id = pick([['kapok', 0.25], ['treefern', 0.4], ['banana', 0.25], ['coconut', 0.1]]); if (r() < 0.8) under = pick([['fern', 0.5], ['banana', 0.3], ['treefern', 0.2]]); }
      else if (r() < 0.25) id = pick([['fern', 0.5], ['banana', 0.35], ['treefern', 0.3], ['coconut', 0.2]]);
    } else if (b.volcanic > 0) {                                         // wulkany: rzadko — na starym niskim gruncie paprocie, wrzos, brzoza; wyżej nic
      if (rel(h) < 0.15 && sl < 0.5 && r() < 0.06) id = pick([['fern', 0.5], ['heather', 0.5], ['birch', 0.15], ['juniper', 0.2]]);
      else if (rel(h) < 0.4 && r() < 0.012) id = pick([['heather', 0.6], ['mugo', 0.3]]);
    }
    // trzcina przy wodzie także poza mokradłami (północ, równiny, tajga, step): nisko nad wodą, na płaskim brzegu.
    // Losowanie z miejsca, nie z r(), i tyle samo wywołań r() co bez trzciny — reszta roślin stoi tam, gdzie stała.
    const hp = fract(Math.sin(px * 12.9898 + pz * 78.233) * 43758.5453);
    if (dw < 50 && h < 4 && sl < 0.25 && (b.temperate + b.plains + b.taiga + b.steppe) > 0.5 && hp < 0.6) {
      const had = !!id, q = fract(hp * 97.13);
      out.push({ id: 'reed', x: px, y: h - 0.05, z: pz, yaw: had ? r() * 6.283 : q * 6.283, s: had ? 0.75 + r() * 0.45 : 0.75 + fract(q * 31.7) * 0.45, v: had ? Math.floor(r() * 3) : Math.floor(fract(q * 7.3) * 3) });
      if (had && under) for (let k = 0; k < 5; k++) r();               // losowania runa (miejsce, obrót, rozmiar, wariant)
      continue;
    }
    if (!id) continue;
    out.push({ id, x: px, y: h - 0.05, z: pz, yaw: r() * 6.283, s: 0.75 + r() * 0.45, v: Math.floor(r() * 3) });
    if (under) { const ux = px + (r() - 0.5) * step * 0.8, uz = pz + (r() - 0.5) * step * 0.8; out.push({ id: under, x: ux, y: sampleHeight(T, wrap(ux), wrap(uz)) - 0.03, z: uz, yaw: r() * 6.283, s: 0.75 + r() * 0.45, v: Math.floor(r() * 3) }); }
  }
  return out;
}
// pole lasów (−1…1): las na północy, gdzie > 0, zagajniki na równinach, gdzie > 0,18
const forestNoise = (u, v, seed) => fbm(u, v, 6, 4, 0.5, seed) + 0.3 * fbm(u, v, 18, 3, 0.5, seed + 1);
const fract = (x) => x - Math.floor(x);
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// pokrycie lasem i udział iglastych na siatce M × M (reguły jak w scatterArea, bez losowania pojedynczych drzew)
export function forestCover(T, { forestSeed = 7 } = {}, M = 256) {
  const data = new Uint8Array(M * M * 4), size = T.size, cell = size / M, e = 3;
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const x = (i + 0.5) * cell, z = (j + 0.5) * cell, h = sampleHeight(T, x, z), k = (j * M + i) * 4;
    if (h < 0.6) continue;
    const wx = T.wrap ? (x + e) % size : Math.min(size - 0.01, x + e), wz = T.wrap ? (z + e) % size : Math.min(size - 0.01, z + e);
    const sl = Math.hypot(sampleHeight(T, wx, z) - h, sampleHeight(T, x, wz) - h) / e, rel = h / Math.max(1, T.relief);
    const b = biomeAt(T, x, z), n = forestNoise(x / size, z / size, forestSeed);
    const north = rel > 0.55 || sl > 0.55 ? 0 : smooth(0.0, 0.08, n) * b.temperate;    // spruce, pine; birch at the edges
    const plains = smooth(0.18, 0.26, n) * b.plains;                                      // oak and birch, a few pines
    const taiga = rel > 0.5 || sl > 0.55 ? 0 : smooth(-0.12, -0.04, n) * (b.taiga || 0);  // spruce and pine, closed
    const alp = rel > 0.42 || sl > 0.6 ? 0 : smooth(0.05, 0.13, n) * (b.alpine || 0);     // the forest below the tree line
    const wet = smooth(0.15, 0.23, n) * (b.wetland || 0) * 0.6;                             // birch and pine on the hummocks
    const trop = sl > 0.65 ? 0 : smooth(-0.05, 0.03, n) * (b.tropical || 0) * 0.6;          // rainforest: kapok, tree ferns, bananas
    const cover = Math.min(1, north + plains + taiga + alp + wet + trop);
    if (cover <= 0) continue;
    const conifer = (north * (n < 0.12 ? 0.6 : 0.9) + plains * 0.2 + taiga * 0.9 + alp * 0.95 + wet * 0.4) / Math.max(1e-4, north + plains + taiga + alp + wet + trop);
    data[k] = Math.round(cover * 255); data[k + 1] = Math.round(conifer * 255); data[k + 3] = 255;
  }
  return { data, M };
}
export function forestTexture(T, def = {}) {
  const { data, M } = forestCover(T, { forestSeed: def.seed ?? VEG_DEFAULTS.seed });
  const tex = new THREE.DataTexture(data, M, M, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = T.wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  return tex;
}
// ziarno kafelka: to samo ziarno i kafelek — te same rośliny
const tileSeed = (seed, i, j) => ((Math.imul(seed | 0, 73856093) ^ Math.imul(i | 0, 19349663) ^ Math.imul(j | 0, 83492791)) >>> 0) || 1;

export function createVegetation(renderer, scene) {
  const wind = windUniforms(), light = plantLight();
  const group = new THREE.Group(); group.name = 'vegetation'; scene.add(group);
  let beds = null, lava = null, burnt = 0, land = null, def = null, forest = null, grass = null, tiles = new Map(), keyNow = '', sortT = 0, time = 0, forestTex = null, species = {};
  const counts = () => ({ plants: forest ? forest.list.length : 0, near: forest ? forest.counts.near : 0, far: forest ? forest.counts.far : 0, tiles: tiles.size, grass: grass ? grass.userData.tufts : 0, species: { ...species } });
  function clear() {
    if (forest) { forest.dispose(); forest = null; }
    if (grass) { group.remove(grass); grass.geometry.dispose(); grass.material.dispose(); grass = null; }
    if (forestTex) { forestTex.dispose(); forestTex = null; }
    tiles.clear(); keyNow = ''; species = {};
  }
  // ustawienia, od których zależy rozmieszczenie (bez lod, impostors, season — te zmieniają się w miejscu)
  const placing = (d) => (d ? JSON.stringify({ ...d, lod: 0, impostors: 0, season: 0 }) : '');
  // potoki (js/envs/land/streambed.js): w wodzie nic nie rośnie, a na skarpie koryta roślina stoi niżej
  const byStreams = (list) => (!beds ? list : list.filter((p) => { const b = beds.at(p.x, p.z); if (b) { if (b.edge < 0.4) return false; p.y -= b.cut; return true; } return beds.level(p.x, p.z) === null; }));
  // kafelki w promieniu wokół kamery; zmiana zestawu — nowa lista lasu
  function refreshTiles(camera) {
    const R = def.radius, cx = camera.position.x, cz = camera.position.z;
    const i0 = Math.floor((cx - R) / TILE), i1 = Math.floor((cx + R) / TILE), j0 = Math.floor((cz - R) / TILE), j1 = Math.floor((cz + R) / TILE);
    const want = [];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = Math.max(0, Math.abs(cx - (i + 0.5) * TILE) - TILE / 2), dz = Math.max(0, Math.abs(cz - (j + 0.5) * TILE) - TILE / 2);
      if (dx * dx + dz * dz <= R * R) want.push(i + ',' + j);
    }
    const key = want.join(';'); if (key === keyNow) return false;
    keyNow = key;
    const next = new Map();
    for (const k of want) {
      if (tiles.has(k)) { next.set(k, tiles.get(k)); continue; }
      const [i, j] = k.split(',').map(Number);
      next.set(k, byStreams(scatterArea(land.T, i * TILE, j * TILE, (i + 1) * TILE, (j + 1) * TILE, { ...def, forestSeed: def.seed }, tileSeed(def.seed, i, j))));
    }
    tiles = next;
    plant(); return true;
  }
  // wszystkie rośliny z kafelków, bez tych, które zalała lawa
  function plant() {
    let all = [].concat(...tiles.values()); species = {}; if (lava) { burnt = lava.covered; all = all.filter((p) => !(lava.lift(p.x, p.z) > 0.1)); }
    for (const p of all) species[p.id] = (species[p.id] || 0) + 1;
    forest.set(all);
  }
  return {
    group, wind: (mps = 6, dirDeg = 225) => { wind.uWind.value = Math.min(1.5, Math.max(0, mps / 16)); const a = dirDeg * Math.PI / 180; wind.uWindDir.value.set(Math.sin(a), Math.cos(a)); },
    get counts() { return counts(); },
    get def() { return def; },
    // pokrycie lasem dla terenu (ściółka: LandKit terrain.setForest) — null bez roślin
    get forestTex() { return forestTex; },
    // koryta potoków terenu albo null
    ground(b) { if (b === beds) return; beds = b; tiles.clear(); keyNow = ''; sortT = 0; },
    // lawa terenu (js/envs/land/lava.js) albo null: rośliny na jej drodze znikają, gdy tam dojdzie
    lava(l) { if (l === lava) return; lava = l; burnt = 0; keyNow = ''; sortT = 0; },
    // teren sceny i ustawienia; null — bez roślin
    set(l, d) {
      const nd = d ? { ...VEG_DEFAULTS, ...d } : null;
      const same = l && land && l.T === land.T && JSON.stringify(nd) === JSON.stringify(def);
      if (same) return;
      if (l && land && l.T === land.T && nd && def && forest && placing(nd) === placing(def)) {   // te same rośliny: w miejscu
        def = nd; wind.uSeason.value = def.season; forest.nearDist = def.lod; forest.impostors = def.impostors; sortT = 0;
        return;
      }
      clear(); land = l; def = nd; sortT = 0;
      if (!land || !def) return;
      wind.uSeason.value = def.season;
      forest = new Forest(renderer, group, { wind, light });
      forestTex = forestTexture(land.T, def);
      forest.nearDist = def.lod; forest.impostors = def.impostors;
      if (def.grass > 0.01) { grass = grassField(land.uniforms, land.btex, wind, light, { R: def.grassR, spacing: 0.6 / Math.sqrt(Math.max(0.05, def.grass)), relief: land.T.relief, forest: forestTex }); group.add(grass); }
    },
    update(camera, dt = 0) {
      time += dt; wind.uTime.value = time;
      if (!forest) return;
      if ((sortT -= dt) <= 0) { sortT = 0.25; if (!refreshTiles(camera) && lava && Math.abs(lava.covered - burnt) > 4) plant(); forest.update(camera); }
    },
    // światło roślin z tego samego słońca, nieba i mgły co scena (jak w laboratorium roślin: ÷ π jak światła three)
    light(sun, hemi, fog, env = 0.8) {
      light.uSunDir.value.copy(sun.position).sub(sun.target.position).normalize();
      light.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity / Math.PI);
      light.uSkyCol.value.copy(hemi.color).multiplyScalar(hemi.intensity / Math.PI + env * 0.9);
      light.uGroundCol.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity / Math.PI + env * 0.45);
      if (fog) { light.uFogCol.value.copy(fog.color); light.uFogDen.value = fog.density; }
    },
    fog(d) { light.uFogDen.value = d; },
    set visible(b) { group.visible = b; },
    dispose() { clear(); scene.remove(group); },
  };
}
