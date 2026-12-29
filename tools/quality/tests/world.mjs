// Próby naprawionych błędów: świat gry — sklejanie siatek i instancje, grafika AUTO, efekty kosmosu, materiały, wejście —
// oraz pogoda, dźwięk, muzyka i zachowania sceny. Numery — zgłoszenia z docs/history/audits/p001-p398.md. Na kodzie sprzed naprawy
// wykazują błąd (sprawdzone na 0.204.7, commit 10f977a). Pętla klatek świata: pages.mjs.
import { copy } from './env.mjs';

// atrapa Web Audio: węzły z parametrami, które pamiętają ostatnią wartość; ctx.gains — wszystkie GainNode po kolei
export function fakeAudio() {
  const param = (v = 0) => ({ value: v, setTargetAtTime(x) { this.value = x; }, setValueAtTime(x) { this.value = x; }, linearRampToValueAtTime(x) { this.value = x; }, exponentialRampToValueAtTime(x) { this.value = x; }, cancelScheduledValues() {}, setValueCurveAtTime() {} });
  const node = (type) => new Proxy({ type, started: 0, stopped: 0 }, { get(t, k) { if (k in t || typeof k !== 'string') return t[k]; if (/^(connect|disconnect|setPeriodicWave|setPosition|setOrientation|addEventListener)$/.test(k)) return () => {}; if (k === 'start') return () => { t.started++; }; if (k === 'stop') return () => { t.stopped++; }; return (t[k] = param(k === 'gain' ? 1 : 0)); } });
  return class { constructor() { this.gains = []; this.sampleRate = 48000; this.currentTime = 0; this.state = 'running'; this.destination = node('out'); this.listener = node('listener'); }
    resume() { return Promise.resolve(); } createBuffer(c, n) { const d = new Float32Array(n); return { getChannelData: () => d, duration: n / 48000, length: n }; } createPeriodicWave() { return {}; }
    createMediaStreamDestination() { return node('dest'); } };
}
export const withNodes = (C) => { const make = (type) => function () { const n = new C().destination; n.type = type; if (type === 'Gain') this.gains.push(n); return n; }; for (const k of ['Gain', 'Oscillator', 'BufferSource', 'BiquadFilter', 'Panner', 'StereoPanner', 'DynamicsCompressor', 'Analyser', 'WaveShaper', 'Delay', 'Convolver', 'ConstantSource', 'ChannelMerger', 'ChannelSplitter', 'IIRFilter']) C.prototype['create' + k] = make(k); return C; };

