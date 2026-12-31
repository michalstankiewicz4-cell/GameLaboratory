// UI gry jako dane: nakładka nad sceną — ekrany menu (js/gameui/screens.js, z Battle), HUD (hud.js, z Battle),
// dziennik zdarzeń (log.js, ze Space), okna gry (wygląd okien ze Space, css/window.css) i okno dialogowe postaci
// i narratora. Silnik, bez Three.js: gra (albo edytor sceny, albo laboratorium UI) daje definicję UI i stan gry,
// UI odbija stan i zgłasza akcje. Wygląd — skórka (skins.js), oddzielona od wyglądu laboratoriów. Opis: docs/labs/gameui.md.
//
// definicja (format 'gamelab-ui'):
// { format: 'gamelab-ui', version: 1, name, skin: 'space' | 'battle' | 'engine' | { base, tokens },
//   start: '<id ekranu>' | '' (od razu gra), pause: '<id ekranu>' (Esc w grze),
//   win, lose: '<id ekranu>' — ekrany końca gry z reguł sceny (js/scene/rules.js; '' — ekran „win” / „lose”, jeśli jest,
//   inaczej ekran końca silnika); w tytule i tekście ekranu {ścieżka} ze stanu gry, np. {end.text}, {rules.score};
//   akcja „restart” — zagraj jeszcze raz,
//   screens: { id: ekran (screens.js) albo 'standard' — gotowy ekran: graphics, controls, audio, saves (zapis gry) }, hud: [element (hud.js)],
//   voices: { postać: głos } — głosy postaci w dialogu (gotowy głos VoiceKit albo zasób „voice” z laboratorium mowy),
//   windows: [{ id, title, key?, at?: 'c' | 'l' | 'r', body: [{ type: 'text', text } | { type: 'value', label, bind, unit? }
//             | { type: 'stats', bind } (obiekt → wiersze) | { type: 'list', bind } (lista napisów albo { name, n })
//             | { type: 'tree', tree, points } (drzewko ulepszeń: zasób „tree” albo przykład o tej nazwie, js/gameui/tree/;
//               points — ścieżka punktów w stanie gry: kupno je odejmuje; widok z pola drzewka `view`)] }] }
//
// createGameUI(parent, def, { state, keys, settings }) → ui:
//   settings — magazyn ustawień gry (createSettings, js/core/settings.js): jego dane są w stanie gry pod `settings`
//   (grafika `settings.gfx.*`, mysz `settings.mouse.*`, klawisze `settings.keys`), menu Opcje pisze do niego, a gra
//   słucha akcji 'settings' (albo store.onChange) i stosuje grafikę i klawisze
//   ui.set(stan | (stan) => stan)   stan gry (HUD, okna, ustawienia menu)
//   ui.show(ekran), ui.back(), ui.hide()                        menu
//   ui.open(okno), ui.close(okno), ui.toggle(okno)             okna gry
//   ui.say({ who, text, choices?, side?, voice? }) → Promise<indeks wyboru | -1>   okno dialogowe (postać, narrator: who '');
//                                   voice — głos kwestii (bez niego: voices[who]); bez głosu — dźwięk pisania skórki
// Dźwięki UI (js/gameui/sounds.js): zdarzenia (klik, najechanie, ekran, okno, dialog, kupno…) grają dźwięki skórki;
//   ui.sounds — { on, play(zdarzenie), voice(), stopVoice() }
//   ui.log(tekst, rodzaj?, idDziennika?), ui.banner(tekst, podpis?, czas?)
//   ui.on((akcja, arg) => …)        akcje: 'event' (arg — nazwa), 'quit', 'screen', 'resume', 'window', 'choice',
//                                   'buy' (arg — { tree, id, level, cost, effects }: kupiony węzeł drzewka),
//                                   'settings' (arg — ustawienia gry po zmianie w menu), 'reset' (bez magazynu)
//   ui.fps(liczba)                  licznik klatek w rogu (gdy settings.gfx.showFps)
//   ui.buy(drzewko, węzeł) → { bought, level, cost, effects } — jak kliknięcie w oknie drzewka
//   ui.tree(nazwa) → TreeState drzewka (poziomy, effects(), toJSON(); zapis gry — load({ levels, spent }))
//   ui.load(def), ui.skin(skórka), ui.tick(dt), ui.destroy(), ui.def, ui.state
import { h, btn, pick, place } from './dom.js';
import { normalizeTree, TreeState } from './tree/tree.js';
import { RadialView } from './tree/radial.js';
import { PcbView } from './tree/pcb.js';
import { backgroundWatcher } from './tree/background.js';
import { TREE_SAMPLES } from './tree/samples/index.js';
import { getAsset } from '../scene/assets.js';
import { createHud, HUD_TYPES, digitsOf } from './hud.js';
import { createScreens } from './screens.js';
import { applySkin } from './skins.js';
import { SETTINGS_SCREENS } from '../core/settings.js';
import { graphicsScreen } from '../core/graphics-options.js';
import { uiSounds } from './sounds.js';

