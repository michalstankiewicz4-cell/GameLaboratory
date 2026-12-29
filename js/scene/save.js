// Zapis stanu gry (moduł Save/Load na schemacie silnika; opis i decyzje: docs/scene/save.md). Bez Three.js i DOM:
// format zapisu, sprawdzanie, ustawienia zapisu sceny, magazyn slotów i pomocniki do zbierania i odtwarzania stanu.
// Zbiera i odtwarza gra (js/engine/play.js): zachowania (save() / load(stan)), światy przedmiotów i zniszczeń, reguły,
// drzewka UI gry. Zapis to stan rozgrywki na scenie, nie scena — dane sceny się nie zmieniają.
//
//   zapis: { format: 'gamelab-save', version: 1, scene: { name, key, hash }, slot, label, savedAt, phase, time,
//            player, camera: { pos, target }, rules, weather, objects: { id: { behavior, state } }, worlds: { items, destruct },
//            ui: { trees: { nazwa: { levels, spent } } } }
//   ustawienia zapisu sceny (pole „save” sceny, okno Reguły edytora): { slots: 0…9, auto: ['pause', 'rule', 'every'],
//     every: s, keys: true | false } — sloty gracza, kiedy zapis automatyczny, F5 / F9 na stronie gry
//
//   normalizeSaveSettings(d) → ustawienia (z domyślnymi) albo null (domyślne — scena bez pola)
//   saveSettingsOf(scene) → ustawienia sceny albo domyślne
//   sceneKey(scene) → klucz sceny w magazynie (~uid, gdy scena ma identyfikator; bez niego — nazwa małymi literami, myślniki)
//   sceneHash(scene) → skrót danych sceny (FNV-1a, 8 znaków) — zapis z innej wersji sceny wczytuje się z ostrzeżeniem
//   normalizeSave(d) → zapis albo błąd (to nie zapis GameLaboratory)
//   createSaveStore(klucz, storage?) → { list(), read(slot), write(slot, zapis), remove(slot), latest() }
//     sloty: 'auto' (zapis automatyczny), 'quick' (F5), '1'…'9' (gracz); localStorage `gameLab.save.<scena>.<slot>`
//   plain(v) → zwykły JSON z danych (wektory, kwaterniony, kolory — tablice; tablice liczb typowanych — tablice; bez funkcji,
//     obiektów 3D, map i zbiorów; liczby zaokrąglone do 6 miejsc)
//   assignInto(cel, dane) — odtworzenie w miejscu: wektory przez fromArray, tablice typowane przez set, obiekty rekurencyjnie
//   pick(obiekt, [pola]) → plain z wybranych pól; put(obiekt, dane) — assignInto
export const FORMAT = 'gamelab-save', VERSION = 1;
export const SAVE_DEFAULTS = { slots: 3, auto: ['pause', 'rule'], every: 300, keys: true };
export const AUTO_KINDS = ['pause', 'rule', 'every'];

export function normalizeSaveSettings(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const n = Math.round(+d.slots);
  return {
    slots: Number.isFinite(n) ? Math.max(0, Math.min(9, n)) : SAVE_DEFAULTS.slots,
    auto: Array.isArray(d.auto) ? AUTO_KINDS.filter((k) => d.auto.includes(k)) : SAVE_DEFAULTS.auto.slice(),
    every: +d.every >= 30 ? Math.min(3600, Math.round(+d.every)) : SAVE_DEFAULTS.every,
    keys: d.keys !== false,
  };
}
export const saveSettingsOf = (scene) => (scene && scene.save) || { ...SAVE_DEFAULTS, auto: SAVE_DEFAULTS.auto.slice() };

// klucz: identyfikator uid sceny (scena z „Nowa scena”) — zmiana nazwy nie gubi zapisów, a dwie sceny o tej samej nazwie
// nie dzielą slotów; scena bez uid (gotowe sceny, starsze pliki) — nazwa (małe litery, myślniki)
export const sceneKey = (scene) => (scene && /^[a-z0-9]{1,16}$/.test(scene.uid || '') ? '~' + scene.uid : String((scene && scene.name) || 'scene').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'scene');

