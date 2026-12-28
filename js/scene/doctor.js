// Lekarz sceny: sprawdza układ sceny — to, czego nie widać w pojedynczym modelu (doktor modeli: tools/doctor.html).
// Silnik, bez Three.js i bez DOM: dostaje scenę jako dane (js/scene/scene-data.js) i pomiary z świata (nieobowiązkowe),
// więc działa w edytorze, w API dla AI i w grach. Jak doktor modeli: uniwersalny, zgłasza i proponuje poprawki
// (polecenia API — js/scene/api.js), niczego nie przestawia sam. Opis: docs/scene/doctor.md.
//
// checkScene(scene, ctx) → { issues: [{ code, level, object?, name?, text, fix? }], counts, cost?, skipped }
//   level: 'error' (scena nie zadziała tak, jak wygląda), 'warn' (prawdopodobnie błąd), 'info' (do wiadomości)
//   fix: polecenie albo lista poleceń API ({ cmd: 'set', id, pos: […] } …) — proponowana poprawka, do wykonania osobno
// ctx:
//   prefab(id) → { id, label, family, surface } | null      (js/scene/prefabs.js)
//   behaviorsFor(prefabId) → [id], behaviorOf(obj, surface) → id | '', behaviorEnv(id) → 'water' | 'land' | 'space'
//   bodyRank(prefabId) → ranga ciała niebieskiego (−1 — nie ciało)                    (js/scene/behaviors.js)
//   assets: { list(kind) → nazwy }, soundNames: [nazwy dźwięków obiektu — js/scene/sounds.js], musicNames: [nazwy muzyki — js/scene/music.js], lights: [nazwy], skyPresets: [id]                 (js/scene/assets.js, space.js)
//   probe (nieobowiązkowe, świat): { groundAt(x, z), isWater(x, z, depth), waterLevel(x, z) }   (scena bazowa)
//   boxOf(obj) → { min: [x, y, z], max: [x, y, z] } | null — obrys w świecie z danych obiektu (pos, rot, scale)
//   cargoOf(obj) → [{ min, max }] | null — przestrzeń ładunkowa modelu (skrzynia): luźna bryła w niej nie jest zderzeniem
//   partsOf(obj) → [{ min, max }] | null — obrysy części bryły (model z opisem zderzaczy, np. ogrodzenie wokół placu,
//     platforma z masztami): zachodzenie liczone częściami, nie obrysem całości, który obejmuje wszystko obok
//   costOf(obj) → { tris, draws } | null — koszt zbudowanego modelu
//   budget: { tris, draws } — budżet sceny (domyślnie BUDGET)
//   signals(id zachowania) → [nazwy sygnałów] — reguły gry wskazujące sygnał, którego zachowanie obiektu nie zgłasza
//   scenes: [id gotowych scen] — skutek reguły „next” (następna scena)
//   settles(id zachowania) → true — luźna bryła (np. przedmiot złomowiska): w grze leży tam, gdzie ją położy fizyka.
//     Takie obiekty mogą leżeć na sobie i na innych: zachodzenie obrysów dwóch luźnych brył nie jest zgłaszane, a luźna
//     bryła nad gruntem — tylko gdy nic pod nią nie ma (i wtedy jako „info”: spadnie w grze)
// Reguły gry (scene.rules): checkRules z js/scene/rules.js — kod „rule-…”, w tekście nazwa reguły.
import { checkRules } from './rules.js';

export const BUDGET = { tris: 2_000_000, draws: 1500 };
// odstęp od gruntu, który jeszcze nie jest „pod gruntem” ani „w powietrzu” [m] (nierówny teren, podpory, koła)
const GROUND_TOL = 0.6, WATER_TOL = 1.5;
const ENV_OF = { sea: 'water', land: 'land', space: 'space', underground: 'land' };   // podziemie: prawa lądu
const ENV_NAME = { water: 'water', land: 'land', space: 'space' };
const fmt = (v) => +v.toFixed(2);

