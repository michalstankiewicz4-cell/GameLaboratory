// Próby naprawionych błędów w przeglądarce (tools/quality.mjs, tryb 'tests'): tylko to, czego nie da się sprawdzić bez
// strony. Numery — zgłoszenia z AUDYT_POLIGONU.md; na kodzie sprzed naprawy wykazują błąd (0.204.3 — biologia, film,
// player, gra; 0.204.4 — miasto; 0.204.6 — edytor).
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
  { id: 'P-88', name: 'zapis gry: sygnał sprzed zapisu, slot „01”, błąd zbierania stanu, punkt kontrolny poprzedniej gry (też P-59, P-108, P-109)', page: 'editor/index.html', ready: 'sceneApi', run: `${cut}
    const { play, world } = window.__editor, A = window.sceneApi, out = [];
    A.run({ cmd: 'load', scene: { format: 'gamelab-scene', version: 1, name: 'proba', uid: 'proba1', env: { surface: 'land' }, objects: [{ id: 'm', name: 'M', prefab: 'junkyard/can-crusher', behavior: 'machine' }],
      rules: { vars: { n: 0 }, list: [{ name: 'S', when: { signal: 'working', object: 'M' }, then: [{ add: 'n', value: 1 }] }, { name: 'C', when: { effect: 'sparks' }, then: [{ save: 'stary' }] }] } } });
    await until(() => world.built.get('m') && !document.querySelector('.labLoad')); play.start(); await until(() => play.time > 0.1);
    play.act('m', play.actionsOf('m').find((a) => a.kind === 'toggle').id, true); await until(() => play.rules.vars.n > 0);
    const n = play.rules.vars.n; play.save('1', 'a'); play.restore('1'); const t0 = play.time; await until(() => play.time > t0 + 0.2); out.push([n === 1 && play.rules.vars.n === 1, 'licznik sygnału ' + n + ' → ' + play.rules.vars.n]);
    const z = play.save('01'); out.push([!z.ok && !play.restore('01').ok, 'slot „01”: ' + (z.error || 'przyjęty')]);
    const when = () => play.saves().find((x) => x.slot === '1').savedAt, was = when(), pos = world.camera.position, own = pos.toArray; let e = null, r = null; pos.toArray = () => { throw new Error('bum'); }; try { r = play.save('1'); } catch (x) { e = x; } pos.toArray = own;
    out.push([!e && r && !r.ok && when() === was, 'błąd zbierania stanu: ' + (e ? 'wyjątek' : r.error)]);
    const fx = A.run({ cmd: 'effect', effect: 'sparks', at: [0, 1, 0], dir: [0, 1, 0] }); play.stop(); play.start(); await wait(300); const late = play.saves().find((x) => x.slot === 'auto'); play.stop(); out.push([fx.ok && !late, 'zapis z poprzedniej gry: ' + (late ? late.label : 'brak')]); return out;` },
  { id: 'P-204', name: 'edytor: podmiana modelu w panelu, lekarz po błędzie, spóźnione ustawianie modułu (też P-209, P-53)', page: 'editor/index.html', ready: 'sceneApi',
    init: "const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => (ms === 2500 ? 0 : st(f, ms, ...a));",   // kity ze Space tylko na żądanie
    run: `${cut}
    const { store, world } = window.__editor, A = window.sceneApi, D = window.sceneEditor.doctor, out = [], $ = (id) => document.getElementById(id);
    const { PREFABS } = await import('/js/scene/prefabs.js'), name = PREFABS.find((p) => p.id === 'base/hab').label, pick = () => [...document.querySelectorAll('#pickList .pickItem')].find((x) => x.title === name);
    for (let i = 0; !pick(); i++) document.querySelectorAll('#pickFam .pickTab')[i].click(); pick().querySelector('.pickAdd').click(); await wait(0); store.reset('B'); await until(() => window.BaseKit && !document.querySelector('.labLoad')); await wait(300); out.push([!document.body.classList.contains('placing'), 'moduł wybrany w poprzedniej scenie: ' + (document.body.classList.contains('placing') ? 'ustawiany' : 'anulowany')]);
    A.run([{ cmd: 'add', id: 'o', prefab: 'junkyard/can-crusher', behavior: 'machine' }, { cmd: 'add', id: 'p', prefab: 'junkyard/can-crusher', behavior: 'machine' }]); await until(() => world.built.get('p')); store.select('o');
    $('oPrefab').value = 'rocks/granite'; $('oPrefab').dispatchEvent(new Event('change')); await until(() => world.built.get('o') && !world.pending().length); const o = store.find('o'); out.push([o.prefab === 'rocks/granite' && !o.behavior, 'po podmianie: ' + o.prefab + ', zachowanie ' + o.behavior]);
    D.check(); const rows = document.querySelectorAll('#docList .docRow').length, box = world.boxOf; world.boxOf = () => { throw new Error('bum'); }; D.check(); const left = document.querySelectorAll('#docList .docRow').length; world.boxOf = box;
    out.push([rows > 0 && left === 0, 'wierszy ' + rows + ', po nieudanym badaniu ' + left]); return out;` },
  { id: 'P-215', name: 'nieudane wczytanie wraca do poprzedniej sceny, a wynik wczytania to kopia (też P-216)', page: 'editor/index.html', open: 'play.html', run: `
    const { createGame } = await import('/js/engine/game.js'), { emptyScene } = await import('/js/scene/scene-data.js'), d = document.createElement('div'); d.style.width = '300px'; d.style.height = '200px'; document.body.append(d);
    const g = createGame(d, {}), scene = (n) => ({ ...emptyScene(n), objects: [{ id: n, name: n, prefab: 'rocks/granite', pos: [0, 0, 0], rot: [0, 0, 0], scale: 1 }] }), a = await g.load(scene('A')); a.objects[0].pos[0] = 42; const x = g.scene.objects[0].pos[0];
    const own = g.world.syncEnv; let once = true, err = ''; g.world.syncEnv = () => { if (once) { once = false; throw new Error('bum'); } own(); }; try { await g.load(scene('B')); } catch (e) { err = e.message; } const now = g.scene.name, built = [...g.world.built.keys()].join(); g.dispose(); d.remove();
    return [[x === 0, 'zmiana wyniku load(): x w scenie ' + x], [err === 'bum' && now === 'A' && built === 'A', 'po błędzie: scena ' + now + ', w świecie ' + built]];` },
  // świat z ręczną pętlą klatek: requestAnimationFrame zbiera wywołania, pump(t) daje jedną klatkę; rysowanie wyłączone
  { id: 'P-106', name: 'pętla świata: limit klatek, jedna pętla, błąd rysowania, ponowiona budowa lądu i jaskini, światła i koszt instancji (też P-55, P-208, P-364, P-367, P-368)', page: 'editor/index.html', open: 'play.html', run: `
    const { createGame } = await import('/js/engine/game.js'), { emptyScene } = await import('/js/scene/scene-data.js'), { PREFABS } = await import('/js/scene/prefabs.js'), THREE = await import('/vendor/three/three.module.js'), out = [];
    let q = []; const real = window.requestAnimationFrame, cancel = window.cancelAnimationFrame; let n = 0; window.requestAnimationFrame = (f) => { q.push([++n, f]); return n; }; window.cancelAnimationFrame = (id) => { q = q.filter((x) => x[0] !== id); };
    const d = document.createElement('div'); d.style.width = '300px'; d.style.height = '200px'; document.body.append(d); const g = createGame(d, {}), w = g.world, pump = (t) => { const l = q; q = []; l.forEach((x) => x[1](t)); }; let draws = 0; const look = w.look.render; w.look.render = () => { draws++; };
    const item = PREFABS.find((p) => p.instanced).id, ob = (id, x) => ({ id, name: id, prefab: item, pos: [x, 1, 0], rot: [0, 0, 0], scale: 1 }); await g.load({ ...emptyScene('T'), env: { ...emptyScene('T').env, surface: 'land' }, objects: [ob('a', 0), ob('b', 5)] });
    let t = 1000; const fps = (hz, cap) => { w.gameGfx = cap ? { fpsCap: cap } : null; pump(t); draws = 0; for (let k = 0; k < hz * 5; k++) pump(t += 1000 / hz); return draws / 5; }, a = fps(144, 60), b = fps(75, 60), c = fps(120, 60); w.gameGfx = null; out.push([[a, b, c].every((x) => Math.abs(x - 60) < 1.5), 'limit 60: ' + [a, b, c].map((x) => x.toFixed(1)).join(', ') + ' kl./s przy 144, 75 i 120 Hz']);
    w.start(null); out.push([q.length === 1, 'pętli po drugim start(): ' + q.length]);
    const err = console.error; console.error = () => {}; w.look.render = () => { throw new Error('bum'); }; try { pump(t += 16); } catch { /* stary kod */ } w.look.render = () => { draws++; }; console.error = err; out.push([q.length === 1, 'klatek w kolejce po błędzie rysowania: ' + q.length]); if (!q.length) w.start(null);
    const cost = () => { const o = g.scene.objects; return o.map((x) => w.costOf(x).draws); }, c0 = cost(); await 0; w.built.get('b').near.traverse((m) => { if (m.isMesh) m.material = m.material.clone(); }); pump(t += 16); const c1 = cost(); out.push([c0[0] > 0 && c0[1] === 0 && c1[1] > 0, 'wywołania rysowania: ' + c0 + ', po zmianie materiału kopii ' + c1]);
    const r = w.built.get('a'), far = (m) => { w.camera.position.set(0, 1, m); pump(t += 16); }; far(500); if (r.far) { const lamp = new THREE.PointLight(0xffffff, 1); r.far.add(lamp); r.showTiny = false; far(20); far(150); far(5000); let on = true; for (let p = lamp; p; p = p.parent) if (!p.visible) on = false; out.push([!r.showTiny || on, 'bardzo daleko: „tiny” ' + !!r.showTiny + ', lampa świeci ' + on]); out.push([!!r.showTiny, 'poziom „tiny” włączony']); }
    const { saveAsset } = await import('/js/scene/assets.js'); saveAsset('land', 'próba', { map: { seed: 3 }, water: {} }); let calls = 0; const own = w.stage.setLand; w.stage.setLand = () => {}; await g.load({ ...emptyScene('L'), env: { ...emptyScene('L').env, surface: 'land', land: 'próba' } }); saveAsset('land', 'próba', { map: { seed: 4 }, water: {} }); w.stage.setLand = (x) => { if (x && ++calls === 1) throw new Error('bum'); }; for (let i = 0; i < 2; i++) { try { w.syncEnv(); } catch { /* pierwsza próba */ } } w.stage.setLand = own; out.push([calls === 2, 'budowa lądu po błędzie: prób ' + calls]);
    w.look.render = look; g.dispose(); d.remove(); window.requestAnimationFrame = real; window.cancelAnimationFrame = cancel; return out;` },
  { id: 'P-111', name: 'gra: cyfra w dialogu nie rusza gracza, drugi palec nie puszcza części (też P-193)', page: 'editor/index.html', open: 'play.html', run: `${cut}
    const { createGame } = await import('/js/engine/game.js'), { emptyScene } = await import('/js/scene/scene-data.js'), { saveAsset } = await import('/js/scene/assets.js'), out = [], d = document.createElement('div'); d.style.width = '600px'; d.style.height = '400px'; document.body.append(d); saveAsset('ui', 'próba', (await import('/js/gameui/gameui.js')).emptyUI('próba'));
    const g = createGame(d, {}), scene = (id, prefab, behavior) => ({ ...emptyScene('T'), env: { ...emptyScene('T').env, surface: 'land', ui: 'próba' }, objects: [{ id, name: id, prefab, pos: [0, 0, 0], rot: [0, 0, 0], scale: 1, behavior }] });
    await g.load(scene('m', 'junkyard/can-crusher', 'machine')); g.start(); await until(() => g.play.time > 0.05); const on = () => g.play.actionsOf('m')[0].on, was = on(), said = g.play.ui.say({ text: 'x', choices: ['Tak', 'Nie'], speed: 0 }); dispatchEvent(new KeyboardEvent('keydown', { key: '1', code: 'Digit1', bubbles: true })); const k = await Promise.race([said, wait(500)]); out.push([k === 0 && on() === was, 'wybór ' + k + ', czynność gracza ' + was + ' → ' + on()]); g.stop();
    await g.load(scene('b', 'building/site', 'build')); g.start(); await until(() => g.play.time > 0.05); const cv = g.world.renderer.domElement, box = cv.getBoundingClientRect(); cv.setPointerCapture = () => {}; g.world.camera.position.set(0.5, 6, 0.5); g.orbit.target.set(0, 0, 0); g.world.camera.lookAt(0, 0, 0); g.world.camera.updateMatrixWorld();
    const ev = (type, pointerId) => cv.dispatchEvent(new PointerEvent(type, { pointerId, button: 0, buttons: 1, clientX: box.left + box.width / 2, clientY: box.top + box.height / 2, bubbles: true, cancelable: true })); ev('pointerdown', 1); const held = !g.orbit.enabled; ev('pointerup', 2); const still = !g.orbit.enabled; ev('pointerup', 1); out.push([held && still && g.orbit.enabled, 'część złapana ' + held + ', po puszczeniu drugiego palca ' + still + ', po pierwszym puszczona ' + g.orbit.enabled]); g.dispose(); d.remove(); return out;` },
  { id: 'P-194', name: 'ciało krąży wokół bieżącego położenia środka, nie z poprzedniej klatki', page: 'editor/index.html', open: 'play.html', run: `${cut}
    const { createGame } = await import('/js/engine/game.js'), { emptyScene } = await import('/js/scene/scene-data.js'), { PREFABS } = await import('/js/scene/prefabs.js'), { bodyRank } = await import('/js/scene/behaviors.js'), d = document.createElement('div'); d.style.width = '300px'; d.style.height = '200px'; document.body.append(d);
    const p = PREFABS.filter((x) => x.id.startsWith('bodies/')), top = p.find((x) => bodyRank(x.id) === Math.max(...p.map((y) => bodyRank(y.id)))).id, low = p.find((x) => bodyRank(x.id) === 1).id, ob = (id, prefab, x, around) => ({ id, name: id, prefab, pos: [x, 0, 0], rot: [0, 0, 0], scale: 0.01, ...(around ? { behavior: 'orbit', orbit: { around, period: 4 } } : {}) });
    let far = 0, n = 0; const g = createGame(d, { onFrame: () => { if (!g || !g.playing) return; const P = (id) => g.world.built.get(id).root.position; far = Math.max(far, Math.abs(P('a').distanceTo(P('b')) - 20)); n++; } });
    await g.load({ ...emptyScene('T'), env: { ...emptyScene('T').env, surface: 'space' }, objects: [ob('a', low, 120, 'b'), ob('b', low, 100, 'c'), ob('c', top, 0)] }); g.start(); await until(() => n > 8); g.dispose(); d.remove(); return [[far < 0.05, 'odległość od środka odchyla się o ' + far.toFixed(3) + ' m (klatek ' + n + ')']];` },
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