export const FORMAT = 'gamelab-ui', VERSION = 1;
// gotowy ekran zapisu gry (docs/scene/save.md): sloty z datą i czasem gry, Zapisz / Wczytaj
export const STD_SCREENS = { saves: { title: 'Save / Load', items: [{ type: 'saves' }, { label: 'Back', do: 'back', sub: true }] } };

export function emptyUI(name = 'Game UI') {
  return { format: FORMAT, version: VERSION, name, skin: 'space', start: '', pause: '', win: '', lose: '', screens: {}, hud: [], windows: [] };
}
// sprawdza i uzupełnia definicję z pliku, zasobu albo od AI
// ctx.has — co ma scena (js/core/graphics-options.js sceneHas): gotowy ekran grafiki pokazuje tylko opcje, które mają
// tam sens; screens.graphics = { standard: true, options: [id albo grupa…] } — gra wybiera opcje sama, { standard: true,
// asset: nazwa } — zestaw z laboratorium grafiki
export function normalizeUI(d, ctx = {}) {
  if (!d || typeof d !== 'object' || d.format !== FORMAT) throw new Error('Not a GameLaboratory UI (format: ' + FORMAT + ').');
  // wersja: całkowita 1…VERSION (brak — dawna definicja, jak 1); nowsza albo zła — błąd, nie ciche przycięcie do obecnego schematu
  if (d.version != null && !(Number.isInteger(d.version) && d.version >= 1 && d.version <= VERSION)) throw new Error(`The game UI has an unsupported format version (${JSON.stringify(d.version)}; this one reads 1 to ${VERSION}).`);
  const u = emptyUI(String(d.name || 'Game UI'));
  u.skin = d.skin || 'space'; u.start = String(d.start || ''); u.pause = String(d.pause || ''); u.win = String(d.win || ''); u.lose = String(d.lose || '');
  u.screens = d.screens && typeof d.screens === 'object' ? { ...d.screens } : {};
  // gotowe ekrany: ustawienia gry { graphics: 'standard', controls: 'standard', audio } (js/core/settings.js) i zapis gry { saves: 'standard' }
  if (u.screens.graphics === 'standard' || (obj(u.screens.graphics) && u.screens.graphics.standard === true)) {
    const v = u.screens.graphics, set = obj(v) && typeof v.asset === 'string' ? getAsset('graphics', v.asset) : null;
    const list = set && Array.isArray(set.options) ? set.options : obj(v) && Array.isArray(v.options) ? v.options : null;
    u.screens.graphics = graphicsScreen(ctx.has || null, list);
  }
  for (const [id, v] of Object.entries(u.screens)) if (v === 'standard') { const std = SETTINGS_SCREENS[id] || STD_SCREENS[id]; if (std) u.screens[id] = JSON.parse(JSON.stringify(std)); else delete u.screens[id]; }
  // wnętrze: ekran — obiekt z listą pozycji (items), pozycja — obiekt (nieznany rodzaj — przycisk), liczby suwaka
  // skończone, listy wyborów — tablice; HUD — rodzaj z HUD_TYPES, etykiety telegrafu — lista; okno — id, treść (body) — lista
  // bloków ze znanym rodzajem. Zła pozycja odpada, pole złego typu — jak brak pola (rysowanie nic nie zakłada)
  for (const [id, v] of Object.entries(u.screens)) { const sc = cleanScreen(v); if (sc) u.screens[id] = sc; else delete u.screens[id]; }
  u.hud = Array.isArray(d.hud) ? d.hud.filter((x) => obj(x) && HUD_TYPES.includes(x.type)).map((x) => {
    const o = textFields({ ...x }, ['id', 'at', 'label', 'bind', 'color', 'unit']);
    if ('steps' in o && !Array.isArray(o.steps)) delete o.steps; else if (o.steps) o.steps = o.steps.map(String);
    for (const k of ['low', 'fade']) if (k in o && !Number.isFinite(o[k])) delete o[k];
    if ('max' in o && !Number.isFinite(o.max) && typeof o.max !== 'string') delete o.max;
    if (o.type === 'log' && 'max' in o && !(Number.isInteger(o.max) && o.max >= 1 && o.max <= 500)) delete o.max;   // dziennik: liczba wpisów
    if ('digits' in o && digitsOf(o.digits) !== o.digits) delete o.digits;
    return o;
  }) : [];
  u.windows = Array.isArray(d.windows) ? d.windows.filter((x) => obj(x) && (typeof x.id === 'string' || typeof x.id === 'number') && String(x.id)).map((x) => {
    const o = textFields({ ...x, id: String(x.id) }, ['title', 'key', 'at']);
    o.body = Array.isArray(x.body) ? x.body.filter((b) => obj(b) && BODY_TYPES.includes(b.type)).map((b) => textFields({ ...b }, ['text', 'label', 'bind', 'unit', 'tree', 'points'])) : [];
    return o;
  }) : [];
  // dwa okna o jednym id: działa pierwsze (otwieranie, klawisz i zamykanie idą po id)
  const ids = new Set(); u.windows = u.windows.filter((w) => { if (!ids.has(w.id)) return ids.add(w.id); console.warn(`game UI "${u.name}": two windows have the id "${w.id}" — only the first one is used`); return false; });
  if (obj(d.voices)) u.voices = { ...d.voices };
  return u;
}
const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const BODY_TYPES = ['text', 'value', 'stats', 'list', 'tree'];
// pola tekstowe: napis zostaje, liczba — napisem, inne — znikają
function textFields(o, keys) { for (const k of keys) if (k in o) { if (typeof o[k] === 'number') o[k] = String(o[k]); else if (typeof o[k] !== 'string') delete o[k]; } return o; }
function cleanScreen(v) {
  if (!obj(v)) return null;
  const sc = textFields({ ...v }, ['title', 'text']);
  sc.items = Array.isArray(v.items) ? v.items.filter(obj).map((it0) => {
    const it = textFields({ ...it0 }, ['type', 'label', 'bind', 'do']);
    for (const k of ['min', 'max', 'step']) if (k in it && !Number.isFinite(it[k])) delete it[k];
    if ('options' in it && !Array.isArray(it.options)) delete it.options;
    if ('actions' in it && !Array.isArray(it.actions)) delete it.actions;
    if ('presets' in it && !obj(it.presets)) delete it.presets;
    else if (it.presets) it.presets = Object.fromEntries(Object.entries(it.presets).filter(([, p]) => obj(p)));
    return it;
  }) : [];
  return sc;
}

