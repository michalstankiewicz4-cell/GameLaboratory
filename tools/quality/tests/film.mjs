// Próby naprawionych błędów: film — klatki kluczowe, montaż, scenariusz, nagrywanie, ścieżka dźwiękowa, galeria nagrań.
// Numery — zgłoszenia z docs/history/audits/p001-p398.md. Na kodzie sprzed naprawy wykazują błąd (sprawdzone na 0.204.8, commit 912d509).
// Studio, kamera i player w przeglądarce: pages.mjs.
import { copy } from './env.mjs';

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const caught = async (fn) => { try { return { v: await fn() }; } catch (e) { return { e }; } };
// WebCodecs: co zakodowano, co zamknięto; bad — nazwa kroku, który rzuca
function codecs({ bad = '', audio = true } = {}) {
  const log = { video: null, audio: null, frames: [], data: [], drawn: 0 }, can = (c) => ({ supported: true, config: c });
  const item = (list) => class { constructor(_, o) { this.o = o || _; this.closed = false; list.push(this); } close() { this.closed = true; } };
  const enc = (kind) => class {
    constructor() { this.state = 'configured'; this.encodeQueueSize = 0; log[kind] = this; }
    static async isConfigSupported(c) { return kind === 'audio' && !audio ? { supported: false } : can(c); }
    configure() {} encode() { if (bad === kind + '.encode') throw new Error('encode'); } async flush() { if (bad === kind + '.flush') throw new Error('flush'); } close() { this.state = 'closed'; }
  };
  Object.assign(globalThis, { VideoEncoder: enc('video'), AudioEncoder: enc('audio'), VideoFrame: item(log.frames), AudioData: item(log.data) });
  return log;
}
const tone = { numberOfChannels: 2, sampleRate: 48000, length: 4800, getChannelData: () => new Float32Array(4800) };
// IndexedDB w pamięci: wersje, magazyny, transakcje, kursor; read — liczba rekordów z plikiem oddanych przez magazyn opisów
function memoryDb({ boom = false } = {}) {
  const st = { version: 0, stores: {}, opened: 0, closed: 0, read: 0 }, soon = (fn) => setTimeout(fn, 0);
  const handle = () => ({ objectStoreNames: { contains: (n) => n in st.stores }, createObjectStore(n) { st.stores[n] = { rows: new Map(), next: 1 }; return store(n, tx()); }, close() { st.closed++; },
    transaction() { if (boom) throw new Error('transaction'); return tx(); } });
  const tx = () => { const t = { left: 0, objectStore: (n) => store(n, t) }; soon(() => { if (!t.left && t.oncomplete) t.oncomplete(); }); return t; };
  const req = (t, fn) => { const q = {}; t.left++; soon(() => { q.result = fn(); if (q.onsuccess) q.onsuccess(); if (!--t.left) soon(() => { if (!t.left && t.oncomplete) { const f = t.oncomplete; t.oncomplete = null; f(); } }); }); return q; };
  const store = (n, t) => { const S = st.stores[n], seen = (r) => { if (r && r.blob) st.read++; return r; }; return {
    add: (v) => req(t, () => { const id = S.next++; S.rows.set(id, { ...v, id }); return id; }), put: (v, k) => req(t, () => { S.rows.set(k ?? v.id, v); return k ?? v.id; }), get: (id) => req(t, () => seen(S.rows.get(id))), delete: (id) => req(t, () => { S.rows.delete(id); }),
    getAll: () => req(t, () => [...S.rows.values()].map(seen)),
    openCursor() { const keys = [...S.rows.keys()], q = {}; let i = -1; t.left++; const step = () => soon(() => { i++; q.result = i < keys.length ? { value: S.rows.get(keys[i]), update: (v) => { S.rows.set(keys[i], v); }, continue: step } : null; q.onsuccess(); if (!q.result) { t.left--; soon(() => { if (t.oncomplete) t.oncomplete(); }); } }); step(); return q; } }; };
  globalThis.indexedDB = { open(name, version) { const r = {}; soon(() => { st.opened++; const db = handle(); r.result = db; if (version > st.version) { const t = tx(); r.transaction = t; r.onupgradeneeded(); st.version = version; const wait = () => (t.left ? soon(wait) : r.onsuccess()); soon(wait); } else r.onsuccess(); }); return r; } };
  return st;
}
// OfflineAudioContext, który staje na suspend i kończy dopiero po wznowieniu każdego kroku; starts — odegrane bufory
function offline({ refuse = false } = {}) {
  const log = { resumed: 0, starts: [] }, par = () => new Proxy({ value: 0 }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  const node = () => ({ gain: par(), pan: par(), threshold: par(), knee: par(), ratio: par(), attack: par(), release: par(), playbackRate: par(), connect() {}, disconnect() {}, start(...a) { log.starts.push(a); }, stop() {} });
  globalThis.OfflineAudioContext = class {
    constructor(c, n, sr) { this.length = n; this.sampleRate = sr; this.destination = node(); this.stops = []; }
    createDynamicsCompressor() { return node(); } createGain() { return node(); } createStereoPanner() { return node(); } createBufferSource() { return node(); } createBuffer() { return { copyToChannel() {} }; }
    suspend(t) { return refuse ? Promise.reject(new Error('suspend')) : new Promise((ok) => { this.stops.push(ok); }); }
    resume() { log.resumed++; if (this.go) this.go(); return Promise.resolve(); }
    async startRendering() { await new Promise((ok) => setTimeout(ok, 5)); for (const ok of this.stops) await new Promise((go) => { this.go = go; ok(); }); return 'gotowe'; }
  };
  return log;
}

export default async function tests(env) {
  const { imp, THREE } = env;
  const A = await imp('js/render/film/anim.js'), E = await imp('js/render/film/edit.js'), tr = (ease, ...k) => ({ ease, keys: k.map(([t, v]) => ({ t, v })) });
  const shot = (o) => E.normalizeProject({ shots: [o] }).shots[0];
  const { recordMovie } = await imp('js/render/film/record.js'), rec = (o = {}) => recordMovie({ width: 64, height: 64, fps: 10, frames: 2, drawFrame: async () => ({}), ...o });

  return [
    { id: 'P-124', name: 'pusty wpis na liście napisów nie przerywa wczytania projektu', async run(t) {
      const r = await caught(() => E.normalizeProject({ shots: [{}], titles: [null, { text: 'A' }] })); t.ok(r.v && r.v.titles.length === 2 && r.v.titles[1].text === 'A', r.e ? r.e.message : JSON.stringify(r.v.titles));
    } },
    { id: 'P-127', name: 'klucze co 1 ms są osobne zawsze albo nigdy', run(t) {
      const n = (a, b) => A.normalizeTrack(tr('linear', [a, 1], [b, 2])).keys.length; t.ok(n(0, 0.001) === n(1, 1.001) && n(2.003, 2.004) === n(0, 0.001), `kluczy: ${n(0, 0.001)}, ${n(1, 1.001)}, ${n(2.003, 2.004)}`);
      for (const a of [0, 1, 2.003]) { const x = tr('linear', [a, 1]), b = a + 0.001; t.ok((A.keyAt(x, b) >= 0) === (A.setKey(x, b, 2).keys.length === 1), `klucz ${a}: szukanie i wstawianie zgodne`); }
      t.ok(A.setKey(tr('linear', [1, 1]), 1.0002, 5).keys.length === 1, 'ta sama milisekunda — podmiana');
    } },
    { id: 'P-128', name: 'droga przy skokowej prędkości nie rośnie przed skokiem (też P-279)', run(t) {
      const s = A.integral(tr('step', [0, 0], [1, 6], [3, -2])); for (const [at, want] of [[0.999, 0], [1, 0], [1.001, 0.006], [2.5, 9], [3, 12], [4, 10]]) t.ok(near(s(at), want, 1e-9), `t = ${at}: ${s(at)} (ma być ${want})`);
      const l = A.integral(tr('linear', [0, 0], [2, 4])); t.ok(near(l(2), 4, 1e-6) && near(l(1), 1, 1e-6), 'liniowa bez zmian');
    } },
    { id: 'P-306', name: 'na końcu trasy auto nie zbiera nadmiaru drogi — po zmianie kierunku od razu rusza', run(t) {
      const at = A.travel(A.integral(tr('step', [0, 10], [2, -5])), 0, 10); for (const [q, want] of [[0.5, 5], [1, 10], [2, 10], [3, 5], [4, 0], [9, 0]]) t.ok(near(at(q), want, 0.05), `t = ${q}: ${at(q).toFixed(3)} m (ma być ${want})`);
      t.ok(at(3) === A.travel(A.integral(tr('step', [0, 10], [2, -5])), 0, 10)(3), 'ten sam wynik w dowolnej kolejności pytań');
    } },
    { id: 'P-131', name: 'krzywa przez klucze nie wychodzi poza zakres parametru', run(t) {
      const s = shot({ dur: 3, anim: { 'grade.exposure': tr('spline', [0, 3], [1, -3], [2, -3], [3, 3]), 'lens.focal': tr('spline', [0, 600], [1, 8], [2, 8], [3, 600]) } }); let lo = 9, f = 99;
      for (let x = 0; x <= 3; x += 0.05) { const o = E.shotAt(s, x); lo = Math.min(lo, o.grade.exposure); f = Math.min(f, o.lens.focal); } t.ok(lo >= -3 && f >= 8, `ekspozycja od ${lo.toFixed(2)}, ogniskowa od ${f.toFixed(1)}`);
    } },
    { id: 'P-129', name: 'przenikanie dłuższe od ujęcia kończy się razem z nim', run(t) {
      const p = E.normalizeProject({ shots: [{ dur: 4 }, { dur: 0.4, in: { type: 'dissolve', dur: 2 } }, { dur: 4 }] }), m = E.at(p, 4.399).mix; t.ok(m > 0.99, `udział ujęcia przed cięciem ${m.toFixed(3)}`);
      const q = E.normalizeProject({ shots: [{ dur: 4 }, { dur: 4, in: { type: 'dissolve', dur: 2 } }] }); t.ok(near(E.at(q, 5).mix, 0.5), 'zwykłe przenikanie bez zmian');
    } },
    { id: 'P-277', name: 'ścieżka z punktami w jednym miejscu nie przerywa klatki', async run(t) {
      const { makePath } = await imp('js/render/film/path.js'); t.ok(shot({ rig: 'path', path: [[2, 3, 4], [2, 3, 4]] }).path === null, 'bez długości — jak bez ścieżki');
      t.ok(shot({ rig: 'path', path: [[2, 3, 4], [2, 3, 4], [5, 3, 4]] }).path.length === 2, 'powtórzony punkt znika');
      const r = await caught(() => makePath([[2, 3, 4], [2, 3, 4]]).at(0).position); t.ok(r.v && [r.v.x, r.v.y, r.v.z].every(Number.isFinite), r.e ? r.e.message : JSON.stringify(r.v));
    } },
    { id: 'P-287', name: 'głos i napis kwestii tylko tam, gdzie film ją pokazuje (też P-288)', run(t) {
      const L = E.layout(E.normalizeProject({ shots: [{ dur: 2, world: 0 }, { dur: 2, world: 20 }, { dur: 2, world: 22 }] })), l = (at, end) => ({ at, text: 'Ala ma kota', plan: { end }, speech: {} }), sp = (a, b) => E.spansOf(L, a, b), cut = (x) => x.map((q) => [q.start, q.from || 0, q.dur ?? -1].map((v) => +v.toFixed(3)).join(' ')).join(' | ');
      t.ok(cut(E.lineVoices(l(1, 2), sp)) === '1 0 1', `ucięta cięciem: ${cut(E.lineVoices(l(1, 2), sp))}`); t.ok(cut(E.lineVoices(l(19, 2), sp)) === '2 1 -1', `zaczęta przed ujęciem: ${cut(E.lineVoices(l(19, 2), sp))}`);
      t.ok(cut(E.lineVoices(l(21, 2), sp)) === '3 0 -1', `przez cięcie, które ciągnie akcję — w całości: ${cut(E.lineVoices(l(21, 2), sp))}`); t.ok(!E.lineVoices(l(10, 2), sp).length, 'poza filmem — cisza');
      const s = E.lineSubtitles(L, l(1, 2), 40); t.ok(s.length === 1 && s[0].at === 1 && near(s[0].dur, 1), `napis ${JSON.stringify(s)}`);
      const R = E.layout(E.normalizeProject({ shots: [{ dur: 2, world: 0 }, { dur: 2, world: 0 }] })); t.ok(E.spansOf(R, 0.5, 1.5).length === 1, 'powtórka tej samej chwili — raz');
    } },
    { id: 'P-290', name: 'scenariusz liczy długości ujęć tak jak projekt (też P-301)', async run(t) {
      const { compileScript } = await imp('js/render/film/script.js'), go = (d) => { const r = compileScript({ shots: [{ dur: d, lens: 35 }, { dur: 3, lens: 35, title: 'T', say: [{ text: 'a', at: 0.1 }] }] }); return { r, p: E.normalizeProject(r.project) }; };
      for (const d of [0.23, 0.05, 900, 2]) { const { p, r } = go(d), L = E.layout(p); t.ok(near(p.lines[0].at, L[1].world + 0.1, 1e-6) && near(p.titles[0].at, L[1].start + 0.5, 1e-6), `dur ${d}: ujęcie 2 od ${L[1].start}, kwestia ${p.lines[0].at.toFixed(2)}`); if (d !== 2) t.ok(r.notes.some((n) => n.includes('poza zakresem')), 'jest uwaga'); }
      for (const world of [{}, { set: 'studio' }]) { const r = await caught(() => compileScript({ world, shots: Array.from({ length: 201 }, () => ({ dur: 1 })) })); t.ok(r.e && /200/.test(r.e.message), r.e ? r.e.message : 'przyjął 201 ujęć'); }
    } },
    { id: 'P-278', name: 'nagranie odrzuca zerową liczbę klatek na sekundę', async run(t) {
      for (const fps of [0, NaN, -24]) { let n = 0; codecs(); const r = await caught(() => rec({ fps, drawFrame: async () => { n++; return {}; } })); t.ok(r.e && /fps/.test(r.e.message) && !n, `fps ${fps}: ${r.e ? r.e.message : 'przyjęte'}, klatek ${n}`); }
    } },
    { id: 'P-281', name: 'po błędzie kodowania klatki, próbki i enkodery są zamknięte (też P-282)', async run(t) {
      for (const bad of ['video.encode', 'audio.encode', 'audio.flush']) { const l = codecs({ bad }), r = await caught(() => rec({ audio: tone })); t.ok(r.e && [...l.frames, ...l.data].every((x) => x.closed) && l.video.state === 'closed' && (!l.audio || l.audio.state === 'closed'), `${bad}: otwarte klatki ${l.frames.filter((x) => !x.closed).length}, próbki ${l.data.filter((x) => !x.closed).length}, dźwięk ${l.audio && l.audio.state}`); }
    } },
    { id: 'P-283', name: 'nagranie z dźwiękiem bez kodeka dźwięku mówi o tym przed pierwszą klatką', async run(t) {
      let n = 0; codecs({ audio: false }); const r = await caught(() => rec({ audio: tone, drawFrame: async () => { n++; return {}; } })); t.ok(r.e && /dźwięk/.test(r.e.message) && !n, r.e ? r.e.message : `niemy plik, klatek ${n}`);
    } },
    { id: 'P-251', name: 'błąd w kroku ścieżki dźwiękowej kończy ją błędem, a nie czeka bez końca', async run(t) {
      const { renderSoundtrack } = await imp('js/render/film/sound.js'), pose = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion() }, late = () => new Promise((ok) => setTimeout(() => ok({ v: 'czeka' }), 300));
      const go = (o, listener) => { offline(o); return Promise.race([caught(() => renderSoundtrack({ duration: 0.2, listener })), late()]); };
      const a = await go({}, (x) => { if (x > 0.05) throw new Error('słuchacz'); return pose; }); t.ok(a.e && a.e.message === 'słuchacz', a.e ? a.e.message : a.v); const b = await go({ refuse: true }, () => pose); t.ok(b.e, b.e ? 'odmowa zatrzymania: ' + b.e.message : 'odmowa bez śladu');
      const c = await go({}, () => pose); t.ok(c.v === 'gotowe', 'bez błędu — jak dotąd');
      const log = offline(); await renderSoundtrack({ duration: 1, listener: () => pose, voices: [{ start: 0.2, from: 0.5, dur: 0.3, speech: { samples: new Float32Array(48000), sr: 48000 }, at: null }] }); const s = log.starts[0]; t.ok(s[0] === 0.2 && s[1] === 0.5 && near(s[2], 0.3, 0.02), `część kwestii: ${s}`);
    } },
    { id: 'P-280', name: 'błąd w podklatce oddaje poprzedni cel rysowania i nie zostawia połowy średniej', async run(t) {
      const { createShoot } = await imp('js/render/film/shoot.js'); let target = 'ekran', n = 0; const R = { getRenderTarget: () => target, setRenderTarget(x) { target = x; }, render() { if (++n === 4) throw new Error('render'); } };
      const s = createShoot(R), o = { t: 0, exposure: 0.02, samples: 8, aperture: 0, focus: 5, tanW: 1, tanH: 1, near: 0.1, far: 10, pose: () => ({ position: new THREE.Vector3(), quaternion: new THREE.Quaternion() }) }; s.resize(8, 8);
      const r = await caught(() => s.render(new THREE.Scene(), o)); t.ok(r.e && target === 'ekran' && s.count === 0, `cel ${target === 'ekran' ? 'wrócił' : 'podmieniony'}, podklatek ${s.count}`);
    } },
    { id: 'P-293', name: 'błąd warstwy napisów oddaje czyszczenie i cel rysowania', async run(t) {
      const { createComposite } = await imp('js/render/film/composite.js'); let target = 'plik'; const R = { autoClear: true, getRenderTarget: () => target, setRenderTarget(x) { target = x; }, render() { throw new Error('render'); } };
      const r = await caught(() => createComposite(R).drawOverlay()); t.ok(r.e && R.autoClear === true && target === 'plik', `autoClear ${R.autoClear}, cel ${target}`);
    } },
    { id: 'P-335', name: 'lista nagrań nie czyta plików filmów, a stara galeria przechodzi do nowej', async run(t) {
      const db = memoryDb(); db.version = 1; db.stores.films = { next: 3, rows: new Map([[1, { id: 1, name: 'stary', created: 1, size: 3, blob: 'plik1' }], [2, { id: 2, name: 'drugi', created: 2, size: 3, blob: 'plik2' }]]) };
      const { listFilms, getFilm, saveFilm, removeFilm } = await imp('js/render/film/library.js'), l = await listFilms(); t.ok(l.length === 2 && l[0].name === 'drugi' && l.every((f) => !('blob' in f)), `na liście: ${l.map((f) => f.name)}`); t.ok(db.read === 0, `opisów przeczytanych z plikiem: ${db.read}`);
      t.ok((await getFilm(1)).blob === 'plik1', 'stare nagranie z plikiem'); const id = await saveFilm({ name: 'nowy', blob: { size: 7 } }), f = await getFilm(id); t.ok(f.name === 'nowy' && f.size === 7 && f.blob.size === 7, JSON.stringify(f));
      await removeFilm(id); t.ok(!(await getFilm(id)) && (await listFilms()).length === 2, 'usunięte'); t.ok(db.opened === db.closed, `otwarć ${db.opened}, zamknięć ${db.closed}`);
    } },
    { id: 'P-289', name: 'błąd otwarcia transakcji zamyka bazę nagrań', async run(t) {
      const db = memoryDb({ boom: true }), { listFilms } = await imp('js/render/film/library.js'), r = await caught(listFilms); t.ok(r.e && db.opened === 1 && db.closed === 1, `otwarć ${db.opened}, zamknięć ${db.closed}`);
    } },
    { id: 'P-287b', name: 'przykłady filmów: każda kwestia nadal słyszana w całości', run(t) {
      const said = (l) => l.text.length / 12; for (const [k, [, p0]] of Object.entries(E.SAMPLES)) { const p = E.normalizeProject(copy(p0)), L = E.layout(p); if (!p.lines.length) continue; const bad = p.lines.filter((l) => { const s = E.spansOf(L, l.at, l.at + said(l)); return s.length !== 1 || s[0].from > 0 || s[0].dur < said(l) - 0.01; }); t.ok(!bad.length, `${k}: ${p.lines.length} kwestii, uciętych ${bad.length} ${bad.map((l) => l.text).join(' / ')}`); }
    } },
  ];
}
