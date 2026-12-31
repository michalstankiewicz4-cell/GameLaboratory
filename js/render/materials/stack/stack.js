// StackKit — materiał z klocków (próba: laboratorium labs/material-stack.html, opis docs/labs/material-stack.md).
// Na dole zwykły kolor; każdy klocek (js/render/materials/stack/blocks/) dokłada jedną rzecz i ma własne suwaki. Klocek
// wyłączony nic nie kosztuje: jego kodu nie ma w shaderze, a bez klocków z mapami nie powstaje żadna tekstura.
// MatKit (matkit.js) zostaje bez zmian — stąd biorą się tylko wzory i starzenie (generate).
//
// Opis materiału (JSON): { color, roughness, metalness, seed, blocks: { <id>: { on: true, …pola } } }
//   BLOCKS, GROUPS            lista klocków i grup (okno laboratorium buduje się z niej samo)
//   normalize(def)            opis sprawdzony: znane klocki i pola, liczby skończone i w zakresie
//   active(def)               klocki, które działają (włączone i mające to, czego potrzebują)
//   createStack(def, { res, onMaterial }) → { material, def, set(def), ready(), cost(), maps, dispose() }
//     material — Mesh(Standard|Physical)Material; inny zestaw klocków to inny program, więc i nowy obiekt materiału
//     (onMaterial(nowy) — do podmiany na siatkach); zmiana suwaka klocka na karcie działa od razu
//
// Klocek (plik w blocks/) to obiekt:
//   id, group, label, note, fields: { pole: { label, type: 'range'|'color'|'choice', …, def } }, more(v) — pola zależne
//   needs: 'maps' | (v) => …  potrzebuje map (wzoru albo starzenia); funkcja — zależnie od wartości
//   bake(d, v)                dopisuje się do opisu MatKit, z którego powstają mapy → klocek sam daje mapy
//   physical: true            potrzebuje MeshPhysicalMaterial
//   variant(v)                część klucza programu zależna od wartości (domyślnie nic)
//   glsl: { head, uv, cells, march, map, emissive, radiance, ao }   kawałki shadera (surface.js)
//   apply(m, v, U, maps)      wartości: pola materiału i uniformy U (co zmianę, bez przebudowy)
//   build(m, v)               raz, przy budowie materiału
//   object(mesh, v, on)       cecha obiektu (cienie)
import * as THREE from '../../../../vendor/three/three.module.js';
import { textureRes, anisotropy } from '../../quality.js';
import { bake } from './bake.js';
import { surface } from './surface.js';
import pattern from './blocks/pattern.js';
import uv from './blocks/uv.js';
import triplanar from './blocks/triplanar.js';
import norepeat from './blocks/norepeat.js';
import bumps from './blocks/bumps.js';
import depth from './blocks/depth.js';
import cavity from './blocks/cavity.js';
import wear from './blocks/wear.js';
import dirt from './blocks/dirt.js';
import rust from './blocks/rust.js';
import reflections from './blocks/reflections.js';
import coat from './blocks/coat.js';
import anisotropic from './blocks/anisotropic.js';
import iridescence from './blocks/iridescence.js';
import sheen from './blocks/sheen.js';
import glass from './blocks/glass.js';
import through from './blocks/through.js';
import emission from './blocks/emission.js';
import castShadow from './blocks/cast-shadow.js';
import receiveShadow from './blocks/receive-shadow.js';

export const GROUPS = { pattern: 'Pattern', uv: 'Layout (UV)', relief: 'Relief', ageing: 'Ageing', reflect: 'Reflections', light: 'Light through the material', emission: 'Emission', shadow: 'Shadows' };
const LIST = [pattern, uv, triplanar, norepeat, bumps, depth, cavity, wear, dirt, rust, reflections, coat, anisotropic, iridescence, sheen, glass, through, emission, castShadow, receiveShadow];
export const BLOCKS = Object.fromEntries(LIST.map((b) => [b.id, b]));
export const BASE = {
  roughness: { label: 'Roughness', type: 'range', min: 0, max: 1, step: 0.01, def: 0.5 },
  metalness: { label: 'Metalness', type: 'range', min: 0, max: 1, step: 0.01, def: 0 },
};
export const DEFAULTS = { color: '#b8643c', roughness: 0.5, metalness: 0, seed: 1 };

