// Próby naprawionych błędów: zapisy (gra, zniszczenia, zasoby), reguły gry, nagrywanie filmu, narzędzie poligonu. Numery —
// zgłoszenia z docs/history/audits/p001-p398.md. Na kodzie sprzed naprawy wykazują błąd (sprawdzone na 0.204.3, commit 327d9ac).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { part, copy } from './env.mjs';

export default async function tests(env) {
  const { root, imp, THREE } = env;
  return [
    { id: 'P-14', name: 'właściwości pierwiastka: odbiorca nie zmieni ich innym', async run(t) {
      const { props } = await imp('js/models/atoms/props.js'), e = props('Na'), was = JSON.stringify(e); for (const f of [() => { e.ie[0] = 1; }, () => e.ox && e.ox.push(9), () => { if (e.redox) e.redox.E = 5; }]) try { f(); } catch { /* zamrożone */ }
      t.ok(JSON.stringify(props(11)) === was, `po próbie zmiany: ie ${props(11).ie}, redox ${props(11).redox && props(11).redox.E}`); t.ok(props('Fe').ie.every(Number.isFinite), 'dane czytelne');
    } },
    { id: 'P-46', name: 'uszkodzony wpis w zapisie nie przesuwa numerów przedmiotów (też P-107)', async run(t) {
      const { normalizeSave } = await imp('js/scene/save.js'), it = (o, p) => ({ o, p, q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0] });
      const s = normalizeSave({ format: 'gamelab-save', version: 1, scene: {}, worlds: { items: { list: [it('A', [null, 0, 0]), it('B', [0, 0, 0]), it('C', [0, 0, 0])] } } }), x = s.worlds.items.list[1];
      t.ok(x && x.o === 'B', `numer 1 → ${x && x.o}`);
    } },
    { id: 'P-49', name: 'literówka w regule gry wyłącza regułę i zgłasza ją lekarz (też P-101)', async run(t) {
      const { normalizeRules, createRuleRun, checkRules } = await imp('js/scene/rules.js');
      const go = (rule) => {
        const R = normalizeRules({ vars: { keys: 0, n: 0 }, list: [{ name: 'x', then: [{ add: 'n', value: 1 }], ...rule }] });
        const r = createRuleRun(R, { objects: () => [], positionOf: () => null, signal: () => false, run: () => ({}), log() {} }); r.start();
        return { n: r.state ? (r.state().vars || r.state()).n : r.vars.n, R, bad: checkRules({ rules: R, objects: [] }).some((q) => q.level === 'error') };
      };
      for (const [name, rule] of Object.entries({ 'every: 0': { when: { every: 0 } }, 'evry: 5': { when: { evry: 5 } }, 'zły warunek': { if: [{ vra: 'keys', op: '>=', value: 1 }] } })) { const a = go(rule); t.ok(a.n === 0 && a.bad, `${name}: skutków ${a.n}, błąd u lekarza: ${a.bad}`); }
      t.ok(go({}).n === 1, 'reguła bez wyzwalacza działa na starcie, jak dotąd');
      t.ok(normalizeRules(copy(go({ when: { every: 0 } }).R)).list[0].off === true, 'po zapisie i odczycie nadal wyłączona');
    } },
    { id: 'P-48', name: 'zapis stanowiska chemii zachowuje stojaki, palnik i pokaz', async run(t) {
      const A = await imp('js/scene/assets.js'); A.saveAsset('chemistry', 't', { v: [], st: [], th: [], stir: [], racks: [{ pos: [0, 0, 0], tubes: [] }], burner: true, demo: 'x' });   // wynik sprawdza odczyt niżej
      const g = A.getAsset('chemistry', 't'); t.ok(g && ['racks', 'burner', 'demo'].every((k) => k in g), `pola: ${Object.keys(g || {}).join(' ')}`);
    } },
    { id: 'P-76', name: 'zniszczenia wracają do właściwego budynku (też P-30)', async run(t) {
      const { createWorld } = await imp('js/behaviors/land/destruct/world.js');
      const mk = (list) => { const w = createWorld(new THREE.Scene(), { chips: false }); for (const [id, x, n = 2] of list) w.addHouse({ parts: [part(0, 1, [-1]), part(1, 3, [0])].slice(0, n) }, { id, x, hidden: true }); return w; };
      const hp = (w, x) => w.buildings.find((b) => b.x === x).parts[0].hp, a = mk([['A', 0], ['B', 50]]); a.buildings[0].parts[0].hp = 0.1; a.buildings[0].volGone = 0.2; const s = copy(a.save());
      const b = mk([['B', 50], ['A', 0]]); b.load(s); t.ok(hp(b, 0) === 0.1 && hp(b, 50) > 0.1, `inna kolejność: A ${hp(b, 0)}, B ${hp(b, 50)}`);
      const c = mk([['A', 0, 1], ['B', 50]]); c.load(s); t.ok(c.buildings[0].volGone === 0 && c.buildings[0].hidden, 'inna liczba części: budynek nietknięty');
      const old = copy(s); old.b.forEach((q) => delete q.o); const d = mk([['A', 0], ['B', 50]]); t.ok(d.load(old) === true && hp(d, 0) === 0.1, 'stary zapis bez nazw budynków nadal się wczytuje');
    } },
    { id: 'P-04', name: 'nagranie filmu można przerwać także w czasie dźwięku', async run(t) {
      const { recordMovie } = await imp('js/render/film/record.js'), stop = new AbortController();
      const Enc = class { constructor() { this.state = 'configured'; this.encodeQueueSize = 0; } static async isConfigSupported(c) { return { supported: true, config: c }; } configure() {} encode() {} async flush() {} close() { this.state = 'closed'; } };
      Object.assign(globalThis, { VideoEncoder: Enc, AudioEncoder: Enc, VideoFrame: class { close() {} }, AudioData: class { close() {} } });
      let r; try { r = await recordMovie({ width: 64, height: 64, fps: 10, frames: 2, drawFrame: async () => ({}), signal: stop.signal, audio: async () => { stop.abort(); return { numberOfChannels: 2, sampleRate: 48000, length: 4800, getChannelData: () => new Float32Array(4800) }; } }); } catch (e) { r = e; }
      t.ok(r && r.name === 'AbortError', `wynik: ${(r && r.name) || 'plik MP4'}`);
    } },
    { id: 'P-19', name: 'narzędzie poligonu kopiuje obrazy bajt w bajt', async run(t) {
      const git = await imp('tools/poligon/git.js'), f = 'assets/og-image.jpg', blob = execFileSync('git', ['-C', root, 'rev-parse', 'HEAD:' + f]).toString().trim();
      const uses = /catBuf/.test(readFileSync(join(root, 'tools/poligon/actions.js'), 'utf8')), want = execFileSync('git', ['-C', root, 'cat-file', 'blob', blob], { maxBuffer: 64 << 20 });
      const got = Buffer.from(uses ? git.catBuf(root, blob) : git.cat(root, blob)); t.ok(got.equals(want), `${want.length} B → ${got.length} B`);
    } },
  ];
}