export function sceneHash(scene) {
  const s = JSON.stringify(scene || {}); let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

export function normalizeSave(d) {
  if (typeof d === 'string') d = JSON.parse(d);
  if (!d || typeof d !== 'object' || d.format !== FORMAT) throw new Error('Not a GameLaboratory save (format: ' + FORMAT + ').');
  if (typeof d.version === 'number' && d.version > VERSION) throw new Error('The save is from a newer version of GameLaboratory (version ' + d.version + ').');
  if (!Number.isInteger(d.version) || d.version < 1) throw new Error('The save has no valid format version (a whole number from 1 to ' + VERSION + ').');
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const v3 = (a) => (Array.isArray(a) && a.length === 3 && Array.from(a).every((x) => typeof x === 'number' && Number.isFinite(x)) ? a.slice() : null);   // trzy skończone liczby albo nic
  const cp = d.camera && v3(d.camera.pos), ct = d.camera && v3(d.camera.target);
  const cam = cp && ct && Math.hypot(cp[0] - ct[0], cp[1] - ct[1], cp[2] - ct[2]) > 1e-6 ? { pos: cp, target: ct } : null;   // oba punkty dobre i różne (inaczej kamera nie ma kierunku)
  return {
    format: FORMAT, version: VERSION,
    scene: { name: String(obj(d.scene).name || ''), key: String(obj(d.scene).key || ''), hash: String(obj(d.scene).hash || '') },
    slot: String(d.slot || ''), label: String(d.label || '').slice(0, 60), savedAt: String(d.savedAt || ''),
    phase: d.phase === 'ended' ? 'ended' : 'playing', time: Number.isFinite(+d.time) ? +d.time : 0,
    player: typeof d.player === 'string' ? d.player : null,
    ...(cam ? { camera: cam } : {}),   // zła kamera w zapisie: wczytanie zostawia kamerę gry
    ...(d.rules ? { rules: obj(d.rules) } : {}),
    ...(d.weather ? { weather: weatherOf(obj(d.weather)) } : {}),
    objects: Object.fromEntries(Object.entries(obj(d.objects)).map(([k, o]) => [k, o && typeof o === 'object' && !Array.isArray(o) && typeof o.behavior === 'string' ? o : null])),   // zły wpis (null) — pomijany z ostrzeżeniem
    worlds: worldsOf(obj(d.worlds)), ui: obj(d.ui),
  };
}
// światy w zapisie: przedmioty — lista wpisów z rodzajem albo obiektem i z liczbami położenia, obrotu i prędkości
// (zły wpis to null: miejsce na liście zostaje, bo chwytak i inne zachowania wskazują przedmioty numerem), gone — teksty;
// przedmiot sceny ma jeden wpis: zabrany (gone) albo powtórzony na liście jest sprzeczny — null; reszta (zniszczenia) jak była — jej wczytanie sprawdza się samo
function worldsOf(w) {
  const out = { ...w };
  if ('items' in w) {
    const d = w.items && typeof w.items === 'object' && !Array.isArray(w.items) ? w.items : {};
    const nums = (a, n) => Array.isArray(a) && a.length === n && Array.from(a).every((x) => typeof x === 'number' && Number.isFinite(x));
    const gone = (Array.isArray(d.gone) ? d.gone : []).filter((x) => typeof x === 'string'), used = new Set(gone);
    const once = (s) => { if (typeof s.o !== 'string') return true; if (used.has(s.o)) return false; used.add(s.o); return true; };
    out.items = {
      list: (Array.isArray(d.list) ? d.list : []).map((s) => (s && typeof s === 'object' && (typeof s.o === 'string' || typeof s.kind === 'string')
        && nums(s.p, 3) && nums(s.q, 4) && nums(s.v, 3) && nums(s.w, 3) && (s.scale == null || (nums(s.scale, 3) && s.scale.every((x) => x >= 0.01 && x <= 100)))
        && (s.mass == null || (typeof s.mass === 'number' && s.mass > 0 && s.mass <= 1e7)) && (s.local == null || (nums(s.local, 3) && nums(s.qRel, 4))) && once(s) ? s : null)),
      gone,
    };
  }
  return out;
}

/* ---------------- magazyn slotów ---------------- */
const PREFIX = 'gameLab.save.';
// pamięć przeglądarki: zablokowana (ciasteczka i dane stron wyłączone) rzuca już przy odczycie localStorage — wtedy
// gra działa bez zapisów (lista pusta, zapis — błąd z komunikatem)
function browserStorage() { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } }
export function createSaveStore(key, storage = browserStorage()) {
  const k = (slot) => PREFIX + key + '.' + slot;
  // zapis pod tym kluczem należy do tej sceny i tego slotu (starsze zapisy bez tych danych — przyjęte)
  const mine = (d, slot) => { const s = d.scene.key; return (!s || s === key || (key[0] === '~' && s.endsWith(key))) && (!d.slot || (/^\d+$/.test(d.slot) ? String(+d.slot) : d.slot) === slot); };
  const read1 = (n, slot) => { try { const t = storage.getItem(n), d = t ? normalizeSave(t) : null; return d && mine(d, slot) ? { n, d, bytes: t.length, at: whenOf(d.savedAt) } : null; } catch { return null; } };   // uszkodzony, obcy albo niedostępny — pomijany
  // zapisy tej sceny: slot → { n (klucz w pamięci), d, bytes }. Starsze klucze sceny z uid miały też nazwę („nazwa~uid”),
  // a numer slotu bywał z zerem („01”) — należą do tego samego slotu; gdy jest ich kilka, liczy się najnowszy
  function names() {
    const out = []; if (!storage) return out;
    let n0 = 0; try { n0 = storage.length; } catch { return out; }
    for (let i = 0; i < n0; i++) {
      let n = null; try { n = storage.key(i); } catch { /* niedostępny */ }
      const dot = n && n.startsWith(PREFIX) ? n.lastIndexOf('.') : -1; if (dot < PREFIX.length) continue;
      const own = n.slice(PREFIX.length, dot), slot = n.slice(dot + 1);
      if (own === key || (key[0] === '~' && own.endsWith(key))) out.push({ n, slot: /^\d+$/.test(slot) ? String(+slot) : slot });
    }
    return out;
  }
  function saved() {
    const out = new Map();
    for (const { n, slot } of names()) { const r = read1(n, slot), was = out.get(slot); if (r && (!was || r.at > was.at || (r.at === was.at && n === k(slot)))) out.set(slot, r); }
    return out;
  }
  const others = (slot) => names().filter((x) => x.slot === String(slot) && x.n !== k(slot)).map((x) => x.n);
  return {
    key,
    read: (slot) => { const r = saved().get(String(slot)); return r ? r.d : null; },
    // zapis: true albo błąd (pełna pamięć przeglądarki — QuotaExceededError); starsze klucze tego slotu — dopiero po udanym
    write(slot, data) {
      if (!storage) throw new Error('no storage in this browser');
      storage.setItem(k(slot), JSON.stringify({ ...data, slot: String(slot) }));
      for (const n of others(slot)) { try { storage.removeItem(n); } catch { /* zablokowana pamięć */ } }
      return true;
    },
    remove(slot) { for (const n of [k(slot), ...others(slot)]) { try { if (storage) storage.removeItem(n); } catch { /* zablokowana pamięć */ } } },
    // sloty tej sceny: [{ slot, label, savedAt, time, phase, bytes }] — tylko zapisy, które read() przyjmie
    list() {
      return [...saved()].map(([slot, { d, bytes }]) => ({ slot, label: d.label, savedAt: d.savedAt, time: d.time, phase: d.phase, bytes }))
        .sort((a, b) => slotOrder(a.slot) - slotOrder(b.slot));
    },
    latest() { let best = null; for (const s of this.list()) if (!best || whenOf(s.savedAt) > whenOf(best.savedAt)) best = s; return best; },
  };
}
// chwila zapisu jako liczba; data nie do odczytania przegrywa z każdą dobrą
const whenOf = (s) => { const t = Date.parse(s); return Number.isFinite(t) ? t : -Infinity; };
const slotOrder = (s) => (s === 'auto' ? -2 : s === 'quick' ? -1 : +s || 99);

