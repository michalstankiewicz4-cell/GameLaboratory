// Laboratorium biologiczne: wzrost drzewa (GrowKit js/models/plants/growkit/) — symulacja rok po roku z modelu
// samoorganizującego się drzewa, wygląd w chwili t (wiek + pora roku), wykres wysokości i pierśnicy z wiekiem
// na tle krzywej z literatury, przycinanie (dąb, lagerstremia, brzoza). Dla AI: BiologyApi { grow, at, season, play, state,
// view, select, cut, cuts, uncut, zoom, newTree, branches, axis, camera, setCamera, stats, frame }, w labs/oak-beauty.html też beauty.
// Z Tornado.io (poligon 0.106); u nas: wspólna scena bazowa laboratoriów (js/labs/shared/lab-stage.js — grunt sceny
// bazowej zamiast trawy poligonu), zapis gameLab.biology.v1, języki PL / EN (lang.js laboratorium materiałów
// budowlanych). Laboratorium genetyczne (labs/genetics.html, <body data-mode="genetics">) to ta sama strona z rośliną
// z DNA (dna.js; okno Geny, zapis gameLab.genetics.v1); rośliny z DNA są też w scenie edytora „Genetyka”
// (js/scene/genetics.js; właściciel, 2026-12-19: laboratorium genetyki i scena).
import * as THREE from '../../../vendor/three/three.module.js';
import { createLabStage, WEATHER } from '../shared/lab-stage.js';
import { SPECIES } from '../../models/plants/growkit/species.js';
import { growTree, cutWound } from '../../models/plants/growkit/grow.js';
import { createTreeView } from '../../models/plants/growkit/mesh.js';
import { loadState } from '../shared/saved.js';
import { onGestureEnd, onFocusLoss } from '../../core/gesture.js';
import { barkSwitch } from '../shared/bark-switch.js';   // kora: dawna / nowa (porównanie)
barkSwitch();
import { T, LOC, translateDom } from '../building-materials/lang.js';
import { GENES, CODE, speciesDNA, allowed, fixDNA, okDNA, dnaCode, parseCode, randomDNA, mutateDNA, fromDNA } from '../../models/plants/growkit/dna.js';

translateDom();
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
// laboratorium genetyczne (labs/genetics.html): ta sama strona, roślina z DNA
const GEN = document.body.dataset.mode === 'genetics';
// nasz dąb z upiększeniami (labs/oak-beauty.html): ta sama strona i to samo drzewo, tylko dąb, a grafikę dokłada beauty.js
const OAK = document.body.dataset.mode === 'oak', beautyKit = OAK ? await import('./beauty.js') : null;
const KEY = GEN ? 'gameLab.genetics.v1' : OAK ? 'gameLab.oak-beauty.tree.v1' : 'gameLab.biology.v1';
const fmt = (v, d = 1) => (Number.isFinite(v) ? v.toLocaleString(LOC, { minimumFractionDigits: d, maximumFractionDigits: d }) : '–');
const int = (v) => v.toLocaleString(LOC);
const MONTHS = T('styczeń luty marzec kwiecień maj czerwiec lipiec sierpień wrzesień październik listopad grudzień', 'January February March April May June July August September October November December').split(' ');
const spName = (sp) => T(sp.name, sp.nameEn || sp.name);
// parametry modelu w UI: [klucz, nazwa, min, max, krok, opis]
const PARAMS = [
  ['years', T('Lata symulacji', 'Simulated years'), 1, 70, 1, T('Ile lat liczyć (w osobnym wątku): 50 lat ~1–3 s i ~140 tys. metamerów, 70 lat ~7 s i ~440 tys. (ciężko dla karty); limit 600 tys.', 'How many years to simulate (in a separate thread): 50 years ~1–3 s and ~140 k metamers, 70 years ~7 s and ~440 k (heavy for the graphics card); limit 600 k.')],
  ['seed', T('Ziarno', 'Seed'), 1, 999, 1, T('Ten sam zestaw liczb — to samo drzewo; inne ziarno — inny osobnik tego samego gatunku', 'The same numbers — the same tree; another seed — another individual of the same species')],
  ['apical0', T('Przewodnik (młode)', 'Leader (young)'), 0.4, 0.75, 0.01, T('Kontrola wierzchołkowa λ młodego drzewa: ile zasobu na rozgałęzieniu idzie dalej osią (> 0,5 — przewodnik wygrywa)', 'Apical control λ of a young tree: how much resource goes on along the axis at a fork (> 0.5 — the leader wins)')],
  ['apical1', T('Przewodnik (stare)', 'Leader (old)'), 0.4, 0.75, 0.01, T('λ po ~45 latach: dąb traci przewodnik i rozkłada koronę', 'λ after ~45 years: the oak loses its leader and spreads its crown')],
  ['alpha', T('Zasób na światło', 'Resource per light'), 1.5, 6, 0.05, T('α: ile metamerów rocznie na jednostkę zebranego światła', 'α: metamers a year per unit of light gathered')],
  ['shed', T('Samooczyszczanie', 'Self-pruning'), 0, 0.2, 0.005, T('Próg światła na metamer, poniżej którego gałąź boczna obumiera (po 2 latach)', 'Light per metamer below which a side branch dies (after 2 years)')],
  ['leonardo', T('Wykładnik Leonarda', 'Leonardo exponent'), 1.8, 2.6, 0.05, T('Δ w d^Δ = Σ d_i^Δ — pomiary drzew: 1,8–2,3 (Eloy 2011)', 'Δ in d^Δ = Σ d_i^Δ — measured trees: 1.8–2.3 (Eloy 2011)')],
  ['light', T('Fototropizm', 'Phototropism'), 0, 2, 0.05, T('Siła skręcania pędów do światła (×)', 'How strongly shoots turn to the light (×)')],
  ['gravity', T('Grawitropizm', 'Gravitropism'), 0, 2, 0.05, T('Siła wzrostu pędów w górę (×)', 'How strongly shoots grow upwards (×)')],
  ['angle', T('Kąt odgałęzień', 'Branching angle'), 25, 80, 1, T('Kąt między pędem bocznym a osią (°)', 'Angle between a side shoot and the axis (°)')],
];
const DEF = (sp) => ({ species: sp.id, years: sp.years || 50, seed: 1, apical0: sp.apical[0], apical1: sp.apical[1], alpha: sp.alpha, shed: sp.shed, leonardo: sp.leonardo, light: 1, gravity: 1, angle: sp.angle });
const CUT_KINDS = { bud: T('Skrócenie nad pąkiem', 'Heading cut above a bud'), stub: T('Skrócenie z kikutem', 'Heading cut with a stub'), collar: T('Usunięcie przy obrączce', 'Removal at the branch collar'), flush: T('Na równo z pniem (błąd)', 'Flush cut (a mistake)') };
const okCut = (c) => c && typeof c === 'object' && Number.isFinite(c.t) && c.t >= 0 && c.t <= 70 && Number.isInteger(c.node) && c.node >= 0
  && Number.isFinite(c.pos) && c.pos >= 0 && c.pos <= 1 && Object.hasOwn(CUT_KINDS, c.kind) && Number.isFinite(c.angle) && c.angle >= -60 && c.angle <= 60;
const DNA0 = { ...speciesDNA('oak'), leaf: 'birch', flower: 'rose' };   // pierwsza roślina laboratorium genetycznego: dąb z liśćmi brzozy i kwiatami róży
const S = loadState(KEY, { ...(GEN ? { ...DEF(fromDNA(DNA0)), dna: DNA0, age: 12.47 } : { ...DEF(SPECIES.oak), age: 40.6 }), speed: 1, leaves: true, autoCam: true, weather: OAK ? 'clear' : 'fair', sunEl: OAK ? 24 : 38, sunAz: OAK ? 70 : 215, cuts: [], cutKind: 'bud', cutAngle: 0 }, {
  cuts: (v) => Array.isArray(v) && v.length <= 200 && v.every(okCut), cutKind: Object.keys(CUT_KINDS), cutAngle: (v) => v >= -60 && v <= 60,
  species: GEN ? ['gmo'] : OAK ? ['oak'] : Object.keys(SPECIES), dna: okDNA, weather: Object.keys(WEATHER), sunEl: (v) => v >= -6 && v <= 70, sunAz: (v) => v >= 0 && v <= 360, speed: (v) => v > 0 && v <= 16,
  age: (v) => v >= 0 && v <= 70,
  ...Object.fromEntries(PARAMS.map(([k, , lo, hi]) => [k, (v) => v >= lo && v <= hi])),
});
// gatunek teraz: w laboratorium genetycznym — złożony z DNA
const spNow = () => (GEN ? fromDNA(S.dna) : SPECIES[S.species]);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };

