// Dźwięk w scenie: silnik, wspólny dla edytora sceny (▶ Graj) i gier. Gra przez mikser silnika (js/audio/mixer.js),
// dźwięki z SfxKit (js/audio/sfx/sfxkit.js), w miejscu (dźwięk przestrzenny; słuchacz — kamera, ustawia go gra).
//
// 1. Źródło przy obiekcie: pole „sound” obiektu sceny — gotowy dźwięk SfxKit (id, np. fire, engine, bird), gotowe tło
//    miejsca (forest, park, seaside, storm, night, campfire) albo nazwa zasobu „sound” lub „ambience” z laboratorium
//    efektów (w tej kolejności: gotowe przed zapisanymi, dźwięk przed tłem). Gra przez całą grę, idzie za obiektem;
//    jednorazowe (ptak, wybuch…) — co kilka sekund. Zasięg (odległość pełnej głośności): pole „soundRange” [m] albo
//    domyślny rodzaju (rangeOf); edytor pokazuje go kulami.
// 2. Silniki pojazdów z zachowań (ENGINES): obroty i obciążenie z prędkości i dźwigni zachowania (hud()), silnik
//    z danych modelu (info.sounds.engine: cylindry, obroty wolne i maksymalne, elektryczny) — samochód z biegami,
//    okręt, samolot, mała jednostka, przeładowarka; napęd elektryczny — buczenie; silniki rakietowe (ciąg w próżni,
//    lądowanie) — huk ognia z mocą. Rozbicie (hud().crashed) — wybuch.
// 4. Dźwięki modeli (drzwi, właz, podwozie, klapy — zdarzenia onSound, js/models/shared/sound-events.js): model(e).
// 5. Dźwięk zachowania (run.sound(): maszyny złomowiska — agregat, zgniatanie, ogień, cewka, przenośnik; przeładowarka —
//    hydraulika, szczęki, ładunek; piła do kamienia): ciągłe po kluczu, jednorazowe od razu, w miejscu obiektu albo w punkcie
//    „at” ([x, y, z] świata — np. tarcza piły, przycisk, kropla), z mnożnikiem głośności „gain” jednorazowych.
// 3. Efekty ze zdarzeń: strzały statków (ShipKit onShot) i zdarzenie „effect” (polecenie API „effect”) — dźwięk
//    rodzaju efektu (EFFECT_SOUNDS: strzał, wybuch, odłamki, piorun), wybuch statku (ShipKit onDamage, „blast”);
//    polecenie API „sound” — dowolny dźwięk w miejscu.
//
// createSceneSounds({ positionOf(id) → [x, y, z] | null }) → { start(objects, runs), frame(runs), stop(), shot(s),
//   damage(e), effect(e), model(e), play(nazwa, at) }; runs — zachowania gry ({ obj, id, run, input }) z js/engine/play.js.
import { SOUNDS, SOUND_IDS, AMBIENCES, normalizeAmbience, refOf, play as playSound, start as startSound, ambience as startAmbience } from '../audio/sfx/sfxkit.js';
import { getAsset, listAssets } from './assets.js';

// odległość pełnej głośności dźwięku — SfxKit refOf (głośne słychać daleko); tło miejsca — obszar
const REF = { ambience: 15 };

/** Dźwięk obiektu z nazwy → { kind: 'sound' | 'ambience', def } albo null (nie ma takiego). */
export function soundOf(name, get = getAsset) {
  if (!name) return null;
  if (SOUNDS[name]) return { kind: 'sound', def: { sound: name } };
  if (AMBIENCES[name]) return { kind: 'ambience', def: AMBIENCES[name] };
  const s = get('sound', name); if (s && SOUNDS[s.sound]) return { kind: 'sound', def: s };
  // zapisane tło: tylko warstwy, które SfxKit zagra (bez nich to nie jest źródło dźwięku)
  const a = get('ambience', name); if (a) { const { layers } = normalizeAmbience(a); if (layers.length) return { kind: 'ambience', def: { ...a, layers } }; }
  return null;
}
/** Co jest nie tak z zapisanym tłem (lekarz sceny): { bad: [nazwy dźwięków, których nie ma], silent: true — nic nie zagra } albo null. */
export function soundProblem(name, get = getAsset) {
  if (!name || SOUNDS[name] || AMBIENCES[name] || get('sound', name)) return null;
  const a = get('ambience', name); if (!a) return null;
  const all = Array.isArray(a.layers) ? a.layers : [], bad = [...new Set(all.map((l) => (l && typeof l === 'object' && typeof l.sound === 'string' ? l.sound : '?')).filter((s) => !Object.hasOwn(SOUNDS, s)))];
  const silent = !normalizeAmbience(a).layers.length; return bad.length || silent ? { bad, silent } : null;
}
/** Zasięg dźwięku obiektu [m] — odległość pełnej głośności: pole „soundRange” albo domyślna rodzaju (SfxKit refOf; tło
 *  miejsca — 15 m); null — obiekt bez dźwięku. Dalej cichnie (granica słyszalności — mixer.audible). */
