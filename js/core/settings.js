// Ustawienia gry: grafika i sterowanie (z Battle, js/core/settings.js — z historią; tam ustawienia jednej gry). Magazyn
// silnika, wspólny dla gier, ▶ Graj edytora sceny i laboratorium UI gry: menu Opcje UI gry (js/gameui/screens.js — bind
// 'settings.…') pisze tutaj, a gra stosuje grafikę (js/render/game-graphics.js) i klawisze (sterowanie). Wszystko
// przechodzi przez sanitize() (liczby w zakresie, tylko znane słowa); zapis w przeglądarce (localStorage, gdy działa).
//
// settings.gfx:   opcje grafiki z katalogu js/core/graphics-options.js (GRAPHICS_OPTIONS: rozdzielczość automatyczna
//                 albo ręczna, docelowe klatki, najwyższa rozdzielczość, limit klatek, MSAA, wyostrzanie, cienie, jakość
//                 i miękkość cieni, światła dynamiczne, szczegóły modeli, tekstury, filtrowanie, efekty, woda, zasięg,
//                 poświata, efekty kamery, efekty kosmosu, jasność, nasycenie, licznik klatek) + preset ('auto' | 'min' |
//                 'normal' | 'max' | 'custom') i autoTier (stopień, na którym jest AUTO); ręczna zmiana pola, które
//                 ustawia preset — preset „custom”. Stary zapis: aa (tak / nie) → msaa 4 / 0, bez presetu → custom
// settings.mouse: rotSens, zoomSens (czułość obracania i przybliżania kamery 0,2…3)
// settings.audio: master, music, ambience, sfx, voice, ui (głośności 0…1 — szyny miksera js/audio/mixer.js), mute (wyciszenie)
// settings.keys:  czynność → kod klawisza (KeyboardEvent.code, niezależny od układu klawiatury); czynności: KEY_ACTIONS
// inne pola najwyższego poziomu (liczby, napisy, tak / nie — np. minimap) — ustawienia danej gry, zostają
//
// SETTINGS_SCREENS — gotowe ekrany menu „graphics”, „controls” i „audio” (definicja UI: screens: { graphics: 'standard' })
// createSettings(klucz?) → store { data, update(fn), set(dane), reset(część?), onChange(fn) → odpięcie }
// GFX_PRESETS: auto, min, normal, max (z katalogu opcji); keyName(kod) — nazwa klawisza do menu
import { GRAPHICS_OPTIONS, GFX_PRESETS, PRESET_KEYS, graphicsScreen } from './graphics-options.js';
export { GFX_PRESETS, GFX_TIERS, AUTO_KEEP } from './graphics-options.js';