const stage = createLabStage($('view'), { near: 0.01 });   // zbliżenie do cięcia na cienkiej gałęzi
const { scene, camera, renderer } = stage;

/* ---------------- drzewo ---------------- */
let tree = null, view = null, info = null, dirty = true, simMs = 0;
// widok w chwili S.age; ukrytych liści nie buduje (tylko je liczy)
// upiększenia; zmiana siatki gałęzi buduje widok od nowa z tego samego drzewa
const beauty = OAK ? beautyKit.createBeauty({ stage, ground: stage.base.ground, mount: $('beauty'), rebuild: () => { if (tree) applyTree(tree, simMs); } }) : null;
const upd = () => { const r = view.update(S.age, { leaves: S.leaves }); if (view.leaves) view.leaves.visible = S.leaves; if (beauty) beauty.tree(view, tree, S.age, r); return r; };
// limit metamerów: przy skrajnych parametrach (70 lat, duży zasób, bez samooczyszczania) drzewo ma ponad milion
// metamerów i kilka GB pamięci; symulacja kończy się wtedy na roku, w którym limit przekroczono — i mówi o tym
const MAX_NODES = 600000;
const simOpts = () => ({ years: S.years, seed: S.seed, apical: [S.apical0, S.apical1], alpha: S.alpha, shed: S.shed, leonardo: S.leonardo, light: S.light, gravity: S.gravity, angle: S.angle, cuts: canPrune(spNow()) ? S.cuts : [], maxNodes: MAX_NODES });
// liczenie na tej stronie (BiologyApi, testy — od razu, bez czekania)
function regrow() {
  if (worker) { worker.terminate(); worker = null; if (cancelJob) cancelJob(); }   // liczenie w wątku jest już nieaktualne
  jobId++;   // liczenie skończone, ale jeszcze niepokazane, też jest nieaktualne
  const t0 = performance.now();
  applyTree(growTree(spNow(), simOpts()), performance.now() - t0);
}
// liczenie w osobnym wątku (grow-worker.js): strona odpowiada; nowe liczenie przerywa poprzednie
let worker = null, cancelJob = null, jobId = 0;
function growAsync(onProgress) {
  if (worker) { worker.terminate(); worker = null; if (cancelJob) cancelJob(); }
  return new Promise((resolve, reject) => {
    const species = S.species, dna = GEN ? { ...S.dna } : null, spJob = spNow(), id = ++jobId, t0 = performance.now(), opts = { ...simOpts() };
    opts.cuts = [...opts.cuts];   // parametry z chwili zlecenia
    let w;
    try { w = new Worker(new URL('../../models/plants/growkit/grow-worker.js', import.meta.url), { type: 'module' }); }
    catch { const t = growTree(spJob, opts); resolve({ id, tree: t, ms: performance.now() - t0 }); return; }
    worker = w; cancelJob = () => { cancelJob = null; reject(Object.assign(new Error('cancelled'), { cancelled: true })); };
    const end = () => { w.terminate(); if (worker === w) { worker = null; cancelJob = null; } };
    w.onmessage = (e) => {
      const d = e.data; if (d.id !== id) return;
      if (d.progress) { if (onProgress) onProgress(...d.progress); return; }
      end();
      if (d.error) reject(new Error(d.error)); else { d.tree.sp = spJob; resolve({ id, tree: d.tree, ms: performance.now() - t0 }); }
    };
    w.onerror = (ev) => { ev.preventDefault(); end(); try { const t = growTree(spJob, opts); resolve({ id, tree: t, ms: performance.now() - t0 }); } catch (err) { reject(err); } };
    w.postMessage({ id, species, dna, opts });
  });
}
let started = false;
function applyTree(t, ms) {
  tree = t; simMs = ms;
  // zaznaczenie wskazuje metamer starego drzewa — w nowym ten numer to inna gałąź albo nic
  if (sel) { sel = null; showSel(); $('selInfo').textContent = SEL_HINT; }
  if (view) { scene.remove(view.group); view.dispose(); }   // kora, liście, materiały — tekstury są wspólne, zostają
  view = createTreeView(tree, beauty ? beauty.viewOpts() : {}); scene.add(view.group);
  $('age').max = String(tree.years - 0.001);
  if (S.age > tree.years - 0.001) S.age = tree.years - 0.4;
  setAge(S.age);   // suwak i napis wieku — także gdy nowe drzewo ma mniej lat (inny gatunek)
  const last = tree.stats[tree.stats.length - 1], L = tree.limit;
  $('simInfo').textContent = T(`Policzone w ${fmt(simMs / 1000, 1)} s: ${int(tree.nodes.length)} metamerów w ${tree.years} latach (żywych na końcu ${int(last.nodes)}).`, `Computed in ${fmt(simMs / 1000, 1)} s: ${int(tree.nodes.length)} metamers in ${tree.years} years (${int(last.nodes)} alive at the end).`)
    + (L ? T(` Zatrzymane po ${L.year} latach z ${L.asked}: przekroczony limit ${int(L.max)} metamerów (pamięć). Zmniejsz zasób na światło albo zwiększ samooczyszczanie.`, ` Stopped after ${L.year} of ${L.asked} years: over the limit of ${int(L.max)} metamers (memory). Lower the resource per light or raise self-pruning.`) : '');
  buildWounds(); cutList(); why(); pruneUi();
  dirty = true; chart();
  if (!started) {   // pierwsze drzewo: wiek, kamera, BiologyApi
    started = true; setAge(S.age); info = upd(); dirty = false; camFor('whole'); window.BiologyApi = API;
  }
}
// liczenie z kartą postępu (rok po roku); przerwane przez nowsze — bez błędu
const regrowUi = (title = T('Drzewo rośnie', 'The tree is growing'), after = null) => {
  const go = async (step) => {
    try {
      const r = await growAsync((y, Y, n) => step(T(`Rok ${y} z ${Y} · ${int(n)} metamerów`, `Year ${y} of ${Y} · ${int(n)} metamers`), 0.05 + 0.85 * y / Y));
      await step(T('Budowa modelu', 'Building the model'), 0.92);
      if (r.id !== jobId) return;   // w tym czasie policzono nowsze drzewo
      applyTree(r.tree, r.ms); if (after) after();
    } catch (err) { if (!err.cancelled) throw err; }
  };
  return window.LabLoad && window.LabLoad.run ? window.LabLoad.run(title, go) : go(() => Promise.resolve());
};

/* ---------------- czas ---------------- */
const monthOf = (f) => MONTHS[Math.min(11, Math.floor(f * 12))];
const yearsWord = (n) => T(n === 1 ? 'rok' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'lata' : 'lat', n === 1 ? 'year' : 'years');
function setAge(t, keep) {
  if (!tree) return;
  S.age = Math.max(0, Math.min(tree.years - 0.001, t));
  if (!keep) $('age').value = String(S.age);
  const y = Math.floor(S.age);
  $('ageV').textContent = `${y} ${yearsWord(y)} · ${monthOf(S.age - y)}`;
  dirty = true;
}
// pory roku: ułamek roku (ten sam rok, inny miesiąc)
const SEASONS = { spring: [0.4, T('Wiosna', 'Spring')], summer: [0.6, T('Lato', 'Summer')], autumn: [0.86, T('Jesień', 'Autumn')], winter: [0.05, T('Zima', 'Winter')] };
$('seasons').replaceChildren(...Object.values(SEASONS).map(([f, name]) => { const b = el('button', { type: 'button', textContent: name, title: T(`Ten sam rok, ${monthOf(f)}`, `The same year, ${monthOf(f)}`) }); b.onclick = () => { setAge(Math.floor(S.age) + seasonAt(f)); save(); }; return b; }));
// jesień: wtedy, gdy ten gatunek ma jesienne liście (phen.fall — brzoza gubi je wcześniej niż dąb), najpóźniej 0,86
function seasonAt(f) { const F = tree && tree.sp.phen && tree.sp.phen.fall; return f === SEASONS.autumn[0] && F ? Math.min(f, F[0] + 0.3 * (F[1] - F[0])) : f; }
[0.25, 0.5, 1, 2, 4, 8, 16].forEach((v) => $('speed').append(el('option', { value: String(v), textContent: T(`${String(v).replace('.', ',')} ${v === 1 ? 'rok' : v < 1 ? 'roku' : v < 5 ? 'lata' : 'lat'}/s`, `${v} ${v === 1 ? 'year' : 'years'}/s`) })));
$('speed').value = String(S.speed); $('speed').onchange = () => { S.speed = +$('speed').value; save(); };
$('age').oninput = () => { setAge(+$('age').value, true); save(); };
let playing = false;
const setPlay = (p) => { playing = p; $('play').classList.toggle('on', p); $('play').textContent = p ? T('❚❚ Pauza', '❚❚ Pause') : T('▶ Rośnij', '▶ Grow'); if (p && S.age >= tree.years - 0.01) setAge(0); };
$('play').onclick = () => setPlay(!playing);