export function createGameUI(parent, def0, { state = {}, keys = true, settings = null } = {}) {
  const root = h('div', { class: 'gui' });
  parent.append(root);
  let def = normalizeUI(def0), S = state;
  const listeners = new Set(), emit = (a, arg, more) => listeners.forEach((f) => f(a, arg, more));
  // ustawienia gry: kopia danych magazynu w stanie gry; zmiana w menu → magazyn (sanitize, zapis) → z powrotem do stanu
  const copy = (o) => JSON.parse(JSON.stringify(o));
  if (settings) S = { ...S, settings: copy(settings.data) };
  let syncing = false;
  const offSettings = settings ? settings.onChange((d) => { if (syncing) return; S = { ...S, settings: copy(d) }; if (screens.open) screens.refresh(); refresh(); }) : null;
  function pushSettings() {
    if (!settings || JSON.stringify(S.settings) === JSON.stringify(settings.data)) return;
    syncing = true; settings.set(S.settings); syncing = false;
    S = { ...S, settings: copy(settings.data) }; emit('settings', settings.data);
  }

  // dźwięki UI: skórka definicji; kliknięcia i najechania na przyciski — z całej nakładki
  const snd = uiSounds(() => def.skin);
  root.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button')) snd.play('click'); }, true);
  let hovered = null;
  root.addEventListener('pointerover', (e) => { const b = e.target.closest && e.target.closest('button'); if (b && b !== hovered && !b.disabled) snd.play('hover'); hovered = b || null; });
  const hud = createHud(root);
  const screens = createScreens(root, {
    onAction: (a, arg, how) => {
      if (a === 'screen') snd.play(how === 'back' ? 'back' : 'open');
      else if (a === 'resume' && how === 'closed') snd.play('close');
      if (a === 'window') ui.open(arg);
      else if (a === 'reset' && settings) { syncing = true; try { settings.reset(arg || undefined); } catch (e) { console.warn('game UI: ' + e.message); } syncing = false; S = { ...S, settings: copy(settings.data) }; screens.refresh(); emit('settings', settings.data); }
      else emit(a, arg);
      hud.visible = !screens.open;
    },
    getState: () => S, setState: (s) => { S = s; pushSettings(); refresh(); },
  });
  const fpsEl = h('div', { class: 'gFps', hidden: true }); root.append(fpsEl);

  /* ---- okna gry (wygląd okien ze Space: ramka, kwadracik przy nagłówku, linia, przewijana treść) ---- */
  const winLayer = h('div', { class: 'gWins' }); root.append(winLayer);
  const wins = new Map();   // id → { d, el, body, keep }
  /* drzewka: definicja i stan gracza na nazwę (wspólne dla okien z tym samym drzewkiem); widok żyje razem z oknem */
  const trees = new Map();   // nazwa → { def, state }
  function treeOf(name) {
    if (typeof name !== 'string') return null;   // nazwa drzewka — tekst (obiekt jako klucz wołałby swoje toString)
    if (!trees.has(name)) {
      const d = getAsset('tree', name) || (Object.hasOwn(TREE_SAMPLES, name) ? TREE_SAMPLES[name] : null);
      let def = null; try { def = d ? normalizeTree(d) : null; } catch { def = null; }
      trees.set(name, def ? { def, state: new TreeState(def) } : null);
    }
    return trees.get(name);
  }
  // budżet jest jeden na drzewko: ścieżka punktów z pierwszego bloku, który ją podaje (ta sama w każdym oknie, w zakupie
  // i w zapisie gry); bez ścieżki — bez limitu (∞)
  const pointsPath = (name) => { const b = def.windows.flatMap((w) => w.body || []).find((x) => x.type === 'tree' && x.tree === name && x.points); return b ? b.points : null; };
  const budget = (name) => { const path = pointsPath(name); return path ? +pick(S, path) || 0 : Infinity; };
  const txt = (v, what) => { if (typeof v !== 'string' && !(typeof v === 'number' && Number.isFinite(v))) throw new Error(`${what}: a text`); return v; };
  function buyTree(name, id) {
    if (typeof name !== 'string' || typeof id !== 'string') throw new Error('buy: the tree name and the node id — texts');
    const t = treeOf(name); if (!t) return null;
    const path = pointsPath(name), pts = budget(name), cost = t.state.costOf(id);
    if (!t.state.buy(id, pts)) { snd.play('deny'); return { bought: false, state: t.state.state(id), next: cost }; }
    snd.play('buy');
    if (path) S = place(S, path, pts - cost);
    refresh(); const r = { tree: name, id, level: t.state.level(id), cost, effects: t.state.effects() }; emit('buy', r);
    return { bought: true, ...r };
  }
  function treeBlock(b) {
    const t = treeOf(b.tree);
    if (!t) return h('p', {}, `No tree "${b.tree}".`);
    const pts = () => budget(b.tree), pl = () => (document.documentElement.lang || '').startsWith('pl');
    const name = () => (pl() && t.def.points.labelPl) || t.def.points.label;
    const head = h('div', { class: 'gTreePts' }), box = h('div', { class: 'gTree' });
    const bg = backgroundWatcher(() => t.def.background, () => { if (view instanceof PcbView) view.layout(); });
    const View = t.def.view === 'pcb' ? PcbView : RadialView;
    const view = new View(box, { getTree: () => t.def, getState: () => t.state, getPoints: pts, pl, pointsName: name, getBackground: () => bg.get(),
      onBuy: (id) => buyTree(b.tree, id) });
    const el = h('div', { class: 'gTreeWrap' }, head, box);
    el.update = () => { head.textContent = `${pts().toLocaleString(pl() ? 'pl' : 'en')} ${name()}`; };
    el.dispose = () => { view.destroy(); bg.dispose(); };
    return el;
  }
  const text = (x) => (x == null || typeof x === 'object' ? '—' : String(x));   // wartość ze stanu gry jako napis
  function winBody(w, keep) {
    return (w.body || []).map((b, i) => {
      if (b.type === 'tree') { const el = keep[i] || treeBlock(b); if (el.update) { keep[i] = el; el.update(); } return el; }   // bez drzewka — sam komunikat; drzewko zapisane później pojawi się przy odświeżeniu
      if (b.type === 'text') return h('p', {}, b.text || '');
      if (b.type === 'value') { const x = pick(S, b.bind); return h('div', { class: 'st' }, h('span', {}, b.label || b.bind), h('b', {}, (typeof x === 'number' ? +x.toFixed(2) : x ?? '—') + (b.unit ? ' ' + b.unit : ''))); }
      if (b.type === 'stats') { const o0 = pick(S, b.bind), o = o0 && typeof o0 === 'object' ? o0 : {}; return h('div', { class: 'gStats' }, Object.entries(o).map(([k, v]) => h('div', { class: 'st' }, h('span', {}, k), h('b', {}, String(v))))); }
      if (b.type === 'list') { const a0 = pick(S, b.bind), a = Array.isArray(a0) ? a0 : []; return h('ul', { class: 'gList' }, a.filter((x) => x != null).map((x) => h('li', {}, typeof x === 'object' ? [h('span', {}, text(x.name)), x.n != null ? h('b', {}, '×' + text(x.n)) : null] : String(x)))); }   // pusta pozycja — pominięta
      return null;
    });
  }
  function drawWin(id) {
    const w = wins.get(id); if (!w) return;
    const kids = winBody(w.d, w.keep);
    if (kids.length !== w.body.children.length || kids.some((k, i) => k !== w.body.children[i])) w.body.replaceChildren(...kids);   // widok drzewka zostaje na miejscu
  }
  function buildWins() {
    for (const w of wins.values()) { w.el.remove(); w.keep.forEach((k) => k && k.dispose && k.dispose()); } wins.clear(); trees.clear();
    for (const d of def.windows) {
      const body = h('div', { class: 'gWinBody' }), wide = (d.body || []).some((b) => b.type === 'tree');
      const el = h('div', { class: 'gWin at-' + (d.at || 'c') + (wide ? ' wide' : ''), hidden: true, 'data-id': d.id },
        h('div', { class: 'gWinHead' }, h('i', { class: 'gSq' }), h('b', { class: 'gHd' }, d.title || d.id), d.key ? h('kbd', {}, d.key) : null,
          btn('×', () => ui.close(d.id), 'gClose')),
        h('div', { class: 'gLine' }), body);
      winLayer.append(el); wins.set(d.id, { d, el, body, keep: [] });
    }
  }

  /* ---- okno dialogowe: postać albo narrator, tekst pisany po literze, wybory (klik, 1–9), dalej (klik, Enter, spacja) ---- */
  const dlgWho = h('b', { class: 'gWho' }), dlgText = h('p', { class: 'gSay' }), dlgChoices = h('div', { class: 'gChoices' }), dlgMore = h('span', { class: 'gMore' }, '▼');
  const dlg = h('div', { class: 'gDialog', hidden: true }, dlgWho, dlgText, dlgChoices, dlgMore);
  root.append(dlg);
  let dlgDone = null, typing = 0, full = '';
  function finishTyping() { if (typing) { clearInterval(typing); typing = 0; dlgText.textContent = full; } }
  // odpowiedzi: sprawdzone i skopiowane przed zmianą okna (te same dla przycisków, klawiszy i zdarzenia)
  function say({ who = '', text = '', choices: list = [], side = 'b', speed = 40, voice = null } = {}) {
    if (list != null && !(Array.isArray(list) && list.every((c) => typeof c === 'string' || typeof c === 'number'))) return Promise.reject(new Error('say: choices — a list of texts'));
    const choices = (list || []).map(String);
    // poprzednia rozmowa się kończy; gdy jej odbiorca otworzył następną, kończy się i ta — każda obietnica dostaje odpowiedź, a zostaje ta rozmowa
    for (let i = 0; dlgDone && i < 20; i++) dlgDone(-1);
    const spoken = snd.voice(String(text), voice || (def.voices && def.voices[who]));   // głos postaci — wtedy bez dźwięku pisania
    dlg.hidden = false; dlg.dataset.side = side; dlg.classList.toggle('narrator', !who);
    dlgWho.textContent = who; full = String(text); dlgText.textContent = ''; dlgChoices.replaceChildren(); dlgMore.hidden = choices.length > 0;
    let i = 0; finishTyping();
    if (speed > 0) typing = setInterval(() => { i += 1; dlgText.textContent = full.slice(0, i); if (!spoken && /\S/.test(full[i - 1] || '')) snd.play('type'); if (i >= full.length) finishTyping(); }, 1000 / speed);
    else dlgText.textContent = full;
    return new Promise((res) => {
      const end = (k) => { dlg.hidden = true; finishTyping(); dlgDone = null; if (k >= 0) snd.play('choice'); snd.stopVoice(); res(k); emit('choice', k, choices[k]); };   // obietnica najpierw: błąd odbiorcy jej nie zatrzyma
      dlgDone = end;
      choices.forEach((c, k) => dlgChoices.append(btn(`${k + 1}. ${c}`, () => end(k))));
      dlg.onclick = (e) => { if (e.target.closest('button')) return; if (typing) finishTyping(); else if (!choices.length) end(-1); };
      dlg._choices = choices.length;
    });
  }

  /* ---- klawisze: Esc (dialog → okno → menu → pauza), klawisze okien, wybory dialogu ---- */
  function onKey(e) {
    if (root.hidden || (e.target.closest && e.target.closest('input, textarea, select'))) return;
    if (dlgDone) {
      if (e.key === 'Escape') { e.preventDefault(); dlgDone(-1); return; }   // rozmowa zamknięta bez wyboru; menu i okna — dopiero następny Esc
      const n = parseInt(e.key, 10);
      if (dlg._choices && n >= 1 && n <= dlg._choices) { e.preventDefault(); dlgDone(n - 1); }
      else if (!dlg._choices && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (typing) finishTyping(); else dlgDone(-1); }
      return;
    }
    if (e.key === 'Escape') {
      const open = [...wins.values()].filter((w) => !w.el.hidden);
      if (open.length) { e.preventDefault(); open.forEach((w) => ui.close(w.d.id)); return; }
      if (screens.open) { e.preventDefault(); screens.back(); return; }
      if (def.pause && def.screens[def.pause]) { e.preventDefault(); ui.show(def.pause); }
      return;
    }
    if (screens.open) return;
    const w = def.windows.find((x) => x.key && x.key.toLowerCase() === e.key.toLowerCase());
    if (w) { e.preventDefault(); ui.toggle(w.id); }
  }
  if (keys) addEventListener('keydown', onKey);

  // skala UI z rozmiaru nakładki (jak --uiScale Space: projekt w 1280 × 800, tu przez wielkość czcionki)
  const ro = new ResizeObserver(() => { const r = root.getBoundingClientRect(); root.style.setProperty('--g-scale', Math.max(0.7, Math.min(1.5, Math.min(r.width / 1280, r.height / 800))).toFixed(3)); });
  ro.observe(root);

  function refresh() { hud.update(S); for (const [id, w] of wins) if (!w.el.hidden) drawWin(id); }
  const ui = {
    el: root,
    get def() { return def; }, get state() { return S; },
    load(d) {
      def = normalizeUI(d); applySkin(root, def.skin); hud.build(def.hud); screens.build(def.screens); buildWins(); refresh();
      if (def.start && def.screens[def.start]) screens.show(def.start); else { screens.hide(); }
      hud.visible = !screens.open;
    },
    skin(s) { def.skin = s; applySkin(root, s); },
    // z magazynem ustawień `settings` w stanie gry pochodzi zawsze z niego (zmienia je menu albo store.update)
    set(s) { S = typeof s === 'function' ? s(S) : { ...S, ...s }; if (settings) S.settings = copy(settings.data); refresh(); if (screens.open && s && s.saves) screens.refresh(); },   // sloty zapisu — ekran „saves” od razu
    show: (id) => { if (typeof id !== 'string') throw new Error('show: a screen id — a text'); const ok = screens.show(id); hud.visible = !screens.open; return ok; },
    back: () => screens.back(), hide: () => screens.hide(),
    open(id) { const w = wins.get(id); if (!w) return false; if (w.el.hidden) snd.play('open'); w.el.hidden = false; drawWin(id); emit('window', id); return true; },
    get asking() { return !!dlgDone && dlg._choices > 0; },   // dialog czeka na wybór (cyfry są jego)
    close(id) { const w = wins.get(id); if (w && !w.el.hidden) { w.el.hidden = true; snd.play('close'); } },
    toggle(id) { const w = wins.get(id); if (!w) return false; return w.el.hidden ? ui.open(id) : (ui.close(id), true); },
    tree: (name) => (treeOf(name) || {}).state || null, buy: (name, id) => buyTree(name, id),
    // teksty dziennika i baneru: tekst albo liczba; rodzaj i id — tekst; czas baneru — sekundy > 0
    say, log: (m, k, id) => { txt(m, 'log: message'); if (k != null && typeof k !== 'string') throw new Error('log: kind — a text'); if (id != null && typeof id !== 'string') throw new Error('log: id — a text'); snd.play('log'); return hud.log(String(m), k, id); },
    banner: (t, s, time) => { txt(t, 'banner: text'); if (s != null) txt(s, 'banner: subtitle'); if (time != null && !(typeof time === 'number' && time > 0 && time <= 60)) throw new Error('banner: time — seconds 0–60'); snd.play('banner'); return hud.banner(String(t), s == null ? '' : String(s), time ?? undefined); }, sounds: snd,
    on(f) { listeners.add(f); return () => listeners.delete(f); },
    tick(dt) { hud.tick(dt); },
    fps(n) { const on = !!pick(S, 'settings.gfx.showFps'); fpsEl.hidden = !on; if (on) fpsEl.textContent = Math.round(n) + ' fps'; },
    get settings() { return settings; },
    get menuOpen() { return screens.open; }, get screen() { return screens.current; },
    // koniec UI kończy też rozmowę: czekający ui.say() dostaje −1 (anulowanie), pisanie i głos stają
    destroy() { screens.dispose(); finishTyping(); if (dlgDone) dlgDone(-1); snd.stopVoice(); if (keys) removeEventListener('keydown', onKey); if (offSettings) offSettings(); ro.disconnect(); for (const w of wins.values()) w.keep.forEach((k) => k && k.dispose && k.dispose()); root.remove(); listeners.clear(); },
  };
  ui.load(def);
  return ui;
}
