// UI gry · widżety przy scenie (z trybu gry laboratorium chemicznego Tornado.io): karta właściwości zaznaczonego
// obiektu, pierścień czynności wokół punktu na ekranie, podpis przy kursorze, okienko ilości, menu kontekstowe, pasek
// ikon z szufladami i dymek komunikatów. Same elementy DOM w nakładce UI gry (.gui — tokeny i arkusz skórki,
// css/widgets.css); co zaznaczyć, jakie czynności i gdzie jest obiekt na ekranie — mówi gra. Teksty przychodzą w języku
// gry (bez tłumaczeń tutaj). Bez Three.js: położenia to piksele w oknie przeglądarki (clientX / clientY).
//   createCard(root, { emptyTitle, foldTitle })        karta w rogu: add(klucz, element), show(klucz | null, tytuł)
//   createRing(root)                                   set([{ icon, label, fn, on, dis }], po), at(x, y, widoczny), hide()
//   createTip(root)                                    tip(tekst, x, y, rodzaj: '' | 'ok' | 'bad' | 'info' | 'hover'); bez tekstu — chowa
//   createAmount(root)                                 ask({ title, unit, value, max, step, wheel, presets, all, ok, cancel, note, at, onOk })
//   createMenu(root)                                   open(x, y, [{ label, fn, sub }]), close()
//   createDock(root, { drawers, quick, closeTitle })   pasek ikon na dole i szuflada nad nim: open(id), close(), current
//   createToast(root)                                  show(tekst, sekundy) — dymek nad paskiem; step(dt) co klatkę
import { h } from './dom.js';

// punkt w oknie przeglądarki → położenie w nakładce (root ma position: absolute i może nie zaczynać się w rogu okna)
function local(root, x, y) { const r = root.getBoundingClientRect(); return { x: x - r.left, y: y - r.top, w: r.width, h: r.height }; }
const px = (el, x, y) => { el.style.left = `${Math.round(x)}px`; el.style.top = `${Math.round(y)}px`; };

/* ---------- karta właściwości ---------- */
export function createCard(root, { emptyTitle = 'Nothing selected', foldTitle = 'Fold' } = {}) {
  const title = h('b', { class: 'gCardTitle', text: emptyTitle }), fold = h('button', { type: 'button', class: 'gIcon', title: foldTitle, text: '▾' });
  const body = h('div', { class: 'gCardBody' }), el = h('section', { class: 'gCard empty' }, h('header', {}, title, fold), body);
  fold.onclick = () => el.classList.toggle('folded');
  root.append(el);
  const parts = new Map();
  return {
    el, body,
    // część karty pod kluczem (np. 'vessel', 'none'): element zostaje swój — gra pisze do niego jak dotąd
    add(key, node) { node.dataset.card = key; body.append(node); parts.set(key, node); return node; },
    show(key, text) {
      for (const [k, n] of parts) n.hidden = k !== (key ?? 'none');
      title.textContent = text || emptyTitle; el.classList.toggle('empty', key == null);
    },
  };
}

/* ---------- pierścień czynności ---------- */
export function createRing(root) {
  const el = h('div', { class: 'gRing', hidden: true }); root.append(el);
  return {
    el,
    // czynności na okręgu, pierwsza u góry; po kliknięciu fn(), potem after() (np. odświeżenie karty i pierścienia)
    set(acts, after) {
      el.replaceChildren(...acts.map((a, i) => {
        const b = h('button', { type: 'button', class: `gAct${a.on ? ' on' : ''}`, title: a.label, 'aria-label': a.label, disabled: !!a.dis }, a.icon);
        b.onclick = (e) => { e.stopPropagation(); a.fn(); if (after) after(); };
        b.style.setProperty('--a', `${(i / acts.length) * 360 - 90}deg`);
        return b;
      }));
      el.hidden = !acts.length;
    },
    at(x, y, visible = true) { const p = local(root, x, y); px(el, p.x, p.y); el.style.visibility = visible ? 'visible' : 'hidden'; },
    hide() { el.hidden = true; },
    get hidden() { return el.hidden; },
  };
}

/* ---------- podpis przy kursorze ---------- */
export function createTip(root) {
  const el = h('div', { class: 'gTip', hidden: true }); root.append(el);
  const tip = (text, x = 0, y = 0, kind = '') => {
    el.hidden = !text; if (!text) return;
    el.textContent = text; el.className = `gTip${kind ? ' ' + kind : ''}`;
    const p = local(root, x, y); px(el, p.x + 16, p.y + 14);
  };
  tip.el = el;
  return tip;
}