/* ---------------- statystyki i wykres ---------------- */
function statsRows() {
  const y = Math.min(tree.stats.length - 1, Math.floor(S.age)), s = tree.stats[y], sp = tree.sp;
  const rows = [
    [T('Wiek', 'Age'), `${fmt(S.age, 1)} ${yearsWord(Math.floor(S.age))}`],
    [T('Wysokość', 'Height'), T(`${fmt(info ? info.height : s.height, 1)} m (drzewostan: ${fmt(sp.heightRef(S.age), 1)} m)`, `${fmt(info ? info.height : s.height, 1)} m (stand: ${fmt(sp.heightRef(S.age), 1)} m)`)],
    [T('Pierśnica (1,3 m)', 'Diameter at 1.3 m'), s.dbh > 0 ? `${fmt(s.dbh * 100, 0)} cm` : T('niższe niż 1,3 m', 'lower than 1.3 m')],
    [T('Szerokość korony', 'Crown width'), `${fmt(s.crown, 1)} m`],
    [T('Żywe metamery', 'Living metamers'), int(s.nodes)],
    [T('Liście teraz', 'Leaves now'), info ? int(info.leaves) : '–'],
    [T('Liście w pełni lata', 'Leaves in midsummer'), int(s.leaves)],
  ];
  $('tStats').replaceChildren(...rows.flatMap(([a, b]) => [el('span', { textContent: a }), el('b', { textContent: b })]));
  if (window.LabPerf && info) window.LabPerf.modelRows([[T('Odcinki gałęzi', 'Branch segments'), int(info.segments)], [T('Trójkąty', 'Triangles'), int(Math.round(info.triangles))], [T('Symulacja', 'Simulation'), `${fmt(simMs, 0)} ms`]]);
}
// barwy wykresu z tokenów motywu (dzień / noc)
const tok = (name, d) => (getComputedStyle(document.documentElement).getPropertyValue(name).trim() || d);
function chart() {
  const c = $('chart'), g = c.getContext('2d'), W = c.width, H = c.height, L = 34, R = 34, Tp = 10, B = 22, sp = tree.sp, Y = tree.years;
  const hMax = Math.max(sp.heightRef(Y), ...tree.stats.map((s) => s.height)) * 1.1, dMax = Math.max(0.1, ...tree.stats.map((s) => s.dbh)) * 1.15;
  const X = (t) => L + t / Y * (W - L - R), Yh = (h) => H - B - h / hMax * (H - Tp - B), Yd = (d) => H - B - d / dMax * (H - Tp - B);
  const dim = tok('--dim', '#8b96a5'), line = tok('--line', 'rgba(128,128,128,0.2)'), acc = tok('--accent', '#e0b04a'), info2 = tok('--info', '#6fb3d9'), txt = tok('--text', '#fff');
  g.clearRect(0, 0, W, H); g.font = '11px "IBM Plex Mono", monospace'; g.fillStyle = dim; g.strokeStyle = line;
  for (let h = 0; h <= hMax; h += 5) { g.beginPath(); g.moveTo(L, Yh(h)); g.lineTo(W - R, Yh(h)); g.stroke(); g.fillText(`${h} m`, 2, Yh(h) + 4); }
  for (let t = 0; t <= Y; t += 10) g.fillText(String(t), X(t) - 6, H - 6);
  g.fillText(`${fmt(dMax * 100, 0)} cm`, W - R + 2, Tp + 8);
  g.strokeStyle = dim; g.lineWidth = 1.5; g.beginPath(); tree.stats.forEach((s, i) => (i ? g.lineTo(X(s.year), Yd(s.dbh)) : g.moveTo(X(s.year), Yd(s.dbh)))); g.stroke();
  g.strokeStyle = info2; g.setLineDash([5, 4]); g.beginPath(); for (let t = 0; t <= Y; t += 0.5) (t ? g.lineTo(X(t), Yh(sp.heightRef(t))) : g.moveTo(X(t), Yh(sp.heightRef(t)))); g.stroke(); g.setLineDash([]);
  g.strokeStyle = acc; g.lineWidth = 2.2; g.beginPath(); tree.stats.forEach((s, i) => (i ? g.lineTo(X(s.year), Yh(s.height)) : g.moveTo(X(s.year), Yh(s.height)))); g.stroke();
  g.fillStyle = txt; g.globalAlpha = 0.8; g.fillRect(X(S.age), Tp, 1.5, H - Tp - B); g.globalAlpha = 1;
}

/* ---------------- UI drzewa ---------------- */
if ($('species')) Object.entries(SPECIES).forEach(([k, s]) => $('species').append(el('option', { value: k, textContent: `${spName(s)} (${s.latin})` })));
if ($('species')) $('species').value = S.species;
// inny gatunek — jego parametry domyślne i nowe drzewo (cięcia do niego nie pasują)
if ($('species')) $('species').onchange = () => { const k = $('species').value; if (!Object.hasOwn(SPECIES, k)) return; Object.assign(S, DEF(SPECIES[k])); S.cuts = []; fill(); save(); regrowUi(); };
const outs = {};
for (const [k, name, lo, hi, step, title] of PARAMS) {
  const inp = el('input', { type: 'range', min: lo, max: hi, step, value: S[k], title }), out = el('output');
  const show = () => { out.textContent = Number.isInteger(step) ? String(S[k]) : fmt(S[k], step < 0.01 ? 3 : 2); };
  inp.oninput = () => { S[k] = +inp.value; show(); save(); };
  inp.setAttribute('aria-label', name); outs[k] = [inp, show]; show();
  $('params').append(el('div', { className: 'row', title }, el('span', { textContent: name }), inp, out));
}
const fill = () => { for (const k in outs) { outs[k][0].value = S[k]; outs[k][1](); } };
$('regrow').onclick = () => { S.cuts = []; regrowUi(); };   // inne parametry — inne drzewo, cięcia do niego nie pasują
$('defaults').onclick = () => { Object.assign(S, DEF(spNow())); S.cuts = []; fill(); save(); regrowUi(); };
/* ---------------- laboratorium genetyczne: geny ---------------- */
// każdy gen — lista dawców (gatunków), których allel wolno wybrać przy danym pokroju; zmiana genu — nowa roślina
// (parametry z okna Drzewo wracają do wartości pokroju, bo to on niesie geny wzrostu)
const SP_NAME = (k) => (k === '-' ? T('brak', 'none') : spName(SPECIES[k]));
function setDNA(d, why) { S.dna = fixDNA(d); Object.assign(S, DEF(fromDNA(S.dna))); S.cuts = []; fill(); save(); genesUi(); if (why) $('dnaWhy').textContent = why; regrowUi(T('Roślina rośnie', 'The plant is growing')); }
function genesUi() {
  if (!GEN) return;
  const d = S.dna;
  $('genes').replaceChildren(...GENES.map((g) => {
    const name = T(g.name, g.nameEn), what = T(g.what, g.whatEn), sel = el('select', { title: what }); sel.setAttribute('aria-label', name);
    for (const k of allowed(g.key, d.form)) sel.append(el('option', { value: k, textContent: (k === '-' ? '— ' : `${CODE[k]} · `) + SP_NAME(k) }));
    sel.value = d[g.key];
    sel.onchange = () => setDNA({ ...S.dna, [g.key]: sel.value }, `${name}: ${SP_NAME(sel.value)}.`);
    return el('div', { className: 'row', title: what }, el('span', { textContent: name }), sel, el('output', { textContent: d[g.key] === '-' ? '-' : CODE[d[g.key]] }));
  }));
  $('dnaCode').value = dnaCode(d);
  const sp = fromDNA(d); $('dnaName').textContent = T(sp.name, sp.nameEn);
  $('dnaStrand').replaceChildren(...GENES.map((g) => { const k = d[g.key]; return el('span', { className: `base b-${k === '-' ? 'none' : k}`, textContent: k === '-' ? '-' : CODE[k], title: `${T(g.name, g.nameEn)}: ${SP_NAME(k)}` }); }));
  const nat = Object.keys(SPECIES).find((k) => dnaCode(speciesDNA(k)) === dnaCode(d)); if (nat) $('dnaFrom').value = nat;
}
if (GEN) {
  Object.entries(SPECIES).forEach(([k, s]) => $('dnaFrom').append(el('option', { value: k, textContent: `${CODE[k]} · ${spName(s)}` })));
  $('dnaRandom').onclick = () => setDNA(randomDNA(), T('Wylosowany zestaw genów.', 'A random set of genes.'));
  $('dnaMutate').onclick = () => { const before = S.dna, nd = mutateDNA(before), g = GENES.find((x) => nd[x.key] !== before[x.key]); setDNA(nd, g ? T(`Mutacja: ${g.name} — ${SP_NAME(nd[g.key])}.`, `Mutation: ${g.nameEn} — ${SP_NAME(nd[g.key])}.`) : ''); };
  $('dnaLike').onclick = () => { const k = $('dnaFrom').value; if (Object.hasOwn(SPECIES, k)) setDNA(speciesDNA(k), T(`DNA gatunku: ${SPECIES[k].name}.`, `The DNA of the species: ${SPECIES[k].nameEn}.`)); };
  $('dnaCode').onchange = () => { const d = parseCode($('dnaCode').value); if (d) setDNA(d, T('DNA z zapisu.', 'DNA from the letters.')); else { $('dnaWhy').textContent = T(`Zły zapis: ${GENES.length} znaków, litery gatunków (${Object.values(CODE).join(' ')}) albo „-”, geny pasujące do pokroju.`, `Wrong letters: ${GENES.length} characters, species letters (${Object.values(CODE).join(' ')}) or “-”, genes that fit the form.`); $('dnaCode').value = dnaCode(S.dna); } };
  genesUi();
}
$('newTree').onclick = () => { S.seed = 1 + Math.floor(Math.random() * 998); S.cuts = []; fill(); save(); regrowUi(); };
$('showLeaves').checked = S.leaves; $('showLeaves').onchange = () => { S.leaves = $('showLeaves').checked; save(); dirty = true; };
$('autoCam').checked = S.autoCam; $('autoCam').onchange = () => { S.autoCam = $('autoCam').checked; save(); };

