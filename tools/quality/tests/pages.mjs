// Próby naprawionych błędów w przeglądarce (tools/quality.mjs, tryb 'tests'): tylko to, czego nie da się sprawdzić bez
// strony. Numery — zgłoszenia z AUDYT_POLIGONU.md; na kodzie sprzed naprawy wykazują błąd (0.204.3 — biologia, film,
// player, gra; 0.204.4 — miasto).
//   { id, name, page — strona z katalogu, przy której próba się liczy (podział na części w CI), open? — co otworzyć,
//     ready? — nazwa okna, na które czekać, init? — skrypt przed stroną, run — funkcja w stronie → [[warunek, opis], …] }
//   probeTests({ browser, base, url, timeout, log }) → findings: tests/regression (dawny błąd wrócił), tests/no-run (niepełne)

// film z samych cięć: jedno ujęcie z projektu wzorcowego
const cut = "const cut = (p, title, durs) => { p = JSON.parse(JSON.stringify(p)); if (title) p.title = title; const s = p.shots[0]; s.in = { type: 'cut', dur: 1 }; s.out = { type: 'cut', dur: 1 }; p.lines = []; p.shots = durs.map((d) => ({ ...JSON.parse(JSON.stringify(s)), dur: d })); return p; }, wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), until = async (f) => { while (!f()) await wait(10); };";