export function rangeOf(o, get = getAsset) {
  const s = o && soundOf(o.sound, get); if (!s) return null;
  if (o.soundRange > 0) return o.soundRange;
  return s.kind === 'sound' ? refOf(s.def.sound) : REF.ambience;
}
/** Nazwy do wyboru: gotowe dźwięki i tła, zapisane dźwięki i tła (laboratorium efektów). */
export function soundNames(list = listAssets) {
  return { sounds: SOUND_IDS, places: Object.keys(AMBIENCES), saved: list('sound'), savedPlaces: list('ambience') };
}
export const allSoundNames = (list = listAssets) => { const n = soundNames(list); return [...n.sounds, ...n.places, ...n.saved, ...n.savedPlaces]; };

/* ---------------- silniki pojazdów ---------------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// silnik z danych modelu (info.sounds.engine — js/models/shared/sound-events.js): { cylinders, idle, redline [obr/min],
// electric: true — napęd elektryczny, kind: 'turbine' (size 0 mała gazowa … 1 wielka parowa) — turbina }; bez danych — zwykły silnik zachowania (domyślne niżej)
export function engineOf(kit) {
  const k = kit || {}, s = k.sounds || (k.def && k.def.sounds) || (k.info && k.info.sounds) || {};
  return s.engine || {};
}
// prędkości przełożeń [km/h] skrzyni samochodu: obroty jak piła, na postoju gaz podnosi obroty
const GEARS = [22, 42, 68, 98, 135, 190];
function gearRpm(v, thr, idle, red) {
  let lo = 0;
  for (let i = 0; i < GEARS.length; i++) {
    if (v < GEARS[i] || i === GEARS.length - 1) {
      const f = clamp((v - lo) / (GEARS[i] - lo), 0, 1), shift = idle + (red - idle) * 0.4;
      return (i === 0 ? idle + f * (red * 0.85 - idle) : shift + f * (red * 0.88 - shift)) + (v < 3 ? Math.abs(thr) * (red - idle) * 0.25 : 0);
    }
    lo = GEARS[i];
  }
  return idle;
}
const electric = (h) => ({ sound: 'hum', params: { freq: 60, level: 0.15 + Math.abs(h.throttle || 0) * 0.6 } });
// silnik tłokowy: obroty od wolnych do maksymalnych z dźwignią (lever) albo z biegami (gears)
const turbine = (h, e) => { const thr = Math.abs(h.throttle || 0); return { sound: 'turbine', params: { spool: 0.25 + thr * 0.75, load: thr, size: e.size ?? 0.3 } }; };
const piston = (h, e, d, gears) => {
  if (e.electric) return electric(h);
  if (e.kind === 'turbine') return turbine(h, e);
  const idle = e.idle || d.idle, red = e.redline || d.redline, thr = Math.abs(h.throttle || 0);
  return { sound: 'engine', params: { rpm: gears ? gearRpm(Math.abs(h.speed), thr, idle, red) : idle + thr * (red * 0.92 - idle), load: thr, cylinders: e.cylinders || d.cylinders } };
};
const rocket = (h, e, c) => { const p = clamp(Math.max(Math.abs(h.throttle || 0), c.lift || 0), 0, 1); return { sound: 'fire', params: { size: 0.3 + p * 0.7 }, level: p > 0.02 ? 0.4 + p : 0 }; };
// id zachowania → (hud, silnik z danych modelu, sterowanie) → { sound, params, level? } (level — głośność 0…1, domyślnie 1)
export const ENGINES = {
  drive: (h, e) => piston(h, e, { idle: 850, redline: 5500, cylinders: 4 }, true),
  ship: (h, e) => piston(h, e, { idle: 600, redline: 1400, cylinders: 8 }),
  craft: (h, e) => piston(h, e, { idle: 900, redline: 5500, cylinders: 4 }),
  flight: (h, e) => ({ ...piston({ throttle: clamp(h.throttle || 0, 0, 1) }, e, { idle: 900, redline: 3000, cylinders: 6 }), level: h.crashed ? 0 : 1 }),
  grapple: (h, e) => piston(h, e, { idle: 750, redline: 2400, cylinders: 6 }),
  thrust: rocket,
  lander: (h, e, c) => (h.crashed ? { sound: 'fire', params: { size: 0.3 }, level: 0 } : rocket(h, e, c)),
};

/* ---------------- efekty ---------------- */
// rodzaj efektu EffectKit → dźwięk (miejsce: from — strzał, at — reszta); bez wpisu — efekt bez dźwięku
export const EFFECT_SOUNDS = {
  shot: { sound: 'gunshot', params: { calibre: 0.15, distance: 0.1, room: 0.2 }, from: true },
  piercer: { sound: 'gunshot', params: { calibre: 0.35, distance: 0.1, room: 0.3 }, from: true },
  explosion: { sound: 'explosion', params: { size: 0.6, distance: 0.15, debris: 0.5 }, size: (e) => clamp((e.radius || 10) / 25, 0.15, 1) },
  debris: { sound: 'impact', params: { material: 0, strength: 0.6 } },
  bolt: { sound: 'thunder', params: { distance: 0 }, path: true },
  zap: { sound: 'thunder', params: { distance: 0 }, path: true },
};
const pt = (p) => (p && p.toArray ? p.toArray() : Array.isArray(p) && p.length === 3 && p.every(Number.isFinite) ? p : null);