/* ---------------- kamera ---------------- */
const orbit = { target: new THREE.Vector3(0, 4, 0), dist: 18, yaw: 0.7, pitch: 0.12 };
// ujęcia: id → [nazwa, (wysokość) → kamera]
const CAMS = {
  whole: [T('Całe drzewo', 'Whole tree'), (h) => ({ y: h * 0.48, dist: Math.max(tree && tree.sp.herb ? 0.5 : 3, h * 1.75), pitch: 0.12 })],   // roślina zielna — bliżej
  under: [T('Korona od dołu', 'Crown from below'), (h) => ({ y: 1.6, dist: Math.max(1.5, h * 0.35), pitch: -0.75 })],
  trunk: [T('Pień', 'Trunk'), (h) => ({ y: 1.3, dist: Math.max(1.2, Math.min(3, h * 0.3)), pitch: 0.05 })],
  leaves: [T('Liście', 'Leaves'), (h) => ({ y: Math.max(0.3, h * 0.55), dist: Math.max(0.8, Math.min(2.2, h * 0.25)), pitch: 0.2, out: true })],
  top: [T('Z góry', 'From above'), (h) => ({ y: h * 0.5, dist: Math.max(3, h * 1.6), pitch: 1.35 })],
};
function camFor(id) {
  const h = Math.max(0.4, info ? info.height : 5), c = CAMS[id][1](h);
  orbit.target.set(0, c.y, 0); orbit.dist = c.dist; orbit.pitch = c.pitch;
  if (c.out) { const r = (tree.stats[Math.floor(S.age)] || {}).crown || 1; orbit.target.set(Math.sin(orbit.yaw) * r * 0.32, c.y, Math.cos(orbit.yaw) * r * 0.32); }
}
const noAuto = () => { if (S.autoCam) { S.autoCam = false; $('autoCam').checked = false; save(); } };
$('cams').replaceChildren(...Object.entries(CAMS).map(([k, [name]]) => { const b = el('button', { type: 'button', textContent: name }); b.onclick = () => { camFor(k); if (k !== 'whole') noAuto(); }; return b; }));
const cv = renderer.domElement; let drag = null;
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  orbit.yaw -= dx * 0.005; orbit.pitch = Math.max(-1.2, Math.min(1.52, orbit.pitch + dy * 0.004));
});
// koniec gestu: puszczenie bez ruchu w trybie wskazywania — wskazanie gałęzi; przerwany gest tylko kończy obrót
onGestureEnd(cv, (e, { cancelled }) => { if (!cancelled && drag && picking && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5) pickAt(e); drag = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.min(120, Math.max(0.12, orbit.dist * Math.exp(e.deltaY * 0.0011))); noAuto(); }, { passive: false });
const held = new Set(), fwd = new THREE.Vector3(), side = new THREE.Vector3();
addEventListener('keyup', (e) => held.delete(e.code));
onFocusLoss(() => held.clear());
function moveKeys(dt) {
  if (!held.size) return;
  const f = (held.has('KeyW') ? 1 : 0) - (held.has('KeyS') ? 1 : 0), s = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0), u = (held.has('KeyQ') ? 1 : 0) - (held.has('KeyE') ? 1 : 0);
  if (!f && !s && !u) return;
  noAuto();
  fwd.set(-Math.sin(orbit.yaw), 0, -Math.cos(orbit.yaw)); side.set(-fwd.z, 0, fwd.x);
  const v = Math.max(1, orbit.dist) * 0.8 * dt;
  orbit.target.addScaledVector(fwd, f * v).addScaledVector(side, s * v);
  orbit.target.y = Math.max(0, orbit.target.y + u * v);   // Q — w górę, E — w dół
}
addEventListener('keydown', (e) => {
  if (e.target.closest('input,select,textarea')) return;
  if (e.code === 'Space') { e.preventDefault(); if (tree) setPlay(!playing); }
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE'].includes(e.code)) held.add(e.code);
});

