// Silnik sceny · roślina z DNA (genetyka; z laboratorium genetycznego Tornado.io — u nas scena edytora, właściciel,
// 2026-12-18, decyzja 5 planu docs/guides/poligon.md). Obiekt sceny ma pole `dna` — zapis genów literami
// (js/models/plants/growkit/dna.js, np. 'D---BDR-D' — dąb z liśćmi brzozy i kwiatami róży); model to GrowKit:
// fromDNA → growTree w osobnym wątku (grow-worker.js) → createTreeView. W edytorze roślina stoi w wieku swojego pokroju
// (koniec symulacji, lato); w ▶ Graj zachowanie „Wzrost” prowadzi ją od nasiona rok po roku (wiek i pora roku z czasu
// sceny: tempo w latach na sekundę), ze skokami do pór roku.
//   buildDnaPlant(code) → { root, kit, dispose }        prefabrykat 'plants/dna' (zły albo pusty zapis — DNA_DEFAULT)
//   kit: { dna, name, nameEn, years, ready(), onReady(fn) — fn(kit, null) gotowa, fn(kit, tekst) błąd albo „removed”; raz, setAge(t), age(), tick(dt, speed), stats(), error }
//   dnaGrowBehavior                                     zachowanie „Wzrost” (id dnaGrow)
// Opis: docs/scene/genetics.md.
import * as THREE from '../../vendor/three/three.module.js';
import { growTree } from '../models/plants/growkit/grow.js';
import { createTreeView } from '../models/plants/growkit/mesh.js';
import { parseCode, dnaCode, fromDNA, fixDNA } from '../models/plants/growkit/dna.js';

export const DNA_DEFAULT = 'D---BDR-D';   // pierwsza roślina laboratorium genetycznego poligonu: dąb z liśćmi brzozy i kwiatami róży
const MAX_NODES = 600000;                 // jak w laboratorium biologicznym (ochrona pamięci)
const lang = () => ((typeof window !== 'undefined' && window.LabMenu && window.LabMenu.LANG) || 'en');
const T = (pl, en) => (lang() === 'pl' ? pl : en);
// parametry wzrostu: domyślne pokroju (jak „Domyślne” w laboratorium biologicznym), ziarno 1, bez cięć
const optsOf = (sp) => ({ years: sp.years || 50, seed: 1, apical: [sp.apical[0], sp.apical[1]], alpha: sp.alpha, shed: sp.shed, leonardo: sp.leonardo, light: 1, gravity: 1, angle: sp.angle, cuts: [], maxNodes: MAX_NODES });
// wiek pokazywany w edytorze: ostatnie lato symulacji (rośliny jednoroczne — lato ich jedynego roku)
const showAge = (years) => Math.max(0, Math.min(years - 0.001, Math.floor(years - 0.4) + 0.6));