export const PAGE_TESTS = [
  { id: 'P-02', name: 'starsze liczenie drzewa nie podmienia nowszego', page: 'labs/biology.html', ready: 'BiologyApi', run: `${cut}
    const run = LabLoad.run.bind(LabLoad); let hit = false;
    LabLoad.run = (t, fn) => run(t, (step) => fn(async (n, f) => { await step(n, f); if (f === 0.92 && !hit) { hit = true; BiologyApi.grow({ seed: 5, years: 6 }); } }));
    document.getElementById('regrow').click(); await until(() => hit); await wait(2500);
    const got = BiologyApi.state().nodes, want = BiologyApi.grow({ seed: 5, years: 6 }).nodes; return [[got === want, 'metamerów ' + got + ', nowsze drzewo ma ' + want]];` },
  { id: 'P-05', name: 'nagranie filmu nie zmienia się, gdy w trakcie ktoś zmienia projekt', page: 'labs/film-studio.html', ready: 'FilmStudioApi', run: `${cut}
    const A = FilmStudioApi, p = cut(A.project(), 'A', [0.5]); p.fps = 24; p.titles = []; A.load(p); A.set({ recSamples: 1, recW: 1280, recAudio: false });
    const seen = [], VF = window.VideoFrame; window.VideoFrame = class { constructor(c, o) { seen.push(c.width + '×' + c.height); return new VF(c, o); } };
    const rec = A.record(); await until(() => seen.length >= 3); try { A.load(cut(A.project(), 'B', [4])); } catch { /* odmowa też jest dobra */ } dispatchEvent(new Event('resize'));
    const r = await rec, sizes = [...new Set(seen)]; return [[sizes.length === 1 && r.frames === 12, 'rozmiary ' + sizes + ', klatek ' + r.frames + ' z 12' + (r.error ? ', ' + r.error : '')]];` },
  { id: 'P-34', name: 'film z za długim dźwiękiem jest odrzucony przed pierwszą klatką', page: 'labs/film-studio.html', ready: 'FilmStudioApi', run: `${cut}
    const A = FilmStudioApi; A.load(cut(A.project(), '', Array(7).fill(600))); A.set({ recSamples: 1, recW: 1280, recAudio: true });
    let n = 0; const VF = window.VideoFrame; window.VideoFrame = class { constructor(c, o) { n++; return new VF(c, o); } };
    const stop = setTimeout(() => A.stopRecording(), 6000), r = await A.record(); clearTimeout(stop); return [[n === 0 && /60 min/.test(r.error || ''), 'klatek ' + n + ', wynik: ' + (r.error || 'nagranie')]];` },
  { id: 'P-06', name: 'player: dźwięk starszego filmu nie gra w nowszym', page: 'tools/player.html', ready: 'PlayerApi', run: `${cut}
    const { SAMPLES } = await import('/js/render/film/edit.js'), base = Object.values(SAMPLES).map((s) => s[1]).find((p) => !p.world || p.world.set !== 'studio'), lens = []; let first = true;
    const O = OfflineAudioContext.prototype, sr = O.startRendering; O.startRendering = async function () { const slow = first; first = false; const x = await sr.call(this); if (slow) await wait(5000); return x; };
    const cs = AudioContext.prototype.createBufferSource; AudioContext.prototype.createBufferSource = function () { const n = cs.call(this), st = n.start.bind(n); n.start = (...a) => { lens.push(+n.buffer.duration.toFixed(1)); st(...a); }; return n; };
    const a = PlayerApi.play(cut(base, 'A', [9])); await until(() => !first); await Promise.all([a, PlayerApi.play(cut(base, 'B', [3]))]);
    const title = document.getElementById('title').textContent; return [[title === 'B' && lens.length > 0 && lens.every((x) => x === 3), 'tytuł ' + title + ', długości dźwięku ' + lens + ' (B: 3 s)']];` },
  { id: 'P-35', name: 'player: za długi film gra od razu bez dźwięku', page: 'tools/player.html', ready: 'PlayerApi', run: `${cut}
    const { SAMPLES } = await import('/js/render/film/edit.js'), st = document.getElementById('status'), seen = [], own = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
    Object.defineProperty(st, 'textContent', { configurable: true, get() { return own.get.call(this); }, set(v) { seen.push([performance.now(), String(v)]); own.set.call(this, v); } });
    const p = JSON.parse(JSON.stringify(Object.values(SAMPLES)[0][1])), s = p.shots[0]; s.dur = 600; s.in = { type: 'cut', dur: 1 }; s.out = { type: 'cut', dur: 1 }; p.shots = Array.from({ length: 7 }, () => JSON.parse(JSON.stringify(s)));
    await PlayerApi.play(p); await wait(50);
    const i = seen.findIndex((x) => /Dźwięk…/.test(x[1])), end = seen.find((x, k) => k > i && /Bez dźwięku/.test(x[1])), ms = i >= 0 && end ? Math.round(end[0] - seen[i][0]) : null;   // dawniej ok. 5 s liczenia kamery każdej klatki
    return [[ms != null && ms < 1000 && !PlayerApi.state().sound, 'od „Dźwięk…” do „Bez dźwięku” ' + ms + ' ms']];` },
  { id: 'P-284', name: 'player: zostaje nowszy z dwóch upuszczonych plików', page: 'tools/player.html', ready: 'PlayerApi', run: `${cut}
    const { SAMPLES } = await import('/js/render/film/edit.js'), file = (t, ms) => { const x = new File(['{}'], t + '.json'); x.text = async () => { await wait(ms); return JSON.stringify(cut(Object.values(SAMPLES)[0][1], t, [2])); }; return x; };
    const drop = (f) => { const e = new Event('drop', { cancelable: true }); e.dataTransfer = { files: [f] }; dispatchEvent(e); }; drop(file('starszy', 2500)); drop(file('nowszy', 0)); await wait(6000);
    const title = document.getElementById('title').textContent; return [[title === 'nowszy', 'tytuł: ' + title]];` },
  { id: 'P-58', name: 'gra uruchomiona w czasie wczytywania czeka na nową scenę', page: 'editor/index.html', open: 'play.html', run: `
    const { createGame } = await import('/js/engine/game.js'), { emptyScene } = await import('/js/scene/scene-data.js'), { PREFABS } = await import('/js/scene/prefabs.js'), all = Array.isArray(PREFABS) ? PREFABS : Object.values(PREFABS);
    const d = document.createElement('div'); d.style.width = '300px'; d.style.height = '200px'; document.body.append(d); const g = createGame(d, {}), space = all.find((p) => p.needs === 'space').id, me = all.find((p) => /^humans.player/.test(p.id)).id;
    const scene = (n, id, b) => ({ ...emptyScene(n), objects: [{ id: n, name: n, prefab: id, pos: [0, 1, 0], rot: [0, 0, 0], scale: 1, behavior: { id: b } }] });
    await g.load(scene('A', me, 'walk')); const p = g.load({ ...scene('B', space, 'x'), objects: [...scene('B', space, 'x').objects, ...scene('gracz', me, 'walk').objects] }); g.start(); const early = g.playing; await p; const later = g.playing, first = g.scene.objects[0].id; g.stop(); g.dispose();
    return [[early === false && later === true && first === 'B', 'w czasie wczytywania gra: ' + early + ', potem: ' + later + ', scena ' + first]];` },
  { id: 'P-18', name: 'miasto: rzucane przedmioty po błędzie budują się od nowa; komendy trybu zniszczeń (też P-23, P-31)', page: 'labs/city.html', ready: 'CityApi',
    // jeden model nie powstaje za pierwszym razem
    init: "window.__fail = 1; const set = Map.prototype.set; Map.prototype.set = function (k, v) { if (window.__fail && k === 'barrel:0' && v && v.obj) { window.__fail = 0; throw new Error('próba'); } return set.call(this, k, v); };",
    run: `${cut}
    const D = CityApi.destruct, says = (f) => { try { f(); return ''; } catch (e) { return e.message; } }, M = await import('/js/labs/city/destruct/missiles.js'), make = () => says(() => { M.makeMissile('barrel'); M.makeMissile('boulder'); });
    CityApi.mode('destruct'); for (let i = 0; i < 60 && window.__fail; i++) await wait(250); await wait(300); CityApi.mode('building'); CityApi.mode('destruct'); for (let i = 0; i < 80 && make(); i++) await wait(250); const out = [[!make(), 'przedmioty po drugiej próbie: ' + (make() || 'są')]];
    D.build('shed', 1); const w = D.world; for (const s of [0.01, 0.05, 1, 0]) { const t = w.time; D.simulate(s); out.push([Math.abs(w.time - t - s) < 1e-6, 'simulate(' + s + ') policzyło ' + (w.time - t).toFixed(4) + ' s']); }
    CityApi.mode('building'); for (const k of ['build', 'simulate', 'sweep', 'stop', 'stats']) { const m = says(() => D[k]()); out.push([/destruct/.test(m), k + ' po wyjściu z trybu: ' + (m || 'przyjęte')]); } return out;` },
];