/* ---------------- przycinanie ---------------- */
// Wskazanie: promień myszy w korę → metamer i miejsce wzdłuż niego. Cięcie dopisuje się do S.cuts (chwila = suwak
// Wiek) i drzewo liczy się od nowa z cięciami (grow.js: applyCut); późniejsze cięcia znikają, bo drzewo po nich jest inne.
let picking = false, sel = null;
const SEL_HINT = $('selInfo').textContent;
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
const markMat = new THREE.MeshBasicMaterial({ color: 0xff4a3a, depthTest: false, transparent: true, opacity: 0.9 });
const mark = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 8, 32), markMat); mark.renderOrder = 10; mark.visible = false; scene.add(mark);
const woundGroup = new THREE.Group(); scene.add(woundGroup);
const woodTex = (() => {   // przekrój drewna: słoje, jaśniejszy biel, ciemniejsza twardziel
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  for (let r = 128; r > 0; r -= 1) { const k = r / 128, ring = 0.5 + 0.5 * Math.sin(r * 0.9); g.fillStyle = `rgb(${Math.round(196 - 40 * (1 - k) - 14 * ring)},${Math.round(160 - 46 * (1 - k) - 12 * ring)},${Math.round(110 - 40 * (1 - k) - 10 * ring)})`; g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
const callusMat = new THREE.MeshStandardMaterial({ color: '#5e4b3a', roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 });
const disc = new THREE.CircleGeometry(1, 40);
let wounds = [];
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
function axisStart(i) { let a = tree.nodes[i]; while (a.parent >= 0 && tree.nodes[a.parent].main === a.i) a = tree.nodes[a.parent]; return a; }
function pickAt(e) {
  const r = cv.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObject(view.bark, false)[0];
  if (!hit) { $('selInfo').textContent = T('Nie trafiono w gałąź — kliknij w korę (najłatwiej po zbliżeniu kółkiem myszy).', 'No branch hit — click the bark (easiest after zooming in with the mouse wheel).'); return; }
  const i = view.nodeAtVertex(hit.face.a), f = view.frame(i);
  if (!f) return;
  const p0 = V(f.p0), d = V(f.d), along = hit.point.clone().sub(p0).dot(d);
  setSel(i, Math.min(1, Math.max(0, along / Math.max(1e-4, f.len))));
}
function setSel(i, pos) {
  const n = tree.nodes[i], f = view.frame(i);
  if (!n || !f) { sel = null; showSel(); return; }
  sel = { node: i, pos };
  showSel(); placeMark();
}
function placeMark() {
  if (!sel || !view.frame(sel.node)) { mark.visible = false; return; }
  // pierścień leży w płaszczyźnie cięcia: przechylony o kąt cięcia wokół tej samej osi co rana (woundPlace) i wydłużony
  // o 1/cos — tak jak elipsa, którą płaszczyzna wycina z walca gałęzi
  const f = view.frame(sel.node), d = V(f.d), p = V(f.p0).addScaledVector(d, f.len * sel.pos), a = S.cutAngle * Math.PI / 180;
  const side = new THREE.Vector3(0, 1, 0).cross(d); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize();
  const n = d.clone().applyAxisAngle(side, a), long = n.clone().cross(side).normalize(), s = Math.max(0.004, f.r * 1.7);
  mark.position.copy(p); mark.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, long, n));
  mark.scale.set(s, s / Math.cos(a), s); mark.visible = true;
}
// pora w chwili t: 'before' (spoczynek przed pękaniem pąków), 'season' (sezon wegetacji), 'after' (po opadnięciu liści)
const phaseOf = (t) => { const f = t - Math.floor(t), ph = tree.sp.phen; return f < ph.burst ? 'before' : f > ph.fall[1] ? 'after' : 'season'; };
const PHASE = { before: T('spoczynek przed pękaniem pąków', 'dormancy before bud burst'), season: T('sezon wegetacji', 'growing season'), after: T('spoczynek po opadnięciu liści', 'dormancy after leaf fall') };
const dormant = (t) => phaseOf(t) !== 'season';
const lowReserve = (t) => { const f = t - Math.floor(t), ph = tree.sp.phen; return f > ph.burst + ph.flush && f < 0.75; };   // jak w grow.js (Kays i Canham 1991)
function leavesUnder(i) { let c = 0; const st = [i], Y = Math.floor(S.age); while (st.length) { const n = tree.nodes[st.pop()]; if (n.removed <= S.age || n.dead <= Y) continue; if (n.y === Y) c += n.leaves; if (n.main >= 0) st.push(n.main); st.push(...n.lats); } return c; }
function showSel() {
  if (sel && !tree.nodes[sel.node]) sel = null;
  $('zoomSel').disabled = !sel; $('doCut').disabled = !sel;
  if (!sel) { mark.visible = false; return; }
  const n = tree.nodes[sel.node], a0 = axisStart(sel.node), Y = Math.floor(S.age), age = Math.max(0, Y - n.y);
  const r = Math.max(tree.sp.r0, n.r ? n.r[Math.max(0, Math.min(n.r.length - 1, Y - n.y))] : tree.sp.r0);
  const what = a0.parent < 0 ? T('pień (przewodnik)', 'trunk (leader)') : T(`gałąź ${n.order}. rzędu`, `branch of order ${n.order}`);
  $('selInfo').textContent = T(`${what}, drewno ${age}-letnie, średnica ${fmt(r * 2000, 1)} mm, ${fmt(n.p0[1], 1)} m nad ziemią; pora: ${PHASE[phaseOf(S.age)]}.`, `${what}, ${age}-year-old wood, diameter ${fmt(r * 2000, 1)} mm, ${fmt(n.p0[1], 1)} m above the ground; time: ${PHASE[phaseOf(S.age)]}.`);
  why();
}
const WHY = {
  bud: T('Skrócenie nad pąkiem (1 cm nad nim): znika wierzchołek, więc pąki tuż pod cięciem przestają być hamowane i ruszają — na pędzie pionowym tuż pod cięciem, na pochylonym dalej w dół. Kilka silnych pędów, korona gęstnieje. Gdy tuż pod cięciem jest gałąź boczna co najmniej 1/3 grubości, a drewno ma 3+ lata, to redukcja: gałąź przejmuje prowadzenie i pąki się nie budzą.',
    'Heading cut above a bud (1 cm above it): the tip is gone, so the buds just below the cut are no longer held back and start growing — right below the cut on an upright shoot, further down on a leaning one. A few strong shoots, the crown gets denser. When there is a side branch at least 1/3 as thick right below the cut and the wood is 3+ years old, it is a reduction cut: the branch takes over and no buds wake up.'),
  stub: T('Kikut nad pąkiem: odrasta tak samo jak przy skróceniu (w sadach długość kikuta nie zmieniała liczby nowych pędów), ale kikut zamiera do pąka i rana zaczyna zarastać dopiero po nim — dłużej otwarte martwe drewno.',
    'A stub above the bud: it regrows just like a heading cut (in orchards the stub length did not change the number of new shoots), but the stub dies back to the bud and the wound only starts closing after that — dead wood stays open longer.'),
  collar: T('Usunięcie przy obrączce (Shigo): obrączka zostaje — to strefa, która odgradza rozkład drewna; rana tylko ~5 % szersza od gałęzi. Wierzchołek osi zostaje, więc pąki się nie budzą — prawie bez nowych pędów.',
    'Removal at the branch collar (Shigo): the collar stays — it is the zone that walls off decay; the wound is only ~5 % wider than the branch. The tip of the axis stays, so no buds wake up — hardly any new shoots.'),
  flush: T('Na równo z pniem — błąd do porównania: rana ~40 % szersza, zniszczona obrączka, więcej przebarwień i próchnicy w pniu; zarasta dłużej.',
    'Flush cut — a mistake to compare with: the wound is ~40 % wider, the collar destroyed, more discoloration and decay in the trunk; it takes longer to close.'),
};
function why() {
  const k = S.cutKind, a = S.cutAngle, out = [WHY[k]];
  const area = fmt(1 / Math.cos(a * Math.PI / 180), 2);
  out.push(a !== 0 ? T(`Kąt ${a}° (${a > 0 ? 'w jedną' : 'w drugą'} stronę — znak to tylko kierunek skosu): rana dłuższa (pole ×${area}), ale zarasta od boków, więc prawie tak samo szybko; badania nie wykazały wpływu kąta na odrastanie — rada „45°” to tradycja (żeby woda spływała).`, `Angle ${a}° (${a > 0 ? 'one' : 'the other'} way — the sign is only the direction of the slant): a longer wound (area ×${area}), but it closes from the sides, so almost as fast; studies found no effect of the angle on regrowth — the “45°” advice is tradition (so that water runs off).`)
    : T('Kąt 0°: prostopadle — najmniejsza rana.', 'Angle 0°: square to the branch — the smallest wound.'));
  out.push(lowReserve(S.age) ? T('Teraz środek sezonu: zapasy w korzeniach najniższe — odrośnie słabiej (w modelu o połowę, liczba przyjęta) i dopiero od następnej wiosny.', 'Now mid-season: root reserves are at their lowest — it regrows more weakly (by half in the model, an assumed number) and only from next spring.')
    : dormant(S.age) ? T('Teraz spoczynek: zapasy w korzeniach nietknięte — najsilniejsze odrastanie wiosną.', 'Now dormancy: root reserves untouched — the strongest regrowth in spring.')
      : T('Teraz początek albo koniec sezonu: zapasów jeszcze dużo (najmniej ich od końca przyrostu pędów do późnego lata).', 'Now the start or the end of the season: plenty of reserves still (they are lowest from the end of shoot growth to late summer).'));
  const PS = tree && tree.sp.prune || {}, fy = S.age - Math.floor(S.age);
  // sok z rany (species.js → prune.bleed) i największa zalecana rana (prune.maxCut)
  if (PS.bleed) out.push(fy >= PS.bleed[0] && fy < PS.bleed[1]
    ? T('Teraz drzewo „płacze”: od lutego do rozwinięcia liści z rany płynie sok. Zwykle mu to nie szkodzi, a rany z wiosny zarastają nawet najszybciej, ale ogrodnicy radzą ciąć od późnego lata do środka zimy (RHS).', 'The tree “bleeds” now: from February until the leaves open, sap runs from the wound. It usually does no harm, and spring wounds even close fastest, but gardeners advise cutting from late summer to mid-winter (RHS).')
    : T('O tej porze sok nie płynie (płynie od lutego do rozwinięcia liści). Rany z lata i jesieni zarastają jednak wolniej niż wiosenne.', 'No sap runs at this time (it runs from February until the leaves open). Summer and autumn wounds do close more slowly than spring ones, though.'));
  // gatunek odrastający z całego pnia pod cięciem (species.js → prune.sproutPath — wierzba)
  if (PS.sproutPath) out.push(T('Wierzba odrasta bardzo silnie: im grubsze cięcie, tym więcej pędów, także ze starego pnia. Po ogłowieniu na wysokości ok. 2 m wyrasta głowa z ok. 20 pędów, a po 3 latach mają kilka metrów. Tempa zarastania ran wierzby nikt, o ile wiemy, nie zmierzył — w modelu jest szacunek: około połowy tempa dębu.', 'The willow regrows very strongly: the thicker the cut, the more shoots, also from an old trunk. Pollarded at about 2 m it grows a head of about 20 shoots, several metres long after 3 years. As far as we know, nobody has measured how fast willow wounds close — the model uses an estimate: about half the oak rate.'));
  if (sel && tree.nodes[sel.node]) {
    if (PS.maxCut) {
      const cn = tree.nodes[k === 'collar' || k === 'flush' ? axisStart(sel.node).i : sel.node], dd = 2 * (cn.r ? cn.r[Math.max(0, Math.min(cn.r.length - 1, Math.floor(S.age) - cn.y))] : tree.sp.r0);
      if (dd > PS.maxCut) out.push(T(`Uwaga: rana ${fmt(dd * 1000, 0)} mm. U tego gatunku zaleca się ciąć gałęzie do ${fmt(PS.maxCut * 1000, 0)} mm — grubsze zarastają latami.`, `Careful: a ${fmt(dd * 1000, 0)} mm wound. For this species cuts up to ${fmt(PS.maxCut * 1000, 0)} mm are advised — thicker ones take years to close.`));
    }
    const Y = Math.floor(S.age), all = tree.stats[Math.min(tree.stats.length - 1, Y)].leaves || 1;
    const root = k === 'collar' || k === 'flush' ? axisStart(sel.node).i : sel.node, part = leavesUnder(root) / all;
    if (PS.dose === 0 && PS.doseSlow && part > 0.05) out.push(T(`Usuwasz ~${fmt(part * 100, 0)} % liści. U tego gatunku każda strata korony spowalnia pień: po zabraniu 1/3 korony o ok. 25 %, po 2/3 o połowę.`, `You remove ~${fmt(part * 100, 0)} % of the leaves. In this species any loss of crown slows the trunk: by about 25 % after a third of the crown, by half after two thirds.`));
    else if (part > 0.25) out.push(T(`Uwaga: usuwasz ~${fmt(part * 100, 0)} % liści — zalecenie: najwyżej 25 % korony naraz (ANSI A300). Ponad to drzewo przez 2 lata rośnie wolniej, pień przyrasta słabiej, a na poziomych konarach wyrasta więcej wilków.`, `Careful: you remove ~${fmt(part * 100, 0)} % of the leaves — the guideline is at most 25 % of the crown at once (ANSI A300). Beyond that the tree grows slower for 2 years, the trunk thickens less and more water sprouts grow on horizontal limbs.`));
    if ((k === 'collar' || k === 'flush') && axisStart(sel.node).parent < 0) out.push(T('Pnia się nie usuwa — wybierz skrócenie.', 'The trunk is not removed — choose a heading cut.'));
  }
  $('cutWhy').textContent = out.join(' ');
}
$('cutKind').replaceChildren(...Object.entries(CUT_KINDS).map(([k, v]) => el('option', { value: k, textContent: v })));
$('cutKind').value = S.cutKind; $('cutKind').onchange = () => { S.cutKind = $('cutKind').value; save(); why(); };
$('cutAngle').value = S.cutAngle; $('cutAngleV').textContent = S.cutAngle + '°';
$('cutAngle').oninput = () => { S.cutAngle = +$('cutAngle').value; $('cutAngleV').textContent = S.cutAngle + '°'; save(); why(); placeMark(); };
// przycinanie tylko u gatunków z regułami cięcia z badań (dąb, lagerstremia, brzoza, wierzba); pozostałe (róża, rośliny zielne —
// `noPrune` albo `herb` w species.js) bez przycinania: okno nieczynne, bez wskazywania i znacznika
function canPrune(sp) { return !(sp.herb || sp.noPrune); }
function prunable() { return !(tree && !canPrune(tree.sp)); }
function pruneUi() {
  const on = prunable();
  if (!on) { picking = false; $('pick').classList.remove('on'); document.body.classList.remove('picking'); sel = null; showSel(); mark.visible = false; }
  $('pick').disabled = !on; $('cutKind').disabled = !on; $('cutAngle').disabled = !on;
  $('selInfo').textContent = on ? SEL_HINT : T('Ten gatunek nie ma przycinania — reguły cięcia z badań są na razie dla dębu, lagerstremii, brzozy i wierzby.', 'This species has no pruning — pruning rules from research exist so far for the oak, the crape myrtle, the birch and the willow.');
}
$('pick').onclick = () => { if (!prunable()) return; picking = !picking; $('pick').classList.toggle('on', picking); document.body.classList.toggle('picking', picking); };
$('zoomSel').onclick = () => zoomSel();
$('doCut').onclick = () => doCut();
function zoomTo(p, r, n = null) {
  S.autoCam = false; $('autoCam').checked = false; orbit.target.copy(p); orbit.dist = Math.max(0.14, r * 16); orbit.pitch = Math.max(orbit.pitch, 0.1);
  if (n) {   // patrz na ranę: z góry, gdy jest na końcu pędu, z boku (od strony rany), gdy na pniu
    const h = Math.hypot(n.x, n.z);
    orbit.pitch = Math.min(1.1, Math.max(0.12, Math.asin(Math.min(1, Math.max(-1, n.y))) * 0.85));
    if (h > 0.3) orbit.yaw = Math.atan2(n.x, n.z);
  }
  save();
}
function zoomSel() { if (!sel) return; const f = view.frame(sel.node); if (f) zoomTo(V(f.p0).addScaledVector(V(f.d), f.len * sel.pos), f.r); }
function doCut() {
  if (sel && !tree.nodes[sel.node]) { sel = null; showSel(); }
  if (!sel) return null;
  const k = S.cutKind;
  if ((k === 'collar' || k === 'flush') && axisStart(sel.node).parent < 0) { why(); return null; }
  const n = tree.nodes[sel.node], pos = k === 'bud' ? Math.min(1, 0.01 / n.len) : k === 'stub' ? sel.pos : 0;
  // w dół: cięcie nie może wypaść po chwili z suwaka — inaczej gałąź zostaje widoczna, dopóki czas nie ruszy
  const t = Math.floor(S.age * 1000 + 1e-6) / 1000;
  const later = S.cuts.filter((c) => c.t > t).length;
  S.cuts = S.cuts.filter((c) => c.t <= t);
  S.cuts.push({ t, node: sel.node, pos, kind: k, angle: S.cutAngle });
  save();
  const i = S.cuts.length - 1;
  const after = () => {
    setAge(S.age); info = upd(); dirty = false; placeWounds(); sel = null; showSel(); zoomCut(i);
    $('selInfo').textContent = later ? T(`Usunięte późniejsze cięcia (${later}): drzewo po nowym cięciu rośnie inaczej.`, `Later cuts removed (${later}): after the new cut the tree grows differently.`)
      : T('Przycięte. ▶ Rośnij pokaże, jak drzewo odrasta i jak zarasta rana; 🔍 przy cięciu na liście wraca do niego.', 'Pruned. ▶ Grow shows how the tree regrows and how the wound closes; 🔍 next to the cut in the list goes back to it.');
  };
  if (apiSync) { regrow(); after(); } else regrowUi(T('Drzewo odrasta po cięciu', 'The tree regrows after the cut'), after);
  return S.cuts[i];
}
function woundOf(i) {
  const c = tree.cuts.find((x) => Math.abs(x.t - S.cuts[i].t) < 1e-6 && x.node === S.cuts[i].node), w = c && c.applied ? cutWound(tree, c, S.cuts[i].angle) : null;
  return w ? { applied: true, widthMm: +(w.width * 1000).toFixed(1), areaCm2: +(w.area * 1e4).toFixed(2), closedYear: w.closed, reduction: !!c.reduction } : { applied: false };
}
// rany: krąg kalusa (ciemny) i odsłonięte drewno (jaśniejsze, ze słojami) — drewno maleje, gdy rana zarasta od brzegu
function buildWounds() {
  woundGroup.clear(); wounds = [];
  S.cuts.forEach((uc, i) => {
    const c = tree.cuts.find((x) => Math.abs(x.t - uc.t) < 1e-6 && x.node === uc.node);
    if (!c || !c.applied) return;
    const w = cutWound(tree, c, uc.angle), g = new THREE.Group();
    const cal = new THREE.Mesh(disc, callusMat), wood = new THREE.Mesh(disc, woodMat); wood.position.z = 0.0004;
    g.add(cal, wood); woundGroup.add(g); wounds.push({ i, c, uc, w, g, cal, wood });
  });
}
function woundPlace(W) {
  const { c, uc } = W, nodes = tree.nodes;
  if (c.kind === 'collar' || c.kind === 'flush') {
    const J = view.frame(c.junction), a0 = nodes[c.base];
    if (!J) return null;
    const jd = V(J.d), out = V(a0.d).addScaledVector(jd, -V(a0.d).dot(jd)).normalize();
    return { p: V(J.p1).addScaledVector(out, J.r * 0.98), n: out, along: jd };
  }
  const f = view.frame(c.node);
  if (!f) return null;
  const d = V(f.d), side = new THREE.Vector3(0, 1, 0).cross(d); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize();
  return { p: V(f.p0).addScaledVector(d, f.len), n: d.clone().applyAxisAngle(side, uc.angle * Math.PI / 180), along: side };
}
function placeWounds() {
  for (const W of wounds) {
    const show = S.age >= W.uc.t, pl = show && woundPlace(W);
    W.g.visible = !!pl; if (!pl) continue;
    W.g.position.copy(pl.p); W.g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pl.n);
    // elipsa: dłuższa oś wzdłuż skosu (przy usunięciu — wzdłuż pnia)
    const a = new THREE.Vector3(1, 0, 0).applyQuaternion(W.g.quaternion), tw = Math.atan2(a.clone().cross(pl.along).dot(pl.n), a.dot(pl.along));
    W.g.rotateZ(tw);
    const R = W.w.width / 2, L = W.w.length / 2, open = W.w.openAt(S.age);
    W.g.scale.set(L, R, 1);
    W.wood.visible = open > 0.02; W.wood.scale.setScalar(Math.max(0.02, open));
  }
}
function zoomCut(i) {
  const W = wounds.find((x) => x.i === i); if (!W) return;
  placeWounds(); const pl = woundPlace(W); if (pl) zoomTo(pl.p.clone().addScaledVector(pl.n, W.w.width * 0.2), W.w.width / 2, pl.n);
}
function cutList() {
  const rows = S.cuts.map((uc, i) => {
    const w = woundOf(i), y = Math.floor(uc.t), m = MONTHS[Math.min(11, Math.floor((uc.t - y) * 12))];
    const kind = CUT_KINDS[uc.kind].split(' (')[0].toLowerCase();
    const res = w.applied ? T(`: rana ${fmt(w.widthMm, 0)} mm, ${w.closedYear ? `zarośnie ~${w.closedYear} r.` : 'nie zarośnie do końca symulacji'}${w.reduction ? ', redukcja' : ''}`, `: wound ${fmt(w.widthMm, 0)} mm, ${w.closedYear ? `closes in ~year ${w.closedYear}` : 'does not close before the simulation ends'}${w.reduction ? ', reduction' : ''}`) : T(' (nie zadziałało)', ' (had no effect)');
    const txt = T(`${y} r. ${m} — `, `Year ${y}, ${m} — `) + kind + (uc.angle ? `, ${uc.angle}°` : '') + res;
    const z = el('button', { type: 'button', textContent: '🔍', title: T('Zbliż do cięcia', 'Zoom to the cut') }); z.onclick = () => zoomCut(i);
    const x = el('button', { type: 'button', textContent: '✕', title: T('Cofnij to cięcie', 'Undo this cut') }); x.onclick = () => { S.cuts.splice(i, 1); save(); regrowUi(); };
    return el('div', { className: 'cut' }, el('span', { textContent: txt }), z, x);
  });
  $('cutList').replaceChildren(...(rows.length ? rows : [el('span', { className: 'dimtxt', textContent: T('Jeszcze nic nie przycięto.', 'Nothing pruned yet.') })]));
}

