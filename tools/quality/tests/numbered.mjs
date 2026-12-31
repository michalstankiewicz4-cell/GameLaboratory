// Próby naprawionych zgłoszeń #322–#449 z docs/history/audits/reviews-1-449.md (audyt GPT z 2026-12-14): moduły bez przeglądarki.
// Na kodzie sprzed naprawy wykazują błąd (sprawdzone na 0.204.14, commit c8b419e). Strony: pages.mjs (id „N-…”).
import vm from 'node:vm';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const caught = (fn) => { try { return { v: fn() }; } catch (e) { return { e }; } }, wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

// wątek laboratorium języka jak w przeglądarce (skrypty klasyczne), z udawaną kartą graficzną
function langWorker(root) {
  const dir = join(root, 'js/labs/lang'), out = [], ctx = vm.createContext({ performance, setTimeout, clearTimeout, console, WebAssembly, atob, btoa, TextEncoder, TextDecoder }); ctx.self = ctx; ctx.postMessage = (m) => out.push(m);
  ctx.importScripts = (...f) => { for (const x of f) vm.runInContext(readFileSync(join(dir, x), 'utf8'), ctx, { filename: x }); };
  ctx.importScripts('worker.js');
  vm.runInContext(`gpuEng = { name: 'próba', lost: false }; GPUTransformer = class { constructor(e, m, B, S) { this.S = S; } snapshot() {} restore() {} async pull() {} steps() {} async lastLoss() { return 1; } async evalRows(X) { return new Float32Array(X.length).fill(1); } };`, ctx);
  return { out, send: (data) => ctx.onmessage({ data }), run: (s) => vm.runInContext(s, ctx) };
}
const TEXT = Array.from({ length: 900 }, (_, i) => ['kot śpi na płocie', 'pies je zupę', 'ala ma kota', 'burza idzie nad miasto'][i % 4]).join('\n'), CH = (s) => [...new Set(s)].sort();