export default async function tests(env) {
  const { imp, THREE, V3, root } = env;
  const { createMerging } = await imp('js/engine/merging.js'), { createInstancing } = await imp('js/engine/instancing.js');
  const box = () => new THREE.BoxGeometry(1, 1, 1), std = (o = {}) => new THREE.MeshStandardMaterial({ color: 0x808080, ...o });
  // dwie siatki w jednym modelu, po sklejeniu; proxy() — widoczna siatka zastępcza
  const pair = (ma, mb = ma, set = () => {}) => {
    const scene = new THREE.Scene(), g = new THREE.Group(), a = new THREE.Mesh(box(), ma), b = new THREE.Mesh(box(), mb); b.position.x = 3; g.add(a, b); scene.add(g); set(a, b);
    const m = createMerging(scene); m.add(g); const up = (n = 1, dt) => { for (let i = 0; i < n; i++) { scene.updateMatrixWorld(); m.update(dt); } }; up(3);
    return { scene, g, a, b, m, up, proxy: () => g.children.find((x) => x.userData.mergedProxy) };
  };
  const inst = (make, set = () => {}) => {
    const scene = new THREE.Scene(), I = createInstancing(scene), geo = box(), mat = std(), gs = Array.from({ length: 2 }, (_, i) => { const g = new THREE.Group(), m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); g.position.x = i * 3; scene.add(g); return g; });
    set(gs.map((g) => g.children[0])); gs.forEach((g) => I.add(g)); I.update(); const ims = () => scene.children.find((x) => x.name === 'instances').children.filter((x) => x.isInstancedMesh && x.count > 0);
    return { scene, I, gs, m: gs.map((g) => g.children[0]), ims };
  };
  const setAudio = () => { if (!globalThis.AudioContext) { globalThis.AudioContext = withNodes(fakeAudio()); } };
  const weather = async (asset) => { const { createSceneWeather } = await imp('js/scene/weather.js'), out = []; const w = createSceneWeather((p) => out.push(p), { get: () => asset }); w.start({ light: 'x' }); return { w, out }; };
  const cyc = (o = {}) => ({ weather: 'fair', cycle: { on: true, seed: 42, ...o } }), line = (w) => w.upcoming(6).map((x) => x.weather + Math.round(x.at)).join(' ');

  return [
    { id: 'P-41', name: 'zmiana normalnych części wyjmuje ją ze sklejonej siatki', run(t) {
      const p = pair(std()); t.ok(!!p.proxy(), 'sklejone'); const n = p.a.geometry.attributes.normal; n.setX(0, 0.25); n.needsUpdate = true; p.up(2); t.ok(!p.proxy() && p.a.layers.mask === 1, 'część rysuje się sama');
    } },
    { id: 'P-41b', name: 'siatka bez wierzchołków (pusta zaprawa placu budowy) nie przerywa sklejania', run(t) {
      const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BufferGeometry(), std()), new THREE.Mesh(box(), std())); const s = new THREE.Scene(); s.add(g); const m = createMerging(s); let e = null; try { m.add(g); m.update(); } catch (x) { e = x; } t.ok(!e, e ? e.message : 'bez wyjątku');
    } },
    { id: 'P-43', name: 'sklejona siatka zostaje na warstwie części', run(t) {
      const p = pair(std(), undefined, (a, b) => { a.layers.set(4); b.layers.set(4); }); t.ok(p.proxy() && p.proxy().layers.mask === 16, `maska ${p.proxy() && p.proxy().layers.mask}`);
      p.a.layers.enable(5); p.up(2); t.ok(!p.proxy() && p.a.layers.mask === 48, `po zmianie w grze: ${p.a.layers.mask}`);
    } },
    { id: 'P-211', name: 'różny test głębokości, alphaHash albo przezroczystość nie sklejają się (też P-212, P-357)', run(t) {
      t.ok(!pair(std({ depthFunc: THREE.LessDepth }), std({ depthFunc: THREE.AlwaysDepth })).proxy(), 'depthFunc'); t.ok(!pair(std(), std({ alphaHash: true })).proxy(), 'alphaHash'); t.ok(!!pair(std(), std()).proxy(), 'jednakowe się sklejają');
      const p = pair(std(), std()); p.a.material.transparent = true; p.up(2); t.ok(!p.proxy(), 'przezroczystość włączona później');
    } },
    { id: 'P-358', name: 'ruchoma część wraca do sklejenia po 3 s, nie po liczbie klatek', run(t) {
      const back = (dt) => { const p = pair(std()); p.a.position.y = 1; p.up(1, dt); let n = 0; while (!p.proxy() && n < 1000) { p.up(1, dt); n++; } return n * dt; }, a = back(1 / 30), b = back(1 / 120); t.ok(Math.abs(a - 3) < 0.15 && Math.abs(b - 3) < 0.15, `${a.toFixed(2)} s i ${b.toFixed(2)} s`);
    } },
    { id: 'P-42', name: 'część ukryta przez model znika też z instancji', run(t) {
      const q = inst(); t.ok(q.ims()[0].count === 2, 'dwie kopie'); q.m[0].visible = false; q.I.update(); t.ok(q.ims()[0].count === 1, `po ukryciu ${q.ims()[0].count}`); q.m[0].material = std(); q.I.update(); t.ok(q.m[0].visible === false, 'inny materiał jej nie pokazuje'); q.m[0].visible = true; q.I.update(); t.ok(q.m[0].layers.mask === 1, 'pokazana rysuje się sama');
      const rc = new THREE.Raycaster(new THREE.Vector3(3, 0, 5), new THREE.Vector3(0, 0, -1)), h = rc.intersectObject(q.gs[1], true)[0]; t.ok(h && h.object === q.m[1], 'promień trafia oryginał');
    } },
    { id: 'P-213', name: 'instancje mają warstwy i cień swoich części (też P-359)', run(t) {
      const q = inst(null, (m) => { m[0].layers.set(4); m[1].layers.set(5); }); t.ok(q.ims().map((x) => x.layers.mask).sort().join() === '16,32', q.ims().map((x) => x.layers.mask).join());
      const s = inst(null, (m) => { m[0].userData.castShadow = false; }); t.ok(s.ims().map((x) => x.castShadow).sort().join() === 'false,true', s.ims().map((x) => x.castShadow).join());
    } },
    { id: 'P-104', name: 'grafika AUTO odzyskuje jakość przy limicie klatek, a nieudane próby są coraz rzadsze', async run(t) {
      const { createAutoGraphics } = await imp('js/render/auto-graphics.js'), real = performance.now; let now = 0; performance.now = () => now;
      try {
        const go = () => { const S = { data: { gfx: { resMode: 'auto', targetFps: 60, maxRes: 1, fpsCap: 60, preset: 'auto', autoTier: 'normal' } }, update(f) { f(S.data); } }, look = { scale: 1, setScale(s) { this.scale = s; } }; return { S, look, a: createAutoGraphics({ look, settings: S }) }; };
        const q = go(), run = (s, ms) => { for (let k = 0; k < s * 1000 / ms(q.look.scale); k++) { now += ms(q.look.scale); q.a.frame(); } };
        run(60, () => 40); const lowS = q.look.scale; run(180, () => 1000 / 60); t.ok(lowS === 0.5 && q.look.scale === 1, `skala ${lowS} → ${q.look.scale}`); t.ok(q.S.data.gfx.autoTier === 'max', `poziom ${q.S.data.gfx.autoTier}`);
        const r = go(); r.S.data.gfx.preset = 'custom'; let slow = 0; for (let k = 0; k < 60 * 600; k++) { const ms = r.look.scale > 0.75 ? 22 : 1000 / 60; if (k > 60 * 300 && ms > 20) slow++; now += ms; r.a.frame(); } t.ok(slow < 60 * 12, `wolnych klatek w drugich 5 min: ${slow}`);
      } finally { performance.now = real; }
    } },
    { id: 'P-163', name: 'promień kuli na ekranie w rzucie z góry', async run(t) {
      const { sphereOnScreen } = await imp('js/render/space-fx.js'), o = new THREE.OrthographicCamera(-20, 20, 10, -10, -100, 100), p = new THREE.PerspectiveCamera(45, 2, 0.1, 100), out = V3(); for (const c of [o, p]) { c.position.z = 20; c.updateMatrixWorld(); }
      t.ok(sphereOnScreen(o, V3(), 2, out) && Math.abs(out.z - 0.1) < 1e-6, `rzut: ${out.z}`); t.ok(sphereOnScreen(p, V3(), 2, out) && Math.abs(out.z - 2 / (20 * Math.tan(Math.PI / 8)) / 2) < 1e-6, `perspektywa: ${out.z}`);
    } },
    { id: 'P-369', name: 'dwie przestrzenie barw to dwa programy', async run(t) {
      const { THREE: G } = await imp('js/core/three-global.js'), m = () => new G.ShaderMaterial({ vertexShader: 'void main(){}', fragmentShader: 'void main(){}' }), a = m(), b = m(); b.userData.linearOutput = true; t.ok(a.customProgramCacheKey() !== b.customProgramCacheKey() && a.customProgramCacheKey() === m().customProgramCacheKey(), 'klucze');
    } },
    { id: 'P-161', name: 'papier na dwustronnym gnieździe nadal prześwieca', async run(t) {
      const { applyMaterials } = await imp('js/scene/materials.js'), { makeMaterial, PRESETS } = await imp('js/render/materials/matkit.js'), old = makeMaterial(Object.values(PRESETS)[0], { res: 16, sync: true }).material; old.side = THREE.DoubleSide;
      const m = new THREE.Mesh(box(), old); applyMaterials(m, { materials: { shell: old } }, { shell: 'preset:paper' }); const sh = { uniforms: {}, vertexShader: '', fragmentShader: '#include <lights_physical_pars_fragment>' }; m.material.onBeforeCompile(sh, null);
      t.ok(m.material !== old && m.material.side === THREE.DoubleSide && !!sh.uniforms.uTransl && sh.uniforms.uTransl.value.isVector3, `uniformy: ${Object.keys(sh.uniforms)}`);
    } },
    { id: 'P-116', name: 'na pauzie dźwignia gazu stoi', async run(t) {
      const L = {}, add = globalThis.addEventListener; globalThis.addEventListener = (n, f) => { L[n] = f; }; const { createInput } = await imp('js/engine/input.js'), i = createInput(); globalThis.addEventListener = add;
      i.reset({ throttle: [0, 1] }, 0.2); const key = (code) => L.keydown({ code, target: {}, preventDefault() {}, stopImmediatePropagation() {} }); if (i.pause) i.pause(true); key('KeyW'); key('KeyG'); const a = i.read(1); if (i.pause) i.pause(false); const b = i.read(1); t.ok(a.throttle === 0.2 && b.throttle === 0.2 && b.gear, `gaz ${a.throttle}, potem ${b.throttle}, podwozie ${b.gear}`); key('KeyW'); t.ok(i.read(0.2).throttle > 0.2, 'po wznowieniu steruje');
    } },

    { id: 'P-51', name: 'dwie doby pogody w jednym kroku i w dwóch to samo', async run(t) {
      const a = await weather(cyc()), b = await weather(cyc()); a.w.advance(172800); b.w.advance(86400); b.w.advance(86400); t.ok(line(a.w) === line(b.w), `${line(a.w)} | ${line(b.w)}`);
    } },
    { id: 'P-115', name: 'wczytana pogoda idzie dalej tak samo, także po prognozie i wymuszeniu', async run(t) {
      for (const [name, force] of [['bez czasu', (w) => w.force('storm')], ['prognoza przed', (w) => { w.upcoming(6); w.force('storm', 40); }], ['bez wymuszenia', (w) => w.upcoming(9)]]) {
        const a = await weather(cyc()); a.w.advance(100); force(a.w); a.w.advance(10); const s = copy(a.w.save()), b = await weather(cyc()); b.w.restore(s); a.w.advance(3000); b.w.advance(3000); t.ok(line(a.w) === line(b.w), `${name}: ${line(a.w)} | ${line(b.w)}`);
      }
      const c = await weather(cyc()), d = await weather(cyc()); c.w.upcoming(20); c.w.advance(900); d.w.advance(900); t.ok(line(c.w) === line(d.w), 'prognoza niczego nie zmienia');
    } },
    { id: 'P-125', name: 'wymuszenie z przyszłości nie przesuwa zegara', async run(t) {
      const a = await weather(cyc()); a.w.restore({ elapsed: 3, forces: [{ t: 20, id: 'storm', s: 10 }] }); t.ok(a.w.elapsed === 3 && a.w.now.to !== 'storm', `${a.w.elapsed} s, do ${a.w.now.to}`);
    } },
    { id: 'P-126', name: 'odrzucone wymuszenie nie włącza cyklu', async run(t) {
      const a = await weather({ weather: 'fair', cycle: { on: false } }); let e = 0; for (const x of [['nope'], ['storm', 1e9]]) { try { a.w.force(...x); } catch { e++; } } t.ok(e === 2 && !a.w.on, `błędy ${e}, włączony ${a.w.on}`); a.w.force('storm', 5); t.ok(a.w.on, 'dobre włącza');
    } },
    { id: 'P-186', name: 'cyklon z zasobu mówi scenie, że trwa', async run(t) {
      const a = await weather({ weather: 'storm', cyclone: { on: true, category: 3 } }); a.w.frame(0.6); t.ok(a.out.every((p) => p.cyclone && p.cyclone.on === true), a.out.map((p) => p.cyclone && p.cyclone.on).join());
    } },

    { id: 'P-221', name: 'dźwięk zachowania: brak klucza cichnie, inny dźwięk to nowy generator, głośność raz (też P-255, P-256)', async run(t) {
      setAudio(); const { createSceneSounds } = await imp('js/scene/sounds.js'), { mixer } = await imp('js/audio/mixer.js'), G = mixer().ctx.gains; let now = null;
      const S = createSceneSounds({ positionOf: () => [0, 0, 0] }); S.start([], [{ id: 'x', obj: { id: 'a', name: 'A' }, run: { sound: () => now } }]);
      const frame = (d) => { now = d; const n = G.length; S.frame(); return G.slice(n); }, loop = (sound) => ({ loops: [{ key: 'a', sound, params: {}, level: 0.7 }] });
      const g = frame(loop('wind'))[0]; t.ok(g.gain.value > 0.6, `gra ${g.gain.value}`); frame({ loops: [] }); t.ok(g.gain.value === 0, `bez klucza ${g.gain.value}`); frame(loop('wind')); t.ok(g.gain.value > 0.6, 'wraca'); frame(null); t.ok(g.gain.value === 0, `null: ${g.gain.value}`);
      frame(loop('wind')); const fresh = frame(loop('hum')); t.ok(fresh.length > 0 && g.gain.value === 0, `nowych węzłów ${fresh.length}, stary ${g.gain.value}`);
      const shot = frame({ shots: [{ sound: 'impact', params: {}, gain: 0.5 }] })[0]; t.ok(shot.gain.value === 0.5, `jednorazowy ${shot.gain.value}`); S.stop();
    } },
    { id: 'P-264', name: 'źródło, które nie ruszyło, nie zatrzymuje reszty; tło bez dźwięków to nie źródło (też P-265)', async run(t) {
      setAudio(); const { createSceneSounds, soundOf, rangeOf } = await imp('js/scene/sounds.js'), { mixer } = await imp('js/audio/mixer.js'), G = mixer().ctx.gains, A = { bad: { layers: [{ sound: 'nope' }] } }, get = (k, n) => (k === 'ambience' ? A[n] || null : null);
      let calls = 0, bad = false; const ctx = mixer().ctx, own = ctx.createGain; ctx.createGain = function () { if (bad) { bad = false; throw new Error('x'); } return own.call(this); };
      const S = createSceneSounds({ get, positionOf: (id) => { calls++; bad = id === 'b'; return [0, 0, 0]; } }), n = G.length; let e = null; try { S.start([{ id: 'a', name: 'a', sound: 'wind' }, { id: 'b', name: 'b', sound: 'wind' }, { id: 'c', name: 'c', sound: 'wind' }], []); } catch (x) { e = x; } delete ctx.createGain;
      t.ok(calls === 3 && !e, `źródeł ${calls}, ${e ? 'wyjątek ' + e.message : 'bez wyjątku'}, węzłów ${G.length - n}`); S.stop(); t.ok(!soundOf('bad', get) && rangeOf({ sound: 'bad' }, get) == null, 'tło o nieznanym dźwięku');
    } },
    { id: 'P-87', name: 'zatrzymana muzyka nie wraca muzyką akcji', async run(t) {
      const { createSceneMusic } = await imp('js/scene/music.js'), src = String(createSceneMusic); globalThis.MusicKit ||= null;
      const { MusicKit } = await imp('js/audio/musickit/musickit.js').catch(() => ({})), K = MusicKit || window.MusicKit, own = K.create; let made = 0; K.create = () => { made++; return { start() {}, stop() {}, dispose() {} }; }; setAudio();
      try { const m = createSceneMusic({ get: () => null }); m.start({ music: '', musicAction: 'mood:' + Object.keys(K.PRESETS)[0] }); m.stop(); m.action(); t.ok(made === 0 && m.now !== 'action', `utworzone ${made}, gra ${m.now || '—'}${src ? '' : ''}`); } finally { K.create = own; }
    } },

    { id: 'P-07', name: 'przeskalowany Strandbeest stoi na gruncie, który widać', async run(t) {
      const { buildStrandbeestPrefab, strandbeestBehavior } = await imp('js/scene/strandbeest.js'), low = (s, slope) => {
        const b = buildStrandbeestPrefab(); b.root.scale.setScalar(s); b.root.updateMatrixWorld(true); const run = strandbeestBehavior.create({}, { root: b.root, kit: b.kit }, { terrainAt: (x) => x * slope, weatherWind: (o) => { o[0] = 12 * Math.sqrt(s); o[1] = o[2] = 0; } }), x0 = b.root.position.x;
        for (let i = 0; i < 240; i++) run.step(1 / 60); b.root.updateMatrixWorld(true); let gap = Infinity; const p = V3(); b.root.traverse((m) => { if (!m.isMesh) return; const a = m.geometry.attributes.position, n = Math.max(1, Math.floor(a.count / 200)); for (let i = 0; i < a.count; i += n) { p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); gap = Math.min(gap, (p.y - p.x * slope) / s); } }); return { gap, dist: b.root.position.x - x0, pin: run.info().gap / s };
      };
      const a = low(1, 0.05), b = low(2, 0.05); t.ok(Math.abs(b.gap - a.gap) < 0.04, `najniższy punkt nad gruntem (w jednostkach modelu): ×1 ${a.gap.toFixed(3)}, ×2 ${b.gap.toFixed(3)}`); t.ok(Number.isFinite(b.dist) && b.pin < 0.02, `droga ×1 ${a.dist.toFixed(2)} m, ×2 ${b.dist.toFixed(2)} m, rozjazd sworzni ${b.pin.toFixed(4)}`);
    } },
    { id: 'P-72', name: 'zapis z zerowym obrotem bryły jest odrzucony, a sygnał marszu wraca od razu (też P-73)', async run(t) {
      const { buildStrandbeestPrefab, strandbeestBehavior } = await imp('js/scene/strandbeest.js'), make = () => { const b = buildStrandbeestPrefab(); return strandbeestBehavior.create({}, { root: b.root, kit: b.kit }, { weatherWind: (o) => { o[0] = 14; o[1] = o[2] = 0; } }); };
      const a = make(); let on = false; for (let i = 0; i < 1200 && !on; i++) { a.step(1 / 60); on = a.signals().walking; } const s = copy(a.save()), b = make(); b.load(s); t.ok(on && b.signals().walking, `marsz przed zapisem ${on}, po wczytaniu ${b.signals().walking}`);
      const bad = copy(s); bad.b[3].splice(3, 4, 0, 0, 0, 0); const c = make(); c.load(bad); c.step(1 / 60); t.ok(c.save().b.flat().every(Number.isFinite), 'liczby skończone');
    } },
    { id: 'P-15', name: 'Pascaline: zerowanie zabiera rysik z gestu myszy', async run(t) {
      const { buildPascalinePrefab, pascalineBehavior } = await imp('js/scene/pascaline.js'), b = buildPascalinePrefab(), run = pascalineBehavior.create({}, { root: b.root, kit: b.kit }, {}); b.root.updateMatrixWorld(true);
      const cx = b.kit.model.info.Xc[0], ray = (x) => [new THREE.Vector3(x, 1, 0).applyMatrix4(b.root.matrixWorld), V3(0, -1, 0)], m = b.root; let ok = false; m.traverse((o) => { if (!ok && o.children.length) ok = true; });
      const down = run.pointer('down', ...ray(cx)); run.act('zero'); const moved = run.pointer('move', ...ray(cx + 0.01)), up = run.pointer('up'); t.ok(down === true && !moved && !up, `wciśnięcie ${down}, ruch po zerowaniu ${moved}, puszczenie ${up}`);
    } },
    { id: 'P-181', name: 'jednostka do połowy nad brzegiem nie traci całej wyporności', async run(t) {
      const { createCraft, craftDef } = await imp('js/behaviors/water/craft.js'), ay = (surface) => { const c = createCraft(craftDef({ length: 8, width: 3, height: 2 })); c.step(0.01, {}, { surface }); return c.state.vy / 0.01; }, all = ay(() => 0), none = ay(() => null), half = ay((x, z) => (z > 0 ? 0 : null)); t.ok(Math.abs(all) < 0.2 && none < -9 && half < -2 && half > -8, `woda ${all.toFixed(1)}, połowa ${half.toFixed(1)}, bez wody ${none.toFixed(1)} m/s²`);
    } },
    { id: 'P-185', name: 'samolot na płaskowyżu stoi na ziemi', async run(t) {
      const { BEHAVIORS } = await imp('js/scene/behaviors.js'), { PREFABS } = await imp('js/scene/prefabs.js'), p = PREFABS.find((x) => x.id === 'air/spitfire'), b = p.build({}), go = (y, g) => { const r = BEHAVIORS.flight.create({ pos: [0, y, 0], rot: [0, 0, 0], prefab: p.id }, { root: b.root, kit: b.kit }, { groundAt: () => g }); const v0 = Math.hypot(...r.state.v); r.step(1 / 60, {}); return { v0, crashed: r.hud().crashed, y: r.state.p[1] }; };
      const a = go(13.7, 12), c = go(60, 12); t.ok(a.v0 === 0 && !a.crashed && a.y > 12.5, JSON.stringify(a)); t.ok(c.v0 > 30, `w powietrzu ${c.v0.toFixed(0)} m/s`);
    } },
    { id: 'P-08', name: 'cięcie kamienia od nowa: krople znikają też z obrazu', async run(t) {
      globalThis.document.documentElement ||= { lang: 'en' }; const { buildStoneCutPrefab, stoneCutBehavior } = await imp('js/scene/stone-cut.js'), b = buildStoneCutPrefab(); b.root.updateMatrixWorld(true); const r = stoneCutBehavior.create({}, { root: b.root, kit: b.kit }, {});
      const seen = () => { const a = b.kit.drops.instanceMatrix.array; let n = 0; for (let i = 0; i < a.length; i += 16) if (a[i]) n++; return n; }; let n = 0; for (let i = 0; i < 1200 && n < 3; i++) { r.step(1 / 60, {}, i / 60); n = seen(); } r.act('restart'); t.ok(n > 0 && seen() === 0, `kropel na obrazie ${n}, od nowa ${seen()}`);
    } },
    { id: 'P-12', name: 'roślina z DNA: czekający dostają też błąd i usunięcie', async run(t) {
      const W = globalThis.Worker; let w = null; globalThis.Worker = class { constructor() { w = this; } postMessage() {} terminate() {} };
      try {
        const { buildDnaPlant, DNA_DEFAULT } = await imp('js/scene/genetics.js'), got = [], a = buildDnaPlant(DNA_DEFAULT); a.kit.onReady((k, e) => got.push(e)); w.onmessage({ data: { error: 'bum' } }); a.kit.onReady((k, e) => got.push(e)); const b = buildDnaPlant(DNA_DEFAULT); b.kit.onReady((k, e) => got.push(e)); b.dispose(); t.ok(got.join() === 'bum,bum,removed', got.join() || 'nikt nie dostał wyniku');
      } finally { globalThis.Worker = W; }
    } },
    { id: 'P-75', name: 'trąba pamięta zjedzone drzewa po obiekcie, nie po miejscu na liście', async run(t) {
      const { createTornadoPlayer } = await imp('js/behaviors/land/tornado-player.js'), tr = (id) => ({ id, root: { visible: true, position: V3() }, x: 0, z: 0, h: 5, R: 1, alive: true }), go = (ids) => { const trees = ids.map(tr); return { trees, T: createTornadoPlayer({ control: {}, trees, x: 0, z: 0 }) }; };
      const a = go(['near', 'far']); a.trees[0].eaten = true; const s = copy(a.T.save()), b = go(['far', 'near']); b.T.load(s, {}); const gone = (q) => q.trees.filter((x) => !x.root.visible).map((x) => x.id).join(); t.ok(gone(b) === 'near', `ukryte: ${gone(b)}`);
      const c = go(['far', 'near']); c.T.load({ ...s, trees: [0] }, { sameScene: false }); t.ok(gone(c) === '', 'stary numer w zmienionej scenie pominięty'); const d = go(['near', 'far']); d.T.load({ ...s, trees: [0] }, { sameScene: true }); t.ok(gone(d) === 'near', 'stary numer w tej samej scenie działa');
    } },
    { id: 'P-67', name: 'wyrwane drzewo po wczytaniu jest tam, gdzie było: leży, leci albo krąży w wirze', async run(t) {
      const { createTornadoPlayer } = await imp('js/behaviors/land/tornado-player.js'), { createWorld } = await imp('js/behaviors/land/destruct/world.js');
      const go = () => { const D = createWorld(new THREE.Scene(), { chips: false }), trees = ['stoi', 'leży', 'leci', 'niesione', 'zjadane'].map((id, i) => { const root = new THREE.Object3D(); root.position.set(i * 400, 0, 0); return { id, root, x: i * 400, z: 0, h: 5, R: 1, alive: true }; }), T = createTornadoPlayer({ control: { drive() {}, step: () => ({ top: 50 }), release() {} }, destruct: D, trees, x: -900, z: 0 }); return { D, trees, T }; };
      const a = go(), at = (id) => a.trees.find((x) => x.id === id), visit = (id, V) => { a.T.P.V = V; a.T.P.R = 1.2 + Math.cbrt(V); a.T.P.x = at(id).x; a.T.P.held.length = 0; a.T.step(1 / 60, [0, 0]); };
      visit('leży', 1); a.T.P.held.length = 0; const lies = at('leży').body; lies.p.set(410, 0.5, 7); lies.q.set(0, 0, Math.SQRT1_2, Math.SQRT1_2); lies.state = 'sleep';
      visit('leci', 1); a.T.P.held.length = 0; const flies = at('leci').body; flies.state = 'active'; flies.v.set(3, 4, 5); flies.p.set(820, 9, 0);
      visit('niesione', 1); const kept = a.T.P.held.slice(); a.T.P.x = at('zjadane').x; a.T.P.V = 30; a.T.P.R = 4.3; a.T.P.held.length = 0; a.T.step(1 / 60, [0, 0]); a.T.P.held.push(...kept.filter((x) => x.ref === at('niesione').body)); const s = copy(a.T.save({}));
      const b = go(); b.T.load(s, {}); b.D.sync(); const of = (id) => b.trees.find((x) => x.id === id), n = (x) => x.toArray().map((v) => +v.toFixed(2)).join(' ');
      t.ok(of('stoi').alive && !of('stoi').body, 'stojące stoi'); t.ok(of('leży').body && of('leży').body.state === 'sleep' && n(of('leży').body.p) === '410 0.5 7' && Math.abs(of('leży').root.quaternion.z) > 0.7, `leży: ${of('leży').body ? n(of('leży').body.p) : 'stoi z powrotem'}`);
      t.ok(of('leci').body && n(of('leci').body.v) === '3 4 5', `leci: ${of('leci').body ? n(of('leci').body.v) : 'stoi z powrotem'}`); t.ok(b.T.P.held.length === 1 && b.T.P.held[0].ref === of('niesione').body, `w wirze ${b.T.P.held.length}`); t.ok(b.T.P.eating.some((x) => x.ref === of('zjadane').body), `zjadane ${b.T.P.eating.length}`);
      const c = go(); c.T.load({ ...s, up: [null, 5, { t: 'leży' }, { t: 'leci', p: [1e99, 0, 0], q: [0, 0, 0, 0], v: [], w: 'x' }] }, {}); t.ok(c.trees.every((x) => x.alive), 'popsute wpisy pominięte');
    } },
    { id: 'P-50', name: 'zmiana narzędzia kończy pociągnięcie po murze', async run(t) {
      const { buildBuildingSite, buildingBehavior } = await imp('js/scene/building.js').then((m) => ({ ...m, buildBuildingSite: Object.values(m).find((f) => typeof f === 'function') })), b = buildBuildingSite({}), run = buildingBehavior.create({}, { root: b.root, kit: b.kit }, {}); b.root.updateMatrixWorld(true);
      const now = performance.now; let ms = 1000; performance.now = () => (ms += 50); const o = V3(0.05, 3, 0.05), d = V3(0, -1, 0); let dn = null, used = 0; try { run.act('apply'); dn = run.pointer('down', o, d); run.act('brick'); const own = o.clone; o.clone = () => { used++; return own.call(o); }; run.pointer('move', o, d); } finally { performance.now = now; } t.ok(dn === true && used === 0, `wciśnięcie ${dn}, ruch po zmianie narzędzia ${used ? 'poszedł do nowego' : 'pominięty'}`);
    } },
  ];
}
