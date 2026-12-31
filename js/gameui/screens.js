// UI gry · ekrany menu (z Battle, js/ui/menu.js — tam stałe ekrany jednej gry: menu główne z wyborem okrętu, pauza,
// wyniki, opcje). Tu ekrany z danych: stos ekranów z cofaniem jak w Battle, pozycje i ustawienia z definicji UI.
//
// ekran: { title, text?, layout?: 'side' | 'center', items: [pozycja] } — w tytule i tekście {ścieżka} ze stanu gry
// (np. {end.text}, {rules.score}; brak wartości — puste)
// pozycja: przycisk { label, do, sub? } albo ustawienie { type: 'slider' | 'toggle' | 'choice', label, bind, min?, max?,
//   step?, options? } (wartość w stanie gry, bind np. 'settings.gfx.scale'; opcja wyboru: napis albo { value, label })
//   albo { type: 'presets', label, bind, presets? } (zestawy wartości naraz, np. grafika: wysoka / lekka — domyślnie
//   GFX_PRESETS z js/core/settings.js) albo { type: 'keys', bind } (klawisze czynności: klik i wciśnięcie klawisza,
//   Esc — bez zmiany; czynności — KEY_ACTIONS z js/core/settings.js)
//   albo { type: 'heading', label } (nagłówek grupy, np. w Opcjach grafiki)
//   albo { type: 'saves', mode?: 'save' | 'load' } (sloty zapisu gry ze stanu „saves”: Zapisz / Wczytaj; bez mode — oba)
// do: 'screen:<id>' (następny ekran), 'back', 'resume' (zamyka menu — gra), 'window:<id>' (okno gry), 'event:<nazwa>'
//     (zdarzenie dla gry), 'quit' (zdarzenie quit), 'reset:<część>' (ustawienia domyślne: gfx, mouse, keys, audio),
//     'save:<slot>', 'load:<slot>', 'continue' (zapis gry: slot 1…9, quick, auto; continue — najnowszy zapis sceny)
import { h, btn, pick, safePath } from './dom.js';
import { GFX_PRESETS, KEY_ACTIONS, keyName } from '../core/settings.js';

const pl = () => (document.documentElement.lang || '').startsWith('pl');
const L = (x) => (pl() && x.labelPl) || x.label;   // napis pozycji: labelPl, gdy strona po polsku (Opcje grafiki z katalogu — js/core/graphics-options.js)