export async function probeTests({ browser, base, url, timeout = 60000, log = () => {}, only = '' }) {
  const out = [];
  for (const T of PAGE_TESTS.filter((x) => x.page === url && (!only || x.id === only))) {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 640 }, locale: 'pl-PL' }), add = (rule, msg, level = 'error') => out.push({ rule, level, page: url, mode: 'tests', msg: `${T.id} ${T.name}: ${msg}`.slice(0, 500) });
    try {
      if (T.init) await ctx.addInitScript(T.init);
      const page = await ctx.newPage(); page.setDefaultTimeout(timeout * 2);
      await page.goto(base + (T.open || url), { waitUntil: 'domcontentloaded', timeout });
      await page.waitForFunction((n) => (!n || window[n]) && !document.querySelector('.labLoad'), T.ready || '', { timeout: timeout * 2 });
      const lines = await Promise.race([page.evaluate(`(async () => { ${T.run} })()`), new Promise((_, no) => setTimeout(() => no(new Error('no answer in time')), timeout * 3))]);
      const bad = lines.filter((l) => !l[0]); if (bad.length) add('tests/regression', bad.map((l) => l[1]).join('; '));
      log(`${bad.length ? 'FAIL' : 'ok  '} tests  ${url} — ${T.id} ${T.name}`);
    } catch (e) { add('tests/no-run', String(e.message).split('\n')[0], 'incomplete'); log(`FAIL tests  ${url} — ${T.id}: ${String(e.message).split('\n')[0].slice(0, 200)}`); }
    finally { await ctx.close(); }
  }
  return out;
}
