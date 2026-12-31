// Próby naprawionych błędów: przegląd P-610–P-852 (docs/history/audits/p610-p647.md … p798-p852.md, naprawione w 0.240.0).
// Każda próba na kodzie sprzed naprawy (0.239.0) wykazuje błąd. Błędy samych stron (kolejność żądań, okna) — pages.mjs.
import { square, part, copy } from './env.mjs';

export default async function tests(env) {
  const { imp, THREE, V3, quiet } = env;
  const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
  const throws = (f) => { try { f(); return ''; } catch (e) { return e.message; } };
  const tick = () => new Promise((ok) => setTimeout(ok, 0));
  const { createWorld } = await imp('js/behaviors/land/destruct/world.js');
  const world = (parts, opts = {}, at = {}) => { const w = createWorld(new THREE.Scene(), { chips: false, ...opts }); w.addHouse({ parts }, at); return w; };
  const tri = (pts, idx = null) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); if (idx) g.setIndex(idx); return g; };
  const wedge = () => new THREE.BoxGeometry(1, 1, 1, 2, 2, 2);

  return [
    { id: 'P-628', name: 'zerowy krok silnika niczego nie zmienia, licznik kroków nie przekracza limitu', async run(t) {
      const { createEngine } = await imp('js/behaviors/land/engine/engine.js'), E = createEngine();
      E.advance(1e-4); const w = E.S.w; E.step(0); t.ok(Number.isFinite(E.S.w) && E.S.w === w, `prędkość wału ${w} → ${E.S.w}`);
      const n = E.advance(1, 10); t.ok(n === 10, `P-629: limit 10, zgłoszone ${n}`);
    } },
    { id: 'P-624', name: 'zerowy szlif zostawia kęs bez zmian, krótki kęs nie ma ujemnej głębokości', async run(t) {
      const { createBillet } = await imp('js/behaviors/land/forge/billet.js'), { STEELS, fullComp } = await imp('js/behaviors/land/forge/steel.js');
      const s = Object.values(STEELS)[0], mk = (L) => createBillet({ steels: [{ name: 'A', comp: fullComp(s.comp || s) }], stack: [{ s: 0, t: 0.02 }], L }), B = mk(0.1); B.twisted = true; const r = B.grindFace('top', 0);
      t.ok(B.twisted === true && r.done === 'none', JSON.stringify(r)); const e = mk(0.015).grindEnd(1, 0.01); t.ok(e.d >= 0, `P-625: koniec kęsa 15 mm, zdjęte ${e.d} m`);
    } },
    { id: 'P-642', name: 'niepewność π, gdy wykałaczka może przeciąć dwie linie', async run(t) {
      const { estimate } = await imp('js/behaviors/land/random/buffon.js');
      const a = estimate(1000, 1200, 2, 1, 1800).sd, b = estimate(1000, 1200, 2, 1, 2600).sd; t.ok(b > a * 1.5, `rozrzut z większą liczbą podwójnych przecięć: ${a} → ${b}`);
    } },
    { id: 'P-646', name: 'pula: błąd zadania odrzuca obietnicę, stop() kończy trwające run()', async run(t) {
      const { makePool } = await imp('js/core/pool.js'), was = globalThis.Worker; globalThis.Worker = class { constructor() { throw new Error('brak wątków'); } };
      try {
        const p = makePool({ url: 'x.js', work: () => { throw new Error('zadanie'); } });
        const r = await Promise.race([p.run([{}], () => {}).then(() => 'gotowe', (e) => e.message), new Promise((ok) => setTimeout(() => ok('czeka bez końca'), 300))]);
        t.ok(r === 'zadanie', `wynik: ${r}`);
      } finally { globalThis.Worker = was; }
      globalThis.Worker = class { postMessage() {} terminate() {} };
      try {
        const p = makePool({ url: 'x.js', work: () => 1 }), q = p.run([{}, {}], () => {}); await tick(); p.stop();
        const r = await Promise.race([q, new Promise((ok) => setTimeout(() => ok('czeka bez końca'), 300))]); t.ok(r === false, `P-647: po stop() ${r}`);
      } finally { globalThis.Worker = was; }
    } },
    { id: 'P-651', name: 'plan: tryb mutate dolicza swoją próbę czystą', async run(t) {
      const { plan } = await imp('tools/quality/plan.mjs'); const a = plan([{ url: 'a.html' }], ['mutate'], { times: {} })[0]; t.ok(a[0].modes.join() === 'clean,mutate' && a.seconds === 40, `${a[0].modes.join()} · ${a.seconds} s`);
    } },
    { id: 'P-657', name: 'warunek reguły widzi zegar z chwili wyzwolenia', async run(t) {
      const { normalizeRules, createRuleRun } = await imp('js/scene/rules.js');
      const R = createRuleRun(normalizeRules({ vars: { n: 0 }, list: [{ name: 'a', when: { time: 1 }, if: [{ time: [0, 1.02] }], then: [{ add: 'n', value: 1 }] }] }), {});
      R.start(); R.frame(5); t.ok(R.vars.n === 1, `licznik ${R.vars.n}`);
    } },
    { id: 'P-661', name: 'drzewko: nieskończony poziom nie odblokowuje ulepszeń, ujemna cena nie dodaje punktów', async run(t) {
      const { normalizeTree, TreeState, limitOf, goodId } = await imp('js/gameui/tree/tree.js');
      const T = normalizeTree({ format: 'gamelab-tree', version: 1, name: 'x', branches: { core: {} }, nodes: [{ id: 'a', name: 'A', branch: 'core', parents: [], levels: 5, cost: 10 }] }), S = new TreeState(T);
      S.load({ levels: { a: 'Infinity' }, spent: 0 }); t.ok(!S.levels.a, `poziom ${S.levels.a}`);
      t.ok(!!limitOf && limitOf('cost', -5) === 0, 'P-663: cena −5 → 0'); t.ok(!!goodId && !goodId('constructor'), 'P-664: zajęte id odrzucone');
    } },
    { id: 'P-679', name: 'bloki: promień nie zgłasza bloku za limitem zasięgu ani przy wyjściu z bryły; litera G', async run(t) {
      const { buildBody } = await imp('js/models/blocks/blockkit.js'), { LETTERS } = await imp('js/models/blocks/shapes.js');
      t.ok(!!LETTERS && LETTERS.includes('G'), `P-680: litery ${LETTERS || 'bez spisu'}`); const b = buildBody({ shape: 'cube' }), far = 60, p = b.raycast(V3(0, 0, far), V3(0, 0, -1)); const q = b.raycast(V3(0, 0, far), V3(0, 0, -1), far - p.z - 1e-9); t.ok(q === null || far - q.z <= far - p.z, `limit tuż przed ścianą (z = ${p.z.toFixed(3)}): ${q ? q.z : 'nic'}`);
    } },
    { id: 'P-691', name: 'świat: pusta mapa wysokości planety to błąd', async run(t) {
      const { checkRes } = await imp('js/envs/land/regionkit.js'); t.ok(!!checkRes && !!throws(() => checkRes(1e6)) && !throws(() => checkRes(256)), 'P-693: rozdzielczość sprawdzana przed próbkowaniem');
    } },
    { id: 'P-699', name: 'ustawienia: usunięte pole gry znika z zapisu, odbiorcy dostają zmiany po kolei', async run(t) {
      const { createSettings } = await imp('js/core/settings.js'), key = 'proba.p699'; localStorage.removeItem(key);
      const A = createSettings(key); A.update((d) => { d.gra = { x: 1 }; }); A.update((d) => { delete d.gra; }); t.ok(!JSON.parse(localStorage.getItem(key)).gra, localStorage.getItem(key).slice(0, 120));
      const got = []; A.onChange((s) => { if (s.mouse.rotSens !== 0.9) A.update((d) => { d.mouse.rotSens = 0.9; }); }); A.onChange((s) => got.push(s.mouse.rotSens)); A.update((d) => { d.mouse.rotSens = 1.2; }); t.ok(got.join() === '1.2,0.9', `P-700: drugi odbiorca dostał ${got.join()}`);
    } },
    { id: 'P-746', name: 'stan jako dane: największe liczby i bardzo długie listy', async run(t) {
      const { plain, assignInto } = await imp('js/core/plain.js'); t.ok(plain(1e308) === 1e308, `1e308 → ${plain(1e308)}`);
      const o = { l: [1] }, big = Array.from({ length: 200000 }, (_, i) => i); const e = throws(() => assignInto(o, { l: big })); t.ok(!e && o.l.length === 200000, `P-747: ${e || o.l.length}`);
    } },
    { id: 'P-718', name: 'GIF: długie opóźnienie nie zawija się, klatki jednej wielkości', async run(t) {
      const { encodeGIF } = await imp('js/render/pixel/gif.js'), f = (w, h) => ({ w, h, data: new Uint8ClampedArray(w * h * 4).fill(255) });
      const g = encodeGIF([f(2, 2)], { delay: 700000 }), b = g instanceof Uint8Array ? g : new Uint8Array(g); let sum = 0; for (let i = 0; i + 7 < b.length; i++) if (b[i] === 0x21 && b[i + 1] === 0xf9 && b[i + 2] === 4) sum += b[i + 4] | (b[i + 5] << 8);
      t.ok(sum === 70000, `suma opóźnień ${sum} setnych`); t.ok(!!throws(() => encodeGIF([f(2, 2), f(1, 1)])), 'P-719: klatki różnej wielkości — błąd');
    } },
    /* ---------------- zapis gry, strona gry ---------------- */
    { id: 'P-748', name: 'zapis innej sceny nie zastępuje dobrego slotu', async run(t) {
      const { createSaveStore, FORMAT } = await imp('js/scene/save.js'), m = new Map(), st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i], get length() { return m.size; } };
      const save = (key, label) => ({ format: FORMAT, version: 1, scene: { name: 'x', key, hash: '' }, label, savedAt: '2026-01-01T00:00:00Z', time: 1, phase: 'playing' });
      m.set('gameLab.save.old~same.01', JSON.stringify({ ...save('old~same', 'dobry'), slot: '01' }));
      const S = createSaveStore('~same', st), e = throws(() => S.write('1', save('inna', 'zły'))); t.ok(!!e && S.read('1') && S.read('1').label === 'dobry', e || 'zapis przyjęty');
      S.write('1', save('~same', 'nowy')); t.ok(S.read('1').label === 'nowy' && m.size === 1, `kluczy ${m.size}`);
    } },
    { id: 'P-749', name: 'gotowa scena: te same zapisy i obiekty w każdym języku i po ponownym otwarciu', async run(t) {
      const { SCENES } = await imp('js/scene/ready/scenes.js'), S = await imp('js/scene/save.js'), sc = SCENES.find((s) => s.id === 'harbour'), a = sc.build('Port'), b = sc.build('Harbour');
      t.ok(S.sceneKey(a) === S.sceneKey(b), `klucze ${S.sceneKey(a)}, ${S.sceneKey(b)}`); t.ok(a.objects.map((o) => o.id).join() === b.objects.map((o) => o.id).join(), 'P-750: ' + b.objects.map((o) => o.id).join());
      t.ok(S.sceneHash(a) === S.sceneHash(b), 'skrót nie zależy od nazwy'); t.ok(!!S.oldKeysOf && S.oldKeysOf(a).includes('port-testowa'), 'dawne klucze');
      for (const s of SCENES) { const x = s.build(s.id), ids = x.objects.map((o) => o.id); t.ok(new Set(ids).size === ids.length && ids.every((i) => i.startsWith(s.id.toLowerCase() + '-')), `${s.id}: ${ids.length} obiektów`); }
    } },
    { id: 'P-751', name: 'zapis: kamera poza zasięgiem i nieskończone ciepło odrzucone', async run(t) {
      const { normalizeSave } = await imp('js/scene/save.js'), base = { format: 'gamelab-save', version: 1, scene: {}, camera: { pos: [1e308, 1e308, 0], target: [-1e308, 0, 0] }, worlds: { items: { list: [{ kind: 'barrel', p: [0, 0, 0], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], heat: 'Infinity' }], gone: [] } } };
      const s = normalizeSave(base); t.ok(!s.camera, JSON.stringify(s.camera)); t.ok(s.worlds.items.list[0] === null, 'P-752: ' + JSON.stringify(s.worlds.items.list[0]));
    } },
    { id: 'P-753', name: 'zdarzenie „*” trafia do słuchacza raz', async run(t) {
      const { createEvents } = await imp('js/core/events.js'), E = createEvents(); let n = 0; E.on('*', () => n++); E.emit('*'); t.ok(n === 1, `wywołań ${n}`);
    } },
    /* ---------------- narzędzia ---------------- */
    { id: 'P-757', name: 'strona: srcset bez odstępów, tekst w <title>, <base>', async run(t) {
      const H = await imp('tools/shared/html.mjs'); t.ok(!!H.srcset && H.srcset('a.webp 1x,b.webp 2x').join() === 'a.webp,b.webp', H.srcset ? H.srcset('a.webp 1x,b.webp 2x').join() : 'brak srcset()');
      t.ok(!H.tags('<title><img src="x.webp"></title>').some((x) => x.name === 'img'), 'P-759: napis w tytule to nie obraz');
      t.ok(!!H.baseDir && H.baseDir('<base href="../assets/">', '/r/labs', '/r').replace(/\/$/, '') === '/r/assets', 'P-760: adresy od <base>'); t.ok(H.scripts('<script nomodule src="a.js"></script>')[0].nomodule === true, 'P-769: nomodule');
    } },
    { id: 'P-767', name: 'historia: próby, które nie wystartowały, nie zamykają regresji', async run(t) {
      const { updateHistory, loadHistory } = await imp('tools/quality/history.mjs'), h = loadHistory(''), f = { rule: 'tests/regression', level: 'error', file: 'a.mjs', msg: 'x' };
      updateHistory(h, { findings: [f], scope: { static: true, pages: new Set() } }); const { classes: c } = updateHistory(h, { findings: [], scope: { static: true, notRun: ['tests/regression'], pages: new Set() } }); t.ok(!c.gone.length && c.unchecked.length === 1, `zniknięte ${c.gone.length}, niesprawdzone ${c.unchecked.length}`);
    } },
    /* ---------------- pogoda, obraz ---------------- */
    { id: 'P-761', name: 'cykl pogody: zapis z odcinkiem z przyszłości i liczbami poza skalą odrzucony', async run(t) {
      const { createWeatherCycle } = await imp('js/envs/sky/weather-cycle.js'), C = createWeatherCycle({ seed: 3 }), d = C.save(), late = copy(d); for (const s of late.segs) { s.start += 1000; s.holdEnd += 1000; s.end += 1000; }
      t.ok(C.load(copy(d)) === true, 'własny zapis'); t.ok(C.load(late) === false, 'odcinek zaczyna się za 1000 s'); const bad = copy(d); bad.segs[0].from.rain = 700; bad.segs[0].from.vis = -10; t.ok(C.load(bad) === false, 'P-762: deszcz 700, widzialność −10');
    } },
    { id: 'P-763', name: 'cyklon: czas tylko skończony', async run(t) {
      const { createCyclone } = await imp('js/envs/sky/cyclone.js'), C = createCyclone({}); C.time = 60; const e = throws(() => { C.time = Infinity; }); t.ok(!!e && C.time === 60 && Number.isFinite(C.params.rain), e || `czas ${C.time}, deszcz ${C.params.rain}`);
    } },
    { id: 'P-770', name: 'rozdzielczość automatyczna: zła próbka czasu nie blokuje dalszych', async run(t) {
      const { AutoResolution } = await imp('js/render/sea/look.js'), A = new AutoResolution({}); A.update(NaN); for (let i = 0; i < 600; i++) A.update(40); t.ok(A.scale < 1 && Number.isFinite(A.avg), `skala ${A.scale}, średnia ${A.avg}`);
    } },
    /* ---------------- ulice ---------------- */
    { id: 'P-775', name: 'trasa: zerowa długość to błąd, odsunięcie na łuku i stanowiska dokładnie w swoim miejscu', async run(t) {
      const G = await imp('js/models/streets/geom.js'), S = await imp('js/models/streets/street.js'); t.ok(!!throws(() => G.sample([[1, 1], [1, 1]])), 'dwa te same punkty');
      const Q = G.sample([[0, 0], [2, 0], [2, 2]], 0.5); let worst = 0; for (let s = 0; s <= Q.L; s += 0.05) { const q = G.at(Q, s); worst = Math.max(worst, Math.abs(1 - Math.hypot(q.nx, q.nz))); } t.ok(worst < 1e-9, `P-776: długość normalnej różni się o ${worst}`);
      const M = G.stations(G.sample([[0, 0], [10, 0]]), 0, 100, 1.3); t.ok(near(M[0].elements[12], 1.3, 1e-6), `P-777: x = ${M[0].elements[12]}`); const a = S.alongStreet([[0, 0], [10, 0]], 100, 2, 1.3); t.ok(near(a[0].x, 1.3, 1e-6), `alongStreet: x = ${a[0].x}`);
    } },
    { id: 'P-778', name: 'skrzyżowanie z promieniem 0 bez trójkątów o zerowym polu', async run(t) {
      const { buildCrossing } = await imp('js/models/streets/street.js'), { PROFILES } = await imp('js/models/streets/surfaces.js'), empty = (corner) => { let n = 0; const a = V3(), b = V3(), c = V3();
        buildCrossing(PROFILES.city, { corner, arm: 6 }).group.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position, I = o.geometry.index; for (let i = 0; i < I.count; i += 3) { a.fromBufferAttribute(p, I.getX(i)); b.fromBufferAttribute(p, I.getX(i + 1)); c.fromBufferAttribute(p, I.getX(i + 2)); if (b.sub(a).cross(c.sub(a)).length() < 1e-9) n++; } }); return n; };
      t.ok(empty(0) === 0 && empty(6) === 0, `promień 0: ${empty(0)}, promień 6: ${empty(6)}`);
    } },
    { id: 'P-796', name: 'przekrój tunelu bez budowania brył', async run(t) {
      const T = await imp('js/models/streets/tunnels.js'); t.ok(!!T.tunnelSection && T.tunnelSection(T.TUNNEL_BOX_PROFILE, { type: 'box' }).top === 5.2, 'tunnelSection');
      const { buildParking } = await imp('js/models/streets/parking.js'), g = buildParking([[0, 0, 0], [30, 0, 15]], 'perpendicular').group.children[0].geometry.attributes.normal; t.ok(g.getX(0) < -0.3 && g.getY(0) > 0.8, `P-793: normalna ${g.getX(0).toFixed(2)}, ${g.getY(0).toFixed(2)}`);
    } },
    /* ---------------- budowa, miasto ---------------- */
    { id: 'P-780', name: 'mur: kandydat użyty dwa razy, deska w powietrzu, dziury w tablicy położenia', async run(t) {
      const BK = await imp('js/models/building/builder.js'), B = BK.createBuilder({ group: new THREE.Group() }), c = B.validate({ kind: 'brick', type: 'full', fmt: 1, rot: 0, i: 0, j: 0, k: 0, nx: 4, nz: 2 });
      B.place(c); B.place(c); t.ok(B.els.length === 1, `cegieł ${B.els.length}`);
      const d = (p) => ({ k: 'd', species: 'pine', t: 0.025, w: 0.15, L: 2, rot: 0, edge: false, p }), hole = [, 0.0125, 3]; // eslint-disable-line no-sparse-arrays
      t.ok(!BK.elementOk(d(hole)), 'P-779: brak współrzędnej x'); t.ok(BK.placeElements(B, [d([0, 40, 3])]) === 0, 'P-782: deska 40 m nad płytą'); t.ok(BK.placeElements(B, [d([0, 0.0125, 3])]) === 1, 'deska na płycie');
      t.ok(BK.placeElements(B, [d([0.13, 0.0875, 0.06])]) === 1, 'deska na cegle'); B.remove(B.els[0]); t.ok(B.els.length === 1, `bez cegły deska z niej znika: ${B.els.length}`);
    } },
    { id: 'P-781', name: 'deski: geometrie nieużywanych wymiarów nie zostają bez końca', async run(t) {
      const E = await imp('js/models/building/elements.js'); let gone = 0; for (let i = 0; i < 80; i++) { const m = E.board('pine', 0.02, 0.1, 1 + i / 100); m.geometry.addEventListener('dispose', () => gone++); if (E.releaseBoard) E.releaseBoard(m); } t.ok(gone >= 30, `zwolnionych ${gone} z 80`);
    } },
    { id: 'P-787', name: 'szlifowanie nie pogrubia cienkiego tynku', async run(t) {
      const { createFinish } = await imp('js/models/building/finish.js'), f = createFinish({ origin: V3(), U: V3(1, 0, 0), V: V3(0, 1, 0), N: V3(0, 0, 1), W: 0.3, H: 0.3, rects: [[0, 0, 0.3, 0.3]] });
      f.fields.t.fill(0.00005); f.fields.w.fill(0); f.brush('sand', 0.15, 0.15, 0.01, 0, 0.05); t.ok(Math.max(...f.fields.t) < 0.000051, `najwięcej ${Math.max(...f.fields.t)}`);
    } },
    { id: 'P-788', name: 'obrys U bez nakładających się ramion, dotknięcie niesąsiedniej krawędzi to nie obrys prosty', async run(t) {
      const F = await imp('js/models/city/footprint.js'), p = F.footprintPoints({ shape: 'U', w: 8, d: 10, arm: 6 }); t.ok(F.signedArea(p) < 80 && F.simplePolygon(p), `pole ${F.signedArea(p)} m²`);
      t.ok(!F.simplePolygon([[0, 0], [4, 0], [4, 3], [2, 0], [0, 3]]), 'P-789: wierzchołek na krawędzi');
    } },
    /* ---------------- blacha ---------------- */
    { id: 'P-798', name: 'powłoka: płaska ma zgniecenie 0, zły krok i zwolniona powłoka nic nie zmieniają', async run(t) {
      const { createShell } = await imp('js/behaviors/land/deform/shell.js'), flat = createShell([tri([0, 0, 0, 1, 0, 0, 0, 0, 1])]); t.ok(flat.stats().crush === 0, `zgniecenie ${flat.stats().crush}`);
      const S = createShell([wedge()]); S.step(NaN); t.ok(S.particles.every(Number.isFinite), 'P-799: krok NaN'); S.dispose(); const x = S.particles.slice(); S.wake(); S.step(1 / 60); t.ok(S.particles.every((v, i) => v === x[i]), 'P-800: po dispose() bez ruchu');
    } },
    { id: 'P-801', name: 'powłoka: wątek, do którego nie da się wysłać, zatrzymany; settled() się kończy', async run(t) {
      const { createShell } = await imp('js/behaviors/land/deform/shell.js'), was = globalThis.Worker; let ended = 0, sent = 0, failAt = 1; globalThis.Worker = class { postMessage() { if (++sent >= failAt) throw new Error('nie wysłano'); } terminate() { ended++; } };
      try {
        createShell([wedge()], { worker: true }); t.ok(ended === 1, `zakończonych wątków ${ended}`);
        sent = 0; failAt = 2; await quiet(async () => { let e = ''; const S = createShell([wedge()], { worker: true }); try { S.step(1 / 60); } catch (x) { e = x.message; } const r = await Promise.race([S.settled().then(() => 'gotowe'), new Promise((ok) => setTimeout(() => ok('czeka'), 100))]); t.ok(!e && r === 'gotowe' && !S.pending, `P-802: ${e || r}`); });
      } finally { globalThis.Worker = was; }
    } },
    { id: 'P-810', name: 'powłoka: budzenie w trakcie liczenia i liczby zderzaczy z chwili zlecenia', async run(t) {
      const { createShell, makeBox } = await imp('js/behaviors/land/deform/shell.js'), was = globalThis.Worker; let W = null; globalThis.Worker = class { constructor() { W = this; this.out = []; } postMessage(m) { this.out.push(structuredClone(m)); } terminate() {} };
      try {
        const S = createShell([wedge()], { worker: true }), answer = (awake) => W.onmessage({ data: { X: S.particles.slice(), awake, state: {} } }), b = makeBox([1, 1, 1]), M = (y) => new THREE.Matrix4().makeTranslation(0, y, 0);
        S.step(1 / 60, { boxes: [b] }); b.set(M(3)); S.step(1 / 60, { boxes: [b] }); b.set(M(9)); answer(true); const q = W.out.at(-1).step.steps[0].C.boxes[0]; t.ok(q.m[13] === 3 && near(q.aabb[1], 2), `P-823: prasa na ${q.m[13]}, obwiednia od ${q.aabb[1]}`);
        S.wake(); answer(false); const n = W.out.length; S.step(1 / 60); t.ok(S.awake && W.out.length === n + 1, `obudzona ${S.awake}, wiadomości ${W.out.length - n}`);
      } finally { globalThis.Worker = was; }
    } },
    { id: 'P-803', name: 'powłoka: indeks poza siatką i zła liczba podkroków to błąd', async run(t) {
      const { createShell, makeBox } = await imp('js/behaviors/land/deform/shell.js'); t.ok(!!throws(() => createShell([tri([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 90])])), 'indeks 90 przy 3 wierzchołkach');
      t.ok(!!throws(() => createShell([wedge()], { substeps: 0 })) && !!throws(() => createShell([wedge()], { substeps: 1.5 })), 'P-822: podkroki 0 i 1,5'); const h = [1, 1, 1], b = makeBox(h); h[0] = 4; t.ok(b.half[0] === 1, `P-804: półwymiar ${b.half[0]}`);
      const { shellGeometry } = await imp('js/models/junkyard/shells.js'); t.ok(!!throws(() => shellGeometry({ type: 'drum', r: 0.28, h: 0.88, lid: 0.27, lidY: 0.02, segs: 12, rows: 4, rings: 0 })), 'P-843: zero pierścieni');
    } },
    { id: 'P-808', name: 'osadzanie: pod przesuniętym rodzicem, przy długim trójkącie, wspólne normalne szwu', async run(t) {
      const { createShell } = await imp('js/behaviors/land/deform/shell.js'), P = new THREE.Group(); P.position.x = 10; const m = new THREE.Mesh(wedge()); m.position.x = 2; P.add(m); P.updateMatrixWorld(true);
      const S = createShell([wedge().translate(12, 0, 0)]), at = () => { P.updateMatrixWorld(true); return V3().fromBufferAttribute(m.geometry.attributes.position, 0).applyMatrix4(m.matrixWorld).x; }, a = at(); S.embed(m); t.ok(near(at(), a, 1e-5), `x ${a} → ${at()}`);
      const L = createShell([tri([0, 0, 0, 4, 0, 0, 0, 0, 0.1, 0.3, 0.1, 0, 0.32, 0.1, 0, 0.3, 0.1, 0.02])], { shape: 0, gravity: 0 }), v = new THREE.Mesh(tri([0.3, 0, 0.01, 0.31, 0, 0.01, 0.3, 0, 0.02])); L.embed(v); const X = L.particles; for (let i = 9; i < 18; i += 3) X[i + 1] += 1; L.step(1e-9, {}); const y = v.geometry.attributes.position.getY(0); t.ok(Math.abs(y) < 0.05, `P-809: wierzchołek pojechał do y = ${y}`);
      const c = new THREE.Mesh(tri([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0])); const K = createShell([tri([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0])]); K.embed(c); const N = c.geometry.attributes.normal, n = [0, 3, 6].map((i) => [N.getX(i), N.getY(i), N.getZ(i)].map((q) => q.toFixed(3)).join()); t.ok(new Set(n).size === 1, `P-821: ${n.join(' · ')}`);
    } },
    { id: 'P-807', name: 'zgniatanie: nieudana powłoka zostawia przedmiot na miejscu i gnie go skalą', async run(t) {
      const { createItemDeform } = await imp('js/behaviors/land/deform/item-deform.js'), P = new THREE.Group(), n = new THREE.Group(); n.add(new THREE.Mesh(wedge())); P.add(n);
      await quiet(async () => { const D = createItemDeform({ it: { half: [1, 1, 1], half0: [1, 1, 1] }, near: n, info: { shell: { type: 'brak' }, mass: 10 } }); let r = null; try { r = D.scale([1, 0.5, 1]); } catch (e) { r = e.message; } t.ok(n.parent === P && r === false, `rodzic ${n.parent === P}, wynik ${r}`); });
    } },
    /* ---------------- zniszczenia ---------------- */
    { id: 'P-814', name: 'uchwyt usuniętego kawałka nie rusza następnego, statystyki liczą żywą geometrię', async run(t) {
      const { createBatches } = await imp('js/behaviors/land/destruct/batches.js'), { extrude } = await imp('js/models/houses/extrude.js'), B = createBatches(new THREE.Scene()), M = (x) => new THREE.Matrix4().makeTranslation(x, 0, 0), g = extrude(square(1), {});
      const a = B.add(g, 'brick', M(1)); B.remove(a); const s = B.stats(); t.ok(s.verts === 0 && s.draws === 0, `P-815: ${JSON.stringify(s)}`); const b = B.add(g, 'brick', M(2)); B.set(a, M(9)); const m = new THREE.Matrix4(); b.b.mesh.getMatrixAt(b.iid, m); t.ok(m.elements[12] === 2, `przesunięcie ${m.elements[12]}`);
    } },
    { id: 'P-816', name: 'drobny gruz: po zgaśnięciu ostatniego okrucha nic się nie rysuje', async run(t) {
      const { createChips } = await imp('js/behaviors/land/destruct/chips.js'), C = createChips(new THREE.Scene(), { max: 64, life: [1, 1] }); C.update(0); C.burst(V3(), V3(), { n: 8 }); t.ok(C.mesh.count === 8, 'osiem'); C.update(20); t.ok(C.mesh.count === 0, `po 20 s: ${C.mesh.count}`);
    } },
    { id: 'P-817', name: 'budynek ze złą podporą nie zostawia części w świecie', run(t) {
      const w = createWorld(new THREE.Scene(), { chips: false }), e = throws(() => w.addHouse({ parts: [part(0, 1, [2])] })); t.ok(!!e && w.query(0, 0, 5).size === 0, `${e || 'przyjęty'}; części w siatce ${w.query(0, 0, 5).size}`);
    } },
    { id: 'P-818', name: 'zapis zniszczeń: nieznany stan części i nieskończone liczby odrzucone', run(t) {
      const mk = () => world([part(0, 1, [-1]), part(1, 3, [0])]), s = mk().save(), bad = (f) => { const d = copy(s); f(d); const w = mk(); return [w.load(d), w]; };
      t.ok(bad((d) => { d.b[0].p[0] = { s: 'intcat', hp: 5 }; })[0] === false, 'stan „intcat”'); t.ok(bad((d) => { d.t = 'Infinity'; })[0] === false, 'P-819: czas'); t.ok(bad((d) => { d.b[0].g = 'Infinity'; })[0] === false, 'P-835: objętość');
      const w = mk(), said = []; const p = w.save(); p.f = [{ k: 'farg', r: [0, 0], p: [0, 0, 0], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0] }]; t.ok(w.load(p, { skip: (x) => said.push(x) }) && said.length === 1, `P-836: ${said.join() || 'bez zgłoszenia'}`);
    } },
    { id: 'P-820', name: 'koniec świata zniszczeń nie zeruje cudzego limitu gruzu, zero to zero', async run(t) {
      const { createItems } = await imp('js/behaviors/land/items.js'), W = createItems({ ground: { height: () => 0 } }); let set = []; const was = W.groupLimit; W.groupLimit = (g, n) => { set.push(n); return was.call(W, g, n); }; createWorld(new THREE.Scene(), { chips: false, items: W }).dispose(); t.ok(!set.length, `ustawienia limitu: ${set.join()}`);
      const w = createWorld(new THREE.Scene(), { chips: false, maxFragments: 0 }); t.ok(w.maxFragments === 0, `P-833: ${w.maxFragments}`); w.update(0.02); const a = w.time; w.update(-0.04); t.ok(w.time === a, `P-834: czas ${a} → ${w.time}`);
    } },
    { id: 'P-826', name: 'pękanie: wąska blacha zostaje kawałkiem, wzór z prototypu i ujemny wymiar nie psują', async run(t) {
      const { fracture } = await imp('js/behaviors/land/destruct/patterns.js'), G = await imp('js/models/houses/geom2d.js'), strip = [[0, 0], [1, 0], [1, 0.04], [0, 0.04]], sum = (c) => c.reduce((s, q) => s + q.a, 0);
      const c = fracture({ poly: strip, pattern: 'sheet', seed: 1 }, [0.5, 0.02]); t.ok(c.length > 0 && near(sum(c), 0.04, 1e-9), `kawałków ${c.length}, pole ${sum(c)}`); t.ok(!throws(() => fracture({ poly: square(1), pattern: 'toString', seed: 1 }, [0, 0])), 'P-825: wzór „toString”');
      const vor = G.voronoi(square(1), [[0, 0], [0, 0]]); t.ok(near(vor.reduce((s, q) => s + Math.abs(G.area(q)), 0), 4), `P-827: komórek ${vor.length}`);
      let bent = 0; for (let seed = 1; seed < 60; seed++) for (const q of fracture({ poly: square(1), pattern: 'planks', pat: { grain: 'x', board: 0.8 }, seed }, [0, 0], 1)) { const p = q.poly; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], d = p[(i + 2) % p.length]; if ((b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]) < -1e-9) { bent++; break; } } } t.ok(!bent, `P-829: niewypukłych kawałków ${bent}`);
      if (/isFinite\(v\) && v >= 0\.01/.test(fracture.toString())) { const m = fracture({ poly: square(1), pattern: 'masonry', pat: { course: -0.1 }, seed: 1 }, [0, 0]); t.ok(m.length > 0, `P-851: kawałków ${m.length}`); } else t.ok(false, 'P-851: ujemna wysokość warstwy zatrzymałaby pętlę');
    } },
    { id: 'P-828', name: 'bryła z wielokąta zgodnego ze wskazówkami ma lica na zewnątrz', async run(t) {
      const { extrude } = await imp('js/models/houses/extrude.js'), sign = (p) => { const g = extrude(p, {}), I = g.index, P = g.attributes.position, N = g.attributes.normal, v = [0, 1, 2].map((i) => V3().fromBufferAttribute(P, I.getX(i))); return Math.sign(v[1].sub(v[0]).cross(v[2].sub(v[0])).dot(V3().fromBufferAttribute(N, I.getX(0)))); }; t.ok(sign(square(1)) === 1 && sign(square(1).reverse()) === 1, `zwroty ${sign(square(1))}, ${sign(square(1).reverse())}`);
    } },
    { id: 'P-831', name: 'uderzenie bez promienia i wiatr bez odczytu nie psują wytrzymałości', run(t) {
      const w = world([part(0, 1, [-1])]), p = w.buildings[0].parts[0], e = throws(() => w.hit(V3(0, 1, 0), V3(0, 0, 5), { radius: 0 })); t.ok(!!e && Number.isFinite(p.hp), e || `wytrzymałość ${p.hp}`); w.windDamage(0, 0, 5, () => undefined, 0.1); t.ok(Number.isFinite(p.hp), `P-832: ${p.hp}`);
    } },
    { id: 'P-837', name: 'część, która spadła łagodnie, rozpada się po zaśnięciu', run(t) {
      const w = world([part(0, 1.02, [], { ground: false, need: 0.5 })]), p = w.buildings[0].parts[0]; w.drop(p); for (let i = 0; i < 15 * 60; i++) w.update(1 / 60); t.ok(p.state === 'gone', `po 15 s: ${p.state}`);
    } },
    { id: 'P-839', name: 'uderzenie zagnieżdżone w zdarzeniu pęknięcia nie gubi reszty części', run(t) {
      const w = createWorld(new THREE.Scene(), { chips: false }); w.addHouse({ parts: [part(0, 1, [-1]), part(1, 1, [-1], { pos: [0, 1, 0.12] }), part(2, 1, [-1], { pos: [40, 1, 0] })] }); const P = w.buildings[0].parts; P[1].hp = 1e5; P[0].hp = 1; let once = false; w.onBreak(() => { if (!once) { once = true; w.hit(V3(40, 1, 0), V3(0, 0, 1), { radius: 0.3 }); } });
      w.hit(V3(0, 1, 0.06), V3(0, 0, 50), { radius: 1 }); t.ok(P[1].hp < 1e5, `druga część: ${P[1].hp}`);
    } },
    { id: 'P-840', name: 'prefabrykat pochylony: części świata tam, gdzie model; po Stop widoczność jak przedtem', async run(t) {
      const D = await imp('js/scene/destruct.js'), G = D.createSceneDestruct({ scene: new THREE.Scene(), groundAt: () => 0, windAt: () => {}, tornado: () => null }), root = new THREE.Group(); root.visible = false;
      const house = { parts: [part(0, 0, [-1])] }; D.destructBehavior.create({ id: 'a', pos: [0, 0, 0], rot: [0, 0, 90], scale: 1 }, { kit: { house }, root }, { destruct: G }); const v = V3(1, 0, 0).applyMatrix4(G.world.buildings[0].parts[0].M); t.ok(near(v.y, 1, 1e-6) && near(v.x, 0, 1e-6), `[1, 0, 0] → ${v.toArray().map((x) => x.toFixed(2))}`);
      G.stop(); t.ok(root.visible === false, `P-841: widoczny ${root.visible}`);
    } },
    { id: 'P-842', name: 'barwa budynku na tych samych materiałach w modelu i w świecie zniszczeń', async run(t) {
      const { houseModel } = await imp('js/models/houses/house-model.js'), col = (mat) => { const c = houseModel({ parts: [part(0, 0, [-1], { mat })], tint: '#ff0000' }).children[0].geometry.attributes.color; return c.getY(0); }; t.ok(col('brick') === 1 && col('plaster') === 0, `cegła ${col('brick')}, tynk ${col('plaster')}`);
    } },
    { id: 'P-847', name: 'część bez potrzeby podpór stoi, zapis innego projektu budynku nie trafia do niego', run(t) {
      const w = world([part(0, 1, [], { need: 0 })]), p = w.buildings[0].parts[0]; w.breakPart(p, [0, 0], 0.3, null); t.ok(p.state === 'broken', `stan ${p.state}`);
      const A = part(0, 1, [-1]), B = part(1, 1, [-1], { pos: [5, 1, 0] }), w1 = world([A, B], {}, { id: 'dom' }); w1.buildings[0].parts[0].hp = 1; const w2 = world([B, A], {}, { id: 'dom' }), said = []; w2.load(w1.save(), { sameScene: false, skip: (x) => said.push(x) }); t.ok(w2.buildings[0].parts.every((q) => q.hp === q.hpMax) && said.length === 1, `P-848: ${w2.buildings[0].parts.map((q) => q.hp.toFixed(0))} ${said.join()}`);
    } },
  ];
}