/* ---------------- zbieranie i odtwarzanie danych ---------------- */
const round = (x) => (Number.isFinite(x) ? Math.round(x * 1e6) / 1e6 : null);
export function plain(v, seen = new WeakSet()) {
  if (v == null) return v ?? null;
  const t = typeof v;
  if (t === 'number') return round(v);
  if (t === 'string' || t === 'boolean') return v;
  if (t !== 'object') return undefined;
  if (v.isVector2 || v.isVector3 || v.isVector4 || v.isQuaternion || v.isEuler || v.isColor) return v.toArray().map((x) => (typeof x === 'number' ? round(x) : x));
  if (ArrayBuffer.isView(v)) return Array.from(v, round);
  if (v.isObject3D || v.isMaterial || v.isBufferGeometry || v.isTexture || v instanceof Map || v instanceof Set) return undefined;
  // seen — obiekty na bieżącej ścieżce (cykl); ten sam obiekt w dwóch polach to nie cykl — zapisany w obu
  if (seen.has(v)) return undefined;
  if (Array.isArray(v)) { seen.add(v); const a = v.map((x) => { const p = plain(x, seen); return p === undefined ? null : p; }); seen.delete(v); return a; }
  const proto = Object.getPrototypeOf(v); if (proto !== Object.prototype && proto !== null) return undefined;   // instancje klas — tylko przez pick()
  seen.add(v);
  const o = {};
  for (const [k, x] of Object.entries(v)) { const p = plain(x, seen); if (p !== undefined) o[k] = p; }
  seen.delete(v);
  return o;
}
// pogoda z zapisu: elapsed tylko jako skończona liczba ≥ 0 (1e999 w JSON-ie to Infinity — cyklon dałby NaN)
// — nowy obiekt: zapis podany przez wywołującego zostaje nietknięty
function weatherOf({ elapsed: e, ...w }) { return typeof e === 'number' && Number.isFinite(e) && e >= 0 ? { ...w, elapsed: e } : w; }
// klucze, które w obiekcie JS nie są zwykłymi polami: przypisanie zmieniłoby prototyp (__proto__ — także globalny
// Object.prototype przez rekurencję) — zapis z pliku ich nie ustawia
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
export function assignInto(t, d) {
  if (!t || !d || typeof d !== 'object') return t;
  for (const [k, v] of Object.entries(d)) {
    if (UNSAFE_KEYS.has(k) || v === undefined) continue;   // brak wartości (put z pominiętym polem) — zostaje wartość z gry
    const cur = t[k];
    if (typeof cur === 'function') continue;
    if (v === null && typeof cur === 'number') continue;   // Infinity i NaN zapisane jako null — zostaje wartość z gry
    if (cur && typeof cur.fromArray === 'function' && Array.isArray(v)) { cur.fromArray(v); continue; }
    if (ArrayBuffer.isView(cur) && Array.isArray(v)) { cur.set(v.slice(0, cur.length)); continue; }
    if (Array.isArray(cur) && Array.isArray(v)) {
      if (cur.length === v.length && cur.some((x) => x && typeof x === 'object')) { cur.forEach((x, i) => { if (x && typeof x === 'object' && v[i] && typeof v[i] === 'object') assignInto(x, v[i]); else cur[i] = v[i]; }); }
      else { cur.length = 0; cur.push(...v); }
      continue;
    }
    if (cur && typeof cur === 'object' && v && typeof v === 'object' && !Array.isArray(v)) { assignInto(cur, v); continue; }
    t[k] = v;
  }
  return t;
}
export function pick(o, keys) { const out = {}; for (const k of keys) { const p = plain(o[k]); if (p !== undefined) out[k] = p; } return out; }
export const put = (o, d) => assignInto(o, d);