export function buildDnaPlant(code) {
  const d = (typeof code === 'string' && parseCode(code)) || parseCode(DNA_DEFAULT), dna = fixDNA(d), sp = fromDNA(dna), opts = optsOf(sp);
  const root = new THREE.Group(); root.name = 'plant from DNA ' + dnaCode(dna);
  root.userData.noMerge = true;   // drzewo przebudowuje geometrię z wiekiem — bez sklejania (js/engine/merging.js)
  let tree = null, view = null, worker = null, gone = false, age = showAge(opts.years), shown = -1, error = null;
  const waiting = [];
  const settle = (err) => { while (waiting.length) waiting.shift()(kit, err); };   // każdy czekający dostaje wynik: gotowa, błąd albo usunięta
  const failed = (err) => { if (gone) return; error = String(err && err.message || err); settle(error); };
  function done(t) {
    if (gone) return;
    t.sp = sp; tree = t; view = createTreeView(tree); root.add(view.group);
    show(true);
    settle(null);
  }
  function show(force) {
    if (!view || (!force && Math.abs(age - shown) < 1e-4)) return;
    view.update(age, { leaves: true }); shown = age;
    view.group.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });   // nowe siatki po przebudowie
  }
  // liczenie w wątku (strona odpowiada); bez wątków — na stronie
  const sync = () => { try { done(growTree(sp, opts)); } catch (err) { failed(err); } };
  try {
    worker = new Worker(new URL('../models/plants/growkit/grow-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => { const m = e.data; if (m.progress) return; worker.terminate(); worker = null; if (m.error) failed(m.error); else done(m.tree); };
    worker.onerror = (ev) => { ev.preventDefault(); if (worker) worker.terminate(); worker = null; sync(); };
    worker.postMessage({ id: 1, species: 'gmo', dna, opts });
  } catch { worker = null; sync(); }
  const kit = {
    dna: dnaCode(dna), name: sp.name, nameEn: sp.nameEn, years: opts.years, get error() { return error; },
    ready: () => !!view,
    onReady(fn) { if (view) fn(kit, null); else if (error || gone) fn(kit, error || 'removed'); else waiting.push(fn); },
    age: () => age,
    showAge: () => showAge(opts.years),
    // wiek w latach (ułamek — pora roku); przebudowa modelu tylko przy zmianie
    setAge(t) { if (!Number.isFinite(t)) return; age = Math.max(0, Math.min(opts.years - 0.001, t)); show(false); },
    tick(dt, speed) { if (view) view.tick(dt, speed); },   // spadające liście
    stats() { return tree ? tree.stats[Math.min(tree.stats.length - 1, Math.floor(age))] : null; },
    phen: () => sp.phen,
  };
  const dispose = () => { gone = true; settle('removed'); if (worker) { worker.terminate(); worker = null; } if (view) { root.remove(view.group); view.dispose(); view = null; } };
  return { root, kit, dispose };
}

// ---------------- zachowanie „Wzrost” ----------------
const SPEEDS = [0.25, 0.5, 1, 2, 4, 8, 16];   // lata na sekundę (jak tempo w laboratorium biologicznym)
const SEASONS = { spring: [0.4, 'Wiosna', 'Spring'], summer: [0.6, 'Lato', 'Summer'], autumn: [0.86, 'Jesień', 'Autumn'], winter: [0.05, 'Zima', 'Winter'] };
const MONTHS_PL = 'styczeń luty marzec kwiecień maj czerwiec lipiec sierpień wrzesień październik listopad grudzień'.split(' ');
const MONTHS_EN = 'January February March April May June July August September October November December'.split(' ');

export const dnaGrowBehavior = {
  label: 'Growth (plant from DNA)', labelPl: 'Wzrost (roślina z DNA)', env: 'land', lodFree: true,
  signals: ['growing', 'grown'],   // reguły gry: roślina rośnie, roślina dorosła (koniec symulacji)
  fits: (prefabId) => prefabId === 'plants/dna',
  keys: 'the plant grows from a seed, year by year · actions: growth, pace, seasons',
  keysPl: 'roślina rośnie z nasiona rok po roku · czynności: wzrost, tempo, pory roku',
  create(obj, built) {
    const k = built.kit; if (!k || typeof k.setAge !== 'function') return null;
    const S = { age: 0, speed: 1, growing: true };
    let buildT = 0;
    const end = () => k.years - 0.001;
    const month = (t) => { const i = Math.min(11, Math.floor((t - Math.floor(t)) * 12)); return T(MONTHS_PL[i], MONTHS_EN[i]); };
    const yearsWord = (n) => T(n === 1 ? 'rok' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'lata' : 'lat', n === 1 ? 'year' : 'years');
    k.setAge(S.age);
    return {
      step(dt) {
        if (!k.ready()) return;
        if (S.growing) { S.age = Math.min(end(), S.age + dt * S.speed); if (S.age >= end()) S.growing = false; }
        buildT += dt;
        if (buildT >= (S.growing ? 0.06 : 0)) { buildT = 0; k.setAge(S.age); }   // przebudowa modelu najwyżej co 60 ms (jak w laboratorium)
        k.tick(dt, S.growing ? S.speed : 0);
      },
      hud: () => {
        const y = Math.floor(S.age), st = k.stats();
        if (!k.ready()) return { machine: [[k.error ? T('błąd liczenia:', 'growth failed:') : T('roślina', 'the plant'), k.error || T('się liczy…', 'is being computed…')]] };
        return { machine: [[T('wiek', 'age'), `${y} ${yearsWord(y)} · ${month(S.age)}`], ...(st ? [[T('wysokość', 'height'), `${st.height.toFixed(1)} m`]] : [])] };
      },
      signals: () => ({ growing: S.growing && k.ready(), grown: k.ready() && S.age >= end() - 0.01 }),
      actions: () => [
        { id: 'grow', label: T('Wzrost wł. / wył.', 'Growth on / off'), kind: 'toggle', on: S.growing },
        { id: 'speed', label: T(`Tempo ${String(S.speed).replace('.', ',')} lat/s`, `Pace ${S.speed} years/s`), kind: 'once' },
        ...Object.entries(SEASONS).map(([id, [, pl, en]]) => ({ id, label: T(pl, en), kind: 'once' })),
        { id: 'restart', label: T('Od nasiona', 'From the seed'), kind: 'once' },
      ],
      act(id, on) {
        if (id === 'grow') { S.growing = typeof on === 'boolean' ? on : !S.growing; if (S.growing && S.age >= end() - 0.01) S.age = 0; }
        else if (id === 'speed') S.speed = SPEEDS[(SPEEDS.indexOf(S.speed) + 1) % SPEEDS.length];
        else if (Object.hasOwn(SEASONS, id)) { S.age = Math.min(end(), Math.floor(S.age) + SEASONS[id][0]); k.setAge(S.age); }
        else if (id === 'restart') { S.age = 0; S.growing = true; k.setAge(0); }
        return id === 'grow' ? S.growing : undefined;
      },
      state: () => ({ dna: k.dna, ready: k.ready(), age: S.age, speed: S.speed, growing: S.growing, years: k.years, height: k.stats() ? k.stats().height : 0 }),
      save: () => ({ age: S.age, speed: S.speed, growing: S.growing }),
      load(d) {
        if (!d || typeof d !== 'object') return;
        if (Number.isFinite(d.age) && d.age >= 0 && d.age <= 70) S.age = Math.min(end(), d.age);
        if (SPEEDS.includes(d.speed)) S.speed = d.speed;
        if (typeof d.growing === 'boolean') S.growing = d.growing;
        k.setAge(S.age);
      },
      reset() { S.age = 0; S.speed = 1; S.growing = true; k.setAge(k.showAge()); },   // po grze: roślina w wieku z edytora
    };
  },
};