export const KEY_ACTIONS = [
  { id: 'forward', label: 'Throttle up / forward', labelPl: 'Gaz / naprzód', key: 'KeyW' },
  { id: 'back', label: 'Throttle down / back', labelPl: 'Mniej gazu / wstecz', key: 'KeyS' },
  { id: 'left', label: 'Steer left', labelPl: 'Skręt w lewo', key: 'KeyA' },
  { id: 'right', label: 'Steer right', labelPl: 'Skręt w prawo', key: 'KeyD' },
  { id: 'yawLeft', label: 'Rudder left', labelPl: 'Ster kierunku w lewo', key: 'KeyQ' },
  { id: 'yawRight', label: 'Rudder right', labelPl: 'Ster kierunku w prawo', key: 'KeyE' },
  { id: 'up', label: 'Nose up / boom up', labelPl: 'Nos w górę / wysięgnik w górę', key: 'ArrowUp' },
  { id: 'down', label: 'Nose down / boom down', labelPl: 'Nos w dół / wysięgnik w dół', key: 'ArrowDown' },
  { id: 'rollLeft', label: 'Roll left / slew left', labelPl: 'Przechył w lewo / obrót w lewo', key: 'ArrowLeft' },
  { id: 'rollRight', label: 'Roll right / slew right', labelPl: 'Przechył w prawo / obrót w prawo', key: 'ArrowRight' },
  { id: 'brake', label: 'Brake', labelPl: 'Hamulec', key: 'KeyB' },
  { id: 'lift', label: 'Lift / grapple', labelPl: 'Silniki podnośne / chwytak', key: 'Space' },
  { id: 'gear', label: 'Landing gear', labelPl: 'Podwozie', key: 'KeyG' },
  { id: 'flaps', label: 'Flaps', labelPl: 'Klapy', key: 'KeyF' },
  { id: 'stickIn', label: 'Stick in', labelPl: 'Ramię do siebie', key: 'KeyR' },
  { id: 'stickOut', label: 'Stick out', labelPl: 'Ramię od siebie', key: 'KeyF' },
];
export const DEFAULTS = {
  gfx: { ...Object.fromEntries(GRAPHICS_OPTIONS.map((o) => [o.id, o.def])), preset: 'auto', autoTier: 'normal' },
  mouse: { rotSens: 1, zoomSens: 1 },
  audio: { master: 0.8, music: 0.7, ambience: 0.8, sfx: 0.9, voice: 1, ui: 0.7, mute: false },
  keys: Object.fromEntries(KEY_ACTIONS.map((a) => [a.id, a.key])),
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const bool = (v, d) => (typeof v === 'boolean' ? v : d);
const num = (v, d, lo, hi) => (v !== null && v !== undefined && v !== '' && Number.isFinite(+v) ? clamp(+v, lo, hi) : d);
const code = (v, d) => (typeof v === 'string' && /^[A-Za-z0-9]{1,24}$/.test(v) ? v : d);
const clone = (o) => JSON.parse(JSON.stringify(o));

// grafika: każde pole z katalogu w swoim zakresie albo domyślne; preset i stopień AUTO
function gfxOf(g) {
  const out = {};
  for (const o of GRAPHICS_OPTIONS) {
    const v = g[o.id];
    out[o.id] = o.kind === 'toggle' ? bool(v, o.def) : o.kind === 'slider' ? num(v, o.def, o.min, o.max) : o.options.some((x) => x.value === v) ? v : o.def;
  }
  if (typeof g.aa === 'boolean') {   // zapis sprzed katalogu: wygładzanie tak / nie, rozdzielczość zawsze ręczna
    if (g.msaa === undefined) out.msaa = g.aa ? 4 : 0;
    if (g.resMode === undefined) out.resMode = 'manual';
  }
  const known = Object.keys(g).length > 0;
  out.preset = ['auto', 'min', 'normal', 'max', 'custom'].includes(g.preset) ? g.preset : known ? 'custom' : 'auto';
  out.autoTier = ['min', 'normal', 'max'].includes(g.autoTier) ? g.autoTier : 'normal';
  return out;
}

export function sanitize(s) {
  const d = DEFAULTS, g = (s && s.gfx) || {}, m = (s && s.mouse) || {}, k = (s && s.keys) || {}, a = (s && s.audio) || {};
  return {
    gfx: gfxOf(g),
    mouse: { rotSens: num(m.rotSens, 1, 0.2, 3), zoomSens: num(m.zoomSens, 1, 0.2, 3) },
    audio: { ...Object.fromEntries(['master', 'music', 'ambience', 'sfx', 'voice', 'ui'].map((x) => [x, num(a[x], d.audio[x], 0, 1)])), mute: bool(a.mute, false) },
    keys: Object.fromEntries(KEY_ACTIONS.map((a) => [a.id, code(k[a.id], a.key)])),
    ...extra(s),
  };
}
// ustawienia danej gry (np. głośność, minimapa): proste wartości poza grafiką, myszą i klawiszami
function extra(s) {
  const out = {};
  if (s && typeof s === 'object') for (const [k, v] of Object.entries(s)) {
    if (Object.hasOwn(DEFAULTS, k) || !/^[A-Za-z][\w]{0,31}$/.test(k)) continue;
    if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.length <= 64)) out[k] = v;
  }
  return out;
}

// gotowe ekrany Opcji: grafika i sterowanie (w definicji UI: screens: { graphics: 'standard', controls: 'standard' })
export const SETTINGS_SCREENS = {
  graphics: graphicsScreen(),   // wszystkie opcje katalogu; gra w scenie — tylko te, które mają tam sens (js/gameui/gameui.js)
  controls: { title: 'Controls', items: [
    { type: 'slider', label: 'Mouse: turning', bind: 'settings.mouse.rotSens', min: 0.2, max: 3, step: 0.1 },
    { type: 'slider', label: 'Mouse: zoom', bind: 'settings.mouse.zoomSens', min: 0.2, max: 3, step: 0.1 },
    { type: 'keys', bind: 'settings.keys' },
    { label: 'Default keys', do: 'reset:keys', sub: true }, { label: 'Back', do: 'back', sub: true }] },
  audio: { title: 'Sound', items: [
    { type: 'slider', label: 'Master volume', bind: 'settings.audio.master', min: 0, max: 1, step: 0.05 },
    { type: 'slider', label: 'Music', bind: 'settings.audio.music', min: 0, max: 1, step: 0.05 },
    { type: 'slider', label: 'Ambience', bind: 'settings.audio.ambience', min: 0, max: 1, step: 0.05 },
    { type: 'slider', label: 'Effects', bind: 'settings.audio.sfx', min: 0, max: 1, step: 0.05 },
    { type: 'slider', label: 'Speech', bind: 'settings.audio.voice', min: 0, max: 1, step: 0.05 },
    { type: 'slider', label: 'Interface', bind: 'settings.audio.ui', min: 0, max: 1, step: 0.05 },
    { type: 'toggle', label: 'Mute', bind: 'settings.audio.mute' },
    { label: 'Default sound', do: 'reset:audio', sub: true }, { label: 'Back', do: 'back', sub: true }] },
};