/* ---------- okienko ilości ---------- */
export function createAmount(root) {
  const el = h('div', { class: 'gPop', hidden: true }); root.append(el);
  let onClose = null, turn = 0;   // turn — numer otwarcia: uchwyt zamyka tylko swoje pytanie
  function close() { el.hidden = true; el.onwheel = null; if (onClose) { const f = onClose; onClose = null; f(); } }
  // o: title, unit, value (na start), max (Infinity — bez górnej granicy), step (pola), wheel(amt, ±1) → nowa ilość,
  // presets (szybkie wartości), all (napis przycisku „wszystko” przy skończonym max), ok / cancel (napisy), note,
  // at: { x, y } (punkt w oknie), onOk(ilość), fmt(liczba) → napis, digits (miejsca po przecinku w polu)
  function ask(o) {
    if (!el.hidden) close();   // poprzednie pytanie: koniec bez odpowiedzi (jego onClose)
    const mine = ++turn, max = Number.isFinite(o.max) ? Math.max(0, o.max) : Infinity, digits = o.digits ?? 1, fmt = o.fmt || ((x) => String(x));
    let amt = Math.min(max, Math.max(0, +o.value || 0));
    const inp = h('input', { type: 'number', min: 0, step: o.step ?? 1, value: String(amt) });
    // pole pokazuje dokładnie to, co zostanie zatwierdzone. Kółko zaokrągla ilość do miejsc pola; szybkie wartości
    // i „wszystko” są dokładne (exact)
    const set = (x, exact) => { const v = Math.max(0, Math.min(max, +x || 0)), r = exact ? v : Math.min(max, +v.toFixed(digits)); amt = r; inp.value = String(r); };
    inp.oninput = () => { amt = Math.max(0, Math.min(max, +inp.value || 0)); };
    el.onwheel = (e) => { e.preventDefault(); if (o.wheel) set(o.wheel(amt, e.deltaY < 0 ? 1 : -1)); };
    const quick = (o.presets || []).filter((x) => x <= max).map((x) => { const b = h('button', { type: 'button' }, fmt(x)); b.onclick = () => set(x, true); return b; });
    if (Number.isFinite(max) && o.all) { const b = h('button', { type: 'button' }, o.all); b.onclick = () => set(max, true); quick.push(b); }
    const go = h('button', { type: 'button', class: 'primary' }, o.ok || 'OK'), cancel = h('button', { type: 'button' }, o.cancel || 'Cancel');
    go.onclick = () => { const a = amt; close(); if (a > 0 && o.onOk) o.onOk(a); };
    cancel.onclick = close;
    inp.onkeydown = (e) => { if (e.code === 'Enter' || e.code === 'NumpadEnter') go.click(); };
    el.replaceChildren(h('b', {}, o.title || ''), quick.length ? h('div', { class: 'gBtns' }, quick) : null,
      h('div', { class: 'gRow' }, inp, h('span', {}, o.unit || '')), h('div', { class: 'gBtns' }, go, cancel), o.note ? h('p', { class: 'gNote' }, o.note) : null);
    el.hidden = false; onClose = o.onClose || null;
    const p = local(root, o.at ? o.at.x : innerWidth / 2, o.at ? o.at.y : innerHeight / 2), r = el.getBoundingClientRect();
    px(el, Math.min(p.w - r.width - 8, Math.max(8, p.x - r.width / 2)), Math.min(p.h - r.height - 8, Math.max(8, p.y - r.height - 20)));
    inp.focus(); inp.select();
    return { close: () => { if (mine === turn && !el.hidden) close(); } };
  }
  return { el, ask, close, get shown() { return !el.hidden; } };
}

/* ---------- menu kontekstowe ---------- */
export function createMenu(root) {
  const el = h('div', { class: 'gMenu', hidden: true }); root.append(el);
  function close() { el.hidden = true; }
  function open(x, y, items) {
    el.replaceChildren(...items.map((it) => { const b = h('button', { type: 'button' }, it.label + (it.sub ? ' ▸' : '')); b.onclick = () => { close(); it.fn(); }; return b; }));
    el.hidden = !items.length; if (!items.length) return;
    const p = local(root, x, y), r = el.getBoundingClientRect();
    px(el, Math.max(4, Math.min(p.w - r.width - 4, p.x)), Math.max(4, Math.min(p.h - r.height - 4, p.y)));
  }
  return { el, open, close, get shown() { return !el.hidden; } };
}

/* ---------- pasek ikon i szuflady ---------- */
// drawers: [{ id, icon, label, node }] — node: treść szuflady (element gry); quick: [{ icon, label, fn }] — przyciski
// bez szuflady (za kreską); onOpen(id) — przed pokazaniem szuflady (np. odświeżenie treści)
export function createDock(root, { drawers = [], quick = [], closeTitle = 'Close', onOpen = null } = {}) {
  const title = h('b', {}), x = h('button', { type: 'button', class: 'gIcon', title: closeTitle }, '×'), body = h('div', { class: 'gDrawerBody' });
  const drawer = h('section', { class: 'gDrawer', hidden: true }, h('header', {}, title, x), body);
  const bar = h('nav', { class: 'gDock' });
  const holders = new Map();
  for (const d of drawers) { const w = h('div', { hidden: true }, d.node); body.append(w); holders.set(d.id, w); }
  let current = null;
  const mark = () => { for (const b of bar.querySelectorAll('button[data-d]')) b.classList.toggle('on', b.dataset.d === current); };
  function open(id) {
    if (current === id) { close(); return; }
    const d = drawers.find((q) => q.id === id); if (!d) return;
    current = id; title.textContent = d.label; drawer.hidden = false;
    for (const [k, w] of holders) w.hidden = k !== id;
    if (onOpen) onOpen(id);
    mark();
  }
  function close() { current = null; drawer.hidden = true; mark(); }
  x.onclick = close;
  const item = (icon, label, fn) => { const b = h('button', { type: 'button', title: label }, h('i', {}, icon), h('span', {}, label)); b.onclick = fn; return b; };
  bar.append(...drawers.map((d) => { const b = item(d.icon, d.label, () => open(d.id)); b.dataset.d = d.id; return b; }),
    ...(quick.length ? [h('span', { class: 'gSep' }), ...quick.map((q) => item(q.icon, q.label, q.fn))] : []));
  root.append(drawer, bar);
  return { el: bar, drawer, open, close, get current() { return current; } };
}

/* ---------- dymek komunikatów ---------- */
export function createToast(root) {
  const el = h('div', { class: 'gToast' }); root.append(el);
  let t = 0;
  return {
    el,
    show(text, sec = 6) { el.textContent = text || ''; el.classList.toggle('show', !!text); t = text ? sec : 0; },
    step(dt) { if (t > 0 && (t -= dt) <= 0) el.classList.remove('show'); },
  };
}