export default async function tests(env) {
  const { imp, root } = env;
  return [
    { id: 'N-373', name: 'język: trening na starym tekście kończy się bez wyniku na nowym, a potem można uczyć dalej', async run(t) {
      const W = langWorker(root); W.send({ cmd: 'data', text: TEXT, chars: CH(TEXT), label: 'A', unit: 'char' }); W.send({ cmd: 'train', kind: 'mlp', hp: { ctx: 4, emb: 4, hidden: 8, lr: 0.01, batch: 8, steps: 1e6, device: 'cpu' } }); await wait(150);
      const B = 'xyz abc\n'.repeat(500); W.out.length = 0; W.send({ cmd: 'data', text: B, chars: CH(B), label: 'B', unit: 'char' }); await wait(300); const k = W.out.map((m) => m.type); t.ok(k.includes('ready') && !k.includes('done') && k.includes('dropped'), `po zmianie tekstu: ${[...new Set(k)]}`); t.ok(!W.run('running'), 'wątek wolny');
    } },
    { id: 'N-376', name: 'język: Transformer z karty graficznej zapisuje podział tekstu na tokeny', async run(t) {
      const W = langWorker(root); W.send({ cmd: 'data', text: TEXT, chars: CH(TEXT), label: 'A', unit: 'bpe20' }); W.send({ cmd: 'train', kind: 'transformer', hp: { layers: 1, dim: 8, heads: 2, ctx: 8, lr: 0.003, batch: 2, steps: 1, device: 'gpu' } }); for (let i = 0; i < 100 && !W.out.some((m) => m.type === 'done' || m.type === 'error'); i++) await wait(30);
      const bad = W.out.find((m) => m.type === 'error'); W.send({ cmd: 'export', kind: 'transformer' }); const x = W.out.find((m) => m.type === 'export'); t.ok(!bad && x && x.json.tok && x.json.tok.merges.length > 0, bad ? bad.msg : `tok w pliku: ${x && x.json.tok ? x.json.tok.merges.length + ' sklejeń' : 'brak'}`);
    } },
    { id: 'N-424', name: 'strony: identyfikatory elementów się nie powtarzają (suwak szybkości i licznik klatek)', run(t) {
      const bad = []; for (const d of ['labs', 'tools', 'editor', '.']) for (const f of readdirSync(join(root, d)).filter((x) => x.endsWith('.html'))) { const s = readFileSync(join(root, d, f), 'utf8').replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>/g, ''), seen = new Set(); for (const [, id] of s.matchAll(/\sid="([^"]+)"/g)) { if (seen.has(id)) bad.push(`${d}/${f}#${id}`); seen.add(id); } } t.ok(!bad.length, bad.join(', ') || 'bez powtórzeń');
    } },
    { id: 'N-426', name: 'fale: zerowa długość albo tekst w ustawieniach morza nie daje NaN', async run(t) {
      const { waveSet, SEAS } = await imp('js/envs/water/waterkit.js'); for (const p of [{ Lp: 0 }, { Hs: '2' }, { n: null }, { spread: Infinity }]) { const w = waveSet({ ...SEAS.moderate, ...p }, 30, 7); t.ok(w.length > 1 && w.every((x) => Object.values(x).every(Number.isFinite)), `${JSON.stringify(p)}: ${w.length} fal`); } t.ok(JSON.stringify(waveSet(SEAS.gale, 30, 7)) === JSON.stringify(waveSet({ ...SEAS.gale }, 30, 7)), 'dobre morze bez zmian');
    } },
    { id: 'N-425', name: 'ląd: niemożliwa siatka to błąd przed pierwszą tablicą', async run(t) {
      const { generateWorld } = await imp('js/envs/land/regionkit.js'), { TERRAIN_DEFAULTS: D } = await imp('js/envs/land/landkit.js'); for (const res of [1e6, '512', NaN, 0]) { const e = caught(() => (res === 1e6 && !/4096|checkRes/.test(generateWorld.toString()) ? 'brak limitu' : generateWorld({ ...D, res }, { layout: 'estuary' }))).e; t.ok(e && /res/.test(e.message), `res ${res}: ${e ? e.message : 'przyjęte'}`); }
    } },
    { id: 'N-429', name: 'drzewko: wspólny przodek na drodze liczony raz', async run(t) {
      const { normalizeTree, treeStats } = await imp('js/gameui/tree/tree.js'), n = (id, parents, cost, all) => ({ id, parents, cost, all }), T = (l) => treeStats(normalizeTree({ nodes: [{ id: 'core', kind: 'core' }, ...l] })); const s = T([n('w', ['core'], 10), n('a', ['w'], 20), n('b', ['w'], 30), n('c', ['a', 'b'], 40, true)]); t.ok(s.dearest.cost === 100 && s.dearest.steps === 3, `romb: ${JSON.stringify(s.dearest)}`);
      const big = []; for (let i = 0; i < 900; i++) big.push(n('n' + i, i < 2 ? ['core'] : [`n${i - 1}`, `n${i - 2}`], 1, true)); const t0 = Date.now(), b = T(big); t.ok(b.dearest.cost === 900 && Date.now() - t0 < 3000, `900 węzłów: ${b.dearest.cost}, ${Date.now() - t0} ms`);
    } },
    { id: 'N-440', name: 'chemia: zapis stołu przyjmuje tylko prawdziwe naczynia i uchwyty, kurek logiczny i wysokość z pręta (też N-443, N-447, N-449)', async run(t) {
      const { cleanBench, benchLost } = await imp('js/scene/chemistry.js'), v = (gid, more) => ({ gid, pos: [0, 0, 0], ...more }), D = { v: [v('constructor'), v('toString'), v(['beaker250']), v('burette', { open: true }), v('burette', { open: 0.4 })], st: [{ pos: [0, 0, 0], atts: [{ kind: 'constructor', h: 0.2 }, { kind: 'clamp', h: 9 }, ...Array.from({ length: 9 }, () => ({ kind: 'ring', h: 0.2 }))] }] }, c = cleanBench(D);
      t.ok(c.v.slice(0, 3).every((x) => x === null), `naczynia: ${c.v.map((x) => x && x.gid)}`); t.ok(c.v[3] && c.v[3].open === 1 && c.v[4].open === 0.4, `kurki: ${c.v[3] && c.v[3].open}, ${c.v[4] && c.v[4].open}`); const a = c.st[0].atts; t.ok(a.every((x) => x.kind !== 'constructor' && x.h <= 0.58), `uchwyty: ${a.length}, najwyższy ${Math.max(...a.map((x) => x.h))} m`); t.ok(typeof benchLost === 'function' && benchLost(D, c) === 6, `przepadnie: ${benchLost && benchLost(D, c)}`);
    } },
    { id: 'N-325', name: 'ustawienia: powrót do domyślnej grafiki zostaje przy „Auto”', async run(t) {
      const { createSettings } = await imp('js/core/settings.js'), K = 'próba.325', a = createSettings(K); a.update((d) => { d.gfx.preset = 'auto'; }); const g = a.data.gfx; localStorage.setItem(K, JSON.stringify({ ...a.data, gfx: { ...g, preset: 'auto', autoTier: 'normal', msaa: g.msaa ? 0 : 4 } })); const b = createSettings(K); b.reset('gfx'); t.ok(b.data.gfx.preset === 'auto' && b.data.gfx.msaa === g.msaa, `preset ${b.data.gfx.preset}`); b.update((d) => { d.gfx.msaa = d.gfx.msaa ? 0 : 4; }); t.ok(b.data.gfx.preset === 'custom', 'ręczna zmiana nadal daje „własny”'); localStorage.removeItem(K);
    } },
    { id: 'N-326', name: 'lekarz sceny: podziemie bez jaskini jest w porządku, literówka nie', async run(t) {
      const { checkScene } = await imp('js/scene/doctor.js'), { emptyScene } = await imp('js/scene/scene-data.js'), go = (cave) => { const s = emptyScene('T'); Object.assign(s.env, { surface: 'underground', cave, light: '' }); return checkScene(s, { prefab: () => null, behaviorsFor: () => [], behaviorOf: () => null, behaviorEnv: () => null, bodyRank: () => 0, lights: [], assets: { list: () => [] } }).issues.filter((x) => x.code === 'missing-asset').length; };
      t.ok(go('none') === 0 && go('nie ma') === 1, `„none”: ${go('none')} zgłoszeń, nieznana: ${go('nie ma')}`);
    } },
    { id: 'N-331', name: 'samolot: zapis pamięta podwozie i klapy', async run(t) {
      const { BEHAVIORS } = await imp('js/scene/behaviors.js'), { createInput } = await imp('js/engine/input.js'), { info } = await imp('js/models/air/spitfire.js'), THREE = await imp('vendor/three/three.module.js');
      const mk = () => BEHAVIORS.flight.create({ prefab: 'air/x', pos: [0, 900, 0], rot: [0, 0, 0] }, { kit: { def: info }, root: new THREE.Object3D() }, {}), a = mk(); for (let i = 0; i < 300; i++) a.step(1 / 60, { throttle: 1, gear: false, flaps: true }); const d = JSON.parse(JSON.stringify(a.save())), b = mk(); b.load(d); b.step(1e-4, {}); const inp = createInput(() => ({})); inp.reset({}, 0.5, b.switches ? b.switches() : null); const c = inp.read(0); inp.dispose(); t.ok(c.gear === false && c.flaps === true, `po wczytaniu: podwozie ${c.gear ? 'wysunięte' : 'schowane'}, klapy ${c.flaps ? 'wysunięte' : 'schowane'}`);
      const o = mk(); delete d.gear; delete d.flaps; o.load(d); const w = o.switches ? o.switches() : {}; t.ok(w.gear === true && w.flaps === false, 'starszy zapis: jak dotąd');
    } },
    { id: 'N-336', name: 'zapis gry: sprawdzanie nie zmienia podanego obiektu', async run(t) {
      const { normalizeSave } = await imp('js/scene/save.js'), d = { format: 'gamelab-save', version: 1, scene: { name: 'a', key: 'a' }, objects: {}, time: 1, weather: Object.freeze({ elapsed: 'x', forced: [] }) }, r = caught(() => normalizeSave(d)); t.ok(!r.e && !('elapsed' in r.v.weather) && d.weather.elapsed === 'x', r.e ? r.e.message : `u wywołującego: ${d.weather.elapsed}`); t.ok(normalizeSave({ ...d, weather: { elapsed: 5 } }).weather.elapsed === 5, 'dobry czas zostaje');
    } },
    { id: 'N-339', name: 'HUD: limit dziennika to dodatnia liczba wpisów', async run(t) {
      const { normalizeUI } = await imp('js/gameui/gameui.js'), max = (m) => normalizeUI({ format: 'gamelab-ui', hud: [{ id: 'l', type: 'log', max: m }] }).hud[0].max; t.ok(max(-1) === undefined && max(2.5) === undefined && max(12) === 12, `−1 → ${max(-1)}, 12 → ${max(12)}`);
    } },
    { id: 'N-401', name: 'skrypty modelu: pusty wpis ma swój opis błędu', async run(t) {
      const { attachScripts } = await imp('js/scripts/runtime.js'), e = caught(() => attachScripts({ traverse() {} }, [null])).e; t.ok(e && /entry 0/.test(e.message), e && e.message);
    } },
    { id: 'N-406', name: 'edytor: zmiana tuż przed zamknięciem strony jest zapisana', async run(t) {
      const add = globalThis.addEventListener, on = []; globalThis.addEventListener = (k, f) => { if (k === 'pagehide') on.push(f); }; try { localStorage.removeItem('gameLab.scene.v1'); const { createStore } = await imp('editor/js/core/store.js'), { emptyScene } = await imp('js/scene/scene-data.js'), s = createStore(() => emptyScene('T')); s.add('primitives/box', 'pudło', [0, 0, 0]); on.forEach((f) => f()); const d = JSON.parse(localStorage.getItem('gameLab.scene.v1') || 'null'); t.ok(d && d.objects.length === 1, `w zapisie obiektów: ${d ? d.objects.length : 'brak zapisu'}`); await wait(350); } finally { globalThis.addEventListener = add; localStorage.removeItem('gameLab.scene.v1'); }
    } },
    { id: 'N-419', name: 'zdarzenia: historia zera wpisów jest pusta, a nazwy bez słuchaczy nie zostają w pamięci (też N-420)', async run(t) {
      const { createEvents } = await imp('js/core/events.js'), M = globalThis.Map, made = []; globalThis.Map = class extends M { constructor(...a) { super(...a); made.push(this); } }; let e; try { e = createEvents(); } finally { globalThis.Map = M; } for (let i = 0; i < 50; i++) e.emit('z' + i); t.ok(e.history(0).length === 0 && e.history(2).length === 2 && e.history().length === 20, `history(0): ${e.history(0).length}`); const off = e.on('a', () => {}); off(); t.ok(made[0].size === 0, `zapamiętanych nazw: ${made[0].size}`); let n = 0; e.once('b', () => { n++; }); e.on('*', () => { n += 10; }); e.emit('b'); e.emit('b'); t.ok(n === 21, `słuchacze: ${n}`);
    } },
    { id: 'N-422', name: 'cyklon z popsutego zasobu ma liczby', async run(t) {
      const { createCyclone } = await imp('js/envs/sky/cyclone.js'); for (const o of [{ dist: 'x' }, { eye: null }, { category: 'nie' }, 5]) { const c = caught(() => createCyclone(o)), p = c.v && c.v.step(1); t.ok(p && [p.wind, p.rain, ...p.windDir].every(Number.isFinite), `${JSON.stringify(o)}: wiatr ${p && p.wind}`); } t.ok(createCyclone({ dist: 120 }).opts.dist === 120, 'dobre pole zostaje');
    } },
    { id: 'N-423', name: 'tło miejsca: odstęp od–do rosnąco', async run(t) {
      const { normalizeAmbience, SOUNDS } = await imp('js/audio/sfx/sfxkit.js'), sound = Object.keys(SOUNDS).find((k) => !SOUNDS[k].loop), e = normalizeAmbience({ layers: [{ sound, every: [12, 4] }] }).layers[0].every; t.ok(e[0] === 4 && e[1] === 12, `[12, 4] → [${e}]`);
    } },
    { id: 'N-349', name: 'wektor z luką jest odrzucony', async run(t) {
      const { vec } = await imp('js/labs/shared/args.js'); t.ok(caught(() => vec([1, , 3], 3, 'v')).e && String(vec([1, 2, 3], 3, 'v')) === '1,2,3', '[1, , 3]: ' + (caught(() => vec([1, , 3], 3, 'v')).e || 'przyjęty'));
    } },
    { id: 'N-355', name: 'warsztat: wyjście stycznika zajęte tak samo przy każdej kolejności kabli, a stary kabel zwalnia materiały (też N-356)', async run(t) {
      const { cableKind, createElectrics } = await imp('js/behaviors/land/mech/workshop/electric.js'), THREE = await imp('vendor/three/three.module.js'), pt = (el) => ({ id: el, def: { role: el === 'motor' ? 'motor' : 'elec' }, b: { el, group: new THREE.Group() }, pivot: new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1)) }), k = pt('k'), v = pt('vfd'), m = pt('motor');
      const a = cableKind(k, v, [{ kind: 'mot', a: k, b: m }]), b = cableKind(k, m, [{ kind: 'pwr', a: k, b: v }]); t.ok(typeof a === 'string' && typeof b === 'string', `falownik po silniku: ${JSON.stringify(a)}`);
      const group = new THREE.Group(), E = createElectrics({ group, TOP: 0 }), L = [{ kind: 'pwr', a: k, b: v }]; v.pivot.position.x = 0.5; caught(() => E.build([], L)); const old = L[0].visual; let made = new Set(), freed = 0; if (old) old.traverse((o) => { if (o.material) made.add(o.material); }); made.forEach((x) => x.addEventListener('dispose', () => freed++)); caught(() => E.build([], L)); t.ok(old && L[0].visual !== old && freed === made.size, `materiały starego kabla: ${freed} z ${made.size}`);
    } },
    { id: 'N-381', name: 'mur z zapisu: kolizje desek i posadzki, wysokość kafla, cegły w dowolnej kolejności (też N-382)', async run(t) {
      const { createBuilder, placeElements, encodeElements, exampleWall } = await imp('js/models/building/builder.js'), BK = await imp('js/models/building/index.js'), THREE = await imp('vendor/three/three.module.js'), B = () => createBuilder({ group: new THREE.Group() }), F = Object.keys(BK.FLOORS)[0], W = Object.keys(BK.WOODS)[0], f = (x, y = 0) => ({ k: 'f', type: F, rot: 0, p: [x, y, 0] }), d = (y) => ({ k: 'd', species: W, t: 0.03, w: 0.1, L: 1, rot: 0, edge: false, p: [3, y, 0] });
      t.ok(placeElements(B(), [f(0), f(0.02)]) === 1, 'nakładające się kafle'); t.ok(placeElements(B(), [f(0, 0.5)]) === 0, 'kafel nad płytą'); t.ok(placeElements(B(), [d(0.015), d(0.02), d(0.045)]) === 2, 'deski: jedna na drugiej tak, jedna w drugiej nie');
      const w = exampleWall(), b = B(), n = placeElements(b, [...w].reverse()); t.ok(n === w.length && placeElements(B(), encodeElements(b.els)) === n, `cegły od góry: ${n} z ${w.length}`);
    } },
    { id: 'N-383', name: 'miasto: wysoki parapet nie daje ujemnego okna, wielki moduł ma ograniczony kafelek (też N-384)', async run(t) {
      const { normalizeSpec } = await imp('js/models/city/types.js'), { layout } = await imp('js/models/city/layout.js'), { bakeTile } = await imp('js/models/city/bake.js'); for (const style of ['punched', 'ribbon']) { const w = normalizeSpec({ type: 'tenement', floorH: 2.4, window: { style, h: 1.5, sill: 3 } }).window; t.ok(w.h >= 0.39 && w.sill + w.h < 2.4, `${style}: parapet ${w.sill}, okno ${w.h}`); }
      const S = normalizeSpec({ type: 'office', bay: 12, module: ['window', 'window', 'window', 'window', 'window', 'window'], groundH: 12, footprint: { w: 144, d: 40 } }), L = layout(S), key = Object.keys(L.cells).find((k) => k !== 'upper' && k !== 'plain'), T = bakeTile(L, key, { ppm: 128 }), n = Math.max(...Object.values(T).filter((x) => x && x.length).map((x) => x.length)) / 4; t.ok(n > 1e5 && n <= 4096 * 1024, `kafelek: ${n} pikseli`);
    } },
    { id: 'N-391', name: 'tor: zbyt drobny krok i zła wysokość punktu to opisowy błąd (też N-392)', async run(t) {
      const { pathTrack } = await imp('js/behaviors/rail/path.js'), { buildPathTrack } = await imp('js/models/structures/railway/path-track.js'), P = [[0, 0], [50, 0], [100, 30]], a = caught(() => pathTrack([[0, 0], [1000, 0]], { step: 0.001 })).e; t.ok(a && /samples/.test(a.message), 'pathTrack: ' + (a && a.message));
      const Q = pathTrack(P), b = caught(() => buildPathTrack(Q, { step: 0.00015 })).e; t.ok(b && /stations/.test(b.message), 'buildPathTrack: ' + (b && b.message)); for (const h of ['5', NaN, Infinity]) { const e = caught(() => pathTrack([[0, 0, 0], [50, 0, h], [100, 0, 0]])).e; t.ok(e && /pts\[1\]/.test(e.message), `wysokość ${h}: ${e ? e.message : 'przyjęta'}`); } t.ok(Q.L > 100, 'zwykły tor');
    } },
    { id: 'N-394', name: 'las: zwolnienie obejmuje bufor dalekich roślin', async run(t) {
      const { Forest } = await imp('js/models/plants/forestkit.js'); let far = 0; const d = { dispose() {} }; Forest.prototype.dispose.call({ scene: { remove() {} }, kinds: { a: { imp: { targets: [], plants: [] }, near: [], mats: {}, far: { material: d, geometry: d, dispose() { far++; } } } } }); t.ok(far === 1, `far.dispose: ${far}`);
    } },
    { id: 'N-395', name: 'kamera wideo: 25 kl./s przy stronie 60 Hz', async run(t) {
      const { createFeed } = await imp('js/render/video/feed.js'), THREE = await imp('vendor/three/three.module.js'), cam = new THREE.Group(); Object.assign(cam.userData, { fovV: 40, lens: () => new THREE.Vector3(), dir: () => new THREE.Vector3(0, 0, -1) }); const F = createFeed({ renderer: { xr: {}, getRenderTarget() {}, setRenderTarget() {}, clear() {}, render() {} }, scene: new THREE.Scene() }); let n = 0; for (let i = 0; i < 600; i++) if (F.update(1 / 60, cam)) n++; t.ok(Math.abs(n - 250) <= 2, `klatek w 10 s: ${n}`);
    } },
    { id: 'N-396', name: 'przybliżenie ekranu: z monitora na monitor kamera jedzie, a powrót jest do widoku sprzed przybliżenia', async run(t) {
      const { createFocus } = await imp('js/render/video/screen-focus.js'), THREE = await imp('vendor/three/three.module.js'), cam = new THREE.PerspectiveCamera(50, 1.5, 0.1, 100), mon = (x) => { const m = new THREE.Group(), s = new THREE.Group(); m.add(s); m.position.x = x; m.userData.screen = s; m.updateMatrixWorld(true); return m; }, A = mon(0), B = mon(4); cam.position.set(2, 1, 8); cam.lookAt(2, 0, 0); const p0 = cam.position.clone(), F = createFocus(cam), go = (s) => { let m = 0; for (let i = 0; i < s * 60; i++) { const p = cam.position.clone(); F.update(1 / 60); m = Math.max(m, p.distanceTo(cam.position)); } return m; };
      F.to(A); go(1); F.to(B); const jump = go(1); t.ok(jump < 0.4 && Math.abs(cam.position.x - 4) < 1e-6, `największy skok między monitorami: ${jump.toFixed(2)} m na klatkę`); F.back(); const j2 = go(1); t.ok(!F.active && cam.position.distanceTo(p0) < 1e-6 && j2 < 1, `powrót: ${cam.position.toArray().map((v) => v.toFixed(1))}`); F.to(A); go(0.3); F.back(); go(1); t.ok(cam.position.distanceTo(p0) < 1e-6, 'zawrócone w połowie');
    } },
    { id: 'N-398', name: 'zniszczenia: czyszczenie świata zabiera drobny gruz, zamknięcie zwalnia jego materiał i bufor (też N-399)', async run(t) {
      const { createWorld } = await imp('js/behaviors/land/destruct/world.js'), THREE = await imp('vendor/three/three.module.js'), scene = new THREE.Scene(), W = createWorld(scene, {}), M = W.chips.mesh; W.chips.burst(new THREE.Vector3(), new THREE.Vector3(), { n: 30 }); t.ok(M.count === 30, 'okruchy'); W.clear(); t.ok(M.count === 0 && W.chips.count === 0, `po clear(): ${M.count}`); const freed = []; M.addEventListener('dispose', () => freed.push('bufor')); M.material.addEventListener('dispose', () => freed.push('materiał')); W.dispose(); t.ok(freed.length === 2 && !M.parent, `zwolnione: ${freed}`);
    } },
    { id: 'N-402', name: 'regulator PID: zerowy krok czasu nie psuje wyjścia', async run(t) {
      const { createPID } = await imp('js/behaviors/land/mech/pid.js'), P = createPID({ sv: 100 }); P.state.auto = true; P.step(50, 0.01); for (const dt of [0, NaN, -1, 0]) P.step(50, dt); const u = P.step(50, 0.01); t.ok(Number.isFinite(u) && u > 0 && Number.isFinite(P.state.D), `wyjście: ${u}`);
    } },
    { id: 'N-403', name: 'przekaźnik czasowy: zmiana funkcji zaczyna odliczanie od nowa, zmiana czasu nie', async run(t) {
      const { createTimerRelay } = await imp('js/behaviors/land/mech/timer-relay.js'), run = (K, s, b) => { for (let i = 0; i < s * 100; i++) K.tick(0.01, 230, b); return K.state.closed; }, K = createTimerRelay({ fn: 'E', T: 2 }); t.ok(run(K, 3), 'E: zamknięty po czasie'); K.set({ fn: 'R', T: 2 }); t.ok(!run(K, 0.1), 'R bez B1: styk ' + (K.state.closed ? 'zamknięty' : 'otwarty')); K.set({ fn: 'Wi' }); t.ok(run(K, 0.5), 'Wi: impuls'); K.set({ T: 5 }); t.ok(Math.abs(K.state.t - 0.5) < 0.02 && run(K, 3), 'dłuższy czas w trakcie: t = ' + K.state.t.toFixed(2));
      t.ok(!/L\.fn = ra\.fn|KT1\.state\.fn = /.test(readFileSync(join(root, 'js/labs/mechanics/items/signals.js'), 'utf8') + readFileSync(join(root, 'js/labs/mechanics/automation.js'), 'utf8')), 'stanowiska zmieniają nastawy przez set()');
    } },
    { id: 'N-405', name: 'shadery: smoothstep ma progi rosnąco (też N-397)', run(t) {
      const bad = [], walk = (d) => { for (const e of readdirSync(join(root, d), { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) walk(p); else if (/\.(js|html)$/.test(e.name)) for (const m of readFileSync(join(root, p), 'utf8').matchAll(/(?<![\w.])smoothstep\(\s*(-?\d*\.\d*)\s*,\s*(-?\d*\.\d*)\s*,/g)) if (+m[1] >= +m[2]) bad.push(p); } }; ['js', 'editor', 'labs', 'tools'].forEach(walk); t.ok(!bad.length, `odwrócone progi: ${bad.length} (${[...new Set(bad)].slice(0, 5).join(', ')})`);
    } },
    { id: 'N-427', name: 'pojazdy: światło stopu przy zwalnianiu, nie przy rozpędzaniu na wstecznym', async run(t) {
      const { makeRig } = await imp('js/models/road/chassis.js'), THREE = await imp('vendor/three/three.module.js'), go = (a, b) => { let on = 0; const w = () => ({ group: new THREE.Group(), spin: new THREE.Group(), R: 0.4, x: 0, z: 0 }), r = makeRig({ wheels: [{ ...w(), z: 1 }, { ...w(), z: -1 }], body: new THREE.Group(), wheelbase: 2, track: 1, lamps: { set(o) { on = o.brake; } } }); for (let i = 0; i < 30; i++) r.update(0, 1 / 60, { speed: a }); r.update(0, 1 / 60, { speed: a + (b - a) / 20 }); return on; }; t.ok(!go(-2, -4), 'rozpędzanie do tyłu'); t.ok(go(-4, -2), 'zwalnianie do tyłu'); t.ok(go(8, 4) && !go(4, 8), 'do przodu');
    } },
    { id: 'N-430', name: 'materiały: wątek, który nie wystartował, nie zatrzymuje tekstur', async run(t) {
      const keep = Object.fromEntries(['window', 'Worker', 'navigator'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)])), set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
      try { for (const [i, W] of [class { constructor() { setTimeout(() => this.onerror({ message: 'brak pliku' }), 5); } postMessage() {} terminate() {} }, class { constructor() { throw new Error('wątki zablokowane'); } }].entries()) {
        set('window', globalThis.window || { location: { search: '' } }); set('navigator', { hardwareConcurrency: 4 }); set('Worker', W); const K = await import(pathToFileURL(join(root, 'js/render/materials/matkit.js')).href + '?proba=' + i), A = []; const r = caught(() => { for (let j = 0; j < 6; j++) A.push(K.makeMaterial({ kind: 'metal', color: '#884422', seed: j + 1 }, { res: 32 })); }); const ok = await Promise.race([K.texturesReady().then(() => true), wait(1500)]); t.ok(!r.e && ok && A.every((m) => new Set(m.textures.map.image.data).size > 3), `${i ? 'konstruktor rzuca' : 'plik się nie wczytał'}: ${r.e || (ok ? 'gotowe' : 'texturesReady czeka bez końca')}`);
      } } finally { for (const [k, d] of Object.entries(keep)) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; }
    } },
  ];
}