// onLoud(rodzaj) — głośne zdarzenie (wybuch, strzał, piorun, rozbicie): np. muzyka akcji (js/scene/music.js)
const LOUD = new Set(['explosion', 'gunshot', 'thunder']);
export function createSceneSounds({ positionOf, get = getAsset, onLoud = null }) {
  let sources = [], engines = [], voiced = [], live = false;   // voiced: zachowania z własnym dźwiękiem (run.sound — maszyny, przeładowarka)   // live: w grze (dźwięki modeli tylko wtedy — po „Stop” części wracają na miejsce po cichu)
  const near = (id) => positionOf(id) || [0, 0, 0];
  // jedno źródło, które nie ruszy, to wpis w dzienniku i cisza w tym miejscu — reszta dźwięków i gra idą dalej
  const attempt = (what, f) => { try { return f(); } catch (err) { if (window.LabLog) window.LabLog.add('warn', `Sound: ${what} — ${err.message}`); return null; } };
  function effectSound(kind, e) {
    const m = EFFECT_SOUNDS[kind]; if (!m) return;
    const at = pt(m.from ? e.from : m.path ? (e.path || [])[0] : e.at) || pt(e.to) || pt(e.from); if (!at) return;
    const params = { ...m.params }; if (m.size) params.size = m.size(e);
    try { playSound({ sound: m.sound, params }, { at, ref: refOf(m.sound) }); } catch (err) { if (window.LabLog) window.LabLog.add('warn', 'Sound: ' + err.message); }
    if (onLoud && LOUD.has(m.sound)) onLoud(m.sound);
  }
  return {
    // początek gry: źródła przy obiektach z polem „sound” i silniki zachowań
    start(objects, runs) {
      this.stop(); live = true;
      for (const o of objects) {
        const s = soundOf(o.sound, get); if (!s) continue;
        const at = near(o.id), ref = rangeOf(o, get), h = attempt(`${o.name || o.id}: ${o.sound}`, () => (s.kind === 'sound' ? startSound(s.def, { at, ref, every: [4, 12] }) : startAmbience(s.def, { at, ref })));
        if (h) sources.push({ id: o.id, h });
      }
      for (const r of runs) {
        const f = ENGINES[r.id]; if (!f) continue;
        const eng = engineOf(r.b && r.b.kit), e0 = f(r.run.hud(), eng, r.input || {});
        const h = attempt(`${r.obj.name}: ${e0.sound}`, () => startSound({ sound: e0.sound, params: e0.params }, { at: near(r.obj.id), ref: refOf(e0.sound), bus: 'sfx', gain: e0.level ?? 1 }));
        if (h) engines.push({ r, f, h, eng, crashed: false });
      }
      for (const r of runs) if (r.run.sound) voiced.push({ r, loops: new Map() });
    },
    // klatka: źródła idą za obiektami, silniki — obroty z zachowania, rozbicie — wybuch
    frame() {
      for (const s of sources) { const p = positionOf(s.id); if (p) s.h.move(p); }
      for (const e of engines) {
        const h = e.r.run.hud(), v = e.f(h, e.eng, e.r.input || {}), p = positionOf(e.r.obj.id);
        if (p) e.h.move(p);
        e.h.set(v.params, v.level ?? 1);
        if (h.crashed && !e.crashed && p) { playSound({ sound: 'explosion', params: { size: 0.7, distance: 0.1, debris: 0.7 } }, { at: p, ref: refOf('explosion') }); if (onLoud) onLoud('crash'); }
        e.crashed = !!h.crashed;
      }
      // dźwięk zachowania: ciągłe po kluczu (start przy pierwszym głośnym, cisza = poziom 0 albo brak klucza; inny dźwięk
      // pod tym samym kluczem — nowy generator), jednorazowe od razu
      for (const v of voiced) {
        const d = v.r.run.sound() || {}, seen = new Set((d.loops || []).map((l) => l.key));
        for (const [key, q] of v.loops) if (!seen.has(key)) q.h.set({}, 0);
        const p = positionOf(v.r.obj.id) || [0, 0, 0];
        for (const l of d.loops || []) {
          let q = v.loops.get(l.key);
          const at = l.at || p;
          if (q && q.sound !== l.sound) { q.h.stop(0.3); v.loops.delete(l.key); q = null; }
          if (!q && l.level > 0) { const n = attempt(`${v.r.obj.name}: ${l.sound}`, () => startSound({ sound: l.sound, params: l.params }, { at, ref: refOf(l.sound), bus: 'sfx', gain: 0 })); if (n) v.loops.set(l.key, (q = { h: n, sound: l.sound })); }
          const h = q && q.h;
          if (h) { h.move(at); h.set(l.params || {}, l.level); }
        }
        for (const x of d.shots || []) { try { playSound(x, { at: x.at || p, ref: refOf(x.sound) }); } catch (err) { if (window.LabLog) window.LabLog.add('warn', 'Sound: ' + err.message); } }
      }
    },
    stop() { live = false; for (const s of sources) s.h.stop(0.6); for (const e of engines) e.h.stop(0.4); for (const v of voiced) for (const q of v.loops.values()) q.h.stop(0.3); sources = []; engines = []; voiced = []; },
    // strzał statku (ShipKit onShot: { from, to, dir }) z efektem obiektu (pole „shot”)
    // (rodzaj efektu albo zapisany efekt; rodzaj bez dźwięku — zwykły strzał)
    shot(s, choice = 'shot') { const k = EFFECT_SOUNDS[choice] ? choice : (get('effect', choice) || {}).kind; effectSound(EFFECT_SOUNDS[k] ? k : 'shot', s); },
    // dźwięk modelu (onSound: { id, at, def }) — opis z danych modelu
    model(e) { if (live && e && e.def && e.def.sound) try { playSound(e.def, { at: e.at, ref: e.def.ref || refOf(e.def.sound) }); } catch (err) { if (window.LabLog) window.LabLog.add('warn', 'Model sound: ' + err.message); } },
    // uszkodzenie statku (ShipKit onDamage): wybuch (blast) — dźwięk wybuchu z wielkością z promienia
    damage(e) { if (e && e.type === 'blast') effectSound('explosion', { at: e.at, radius: e.radius }); },
    // zdarzenie „effect”: { kind | asset, at, from, to, path, radius }
    effect(e) { const kind = e.kind || ((get('effect', e.asset) || {}).kind); if (kind) effectSound(kind, e); },
    // polecenie API „sound”: dźwięk (gotowy albo zapisany) w miejscu; tło miejsca — nie (to źródło przy obiekcie)
    play(name, at) {
      const s = soundOf(name, get); if (!s || s.kind !== 'sound') throw new Error(`no sound "${name}"`);
      return playSound(s.def, { at, ref: refOf(s.def.sound) });
    },
    get playing() { return sources.length + engines.length > 0; },
  };
}