const own = (o, k) => !!o && typeof o === 'object' && Object.hasOwn(o, k);
const HEX = /^#[0-9a-f]{6}$/i;
/** Wartość pola po sprawdzeniu; zła — domyślna. */
export function fieldValue(f, x) {
  if (f.type === 'color') return typeof x === 'string' && HEX.test(x) ? x.toLowerCase() : f.def;
  if (f.type === 'choice') return f.options.some(([v]) => v === x) ? x : f.def;
  return typeof x === 'number' && Number.isFinite(x) ? Math.max(f.min, Math.min(f.max, x)) : f.def;
}
/** Wszystkie pola klocka (także te, które zależą od wyboru); shown — tylko widoczne przy tych wartościach. */
export const fieldsOf = (b, v = null) => ({ ...b.fields, ...(b.more ? b.more(v) : null) });

export function normalize(def) {
  const o = def && typeof def === 'object' ? def : {}, d = { color: own(o, 'color') && typeof o.color === 'string' && HEX.test(o.color) ? o.color.toLowerCase() : DEFAULTS.color };
  for (const [k, f] of Object.entries(BASE)) d[k] = fieldValue(f, own(o, k) ? o[k] : f.def);
  d.seed = own(o, 'seed') && Number.isFinite(o.seed) ? Math.max(1, Math.min(99999, Math.round(o.seed))) : DEFAULTS.seed;
  d.blocks = {};
  for (const b of LIST) {
    const src = own(o.blocks, b.id) && o.blocks[b.id] && typeof o.blocks[b.id] === 'object' ? o.blocks[b.id] : {}, v = { on: own(src, 'on') ? src.on === true : !!b.on };
    for (const [k, f] of Object.entries(fieldsOf(b))) v[k] = fieldValue(f, own(src, k) ? src[k] : f.def);
    d.blocks[b.id] = v;
  }
  return d;
}
/** Czego klocek potrzebuje przy tych wartościach: 'maps' albo nic. */
export const needsOf = (b, v = null) => (typeof b.needs === 'function' ? b.needs(v || {}) : b.needs) || null;
/** Klocki, które naprawdę działają w tym opisie. */
export function active(d) {
  const on = LIST.filter((b) => d.blocks[b.id].on), maps = on.some((b) => b.bake);
  return on.filter((b) => maps || needsOf(b, d.blocks[b.id]) !== 'maps');
}
export const hasMaps = (d) => LIST.some((b) => b.bake && d.blocks[b.id].on);

// opis MatKit, z którego powstają mapy: gładka powierzchnia w barwie podstawy + klocki wzoru i starzenia
function recipe(d) {
  const r = { kind: 'metal', brushed: 0, color: d.color, color2: d.color, tile: 2, seed: d.seed, roughness: d.roughness, metalness: d.metalness, bump: 1, wear: 0, dirt: 0, rust: 0, coat: 0 };
  for (const b of LIST) if (b.bake && d.blocks[b.id].on) b.bake(r, d.blocks[b.id]);
  return r;
}