export function checkScene(scene, ctx) {
  const issues = [], skipped = new Set(), S = scene, surf = S.env.surface;
  const add = (level, code, o, text, fix) => issues.push({ code, level, ...(o ? { object: o.id, name: o.name } : {}), text, ...(fix ? { fix } : {}) });
  const P = (o) => ctx.prefab(o.prefab);
  // podziemie: dno jaskini ma wiele poziomów — bez sprawdzania gruntu po wysokości (jak w kosmosie)
  const ground = ctx.probe && surf !== 'space' && surf !== 'underground' ? (x, z) => ctx.probe.groundAt(x, z) : null;
  const water = surf === 'underground' ? () => false : ctx.probe ? (x, z, d = 0.5) => ctx.probe.isWater(x, z, d) : () => surf === 'sea';
  const boxes = new Map();
  // bez dostawcy pomiaru (ctx.boxOf / ctx.costOf) — zakres jawnie w „skipped”, pusta lista nie znaczy pełnego przeglądu
  if (!ctx.boxOf && S.objects.length) skipped.add('box');
  if (!ctx.costOf && S.objects.length) skipped.add('cost');
  const unmeasured = [];   // obiekty bez aktualnego pomiaru (niezbudowane albo zmienione od budowy)
  for (const o of S.objects) { const b = ctx.boxOf ? ctx.boxOf(o) : null; if (b) boxes.set(o.id, b); else if (ctx.boxOf) { skipped.add('box'); if (P(o)) unmeasured.push(o); } }
  // luźne bryły (ctx.settles): podparcie — obrys innego obiektu pod spodem (wierzch najwyżej GROUND_TOL niżej, zachodzą w poziomie)
  const loose = (bid) => !!(bid && ctx.settles && ctx.settles(bid));
  const looseObj = (o) => loose(ctx.behaviorOf(o, S.env.surface));
  const supported = (o, box) => !box || S.objects.some((q) => {
    if (q === o) return false; const b = boxes.get(q.id); if (!b) return false;
    return b.max[1] >= box.min[1] - GROUND_TOL && b.min[1] < box.min[1] && b.min[0] < box.max[0] && b.max[0] > box.min[0] && b.min[2] < box.max[2] && b.max[2] > box.min[2];
  });

  /* ---- dane sceny: powierzchnia, powtórzone id ---- */
  if (!['sea', 'land', 'space', 'underground'].includes(surf)) add('error', 'unknown-surface', null, `Unknown surface "${surf}" (sea | land | space | underground)`, { cmd: 'env', surface: 'land' });
  const idSeen = new Map(); for (const o of S.objects) idSeen.set(o.id, (idSeen.get(o.id) || 0) + 1);
  for (const [id, k] of idSeen) if (k > 1) add('error', 'duplicate-id', null, `${k} objects share the id "${id}": the world builds one of them`);

  /* ---- środowisko: zasoby z nazwą ---- */
  const A = ctx.assets || { list: () => [] };
  const asset = (field, kind, lab, ok = () => false) => {
    const n = S.env[field]; if (!n || ok(n)) return;
    if (!A.list(kind).includes(n)) add('error', 'missing-asset', null, `Environment ${field}: no ${kind} asset "${n}" (save one in the ${lab}; "" — the default)`, { cmd: 'env', [field]: '' });
  };
  asset('land', 'land', 'land lab');
  asset('vegetation', 'vegetation', 'plants lab (Landscape)');
  asset('rocks', 'rocks', 'rocks lab (Field)');
  asset('sea', 'sea', 'water lab');
  asset('look', 'look', 'filters lab');
  asset('ui', 'ui', 'game UI lab');
  // muzyka (env.music, env.musicAction): nastrój, piosenka albo zasób „music” — js/scene/music.js
  for (const f of ['music', 'musicAction']) if (S.env[f] && ctx.musicNames && !ctx.musicNames.includes(S.env[f]))
    add('error', 'missing-asset', null, `Environment ${f}: no music "${S.env[f]}" (save one in the music lab; "" — none): silent in play`, { cmd: 'env', [f]: '' });
  if (surf === 'underground') asset('cave', 'cave', 'cave lab', (n) => n === 'none');   // „none” — podziemie bez jaskini (wnętrze)
  asset('sky', 'sky', 'celestial bodies lab', (n) => n === 'day' || (n.startsWith('preset:') && (!(ctx.skyPresets || []).length || ctx.skyPresets.includes(n.slice(7)))));
  if (S.env.light && !(ctx.lights || []).includes(S.env.light) && !A.list('weather').includes(S.env.light))
    add('error', 'missing-asset', null, `Environment light: no ready light or weather asset "${S.env.light}" (save one in the look lab)`, { cmd: 'env', light: (ctx.lights || ['afternoon'])[0] });
  if (S.env.land && surf !== 'land') add('info', 'unused-asset', null, `The land "${S.env.land}" is set, but the surface is ${surf}: it is not shown`);
  if (S.env.vegetation && (surf !== 'land' || !S.env.land)) add('info', 'unused-asset', null, `The vegetation "${S.env.vegetation}" is set, but there is no land terrain (surface land with a land asset): it is not shown`);
  if (S.env.rocks && (surf !== 'land' || !S.env.land)) add('info', 'unused-asset', null, `The rocks "${S.env.rocks}" are set, but there is no land terrain (surface land with a land asset): they are not shown`);

  /* ---- obiekty ---- */
  const names = new Map(), want = [];   // want: powierzchnia, której potrzebuje obiekt w złym środowisku
  for (const o of S.objects) {
    names.set(o.name.toLowerCase(), (names.get(o.name.toLowerCase()) || 0) + 1);
    const p = P(o);
    if (!p) { add('error', 'unknown-prefab', o, `Unknown model "${o.prefab}": it is not built`, { cmd: 'remove', id: o.id }); continue; }
    const [x, y, z] = o.pos, at = `at (${fmt(x)}, ${fmt(z)})`;
    // zasób modelu (pole „asset”, np. bryła z laboratorium bloków): nie ma go w tej przeglądarce — stoi model domyślny
    if (o.asset && p.assetKind && !A.list(p.assetKind).includes(o.asset))
      add('error', 'missing-asset', o, `No ${p.assetKind} asset "${o.asset}" (save one in ${p.lab}): the default model stands instead`, { cmd: 'set', id: o.id, asset: '' });
    // dźwięk przy obiekcie (pole „sound”, js/scene/sounds.js): nie ma takiego gotowego ani zapisanego — w grze cisza
    if (o.sound && ctx.soundNames && !ctx.soundNames.includes(o.sound))
      add('error', 'missing-asset', o, `No sound or ambience "${o.sound}" (save one in the sound effects lab): it is silent in play`, { cmd: 'set', id: o.id, sound: '' });

    const sp = o.sound && ctx.soundProblem ? ctx.soundProblem(o.sound) : null;
    if (sp) add(sp.silent ? 'error' : 'warn', 'sound-layers', o, `The ambience "${o.sound}" ${sp.bad.length ? `has layers with unknown sounds: ${sp.bad.join(', ')}` : 'has no layers'}${sp.silent ? ' — it is silent in play' : ''} (the sound effects lab)`, sp.silent ? { cmd: 'set', id: o.id, sound: '' } : null);

    // zachowanie: wybrane, a nie pasuje do modelu; działa w innym środowisku niż scena
    if (o.behavior && !ctx.behaviorsFor(o.prefab).includes(o.behavior))
      add('error', 'behavior-misfit', o, `The behaviour "${o.behavior}" does not fit ${p.label} (fits: ${ctx.behaviorsFor(o.prefab).join(', ') || 'none'})`, { cmd: 'set', id: o.id, behavior: '' });
    // model w złym środowisku: okręt na lądzie, drzewo na morzu, łazik w kosmosie, samolot bez powietrza
    const hasBeh = ctx.behaviorsFor(o.prefab).length > 0, n0 = issues.length, bid = ctx.behaviorOf(o, surf);
    if (p.surface === 'sea') {
      if (surf === 'space') { add('error', 'wrong-env', o, `${p.label} floats on water, the scene is space`); want.push('sea'); }
      else if (surf === 'land' && !water(x, z, 0.5)) { add('error', 'wrong-env', o, `${p.label} stands on dry land ${at}: it needs water (the land map has none here)`); want.push('sea'); }
      else if (surf === 'underground') { add('warn', 'wrong-env', o, `${p.label} floats on water, the scene is a cave (only its lakes)`); want.push('sea'); }
    } else if (p.surface === 'land') {
      if (surf === 'space') { add('error', 'wrong-env', o, `${p.label} needs ground, the scene is space`); want.push('land'); }
      else if (surf === 'sea' || water(x, z, 0.5)) { add('error', 'wrong-env', o, `${p.label} stands in water ${at}: it belongs on land`); want.push('land'); }
    } else if (p.surface === 'air') {
      if (surf === 'space') { add('error', 'wrong-env', o, `${p.label} flies in the atmosphere, the scene is space (no air)`); want.push('land'); }
      else if (surf === 'underground') { add('warn', 'wrong-env', o, `${p.label} flies in the open air, the scene is a cave`); want.push('land'); }
    } else if (p.surface === 'space') {
      if (ctx.bodyRank(o.prefab) >= 0 && surf !== 'space') { add('warn', 'wrong-env', o, `${p.label} (a celestial body) stands in a ${surf} scene`); want.push('space'); }
      else if (hasBeh && !bid) add('warn', 'wrong-env', o, `${p.label} has no behaviour for a ${surf} scene: it will stand still`);
    }

    // (jedno zgłoszenie środowiska na obiekt: model w złym środowisku już mówi, że zachowanie tu nie zadziała)
    const benv = bid ? ctx.behaviorEnv(bid) : null;
    if (issues.length === n0 && bid && benv && benv !== ENV_OF[surf]) {
      const fit = ctx.behaviorsFor(o.prefab).find((b) => ctx.behaviorEnv(b) === ENV_OF[surf]);
      add('warn', 'behavior-env', o, `The behaviour "${bid}" works on ${ENV_NAME[benv]}, the scene is ${surf}: in play it will not move as it should`,
        fit ? { cmd: 'set', id: o.id, behavior: fit } : null);
    }

    // pod gruntem, w powietrzu, nie na linii wody (dane obiektu; zachowania w grze ustawiają pozę same)
    // punkt zaczepienia modelu stoi na gruncie (tak stawia edytor; korzenie i fundamenty bywają niżej — obrys tu nie służy)
    const box = boxes.get(o.id), bottom = box ? box.min[1] : y;
    if (ground && p.surface === 'land' && !water(x, z, 0.5)) {
      const g = ground(x, z), fix = { cmd: 'set', id: o.id, pos: [x, fmt(g), z] };
      if (y < g - GROUND_TOL) add('warn', 'under-ground', o, `${p.label} is ${fmt(g - y)} m under the ground ${at}`, fix);
      else if (y > g + GROUND_TOL && p.family !== 'caves') {
        if (!loose(bid)) add('warn', 'floating', o, `${p.label} hangs ${fmt(y - g)} m above the ground ${at}`, fix);
        else if (!supported(o, box)) add('info', 'floating', o, `${p.label} is ${fmt(y - g)} m above the ground with nothing under it ${at}: in play it falls`, fix);
      }
    }
    if (p.surface === 'sea' && surf !== 'space' && water(x, z, 0.5) && Math.abs(y) > WATER_TOL)
      add('warn', y > 0 ? 'floating' : 'under-ground', o, `${p.label} is ${fmt(Math.abs(y))} m ${y > 0 ? 'above' : 'below'} the waterline (its origin is the waterline)`, { cmd: 'set', id: o.id, pos: [x, 0, z] });
    if (p.surface === 'air' && ground && box && bottom < ground(x, z) - GROUND_TOL)
      add('warn', 'under-ground', o, `${p.label} is under the ground ${at}`, { cmd: 'set', id: o.id, pos: [x, fmt(y + ground(x, z) - bottom + 30), z] });

    // orbita: środek, którego nie ma; nie ma cięższego ciała
    if (bid === 'orbit') {
      const ar = o.orbit && o.orbit.around;
      if (ar && !S.objects.some((q) => q.id === ar)) add('error', 'orbit', o, `The orbit is around an object that is not in the scene ("${ar}")`, { cmd: 'set', id: o.id, orbit: { around: '' } });
      else if (ar && ar === o.id) add('error', 'orbit', o, 'The orbit is around the object itself — it stays still; pick another object or leave it empty (the heaviest one nearby)', { cmd: 'set', id: o.id, orbit: { around: '' } });
      else if (!ar && !S.objects.some((q) => q !== o && ctx.bodyRank(q.prefab) > Math.max(-1, ctx.bodyRank(o.prefab))))
        add('warn', 'orbit', o, `Nothing heavier to orbit: ${p.label} will stand still`);
    }
    if (o.scale > 50 || o.scale < 0.02) add('info', 'scale', o, `Unusual scale ×${o.scale}: the behaviours count in real metres`);
  }
  // koło orbit (A wokół B, B wokół A): żadna nie ma od czego policzyć położenia
  const mid = (o) => (ctx.behaviorOf(o, surf) === 'orbit' && o.orbit && o.orbit.around && o.orbit.around !== o.id ? S.objects.find((q) => q.id === o.orbit.around) || null : null), told = new Set();
  for (const o of S.objects) {
    const path = [o]; let q = mid(o);
    while (q && !path.includes(q)) { path.push(q); q = mid(q); }
    if (q !== o || told.has(o)) continue;   // o jest częścią koła (nie tylko do niego prowadzi); jedno zgłoszenie na koło
    path.forEach((x) => told.add(x));
    add('error', 'orbit', o, `The orbits go in a circle: ${[...path, o].map((x) => x.name).join(' → ')} — none of them has a centre to start from`, { cmd: 'set', id: o.id, orbit: { around: '' } });
  }
  // gniazda materiałów, których zbudowany model nie ma (podane przed zbudowaniem)
  if (ctx.slotsOf) for (const o of S.objects) {
    const slots = o.materials ? ctx.slotsOf(o) : null, bad = slots ? Object.keys(o.materials).filter((k) => !slots.includes(k)) : [];
    if (bad.length) add('warn', 'material-slot', o, `The model has no material slot ${bad.join(', ')} (slots: ${slots.join(', ') || 'none'})`, { cmd: 'set', id: o.id, materials: Object.fromEntries(bad.map((k) => [k, ''])) });
  }
  // cała scena w złym środowisku (każdy obiekt potrzebuje tej samej innej powierzchni): jedna poprawka — zmiana powierzchni
  if (want.length && want.length === S.objects.length && want.every((w) => w === want[0]))
    add('error', 'wrong-surface', null, `Every model here belongs on ${want[0]}, the scene is ${surf}`, { cmd: 'env', surface: want[0] });
  for (const [n, k] of names) if (k > 1) add('info', 'duplicate-name', null, `${k} objects are named "${n}": the API needs their id`);

  /* ---- obiekty wchodzące jeden w drugi (obrysy) ---- */
  const list = S.objects.filter((o) => boxes.has(o.id) && P(o));
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j], A1 = boxes.get(a.id), B1 = boxes.get(b.id);
    if (looseObj(a) && looseObj(b)) continue;   // dwie luźne bryły: leżą na sobie, w grze układa je fizyka
    const ov = [0, 1, 2].map((k) => Math.min(A1.max[k], B1.max[k]) - Math.max(A1.min[k], B1.min[k]));
    if (ov.some((v) => v <= 0)) continue;
    const vol = (q) => (q.max[0] - q.min[0]) * (q.max[1] - q.min[1]) * (q.max[2] - q.min[2]) || 1e-9;
    let frac = (ov[0] * ov[1] * ov[2]) / Math.min(vol(A1), vol(B1));
    // model z częściami (ctx.partsOf): największe zachodzenie części jednego z częściami drugiego (względem mniejszej)
    // (pusta lista — bez pomiaru części: obrys całego modelu)
    const parts = (o) => { const l = ctx.partsOf ? ctx.partsOf(o) : null; return l && l.length ? l : null; }, partsA = parts(a), partsB = parts(b);
    if (partsA || partsB) {
      frac = 0;
      for (const x of partsA || [A1]) for (const y of partsB || [B1]) {
        const o3 = [0, 1, 2].map((k) => Math.min(x.max[k], y.max[k]) - Math.max(x.min[k], y.min[k]));
        if (o3.every((v) => v > 0)) frac = Math.max(frac, (o3[0] * o3[1] * o3[2]) / Math.min(vol(x), vol(y)));
      }
    }
    if (frac < 0.15) continue;   // obrysy osiowe obróconych modeli są większe niż modele — małe zachodzenie pomijamy
    // luźna bryła w przestrzeni ładunkowej drugiego (ctx.cargoOf — skrzynia śmieciarki): ładunek, nie zderzenie
    if (ctx.cargoOf) {
      const inCargo = (x, y) => looseObj(x) && (ctx.cargoOf(y) || []).some((c) => { const q = boxes.get(x.id); return [0, 1, 2].every((k) => q.min[k] >= c.min[k] - 0.25 && q.max[k] <= c.max[k] + 0.25); });   // zapas: obrys modelu bywa większy niż jego zderzacz
      if (inCargo(a, b) || inCargo(b, a)) continue;
    }
    const pa = P(a), pb = P(b), cave = pa.family === 'caves' || pb.family === 'caves';
    // odsuń mniejszy w poziomie tak, żeby obrysy naprawdę się rozeszły (z metrem odstępu): z czterech stron najbliższa,
    // na której nie wchodzi w inny obiekt (gdy każda zajęta — po prostu najbliższa)
    const small = vol(A1) <= vol(B1) ? a : b, big = small === a ? b : a, sB = boxes.get(small.id), bB = boxes.get(big.id);
    const free = ([k, d]) => !list.some((q) => { if (q === small || q === big) return false; const c = boxes.get(q.id); return [0, 1, 2].every((n) => sB.min[n] + (n === k ? d : 0) < c.max[n] && sB.max[n] + (n === k ? d : 0) > c.min[n]); });
    const ways = [0, 2].flatMap((k) => [[k, bB.max[k] - sB.min[k] + 1], [k, bB.min[k] - sB.max[k] - 1]]).sort((p, q) => Math.abs(p[1]) - Math.abs(q[1]));
    const [k, shift] = ways.find(free) || ways[0], pos = small.pos.slice(); pos[k] = fmt(pos[k] + shift);
    add(cave ? 'info' : 'warn', 'overlap', small, `${small.name} goes into ${big.name} (${Math.round(frac * 100)} % of the smaller one's outline)`, { cmd: 'set', id: small.id, pos });
  }

  /* ---- koszt sceny ---- */
  let cost = null;
  if (ctx.costOf) {
    const B = { ...BUDGET, ...(ctx.budget || {}) }, per = [];
    cost = { tris: 0, draws: 0, budget: B };
    for (const o of S.objects) { const c = ctx.costOf(o); if (!c) { skipped.add('cost'); continue; } cost.tris += c.tris; cost.draws += c.draws; per.push([o, c]); }
    per.sort((a, b) => b[1].tris - a[1].tris);
    const top = per.slice(0, 3).map(([o, c]) => `${o.name} ${Math.round(c.tris / 1000)}k / ${c.draws}`).join(', ');
    if (cost.tris > B.tris) add('warn', 'cost', null, `${Math.round(cost.tris / 1000)}k triangles, the budget is ${Math.round(B.tris / 1000)}k (the heaviest: ${top})`);
    if (cost.draws > B.draws) add('warn', 'cost', null, `${cost.draws} draw calls, the budget is ${B.draws} (the heaviest: ${top})`);
  }
  if (unmeasured.length) add('info', 'not-built', null, `Not built yet, or changed since they were built: ${unmeasured.slice(0, 5).map((o) => o.name).join(', ')}${unmeasured.length > 5 ? ` and ${unmeasured.length - 5} more` : ''} — their outlines and cost are left out`);

  /* ---- reguły gry ---- */
  const sigOf = (o) => { if (!ctx.signals || !ctx.behaviorOf) return null; const b = ctx.behaviorOf(o, surf); return b ? ctx.signals(b) : []; };
  for (const q of checkRules(S, { signalsOf: sigOf, scenes: ctx.scenes || null })) issues.push({ code: q.code, level: q.level, ...(q.object ? { object: q.object, name: q.name } : {}), text: q.text });

  const counts = { error: 0, warn: 0, info: 0 }; issues.forEach((q) => counts[q.level]++);
  const order = { error: 0, warn: 1, info: 2 }; issues.sort((a, b) => order[a.level] - order[b.level]);
  return { issues, counts, ...(cost ? { cost } : {}), skipped: [...skipped] };
}

// obrys w świecie z obrysu modelu w jego układzie (min, max) i danych obiektu: pos, rot (stopnie, kolejność YXZ jak
// w edytorze), scale — obrys osiowy ośmiu obróconych narożników
export function worldBox(local, o) {
  const D = Math.PI / 180, [ax, ay, az] = o.rot.map((v) => v * D), s = o.scale;
  const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
  // R = Ry · Rx · Rz (Euler 'YXZ')
  const R = [
    [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx],
    [cx * sz, cx * cz, -sx],
    [-sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx],
  ];
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < 8; i++) {
    const p = [i & 1 ? local.max[0] : local.min[0], i & 2 ? local.max[1] : local.min[1], i & 4 ? local.max[2] : local.min[2]].map((v) => v * s);
    for (let k = 0; k < 3; k++) { const v = R[k][0] * p[0] + R[k][1] * p[1] + R[k][2] * p[2] + o.pos[k]; if (v < min[k]) min[k] = v; if (v > max[k]) max[k] = v; }
  }
  return { min, max };
}
