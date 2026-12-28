// Próby naprawionych błędów: logika sceny — reguły gry, magazyn zapisów, zasoby, API sceny, magazyn edytora, lekarz sceny,
// szyna zdarzeń, ustawienia gracza. Numery — zgłoszenia z AUDYT_POLIGONU.md. Na kodzie sprzed naprawy wykazują błąd
// (sprawdzone na 0.204.6, commit 22f6867).
import { copy } from './env.mjs';

export default async function tests(env) {
  const { imp, quiet } = env;
  const { normalizeRules, createRuleRun } = await imp('js/scene/rules.js'), { createEvents } = await imp('js/core/events.js');
  // reguły w ruchu: go(reguły, { objects, pos, step, … }) → { r, events, log (kolejność skutków „cmd”) }
  const go = (rules, { objects = [], pos = {}, start = {}, hooks = {} } = {}) => {
    const events = createEvents(), said = [], R = normalizeRules(copy(rules));
    const r = createRuleRun(R, { events, objects: () => objects, positionOf: (id) => pos[id] || null, signal: () => false, run: (e) => { said.push(e.banner ?? e.cmd); return { ok: true }; }, log() {}, onSave: (l) => said.push('save ' + l), onNext() {}, onEnd() {}, ...hooks });
    if (start) r.start(start);
    return { R, r, events, said };
  };
  const say = (banner) => ({ cmd: 'ui', banner }), V = (o) => o.r.state().vars;
  // magazyn edytora z API; model „zbudowany” ma gniazda z slots[prefabrykat]
  const PREFABS = [{ id: 'a/one', label: 'One', family: 'a', surface: 'land', assetKind: 'rock' }, { id: 'a/two', label: 'Two', family: 'a', surface: 'land' }];
  const editor = async (more = {}) => {
    const { createStore } = await imp('editor/js/core/store.js'), { emptyScene } = await imp('js/scene/scene-data.js'), { createSceneApi } = await imp('js/scene/api.js');
    localStorage.removeItem('gameLab.scene.v1');
    const store = createStore(() => emptyScene('T')), hooks = { group: (fn) => store.group(fn), ...more };
    const api = createSceneApi({ store, prefabs: PREFABS, behaviorsFor: (id) => (id === 'a/one' ? ['spin', 'orbit'] : ['walk']), lights: ['noon'], assets: { kinds: ['rock'], list: (k) => (k === 'rock' ? ['R'] : []) }, hooks });
    return { store, api, hooks };
  };
  const box = (x, h) => ({ min: [x - h, 0, -h], max: [x + h, 2, h] });
  const doctor = async (objects, more = {}) => {
    const { checkScene } = await imp('js/scene/doctor.js'), { normalize } = await imp('js/scene/scene-data.js');
    const s = normalize({ format: 'gamelab-scene', version: 1, name: 'T', env: { surface: 'land' }, objects });
    return { s, res: checkScene(s, { prefab: (id) => PREFABS.find((p) => p.id === id), behaviorsFor: () => ['orbit'], behaviorOf: (o) => o.behavior || null, behaviorEnv: () => null, bodyRank: () => 0, lights: ['afternoon'], ...more }) };
  };

  return [
    { id: 'P-45', name: 'reguła wyzwolona skutkiem kończy się, zanim pójdą dalsze skutki pierwszej', run(t) {
      const g = go({ vars: { n: 0 }, list: [{ name: 'A', then: [{ set: 'n', value: 1 }, say('a2'), { set: 'n', value: 5 }] }, { name: 'B', when: { var: 'n', op: '==', value: 1 }, then: [say('b1'), say('b2')] }] });
      t.ok(g.said.join() === 'b1,b2,a2', g.said.join()); t.ok(V(g).n === 5, `n = ${V(g).n}`);
    } },
    { id: 'P-47', name: 'oddalenie od obiektu, którego nie ma, nie wyzwala reguły', run(t) {
      const g = go({ vars: { n: 0 }, list: [{ name: 'A', when: { far: 'S', from: 'X', dist: 5 }, then: [{ add: 'n', value: 1 }] }] }, { objects: [{ id: 's', name: 'S' }], pos: { s: [0, 0, 0] } });
      g.r.frame(0.1); t.ok(V(g).n === 0, `n = ${V(g).n}`);
    } },
    { id: 'P-52', name: 'odwołanie po id wygrywa z obiektem o takiej nazwie', run(t) {
      const g = go({ vars: { n: 0 }, list: [{ name: 'A', when: { near: 'b', to: [0, 0, 0], dist: 1 }, then: [{ add: 'n', value: 1 }] }] }, { objects: [{ id: 'a', name: 'b' }, { id: 'b', name: 'other' }], pos: { a: [50, 0, 0], b: [0, 0, 0] } });
      g.r.frame(0.1); t.ok(V(g).n === 1, `n = ${V(g).n}`);
    } },
    { id: 'P-84', name: 'opóźnienie nie zależy od podziału na klatki (też P-112)', run(t) {
      const at = (dt) => { const g = go({ vars: { n: 0 }, list: [{ name: 'A', when: { time: 1 }, then: [{ wait: 1 }, { add: 'n', value: 1 }, { wait: 1 }, { add: 'n', value: 1 }] }] }), out = []; let was = 0;
        for (let k = 1; k * dt <= 4.001; k++) { g.r.frame(dt); if (V(g).n !== was) { was = V(g).n; out.push(+(k * dt).toFixed(3)); } } return { out, n: was }; };
      const a = at(0.5), b = at(0.01); t.ok(a.out.join() === '2,3', `krok 0,5 s: ${a.out}`); t.ok(b.n === 2 && Math.abs(b.out[0] - 2) < 0.011 && Math.abs(b.out[1] - 3) < 0.011, `krok 0,01 s: ${b.out}`);
      const g = go({ vars: { n: 0 }, list: [{ name: 'A', then: [{ wait: 1 }, { add: 'n', value: 1 }, { wait: 1 }, { add: 'n', value: 1 }] }] }); g.r.frame(3); t.ok(V(g).n === 2, `jedna długa klatka: n = ${V(g).n}`);
    } },
    { id: 'P-85', name: 'po końcu gry nie idą dalsze skutki (też P-113)', run(t) {
      const list = [{ name: 'B', then: [{ wait: 1 }, say('B')] }, { name: 'A', then: [{ win: 'ok' }, say('po')] }];
      const s = go({ end: 'stop', list }); s.r.frame(2); t.ok(!s.said.length, `stop: ${s.said}`);
      const l = go({ end: 'live', list }); l.r.frame(2); t.ok(l.said.join() === 'po,B', `live: ${l.said}`);
      // czekający skutek i wygrana w tej samej chwili: liczby gry po ogłoszeniu wyniku się nie zmieniają
      const w = go({ end: 'stop', vars: { n: 0 }, list: [{ name: 'A', then: [{ wait: 0.1 }, { add: 'n', value: 1 }] }, { name: 'B', when: { time: 0.1 }, then: [{ win: 'ok' }] }] }); w.r.frame(0.1); w.r.frame(0.1); t.ok(V(w).n === 0, `wygrana w tej samej klatce: n = ${V(w).n}`);
      const n = go({ end: 'live', vars: { n: 0 }, list: [{ name: 'A', then: [{ wait: 0.1 }, { add: 'n', value: 1 }] }, { name: 'B', when: { time: 0.05 }, then: [{ next: 'engine' }] }] }); n.r.frame(0.05); n.r.frame(0.1); t.ok(V(n).n === 0, `next: n = ${V(n).n}`);
    } },
    { id: 'P-102', name: 'wybór w dialogu: tekst albo numer odpowiedzi; zamknięcie to nie wybór', run(t) {
      const g = go({ vars: { a: 0, b: 0, c: 0 }, list: [{ name: 'A', when: { choice: 'Tak' }, then: [{ add: 'a', value: 1 }] }, { name: 'B', when: { choice: '0' }, then: [{ add: 'b', value: 1 }] }, { name: 'C', when: { choice: '-1' }, then: [{ add: 'c', value: 1 }] }] });
      g.events.emit('ui', { choice: 0, text: 'Tak' }); g.events.emit('ui', { choice: -1 }); const v = V(g);
      t.ok(v.a === 1 && v.b === 1 && v.c === 0, JSON.stringify(v));
    } },
    { id: 'P-205', name: 'nazwa z dopiskiem mieści się w limicie i nie zmienia się przy następnym sprawdzeniu', run(t) {
      const n = 'x'.repeat(60), R = normalizeRules({ list: [{ name: n }, { name: n }, { name: n }].map((r) => ({ ...r, then: [say('x')] })) }), a = R.list.map((r) => r.name), b = normalizeRules({ list: copy(R.list.slice(1)) }).list.map((r) => r.name);
      t.ok(new Set(a).size === 3 && a.every((x) => x.length <= 60), a.map((x) => x.length).join()); t.ok(a.slice(1).join() === b.join(), 'po usunięciu pierwszej reszta zostaje przy swoich nazwach');
    } },
    { id: 'P-217', name: 'reguła startowa włączona przez wcześniejszą rusza raz', run(t) {
      const g = go({ vars: { n: 0 }, list: [{ name: 'A', then: [{ enable: 'B' }] }, { name: 'B', off: true, then: [{ add: 'n', value: 1 }] }] }); t.ok(V(g).n === 1, `n = ${V(g).n}`);
    } },
    { id: 'P-218', name: 'ponowny start nie podwaja słuchaczy', run(t) {
      const g = go({ vars: { n: 0 }, list: [{ name: 'A', when: { action: 'fire' }, then: [{ add: 'n', value: 1 }] }] }); g.r.start(); g.events.emit('action', { action: 'fire', object: 'x', name: 'x' }); t.ok(V(g).n === 1, `n = ${V(g).n}`);
    } },
    { id: 'P-219', name: 'reguła dodana po zapisie zostaje wyłączona, jak chce scena', run(t) {
      const A = { name: 'A', when: { time: 9 }, then: [say('a')] }, B = { name: 'B', off: true, when: { time: 9 }, then: [say('b')] };
      const saved = copy(go({ list: [A] }).r.save()), g = go({ list: [A, B] }, { start: { restore: true } }); g.r.load(saved, { sameScene: false }); t.ok(g.r.state().off.includes('B'), `wyłączone: ${g.r.state().off}`);
      const on = go({ list: [{ ...A, when: { start: true }, then: [{ enable: 'B' }] }, B] }), g2 = go(copy(on.R), { start: { restore: true } }); g2.r.load(copy(on.r.save())); t.ok(!g2.r.state().off.includes('B'), 'włączona w grze zostaje włączona');
    } },
    { id: 'P-220', name: 'zmieniona reguła nie dokańcza skutków z zapisu', run(t) {
      const mk = (x) => ({ vars: { n: 0 }, list: [{ name: 'A', then: [{ wait: 1 }, { add: 'n', value: x }] }] }), saved = copy(go(mk(1)).r.save());
      const g = go(mk(100), { start: { restore: true } }); g.r.load(saved, { sameScene: false }); g.r.frame(2); t.ok(V(g).n === 0, `zmieniona: n = ${V(g).n}`);
      const k = go(mk(1), { start: { restore: true } }); k.r.load(saved); k.r.frame(2); t.ok(V(k).n === 1, `ta sama: n = ${V(k).n}`);
    } },
    { id: 'P-95', name: 'reguła ponad limit to błąd, a wynik mówi o dodanej', async run(t) {
      const { api, store } = await editor(), r = (name) => ({ name, when: { time: 1 }, then: [say(name)] });
      api.run({ cmd: 'rules', set: { list: Array.from({ length: 199 }, (_, i) => r('R' + i)) } });
      const a = api.run({ cmd: 'rule', add: r('ostatnia') }), b = api.run({ cmd: 'rule', add: r('nadmiar') });
      t.ok(a.ok && a.rule.name === 'ostatnia', JSON.stringify(a.rule && a.rule.name)); t.ok(!b.ok && b.code === 'out-of-range', b.error || 'przyjęta'); t.ok(store.scene.rules.list.length === 200, store.scene.rules.list.length);
    } },
    { id: 'P-225', name: 'zmiana nazwy reguły przez API zmienia odwołania', async run(t) {
      const { api, store } = await editor(); api.run({ cmd: 'rules', set: { list: [{ name: 'A', then: [{ enable: 'stage 2' }] }, { name: 'Stage 2', off: true, then: [say('x')] }] } });
      const r = api.run({ cmd: 'rule', set: 'Stage 2', newName: 'Etap 2' }); t.ok(r.ok && store.scene.rules.list[0].then[0].enable === 'Etap 2', JSON.stringify(store.scene.rules.list[0].then));
    } },

    { id: 'P-54', name: 'kamera bez kierunku nie przechodzi z zapisu', async run(t) {
      const { normalizeSave } = await imp('js/scene/save.js'), c = (camera) => normalizeSave({ format: 'gamelab-save', version: 1, scene: {}, camera }).camera;
      t.ok(!c({ pos: [1, 2, 3], target: [0] }), 'zły cel'); t.ok(!c({ pos: [1, 2, 3], target: [1, 2, 3] }), 'ten sam punkt'); t.ok(c({ pos: [1, 2, 3], target: [0, 0, 0] }), 'dobra kamera zostaje');
    } },
    { id: 'P-57', name: 'zmiana nazwy sceny z uid nie gubi zapisów', async run(t) {
      const { createSaveStore, sceneKey } = await imp('js/scene/save.js'), d = (label, savedAt) => ({ format: 'gamelab-save', version: 1, scene: {}, label, savedAt });
      localStorage.setItem('gameLab.save.old~abc123.1', JSON.stringify(d('stary', '2026-01-01'))); localStorage.setItem('gameLab.save.old~abc123.02', JSON.stringify(d('dwa', '2026-01-02')));
      const s = createSaveStore(sceneKey({ name: 'New', uid: 'abc123' })), l = s.list(); t.ok(l.map((x) => x.slot + x.label).join() === '1stary,2dwa', JSON.stringify(l.map((x) => x.slot)));
      s.write('1', d('nowy', '2026-01-03')); t.ok(s.read('1').label === 'nowy' && s.list().length === 2, 'zapis zastępuje stary klucz'); s.remove('1'); s.remove('2'); t.ok(!s.list().length, 'usuwanie');
      t.ok(!createSaveStore(sceneKey({ name: 'Old' })).list().length, 'scena bez uid nie widzi cudzych');
    } },
    { id: 'P-89', name: 'przedmiot zabrany albo powtórzony nie wraca z zapisu, numery zostają', async run(t) {
      const { normalizeSave } = await imp('js/scene/save.js'), it = (o) => ({ o, p: [0, 0, 0], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0] });
      const l = normalizeSave({ format: 'gamelab-save', version: 1, scene: {}, worlds: { items: { list: [it('A'), it('B'), it('B'), it('C')], gone: ['A'] } } }).worlds.items.list;
      t.ok(l.map((x) => (x ? x.o : '-')).join('') === '-B-C', l.map((x) => (x ? x.o : '-')).join(''));
    } },
    { id: 'P-108', name: 'błąd zapisu zachowania to błąd całego zapisu', async run(t) {
      const { collectSave } = await imp('js/engine/game-save.js'), v = { isVector3: true, toArray: () => [0, 0, 0] };
      const g = { scene: { name: 'T' }, time: 0, phase: 'playing', me: null, camera: { position: v }, orbit: { target: v }, runs: [{ id: 'x', obj: { id: 'a', name: 'Zepsuty' }, run: { save() { throw new Error('bum'); } } }] };
      let e = null; try { collectSave(g); } catch (x) { e = x; } t.ok(e && /Zepsuty: bum/.test(e.message), e ? e.message : 'zapis bez stanu obiektu');
    } },
    { id: 'P-83', name: 'instalowanie zasobu nie nadpisuje zapisanego pod tą samą nazwą (też P-122)', async run(t) {
      const A = await imp('js/scene/assets.js'), long = 'n'.repeat(45); A.saveAsset('image', 'Same', { seed: 14 }); A.saveAsset('image', long, { seed: 1 });
      A.installAssets([{ kind: 'image', name: ' Same ', data: { seed: 15 } }, { kind: 'image', name: long + 'x', data: { seed: 2 } }]);
      t.ok(A.getAsset('image', 'Same').seed === 14 && A.getAsset('image', long).seed === 1, 'zapisane zostają'); t.ok((A.getAsset('image', ' Same ') || {}).seed === 14, 'odczyt pod nazwą sprzed przycięcia'); A.removeAsset('image', 'Same '); t.ok(!A.getAsset('image', 'Same'), 'usuwanie');
    } },

    { id: 'P-90', name: 'zamknięcie okna UI gry przez API', async run(t) {
      const shut = [], { api } = await editor({ playing: () => true, gameUI: () => ({ def: { windows: [{ id: 'shop' }] }, close: (n) => shut.push(n) }) });
      const a = api.run({ cmd: 'ui', close: 'shop' }), b = api.run({ cmd: 'ui', close: 'none' }); t.ok(a.ok && shut.join() === 'shop', a.error || 'zamknięte'); t.ok(!b.ok && b.code === 'unknown-choice', b.code);
    } },
    { id: 'P-91', name: 'dziennik pamięta identyfikatory z „load” w paczce', async run(t) {
      const { api } = await editor(); api.run([{ cmd: 'load', scene: { format: 'gamelab-scene', version: 1, name: 'L', objects: [{ prefab: 'a/one', name: 'O' }] } }, { cmd: 'move', name: 'O', by: [1, 0, 0] }]);
      const r = api.run({ cmd: 'replay', dry: true, data: api.run({ cmd: 'journal' }) }); t.ok(r.ok && !r.divergence, JSON.stringify(r.divergence));
    } },
    { id: 'P-92', name: 'muzyka akcji, której scena nie ma, to błąd', async run(t) {
      const { createSceneMusic } = await imp('js/scene/music.js'), m = createSceneMusic({ get: () => null }), { api } = await editor({ playing: () => true, music: { action: () => m.action(), play() {} } });
      const r = api.run({ cmd: 'music', action: true }); t.ok(!r.ok && r.code === 'not-available', r.ok ? 'sukces bez muzyki' : r.code);
    } },
    { id: 'P-201', name: 'odtworzenie dziennika czeka na koniec gry', async run(t) {
      let on = false; const { api, store } = await editor({ playing: () => on }); const j = api.run({ cmd: 'journal' }); api.run({ cmd: 'new', name: 'Teraz' }); on = true;
      const r = api.run({ cmd: 'replay', data: j }); t.ok(!r.ok && r.code === 'scene-playing' && store.scene.name === 'Teraz', `${r.code || 'ok'}, scena ${store.scene.name}`);
    } },
    { id: 'P-202', name: 'wynik polecenia to kopia', async run(t) {
      const { api, store } = await editor(), r = api.run({ cmd: 'add', prefab: 'a/one', pos: [1, 0, 0] }); r.object.pos[0] = 42; t.ok(store.scene.objects[0].pos[0] === 1, store.scene.objects[0].pos[0]);
    } },
    { id: 'P-203', name: 'gniazda materiałów nowego obiektu: nieznane, dopóki modelu nie ma, potem mówi o nich lekarz', async run(t) {
      const { api } = await editor({ materialSlots: () => null }), a = api.run({ cmd: 'add', prefab: 'a/one', materials: { typo: 'preset:paper' } }); t.ok(a.ok && (a.unchecked || []).includes('materials'), JSON.stringify(a.unchecked));
      const { res } = await doctor([{ id: 'o', prefab: 'a/one', materials: { typo: 'preset:paper' } }], { slotsOf: () => ['shell'] }), q = res.issues.find((x) => x.code === 'material-slot'); t.ok(q && q.fix.materials.typo === '', q ? q.text : 'bez zgłoszenia');
      const e = await editor({ materialSlots: () => ['shell'] }); e.store.add('a/one', 'O', [0, 0, 0], 'o'); e.store.update('o', { materials: { typo: 'preset:paper' } });
      t.ok(!e.api.run({ cmd: 'set', id: 'o', materials: { other: 'preset:paper' } }).ok, 'zbudowany: nieznane gniazdo to błąd'); if (q) t.ok(e.api.run(q.fix).ok && !e.store.scene.objects[0].materials, 'poprawka lekarza działa');
    } },
    { id: 'P-206', name: 'więcej gniazd, niż zachowa plik sceny, to błąd', async run(t) {
      const slots = Array.from({ length: 25 }, (_, i) => 's' + i), { api, store } = await editor({ materialSlots: () => slots }); store.add('a/one', 'O', [0, 0, 0], 'o'); const m = (n) => Object.fromEntries(slots.slice(0, n).map((k) => [k, 'preset:paper']));
      const a = api.run({ cmd: 'set', id: 'o', materials: m(25) }), b = api.run({ cmd: 'set', id: 'o', materials: m(24) }); t.ok(!a.ok && a.code === 'out-of-range', a.code || 'przyjęte'); t.ok(b.ok, b.error || '24 przyjęte');
    } },
    { id: 'P-204', name: 'inny model nie zostawia ustawień poprzedniego', async run(t) {
      const { api, store } = await editor({ materialSlots: () => ['shell'] }); api.run({ cmd: 'add', id: 'o', prefab: 'a/one', behavior: 'spin', asset: 'R' }); api.run({ cmd: 'set', id: 'o', materials: { shell: 'preset:paper' } });
      const r = api.run({ cmd: 'set', id: 'o', prefab: 'a/two' }), o = store.scene.objects[0]; t.ok(r.ok && !o.behavior && !o.asset && !o.materials, JSON.stringify(o)); t.ok((r.dropped || []).join() === 'behavior,asset,materials', `dropped: ${r.dropped}`);
    } },
    { id: 'P-147', name: 'paczka samych odczytów nie rusza historii', async run(t) {
      const { api, store } = await editor(); store.add('a/one', 'O', [0, 0, 0]); store.undo(); api.run([{ cmd: 'help' }]); api.run({ commands: [{ cmd: 'prefabs' }], atomic: true }); t.ok(store.canRedo && !store.canUndo, `ponów ${store.canRedo}, cofnij ${store.canUndo}`);
      api.run([{ cmd: 'add', prefab: 'a/one' }, { cmd: 'add', prefab: 'a/one' }]); store.undo(); t.ok(!store.scene.objects.length, 'paczka ze zmianami to jeden krok');
    } },
    { id: 'P-148', name: 'słuchacze nie widzą stanu cofniętej paczki', async run(t) {
      const { api, store } = await editor(), seen = []; store.on((w) => seen.push(w + store.scene.objects.length)); const r = api.run({ commands: [{ cmd: 'add', prefab: 'a/one' }, { cmd: 'nope' }], atomic: true });
      t.ok(r.rolledBack && seen.every((x) => x.endsWith('0')), seen.join()); seen.length = 0; api.run({ commands: [{ cmd: 'add', prefab: 'a/one' }, { cmd: 'add', prefab: 'a/one' }], atomic: true }); t.ok(seen.join() === 'objects2', seen.join());
    } },

    { id: 'P-56', name: 'lekarz mówi, których obiektów nie zmierzył', async run(t) {
      const { res } = await doctor([{ id: 'a', name: 'Stary', prefab: 'a/one' }, { id: 'b', name: 'Zmieniony', prefab: 'a/one' }], { boxOf: (o) => (o.id === 'a' ? box(0, 1) : null), costOf: () => null }), q = res.issues.find((x) => x.code === 'not-built');
      t.ok(q && /Zmieniony/.test(q.text) && !/Stary/.test(q.text), q ? q.text : 'bez zgłoszenia');
    } },
    { id: 'P-145', name: 'poprawka lekarza naprawdę rozdziela obiekty', async run(t) {
      const half = { big: 10, small: 1, side: 3 }, objs = [{ id: 'big', prefab: 'a/one' }, { id: 'small', prefab: 'a/two' }, { id: 'side', prefab: 'a/two', pos: [13.5, 0, 0] }], more = { boxOf: (o) => ({ min: [o.pos[0] - half[o.id], 0, o.pos[2] - half[o.id]], max: [o.pos[0] + half[o.id], 2, o.pos[2] + half[o.id]] }) };
      const { res, s } = await doctor(objs, more), q = res.issues.find((x) => x.code === 'overlap'); t.ok(q, 'zgłoszenie'); s.objects.find((o) => o.id === q.fix.id).pos = q.fix.pos;
      const again = (await doctor(s.objects, more)).res.issues.filter((x) => x.code === 'overlap'); t.ok(!again.length, `po poprawce ${JSON.stringify(q.fix.pos)}: ${again.map((x) => x.text)}`);
    } },
    { id: 'P-146', name: 'pusta lista części nie ukrywa zderzenia', async run(t) {
      const { res } = await doctor([{ id: 'a', prefab: 'a/one' }, { id: 'b', prefab: 'a/two' }], { boxOf: () => box(0, 1), partsOf: (o) => (o.id === 'a' ? [] : null) }); t.ok(res.issues.some((x) => x.code === 'overlap'), 'zgłoszenie overlap');
    } },
    { id: 'P-207', name: 'lekarz widzi koło orbit', async run(t) {
      const o = (id, around) => ({ id, name: id.toUpperCase(), prefab: 'a/one', behavior: 'orbit', orbit: { around } }), find = async (l) => (await doctor(l)).res.issues.filter((x) => x.code === 'orbit' && /circle/.test(x.text));
      const q = await find([o('a', 'b'), o('b', 'c'), o('c', 'b')]); t.ok(q.length === 1 && /B → C → B/.test(q[0].text), q.map((x) => x.text).join() || 'bez zgłoszenia'); t.ok(!(await find([o('a', 'b'), o('b', 'c'), { id: 'c', prefab: 'a/one' }])).length, 'łańcuch bez koła jest dobry');
    } },

    { id: 'P-210', name: 'błąd dziennika nie zatrzymuje zdarzenia', async run(t) {
      let n = 0; const e = createEvents({ log() { throw new Error('x'); } }); e.on('a', () => n++); await quiet(() => { try { e.emit('a', {}); } catch { /* stary kod */ } }); t.ok(n === 1, `słuchacz: ${n}`);
    } },
    { id: 'P-222', name: 'historia zdarzeń nie zmienia się po fakcie', run(t) {
      const e = createEvents(), d = { x: 1, at: [1] }; e.emit('a', d); d.x = 2; d.at[0] = 2; e.history()[0].data.x = 3; const h = e.history()[0].data; t.ok(h.x === 1 && h.at[0] === 1 && d.x === 2, JSON.stringify(h));
    } },
    { id: 'P-273', name: 'dwa okna ustawień nie kasują sobie zmian', async run(t) {
      const { createSettings } = await imp('js/core/settings.js'), a = createSettings('t.set'), b = createSettings('t.set'); a.update((d) => { d.audio.voice = 0.15; }); b.update((d) => { d.audio.sfx = 0.25; }); b.set({ ...b.data, audio: { ...b.data.audio, ui: 0.5 } });
      const s = createSettings('t.set').data.audio; t.ok(s.voice === 0.15 && s.sfx === 0.25 && s.ui === 0.5, JSON.stringify(s));
      const set = localStorage.setItem; localStorage.setItem = () => { throw new Error('pełna'); }; b.update((d) => { d.audio.sfx = 0.7; }); b.update((d) => { d.audio.ui = 0.2; }); localStorage.setItem = set; t.ok(b.data.audio.sfx === 0.7 && b.data.audio.ui === 0.2, 'bez pamięci zmiany zostają w oknie');
    } },
    { id: 'P-329', name: 'błąd jednego odbiorcy ustawień nie zatrzymuje pozostałych', async run(t) {
      const { createSettings } = await imp('js/core/settings.js'), s = createSettings('t.set2'); let n = 0; s.onChange(() => { throw new Error('x'); }); s.onChange(() => n++); await quiet(() => { try { s.update((d) => { d.audio.master = 0.3; }); } catch { /* stary kod */ } }); t.ok(n === 1, `drugi odbiorca: ${n}`);
    } },
  ];
}