/* ---------------- światło ---------------- */
const WEATHER_PL = { clear: 'Bezchmurnie', fair: 'Cumulusy pięknej pogody', broken: 'Rozerwane chmury', overcast: 'Całkowite zachmurzenie', rain: 'Deszcz', fog: 'Mgła morska', storm: 'Burza' };
$('weather').replaceChildren(...Object.entries(WEATHER).map(([k, w]) => el('option', { value: k, textContent: T(WEATHER_PL[k] || w.label || k, w.label || k) })));
$('weather').value = S.weather; $('weather').onchange = () => { S.weather = $('weather').value; sky(); save(); };
for (const k of ['sunEl', 'sunAz']) { $(k).value = S[k]; $(k + 'V').textContent = S[k] + '°'; $(k).oninput = () => { S[k] = +$(k).value; $(k + 'V').textContent = S[k] + '°'; sky(); save(); }; }
function sky() { stage.setSky({ weather: S.weather, sunEl: S.sunEl, sunAz: S.sunAz }); if (beauty) beauty.sky(); }
const beautyFrame = (dt) => { if (beauty) beauty.frame(dt, { age: S.age, dist: camera.position.distanceTo(orbit.target), wind: WEATHER[S.weather].wind, trunk: Math.hypot(orbit.target.x, orbit.target.z) < 1 && view && view.frame(0) ? view.frame(0).r / 1.6 : 0 }); };

