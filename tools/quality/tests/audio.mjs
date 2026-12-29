// Próby naprawionych błędów: dźwięk — mikser, muzyka i MIDI, efekty i tła, głosy, mowa z reguł. Numery — zgłoszenia
// z docs/history/audits/p001-p398.md. Na kodzie sprzed naprawy wykazują błąd (sprawdzone na 0.204.10, commit e686622). Laboratoria
// dźwięku: pages.mjs.
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fakeAudio, withNodes } from './world.mjs';
const caught = (fn) => { try { return { v: fn() }; } catch (e) { return { e }; } };
const lcg = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export default async function tests(env) {
  const { imp, root } = env;
  const fresh = (p, tag) => import(pathToFileURL(join(root, p)).href + '?' + tag);   // moduł od nowa (mikser jest jeden na stronę)
  const audio = () => { if (!globalThis.AudioContext) globalThis.AudioContext = withNodes(fakeAudio()); return globalThis.AudioContext; };
  // zegar strony w rękach próby: zaplanowane wywołania z czasem
  const timers = async (fn) => { const st = globalThis.setTimeout, si = globalThis.setInterval, ct = globalThis.clearTimeout, q = []; globalThis.setTimeout = (f, ms = 0) => q.push({ f, ms }); globalThis.setInterval = () => 0; globalThis.clearTimeout = (id) => { if (q[id - 1]) q[id - 1].f = () => {}; }; try { return await fn(q); } finally { globalThis.setTimeout = st; globalThis.setInterval = si; globalThis.clearTimeout = ct; } };

  return [
    { id: 'P-231', name: 'mikser bez nagrywania gra dalej, a nieudany start można powtórzyć (też P-237)', async run(t) {
      const C = audio(), { mixer } = await fresh('js/audio/mixer.js', 'p231'), proto = C.prototype, d = proto.createMediaStreamDestination, cg = proto.createAnalyser; proto.createMediaStreamDestination = () => { throw new Error('próba'); };
      try { proto.createAnalyser = () => { throw new Error('graf'); }; const M = mixer(); t.ok(caught(() => M.bus('sfx')).e && !M.started, 'błąd grafu: mikser nie udaje gotowego'); proto.createAnalyser = cg; t.ok(!!caught(() => M.bus('sfx')).v && M.stream === null, 'druga próba: szyna jest, strumienia nie ma');
        const L = M.ctx.listener, at = []; for (const k of ['positionX', 'positionY', 'positionZ', 'forwardX', 'forwardY', 'forwardZ', 'upX', 'upY', 'upZ']) L[k] = { v: 0, setValueAtTime(v) { if (!Number.isFinite(v)) throw new Error('nieliczba'); this.v = v; } }; M.listen([0, 0, 9]); for (const bad of [[], [1, 2], [1, 2, NaN]]) { const e = caught(() => M.listen(bad)).e; at.push(e ? 'wyjątek' : [L.positionX.v, L.positionY.v, L.positionZ.v].join()); } t.ok(at.every((x) => x === '0,0,9'), `słuchacz po złych wektorach: ${at.join(' | ')}`); M.listen([1, 2, 3]); t.ok(L.positionZ.v === 3, 'dobry wektor działa');
      } finally { proto.createMediaStreamDestination = d; proto.createAnalyser = cg; }
    } },
    { id: 'P-86', name: 'zwolniony odtwarzacz zatrzymuje wszystkie oscylatory, a melodia MIDI zgadza się po zmianie ziarna (też P-230, P-242)', async run(t) {
      const C = audio(), MK = (await imp('js/audio/musickit/musickit.js')).MusicKit || window.MusicKit, ctx = new C(), made = [], osc = ctx.createOscillator.bind(ctx); ctx.createOscillator = () => { const o = osc(), n = { stop: 0 }; made.push(n); return new Proxy(o, { get: (q, k) => (k === 'stop' ? () => { n.stop++; } : q[k]), set: (q, k, v) => { q[k] = v; return true; } }); };
      const tempo = (b) => { for (let i = 0; i < b.length - 6; i++) if (b[i] === 0xff && b[i + 1] === 0x51) return (b[i + 3] << 16) | (b[i + 4] << 8) | b[i + 5]; return 0; }, song = Object.keys(MK.SONGS)[0];
      await timers(async (q) => { const p = MK.create({ params: { ...MK.SONGS[song].params, song }, ctx, out: ctx.createGain() }); p.start(); const n = made.length; p.dispose(); for (let i = 0; i < q.length && i < 500; i++) q[i].f(); const left = made.filter((o) => !o.stop).length; t.ok(n >= 4 && left === 0, `oscylatorów ${made.length}, bez stop(): ${left}`); });
      const base = { ...MK.DEFAULTS, ...MK.SONGS[song].params, song }; for (const [bpm, want] of [[0, null], [-5, null], [NaN, null], [120, 500000]]) { const us = tempo(MK.songMidi({ ...base, tempo: bpm })); t.ok(want ? us === want : us >= 200000 && us <= 3000000, `tempo ${bpm}: ćwierćnuta ${us} µs`); }
      // melodia grana przez odtwarzacz (sama warstwa lead): ziarno zmienione przed pierwszą nutą ma dać to samo co ustawione od początku
      const lead = async (seed, later) => { const c = new C(), hz = [], mk = c.createOscillator.bind(c); c.createOscillator = () => { const o = mk(); o.frequency = new Proxy(o.frequency, { set: (q, k, v) => { if (k === 'value' && v > 40) hz.push(Math.round(v)); q[k] = v; return true; } }); return o; }; const si = globalThis.setInterval; let tick = null;
        await timers(async () => { globalThis.setInterval = (f) => { tick = f; return 1; }; const zero = Object.fromEntries(Object.keys(base.levels).map((k) => [k, k === 'lead' ? 1 : 0])), p = MK.create({ params: { ...base, seed, warm: false, levels: zero }, ctx: c, out: c.createGain() }); c.currentTime = 0; p.start(); if (later) p.setParams({ seed: later }); hz.length = 0; for (let k = 0; k < 900; k++) { c.currentTime += 0.1; tick(); } p.dispose(); }); globalThis.setInterval = si; return hz.join(); };
      const own = await lead(802), moved = await lead(1, 802), first = await lead(1); t.ok(own.length > 20 && own === moved && own !== first, `nuty: ${own.split(',').length}, po zmianie ziarna ${moved === own ? 'te same co w MIDI' : 'inne'}`);
    } },
    { id: 'P-229', name: 'głos z formantów wymawia spółgłoski na końcu wyrazu, a reszta zostaje ta sama', async run(t) {
      const { planBabble } = await imp('js/audio/voice/voicekit.js'), k = (s) => planBabble(s, { rand: lcg(7) }).ev; const a = k('kot'), b = k('ko'); t.ok(JSON.stringify(a) !== JSON.stringify(b) && a.some((e) => e.c === 't'), `kot: ${a.map((e) => e.c || e.v || '·').join(' ')}, ko: ${b.map((e) => e.c || e.v || '·').join(' ')}`);
      const hz = (s) => k(s).filter((e) => e.k === 'v').map((e) => e.hz.toFixed(3)).join(); t.ok(hz('kot sam') === hz('ko sa'), 'wysokość samogłosek bez zmian'); t.ok(a.every((e, i) => !i || e.t >= a[i - 1].t), 'zdarzenia po kolei');
    } },
    { id: 'P-238', name: 'pauza zegara dźwięku nie odłącza mowy przed końcem; głos z regionem języka (też P-275)', async run(t) {
      const C = audio(), V = await imp('js/audio/voice/voicekit.js'); await timers(async (q) => {
        const ctx = new C(), cut = []; ctx.currentTime = 0; const s = V.say(ctx, ctx.createGain(), 'dzień dobry', { mode: 'formant', fx: { robot: 1 } }, { rand: lcg(3) }), mark = q.length; const lfo = ctx.gains; const before = lfo.length; let i = 0; for (; i < 6 && i < q.length; i++) q[i].f(); t.ok(q.length > mark, `przy zegarze 0 s sprzątanie odkłada się (${q.length - mark} razy)`);
        ctx.currentTime = s.end + 3; const n = q.length; q[n - 1].f(); t.ok(q.length === n && before === lfo.length, 'po końcu wypowiedzi sprząta raz'); s.stop(); });
      const had = globalThis.speechSynthesis, U = globalThis.SpeechSynthesisUtterance, said = []; globalThis.speechSynthesis = { getVoices: () => [{ name: 'UK', lang: 'en-GB' }, { name: 'US', lang: 'en_US' }, { name: 'PL', lang: 'pl-PL' }], speak: (u) => said.push(u) }; globalThis.SpeechSynthesisUtterance = class { constructor(x) { this.text = x; } };
      try { for (const [lang, want] of [['en-US', 'US'], ['en-GB', 'UK'], ['en-AU', 'UK'], ['pl-PL', 'PL']]) { V.speak('x', { lang }); const v = said.at(-1).voice; t.ok(v && v.name === want, `${lang}: głos ${v && v.name}`); } } finally { globalThis.speechSynthesis = had; globalThis.SpeechSynthesisUtterance = U; if (had === undefined) delete globalThis.speechSynthesis; }
    } },
    { id: 'P-249', name: 'tło: zła warstwa i poziom niczego nie zmieniają; dźwięk ciągły zaczyna się z opóźnieniem (też P-250)', async run(t) {
      audio(); const S = await imp('js/audio/sfx/sfxkit.js'), { mixer } = await imp('js/audio/mixer.js'), ctx = mixer().ctx; await timers(async (q) => {
        const a = S.ambience({ layers: [{ sound: 'wind', level: 0.5 }] }); for (const [i, v] of [[2, 0.8], [0, -1], [0, NaN], [0, 9]]) { const e = caught(() => a.set(i, v)).e; t.ok(e && /ambience/.test(e.message) && a.def.layers[0].level === 0.5, `set(${i}, ${v}): ${e ? e.message : 'przeszło'}, opis ${a.def.layers[0].level}`); } a.set(0, 0.8); t.ok(a.def.layers[0].level === 0.8, 'dobry poziom działa'); a.stop();
        const G = ctx.gains, n = G.length, at = []; const cg = ctx.createGain; ctx.createGain = function () { const g = cg.call(this), p = g.gain, f = p.setTargetAtTime; p.setTargetAtTime = function (v, when) { at.push(when); return f.apply(this, arguments); }; return g; }; ctx.currentTime = 1; const m = q.length, r = S.play('wind', { when: 30 }); ctx.createGain = cg; const off = q.slice(m).map((x) => x.ms); t.ok(r.end === 35 && off.includes(34000) && at.includes(31), `koniec ${r.end} s, zatrzymanie po ${off} ms, wejście w ${at.slice(0, 3)} s`); r.handle.stop(); ctx.currentTime = 0; });
    } },
    { id: 'P-266', name: 'mowa: minus, zera po przecinku, długie liczby i dwa przyimki (też P-267, P-268, P-269)', async run(t) {
      const { transcribe, tokenize } = await imp('js/audio/speech/g2p.js'), w = (s) => tokenize(s).map((x) => x.w || x.p).join(' '); for (const [s, want] of [['-12', 'minus dwanaście'], ['jest −5 stopni', 'jest minus pięć stopni'], ['3-5', 'trzy , pięć'], ['2,005', 'dwa przecinek zero zero pięć'], ['2.05', 'dwa przecinek zero pięć'], ['2,5', 'dwa przecinek pięć'], ['2,0', 'dwa przecinek zero'], ['-0,5', 'minus zero przecinek pięć'], ['1500', 'tysiąc pięćset']]) t.ok(w(s) === want, `„${s}” → ${w(s)}`);
      t.ok(w('12345678901234567').endsWith('pięć sześć siedem'), `długa liczba: …${w('12345678901234567').slice(-22)}`); const i = (s) => transcribe(s).ipa; t.ok(i('w z domu') !== i('w domu') && i('w z domu') !== i('z domu'), `w z domu: ${i('w z domu')}, w domu: ${i('w domu')}`);
    } },
  ];
}