export function createScreens(root, { onAction, getState, setState }) {
  const el = h('div', { class: 'gMenu', hidden: true });
  root.append(el);
  let defs = {}, current = null;
  const history = [];

  const setPath = (path, v) => setPaths([[path, v]]);
  // kilka wartości naraz (preset): stan i słuchacze dostają od razu komplet, jeden raz
  function setPaths(list) {
    const s = { ...getState() }, ok = list.filter(([path]) => safePath(path));   // __proto__ i podobne — nic (ochrona prototypów)
    if (!ok.length) return;
    for (const [path, v] of ok) {
      const keys = path.split('.'), last = keys.pop();
      const o = keys.reduce((a, k) => (a[k] = Array.isArray(a[k]) ? a[k].slice() : a[k] && typeof a[k] === 'object' ? { ...a[k] } : {}), s);   // kopie na drodze zmiany: poprzedni stan gry zostaje nietknięty
      o[last] = v;
    }
    setState(s);
    marks.forEach((f) => f());   // przyciski presetów: zaznaczenie po każdej zmianie (ręczna zmiana — preset „własny”)
  }
  let marks = [];
  function row(it) {
    const val = pick(getState(), it.bind);
    if (it.type === 'slider') {
      const out = h('span', { class: 'val' }), inp = h('input', { type: 'range', min: it.min ?? 0, max: it.max ?? 1, step: it.step ?? 0.01 });
      inp.value = val ?? it.min ?? 0; out.textContent = inp.value;
      inp.addEventListener('input', () => { out.textContent = inp.value; setPath(it.bind, +inp.value); });
      return h('label', { class: 'orow' }, h('span', {}, L(it)), inp, out);
    }
    if (it.type === 'toggle') {
      const inp = h('input', { type: 'checkbox' }); inp.checked = !!val;
      inp.addEventListener('change', () => setPath(it.bind, inp.checked));
      return h('label', { class: 'orow chk' }, inp, h('span', {}, L(it)));
    }
    if (it.type === 'choice') {
      const box = h('div', { class: 'choices' });
      const opt = (o) => (o && typeof o === 'object' ? o : { value: o, label: String(o) });
      const draw = () => box.replaceChildren(...(it.options || []).map(opt).map((o) => btn(L(o) ?? String(o.value), () => { setPath(it.bind, o.value); draw(); }, pick(getState(), it.bind) === o.value ? 'on' : '')));
      draw();
      return h('div', { class: 'orow col' }, h('span', {}, L(it)), box);
    }
    if (it.type === 'heading') return h('h3', { class: 'oHead' }, L(it));
    if (it.type === 'presets') {   // zestaw wartości naraz; każde ustawienie można potem zmienić osobno
      const sets = it.presets || GFX_PRESETS;
      const ids = Object.keys(sets);
      const box = h('div', { class: 'choices' }, Object.entries(sets).map(([id, v]) => btn(L(v) || id[0].toUpperCase() + id.slice(1), () => {
        setPaths(Object.entries(v).filter(([k]) => k !== 'label' && k !== 'labelPl').map(([k, x]) => [it.bind + '.' + k, x]));
        if (current) draw(current);
      })));
      const mark = () => { const now = pick(getState(), it.bind + '.preset'); [...box.children].forEach((b, i) => b.classList.toggle('on', ids[i] === now)); };   // preset, na którym jest gracz
      marks.push(mark); mark();
      return h('div', { class: 'orow col' }, h('span', {}, L(it) || 'Preset'), box);
    }
    if (it.type === 'keys') {      // klawisze czynności: klik — czeka na klawisz (Esc — bez zmiany)
      const acts = it.actions ? KEY_ACTIONS.filter((a) => it.actions.includes(a.id)) : KEY_ACTIONS;
      const map = pick(getState(), it.bind) || {}, used = {};
      Object.values(map).forEach((c) => { used[c] = (used[c] || 0) + 1; });
      return h('div', { class: 'gKeys' }, acts.map((a) => {
        const path = it.bind + '.' + a.id, wait = !!waiting && waiting.path === path;   // nasłuch przeżywa ponowne rysowanie ekranu
        const b = btn(wait ? (pl() ? 'Wciśnij klawisz…' : 'Press a key…') : keyName(map[a.id]), () => listen(path), 'gKey' + (wait ? ' wait' : '') + (used[map[a.id]] > 1 ? ' dup' : ''));
        return h('div', { class: 'gKeyRow' }, h('span', {}, (pl() && a.labelPl) || a.label), b);
      }));
    }
    if (it.type === 'saves') {   // sloty zapisu gry (stan „saves” — ustawia gra, js/engine/play.js): nazwa, data i czas gry, Zapisz / Wczytaj
      const list = pick(getState(), it.bind || 'saves') || [];
      if (!list.length) return h('p', { class: 'gSavesNone' }, pl() ? 'Zapis działa w czasie gry.' : 'Saving works during the game.');
      return h('div', { class: 'gSaves' }, list.map((s) => {
        const load = it.mode !== 'save' ? btn(pl() ? 'Wczytaj' : 'Load', () => act('load:' + s.slot), 'ld') : null;
        if (load) load.disabled = !s.has;
        return h('div', { class: 'gSave' + (s.has ? '' : ' empty') }, h('div', { class: 't' }, h('span', { class: 'n' }, s.name), h('span', { class: 'i' }, s.info || (pl() ? 'pusty' : 'empty'))),
          s.canSave && it.mode !== 'load' ? btn(pl() ? 'Zapisz' : 'Save', () => act('save:' + s.slot), 'sv') : null, load);
      }));
    }
    return btn(L(it), () => act(it.do), it.sub ? 'sub' : '');
  }
  // przypisanie klawisza: następne wciśnięcie (w fazie przechwytywania — gra i menu go nie dostają)
  let waiting = null;
  function listen(path) {
    if (waiting) waiting.stop();
    const onKey = (e) => {
      e.preventDefault(); e.stopImmediatePropagation();
      stop(); if (e.code !== 'Escape') setPath(path, e.code);
      if (current) draw(current);
    };
    const stop = () => { removeEventListener('keydown', onKey, true); waiting = null; };
    waiting = () => { stop(); if (current) draw(current); }; Object.assign(waiting, { stop, path, on: current });
    addEventListener('keydown', onKey, true);
    if (current) draw(current);
  }
  const fill = (s) => String(s).replace(/\{([\w.]+)\}/g, (m, path) => { const v = pick(getState(), path); return v == null ? '' : typeof v === 'number' ? String(+v.toFixed(2)) : String(v); });
  function draw(id) {
    const d = defs[id]; if (!d) return false;
    if (waiting && waiting.on !== id) waiting.stop();   // inny ekran: następny klawisz nie jest już przypisaniem
    el.dataset.screen = id; el.dataset.layout = d.layout || (history.length ? 'center' : 'side');
    marks = [];
    const items = (d.items || []).map(row);
    el.replaceChildren(h('section', { class: 'screen' },
      d.title ? h(history.length ? 'h2' : 'h1', { class: history.length ? '' : 'logo' }, fill((pl() && d.titlePl) || d.title)) : null,
      d.text ? h('p', {}, fill(d.text)) : null,
      h('div', { class: 'stack' }, items)));
    return true;
  }
  function act(a = '') {
    const [k, arg] = String(a).split(/:(.*)/s);
    if (k === 'screen') show(arg);
    else if (k === 'back') back();
    else if (k === 'resume') hide();
    else onAction(k, arg);
  }
  function show(id, push = true) {
    if (!defs[id]) return false;
    if (push && current && current !== id) history.push(current);
    current = id; el.hidden = false; draw(id); onAction('screen', id);
    return true;
  }
  function back() { while (history.length && !defs[history[history.length - 1]]) history.pop(); if (history.length) { current = history.pop(); draw(current); onAction('screen', current, 'back'); } else hide(); }   // 'back' — dźwięk powrotu
  function hide() { const was = !el.hidden; if (waiting) waiting(); el.hidden = true; current = null; history.length = 0; onAction('resume', null, was ? 'closed' : ''); }   // 'closed' — menu było otwarte (dźwięk)
  return {
    el, show, back, hide, dispose() { if (waiting) waiting.stop(); },   // koniec UI: bez czekania na klawisz
    // ekran, którego nie ma w nowej definicji, znika też z historii cofania
    build(screens = {}) { defs = screens; history.splice(0, history.length, ...history.filter((id) => defs[id])); if (current && !defs[current]) hide(); else if (current) draw(current); },
    get current() { return current; },
    get open() { return !el.hidden; },
    refresh() { if (current) draw(current); },
  };
}