/* ---------------- pętla ---------------- */
let last = performance.now(), statT = 0, buildT = 0;
const ORIGIN = new THREE.Vector3();
function loop(now) {
  if (!tree) { last = now; stage.render(); requestAnimationFrame(loop); return; }   // pierwsze drzewo jeszcze się liczy
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (playing) { setAge(S.age + dt * S.speed); if (S.age >= tree.years - 0.002) setPlay(false); }
  if (dirty && now - buildT > (playing ? 60 : 0)) {
    info = upd(); dirty = false; buildT = now; placeWounds(); placeMark();
    if (S.autoCam) camFor('whole');
  }
  view.tick(dt, playing ? S.speed : 0);   // spadające liście (czas rzeczywisty)
  moveKeys(dt);
  camera.position.set(orbit.target.x + orbit.dist * Math.sin(orbit.yaw) * Math.cos(orbit.pitch), orbit.target.y + orbit.dist * Math.sin(orbit.pitch), orbit.target.z + orbit.dist * Math.cos(orbit.yaw) * Math.cos(orbit.pitch));
  { const g = beauty && beauty.state.meadow ? beauty.groundAt(camera.position.x, camera.position.z) : 0; if (camera.position.y < g + 0.15) camera.position.y = g + 0.15; }
  camera.lookAt(orbit.target);
  const h = info ? info.height : 5;
  stage.follow(ORIGIN, Math.max(6, h * 1.2));
  beautyFrame(dt);
  stage.render(dt);
  if (now - statT > 400) { statT = now; statsRows(); chart(); save(); }
  requestAnimationFrame(loop);
}

sky();
requestAnimationFrame(loop);
// pierwsze drzewo w wątku — karta ładowania pokazuje lata; BiologyApi pojawia się, gdy drzewo jest gotowe (applyTree)
regrowUi();