function dataTex(res, srgb) {
  const t = new THREE.DataTexture(null, res, res, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anisotropy();
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createStack(def, { res = 512, onMaterial = null } = {}) {
  const U = { skColor: { value: null }, skNormal: { value: null }, skOrm: { value: null }, skTile: { value: 1 } };
  for (const b of LIST) if (b.uniforms) Object.assign(U, b.uniforms());
  let d = normalize(def), size = textureRes(res), material = null, program = '', maps = null, mapsKey = '', job = null, dead = false, order = 0; const me = {};   // me — właściciel zleceń w kolejce wątku

  const programOf = (d) => (hasMaps(d) ? 'maps' : 'flat') + '|' + active(d).map((b) => b.id + (b.variant ? ':' + b.variant(d.blocks[b.id]) : '')).join(',');
  const dropMaps = () => { if (maps) for (const t of [maps.color, maps.normal, maps.orm]) t.dispose(); maps = null; mapsKey = ''; };
  function useMaps(m, key) {
    if (!maps || maps.res !== m.res) { dropMaps(); maps = { res: m.res, color: dataTex(m.res, true), normal: dataTex(m.res), orm: dataTex(m.res) }; }
    maps.color.image.data = m.color; maps.normal.image.data = m.normal; maps.orm.image.data = m.orm; maps.raw = m;
    for (const t of [maps.color, maps.normal, maps.orm]) t.needsUpdate = true;
    mapsKey = key; U.skColor.value = maps.color; U.skNormal.value = maps.normal; U.skOrm.value = maps.orm;
  }
  // materiał według obecnego opisu: nowy obiekt tylko wtedy, gdy zmienił się zestaw klocków
  function fit() {
    const list = active(d), key = programOf(d);
    if (key !== program) {
      const M = list.some((b) => b.physical) ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial, m = new M(), old = material;
      surface(m, list, U, hasMaps(d), key, d);
      for (const b of list) if (b.build) b.build(m, d.blocks[b.id]);
      material = m; program = key; apply(d); if (onMaterial) onMaterial(m); if (old) old.dispose();
    } else apply(d);
    if (!hasMaps(d)) dropMaps();
  }
  function apply(d) {
    material.color.set(d.color); material.roughness = d.roughness; material.metalness = d.metalness;
    U.skTile.value = recipe(d).tile;
    for (const b of active(d)) if (b.apply) b.apply(material, d.blocks[b.id], U, d);
  }
  // nowy opis: suwaki na karcie od razu, mapy po policzeniu; liczy się ostatnie wywołanie → false, gdy zastąpiło je nowsze
  // opis (def) zmienia się razem z materiałem i mapami, dopiero po udanym wypaleniu: błąd zostawia poprzedni komplet
  async function set(next) {
    if (dead) return false;
    const n = normalize(next), no = ++order;
    if (!hasMaps(n)) { d = n; fit(); return true; }
    const r = recipe(n), { tile, ...look } = r, key = JSON.stringify(look) + '|' + size;   // wielkość kafelka nie zmienia map
    if (key !== mapsKey) {
      const live = programOf(n) === program; if (live) apply(n);   // podgląd suwaków, zanim przyjdą mapy
      if (!job || job.key !== key) { const j = job = { key, done: bake(r, size, me) }; j.done.then((m) => { if (!m && job === j) job = null; }, () => { if (job === j) job = null; }); }   // nieudane i zastąpione zlecenie nie zostaje w pamięci
      let m; try { m = await job.done; } catch (e) { if (live && !dead && no === order) apply(d); throw e; }
      if (dead || no !== order || !m) return false;
      if (key !== mapsKey) useMaps(m, key);
    }
    d = n; fit(); return true;
  }
  let first;
  if (hasMaps(d)) { const full = d; d = { ...d, blocks: Object.fromEntries(Object.entries(d.blocks).map(([k, v]) => [k, BLOCKS[k].bake ? { ...v, on: false } : v])) }; fit(); first = set(full); } else { fit(); first = Promise.resolve(true); }   // zanim przyjdą mapy — zwykły kolor
  return {
    get material() { return material; }, get def() { return structuredClone(d); }, get maps() { return maps && maps.raw; }, uniforms: U,
    set: (next) => (first = set(next)), ready: () => first,
    setRes(n) { size = textureRes(n); return (first = set(d)); },
    /** Koszt: odczyty tekstur na piksel (najwyżej), pamięć map, rodzaj materiału, dodatkowe rysowanie sceny. */
    cost() {
      const list = active(d), has = (id) => list.some((b) => b.id === id), planes = has('triplanar') ? 3 : 1, taps = has('norepeat') ? 3 : 1;
      return { program, blocks: list.filter((b) => !b.object).length, physical: !!material.isMeshPhysicalMaterial, textures: maps ? 3 : 0, bytes: maps ? Math.round(maps.res ** 2 * 4 * 3 * 4 / 3) : 0, reads: hasMaps(d) ? planes * taps * (3 + (has('depth') ? Math.ceil(d.blocks.depth.steps) + 1 : 0)) : 0, extraPass: has('glass') };
    },
    /** Cechy obiektu (cienie) na siatkę. */
    dress(mesh) { for (const b of LIST) if (b.object) b.object(mesh, d.blocks[b.id]); mesh.material = material; },
    dispose() { if (dead) return; dead = true; dropMaps(); material.dispose(); },
  };
}