const read = (key) => { try { const t = localStorage.getItem(key); return t ? JSON.parse(t) : null; } catch { return null; } };
const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; } };   // false — bez zapisu (prywatne okno)
// zmiana (from → to) nałożona na inny stan: tylko pola, które się zmieniły; tablice i wartości — w całości
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
function rebase(from, to, onto) {
  const out = { ...onto };
  for (const k of Object.keys(to)) {
    if (isObj(to[k]) && isObj(from[k]) && isObj(onto[k])) out[k] = rebase(from[k], to[k], onto[k]);
    else if (JSON.stringify(to[k]) !== JSON.stringify(from[k])) out[k] = to[k];
  }
  for (const k of Object.keys(from)) if (!Object.hasOwn(to, k)) delete out[k];   // pole, które zmiana usunęła
  return out;
}

export function createSettings(key = 'gamelab.settings.v1') {
  const subs = new Set();
  const st = { key, data: sanitize(read(key)) };
  let written = true;   // ostatni zapis się udał — pamięć przeglądarki nie jest starsza od st.data
  // zmiana idzie na najnowszy zapisany stan: inne okno (drugie laboratorium, karta) mogło w tym czasie zmienić inne pola
  const latest = () => { const now = written ? read(key) : null; return now ? sanitize(now) : null; };
  const put = (draft) => { const now = latest(); commit(now ? rebase(st.data, draft, now) : draft); };
  // każda zmiana dociera do wszystkich odbiorców jako osobna migawka, po kolei: zmiana zrobiona przez odbiorcę czeka, aż bieżąca przejdzie przez pozostałych
  const news = []; let telling = false;
  function commit(data) {
    st.data = sanitize(data); written = write(key, st.data); news.push(st.data);
    if (telling) return;
    telling = true;
    try { while (news.length) { const d = news.shift(); for (const f of [...subs]) { try { f(d); } catch (e) { console.error('settings: a listener failed (the change is saved)', e); } } } } finally { telling = false; }   // błąd jednego odbiorcy nie zatrzymuje pozostałych
  }
  // ręczna zmiana pola presetu (nie przez sam preset ani stopień AUTO) — preset „własny”
  const custom = (draft) => { const a = st.data.gfx, b = (draft && draft.gfx) || {}; if (b.preset === a.preset && b.autoTier === a.autoTier && b.preset !== 'custom' && PRESET_KEYS.some((k) => k in b && b[k] !== a[k])) b.preset = 'custom'; return draft; };
  st.update = (fn) => { const draft = clone(st.data); fn(draft); put(sanitize(custom(draft))); };
  st.set = (data) => put(sanitize(custom(clone(data))));
  // reset(): wszystko; reset('gfx' | 'mouse' | 'keys' | 'audio'): jedna część
  // (nieznana część — błąd bez zmiany: literówka nie kasuje wszystkich ustawień)
  st.reset = (part) => {
    if (part != null && !Object.hasOwn(DEFAULTS, part)) throw new Error(`settings.reset: unknown part "${part}" (${Object.keys(DEFAULTS).join(', ')} or nothing for all)`);
    // na najnowszym zapisie i cała część naraz: inna karta mogła ją zmienić, choć ta pamięta wartości domyślne
    const d = clone(latest() || st.data); if (part != null) d[part] = clone(DEFAULTS[part]); else Object.assign(d, clone(DEFAULTS));
    commit(d);   // bez custom(): powrót do domyślnych to nie ręczna zmiana presetu
  };
  st.onChange = (fn) => { subs.add(fn); return () => subs.delete(fn); };
  return st;
}

// nazwa klawisza do menu: KeyW → W, ArrowUp → ↑, Space → Space
const NAMES = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift',
  ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Left Alt', AltRight: 'Right Alt', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace' };
export function keyName(c) {
  if (!c) return '—';
  if (NAMES[c]) return NAMES[c];
  if (/^Key[A-Z]$/.test(c)) return c.slice(3);
  if (/^Digit\d$/.test(c)) return c.slice(5);
  if (/^Numpad/.test(c)) return 'Num ' + c.slice(6);
  return c;
}