// BiologyApi — argumenty sprawdzane przed zmianą stanu; zły argument — błąd z opisem
let apiSync = false;   // cięcie z API liczy drzewo od razu na stronie (bez wątku i karty)
const fail = (fn, msg) => { throw new Error(`BiologyApi.${fn}: ${msg}`); };
const objArg = (fn, a) => { if (a === undefined) return {}; if (!a || typeof a !== 'object' || Array.isArray(a)) fail(fn, `expects an object (got ${JSON.stringify(a)})`); return a; };
const numIn = (fn, name, v, lo, hi) => { const x = typeof v === 'number' ? v : NaN; if (!Number.isFinite(x) || x < lo || x > hi) fail(fn, `${name} must be a number ${lo}…${hi} (got ${JSON.stringify(v)})`); return x; };
const API = {
  // laboratorium genetyczne: dna(d | zapis literami) — nowa roślina; random() — losowy zestaw genów; mutate() — jeden gen;
  // genes() — opis genów (w laboratorium genetycznym z bieżącym allelem)
  dna(d) {
    if (!GEN) fail('dna', 'only in labs/genetics.html');
    const v = typeof d === 'string' ? parseCode(d) : d && typeof d === 'object' && okDNA(d) ? d : null;
    if (!v) fail('dna', `${GENES.length} letters in gene order (${Object.values(CODE).join(' ')} or "-"), genes that fit the form — e.g. "D---BDR-D", or an object { ${GENES.map((g) => g.key).join(', ')} }`);
    S.dna = fixDNA(v); Object.assign(S, DEF(fromDNA(S.dna))); S.cuts = []; fill(); save(); genesUi(); regrow(); setAge(S.age); info = upd(); dirty = false;
    return { code: dnaCode(S.dna), name: tree.sp.name, nameEn: tree.sp.nameEn, ...this.state() };
  },
  random() { if (!GEN) fail('random', 'only in labs/genetics.html'); return this.dna(randomDNA()); },
  mutate() { if (!GEN) fail('mutate', 'only in labs/genetics.html'); return this.dna(mutateDNA(S.dna)); },
  genes() { return GENES.map((g) => ({ key: g.key, name: g.nameEn, namePl: g.name, value: GEN ? S.dna[g.key] : null, allowed: GEN ? allowed(g.key, S.dna.form) : g.tree })); },
  // grow({ species?, years, seed, apical0, apical1, alpha, shed, leonardo, light, gravity, angle }) — drzewo od nowa
  grow(arg) {
    const p = objArg('grow', arg);
    const known = new Set(['species', ...PARAMS.map(([k]) => k)]);
    for (const k of Object.keys(p)) if (!known.has(k)) fail('grow', `unknown field "${k}" (${[...known].join(', ')})`);
    if (OAK && p.species !== undefined && p.species !== 'oak') fail('grow', 'this page has only the oak');
    if (p.species !== undefined && GEN) fail('grow', 'in the genetics lab the species comes from dna()');
    if (p.species !== undefined && (typeof p.species !== 'string' || !Object.hasOwn(SPECIES, p.species))) fail('grow', `species — ${Object.keys(SPECIES).join(', ')}`);
    const vals = {};
    for (const [k, , lo, hi, step] of PARAMS) if (Object.hasOwn(p, k)) { vals[k] = numIn('grow', k, p[k], lo, hi); if (Number.isInteger(step) && !Number.isInteger(vals[k])) fail('grow', `${k} must be a whole number`); }
    if (p.species !== undefined) { Object.assign(S, DEF(SPECIES[p.species])); S.cuts = []; if ($('species')) $('species').value = S.species; }   // inny gatunek: jego parametry domyślne, cięcia znikają
    Object.assign(S, vals);
    fill(); save(); regrow(); setAge(S.age); info = upd(); dirty = false; return this.state();
  },
  // at(lata) — wiek i pora roku (ułamek roku); season('spring' | 'summer' | 'autumn' | 'winter') — ten sam rok
  at(t) { const v = numIn('at', 'age (years)', t, 0, 70); setAge(v); info = upd(); dirty = false; placeWounds(); placeMark(); if (S.autoCam) camFor('whole'); return this.state(); },
  season(name) { if (typeof name !== 'string' || !Object.hasOwn(SEASONS, name)) fail('season', Object.keys(SEASONS).join(', ')); return this.at(Math.floor(S.age) + seasonAt(SEASONS[name][0])); },
  play(on = true) { if (typeof on !== 'boolean') fail('play', 'true or false'); setPlay(on); return on; },
  view(name) { if (typeof name !== 'string' || !Object.hasOwn(CAMS, name)) fail('view', Object.keys(CAMS).join(', ')); S.autoCam = name === 'whole'; $('autoCam').checked = S.autoCam; camFor(name); return name; },
  state() { const s = tree.stats[Math.min(tree.stats.length - 1, Math.floor(S.age))]; return { species: S.species, ...(GEN ? { dna: dnaCode(S.dna) } : {}), age: S.age, height: info ? info.height : s.height, dbh: s.dbh, crown: s.crown, leaves: info ? info.leaves : 0, litter: info ? info.litter || 0 : 0, falling: view ? view.falling : 0, nodes: s.nodes, segments: info ? info.segments : 0, simMs: Math.round(simMs) }; },
  stats() { return tree.stats.map((s) => ({ ...s })); },
  // przycinanie: select({ node, pos }) — wskazanie (jak kliknięcie), cut({ kind, angle }) — cięcie w chwili S.age,
  // cuts() — lista z raną, uncut(i), zoom(i | 'sel'), newTree(seed?)
  select(arg) { const { node, pos = 0.5 } = objArg('select', arg); if (!prunable()) fail('select', 'this species has no pruning'); if (!Number.isInteger(node) || !tree.nodes[node]) fail('select', 'node — a metamer number (see branches())'); const p = numIn('select', 'pos', pos, 0, 1); info = upd(); setSel(node, p); return sel && { ...sel }; },
  cut(arg) {
    const { kind = S.cutKind, angle = S.cutAngle } = objArg('cut', arg);
    if (!prunable()) fail('cut', 'this species has no pruning');
    if (typeof kind !== 'string' || !Object.hasOwn(CUT_KINDS, kind)) fail('cut', `kind — ${Object.keys(CUT_KINDS).join(', ')}`);
    const a = numIn('cut', 'angle', angle, -60, 60);
    S.cutKind = kind; S.cutAngle = a; $('cutKind').value = kind; $('cutAngle').value = a; $('cutAngleV').textContent = a + '°';
    apiSync = true; try { return doCut(); } finally { apiSync = false; }
  },
  cuts() { return S.cuts.map((c, i) => ({ ...c, ...woundOf(i) })); },
  // żywe gałęzie w chwili S.age (pierwszy metamer osi): rząd, wysokość, średnica, wiek, długość w metamerach
  branches(arg) {
    const { order = null, min = 0 } = objArg('branches', arg);
    if (order !== null && !Number.isInteger(order)) fail('branches', 'order — a whole number or null');
    const mn = numIn('branches', 'min (m)', min, 0, 10);
    const Y = Math.floor(S.age), out = [];
    for (const n of tree.nodes) {
      if (n.parent < 0 || tree.nodes[n.parent].main === n.i || n.dead <= Y || n.removed <= S.age || n.y > Y) continue;
      if (order !== null && n.order !== order) continue;
      const r = n.r ? n.r[Math.max(0, Math.min(n.r.length - 1, Y - n.y))] : 0; if (r * 2 < mn) continue;
      let len = 0; for (let i = n.i; i >= 0 && tree.nodes[i].removed > S.age; i = tree.nodes[i].main) len++;
      out.push({ node: n.i, order: n.order, y: n.y, height: +n.p0[1].toFixed(2), x: +n.p0[0].toFixed(2), z: +n.p0[2].toFixed(2), diameter: +(r * 2).toFixed(4), metamers: len });
    }
    return out;
  },
  // metamery osi od węzła n w górę (do skracania w wybranym miejscu)
  axis(node) { if (!Number.isInteger(node) || !tree.nodes[node]) fail('axis', 'a metamer number'); const a = []; for (let i = node; i >= 0; i = tree.nodes[i].main) a.push({ node: i, y: tree.nodes[i].y, height: +tree.nodes[i].p0[1].toFixed(2) }); return a; },
  camera() { return { target: orbit.target.toArray(), dist: orbit.dist, yaw: orbit.yaw, pitch: orbit.pitch }; },
  setCamera(arg) {
    const { target, dist, yaw, pitch } = objArg('setCamera', arg);
    if (target !== undefined && !(Array.isArray(target) && target.length === 3 && target.every(Number.isFinite))) fail('setCamera', 'target — [x, y, z]');
    const d = dist === undefined ? orbit.dist : numIn('setCamera', 'dist', dist, 0.05, 200), y = yaw === undefined ? orbit.yaw : numIn('setCamera', 'yaw', yaw, -1e3, 1e3), p = pitch === undefined ? orbit.pitch : numIn('setCamera', 'pitch', pitch, -1.55, 1.55);
    if (target) orbit.target.fromArray(target); orbit.dist = d; orbit.yaw = y; orbit.pitch = p; noAuto(); return this.camera();
  },
  uncut(i) { if (!Number.isInteger(i) || i < 0 || i >= S.cuts.length) fail('uncut', `a cut number 0…${S.cuts.length - 1}`); S.cuts.splice(i, 1); save(); regrow(); setAge(S.age); info = upd(); return S.cuts.length; },
  zoom(i = 'sel') { if (i === 'sel') { zoomSel(); return true; } if (!Number.isInteger(i) || i < 0 || i >= S.cuts.length) fail('zoom', "a cut number or 'sel'"); zoomCut(i); return true; },
  newTree(seed) { const v = seed === undefined ? 1 + Math.floor(Math.random() * 998) : seed; if (!Number.isInteger(v) || v < 1 || v > 999) fail('newTree', 'seed 1…999'); S.seed = v; S.cuts = []; fill(); save(); regrow(); setAge(S.age); info = upd(); return v; },
  // upiększenia (tylko labs/oak-beauty.html): beauty() — stan; beauty(true | false) — wszystkie; beauty({ bark: false, … }) — wybrane
  beauty(o) {
    if (!beauty) fail('beauty', 'only in labs/oak-beauty.html');
    return beauty.api(o, (m) => fail('beauty', m));
  },
  frame() { beautyFrame(0); stage.render(0); return renderer.domElement.toDataURL('image/png'); },
};
