// TreeKit — drzewko technologiczne (ulepszeń, badań) jako dane, dla dowolnej gry. Z Hive Hunger (js/core/SkillTree.js):
// stan gracza (kupione węzły, wydane punkty, co można kupić) i sumowanie efektów — ogólnie, nie dla jednej gry.
// Bez Three.js i bez DOM. Widoki: promienisty w pixel arcie (radial.js, z Hive Hunger) i „płytka drukowana” (pcb.js,
// z badań Space); laboratorium: labs/trees.html; okno w UI gry: blok { type: 'tree' } (js/gameui/gameui.js).
//
// Drzewko (format 'gamelab-tree', zasób „tree” w js/scene/assets.js):
// { format: 'gamelab-tree', version: 1, name, view: 'radial' | 'pcb' (jak gra pokazuje drzewko),
//   background: '' | nazwa obrazu (zasób „image” z laboratorium sztuki; background.js),
//   points: { label, labelPl } (jak gra nazywa punkty), branches: { id: { label, labelPl, color: '#rrggbb' } },
//   nodes: [{ id, name, namePl, kind, branch, parents, all, depth, angle, cost, levels, growth, effect, text, textPl, icon,
//     soon, color, note }], notes }
// kind: 'core' (korzeń, kupiony od początku) | 'hub' (rozgałęzienie: nie kupowane, otwarte, gdy otwarty rodzic) |
//   'trait' (cecha całości: romb) | 'unit' (jednostka, budowla: sześciokąt) | 'prop' (cecha jednostki: kółko); parents: wystarczy którykolwiek kupiony (all: true — wszystkie); depth: pierścień
//   (0 … 5, ułamki dozwolone), angle: stopnie od pionu (-110 … 110); levels: ile razy można kupić (jak ulepszenia Space;
//   1 — raz), growth: mnożnik kosztu na poziom (koszt poziomu L = round(cost · growth^L)); effect: { klucz statystyki:
//   liczba | true } na poziom — klucze to statystyki gry (system statystyk, TODO), liczby się sumują (jeden klucz — jeden
//   rodzaj; pomieszane zgłasza lekarz, a liczą się liczby); rozgałęzienie nie ma kosztu ani efektu; soon: widoczny, jeszcze nie do kupienia;
//   color: własny kolor węzła (bez — kolor gałęzi); note: notatka projektanta (nie w grze); notes: notatki do całego drzewka.
export const FORMAT = 'gamelab-tree', VERSION = 1;
export const KINDS = {
  core: { label: 'Core', labelPl: 'Rdzeń', shape: 'diamond' },
  hub: { label: 'Branch point (not bought)', labelPl: 'Rozgałęzienie (nie kupowane)', shape: 'ring' },
  trait: { label: 'Trait (diamond)', labelPl: 'Cecha (romb)', shape: 'diamond' },
  unit: { label: 'Unit (hexagon)', labelPl: 'Jednostka (sześciokąt)', shape: 'hexagon' },
  prop: { label: 'Unit property (circle)', labelPl: 'Cecha jednostki (kółko)', shape: 'circle' },
};
const clone = (o) => JSON.parse(JSON.stringify(o));

export const VIEWS = { radial: { label: 'Radial (pixel art)', labelPl: 'Promienisty (pixel art)' }, pcb: { label: 'Circuit board', labelPl: 'Płytka drukowana' } };
// granice pól węzła — te same w pliku, w formularzu laboratorium i w zakupie
const LIMITS = { depth: [0, 8], angle: [-110, 110], cost: [0, 1e9], levels: [1, 99], growth: [1, 10] };
export function limitOf(k, v, def = LIMITS[k][0]) { const x = v === '' || v === null ? NaN : +v; return Number.isFinite(x) ? Math.max(LIMITS[k][0], Math.min(LIMITS[k][1], x)) : def; }
// id węzła jest kluczem w tabelach (byId, memo): nie może być nazwą z prototypu obiektu
const BAD_ID = new Set(['__proto__', 'constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty']);
export const goodId = (id) => typeof id === 'string' && !!id && !BAD_ID.has(id);
const FREE = (n) => n.kind === 'core' || n.kind === 'hub';   // nie kupowane
const priceOf = (n, level) => Math.round(n.cost * Math.pow(n.growth, level));   // cena poziomu — ta sama w zakupie i w statystykach

export function emptyTree(name = 'New tree') {
  return { format: FORMAT, version: VERSION, name, view: 'radial', background: '', points: { label: 'points', labelPl: 'punkty' },
    branches: { core: { label: 'Core', labelPl: 'Rdzeń', color: '#ffd65c' } },
    nodes: [{ id: 'core', name: 'Core', namePl: 'Rdzeń', kind: 'core', branch: 'core', parents: [], all: false, depth: 0, angle: 0, cost: 0, effect: {}, text: '', textPl: '', levels: 1, growth: 1, icon: 'core', soon: false, color: null, note: '' }], notes: '' };
}

// sprawdza i uzupełnia drzewko (z pliku, z zasobu, z API); zwraca poprawne albo rzuca błąd
export const MAX_NODES = 1000;   // węzłów w jednym drzewku
export function normalizeTree(d) {
  if (!d || typeof d !== 'object' || (d.format && d.format !== FORMAT) || !Array.isArray(d.nodes)) throw new Error(`not a tree (format: ${FORMAT})`);
  // wersja: brak — dawny zapis (jak 1); nowsza albo zła — błąd, nie ciche obcięcie do obecnego schematu
  if (d.version != null && !(Number.isInteger(d.version) && d.version >= 1 && d.version <= VERSION)) throw new Error(`the tree has an unsupported format version (${JSON.stringify(d.version)}; this one reads 1 to ${VERSION})`);
  // tylko własne klucze tabel (nie „__proto__” / „constructor”), punkty — dwa napisy
  const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), P = d.points && typeof d.points === 'object' ? d.points : {};
  const t = { ...emptyTree(String(d.name || 'Tree')), view: own(VIEWS, d.view) ? d.view : 'radial', background: String(d.background || ''),
    points: { label: typeof P.label === 'string' ? P.label : emptyTree().points.label, labelPl: typeof P.labelPl === 'string' ? P.labelPl : emptyTree().points.labelPl } };
  t.branches = {};
  for (const [k, b] of Object.entries(d.branches && typeof d.branches === 'object' ? d.branches : {})) if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && b && typeof b === 'object') t.branches[k] = { label: String(b.label || k), labelPl: String(b.labelPl || ''), color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#888888' };
  if (!t.branches.core) t.branches.core = emptyTree().branches.core;
  const lim = limitOf;
  const seen = new Set(), dup = [], wrong = [];   // powtórzone id: zostaje pierwszy węzeł (TreeState szuka węzłów po id); lekarz je zgłasza (t.dropped)
  let list = d.nodes.filter((n) => n && typeof n.id === 'string' && n.id && (goodId(n.id) || (wrong.push(n.id), false)) && (seen.has(n.id) ? (dup.push(n.id), false) : seen.add(n.id)));
  // rdzeń: pierwszy z pliku albo dodany (pod wolnym id — zwykły węzeł „core” zostaje sobą); potem limit MAX_NODES węzłów
  // z rdzeniem włącznie (lekarz chodzi po drogach rodziców rekurencją) — pominięte zgłasza lekarz (t.cut)
  const core = list.find((n) => n.kind === 'core');
  if (!core) { let id = 'core'; for (let k = 2; seen.has(id); k++) id = `core-${k}`; list = [{ ...emptyTree().nodes[0], id }, ...list]; }
  const cut = list.length > MAX_NODES ? list.filter((n, i) => i >= MAX_NODES && n !== core).map((n) => n.id) : [];
  if (list.length > MAX_NODES) { const kept = list.slice(0, MAX_NODES); if (core && !kept.includes(core)) { cut.unshift(kept.pop().id); kept.push(core); } list = kept; }
  t.nodes = list.map((n) => ({
    id: n.id, name: String(n.name || n.id), namePl: String(n.namePl || ''), kind: own(KINDS, n.kind) ? n.kind : 'trait',
    branch: own(t.branches, n.branch) ? n.branch : 'core', parents: Array.isArray(n.parents) ? n.parents.filter((p) => typeof p === 'string' && goodId(p)) : [], all: !!n.all,
    depth: lim('depth', n.depth, 1), angle: lim('angle', n.angle, 0), cost: lim('cost', n.cost, 0),
    levels: Math.round(lim('levels', n.levels, 1)), growth: lim('growth', n.growth, 1),
    effect: Object.fromEntries(Object.entries(n.effect && typeof n.effect === 'object' ? n.effect : {}).filter(([, v]) => (typeof v === 'number' && Number.isFinite(v)) || v === true)),   // NaN, Infinity — odpadają
    text: String(n.text || ''), textPl: String(n.textPl || ''), icon: n.icon ? String(n.icon) : null, soon: !!n.soon,
    color: /^#[0-9a-f]{6}$/i.test(n.color || '') ? n.color : null, note: String(n.note || ''),
  }));
  Object.defineProperty(t, 'dropped', { value: dup, enumerable: false, configurable: true });   // poza zapisem (JSON)
  Object.defineProperty(t, 'wrong', { value: wrong, enumerable: false, configurable: true });
  Object.defineProperty(t, 'cut', { value: cut, enumerable: false, configurable: true });
  t.notes = String(d.notes || '');
  return t;
}

export const nodeName = (n, pl) => (pl && n.namePl) || n.name;
export const nodeText = (n, pl) => (pl && n.textPl) || n.text;
export const branchName = (b, pl) => (b ? (pl && b.labelPl) || b.label : '');
export const nodeColor = (t, n) => n.color || (t.branches[n.branch] || {}).color || '#888888';

/** Stan gracza w drzewku: poziom każdego węzła (kupione — poziom ≥ 1) i ile punktów wydał. */
export class TreeState {
  constructor(tree) {
    this.tree = tree; this.byId = Object.fromEntries(tree.nodes.map((n) => [n.id, n]));
    this.levels = {}; this.spent = 0; this.grow();
  }

  /** Kupione (poziom ≥ 1) i otwarte rozgałęzienia — z nich rosną dzieci. */
  get owned() { return new Set(Object.keys(this.levels)); }

  // węzeł po id: tylko własny klucz ('__proto__', 'constructor' to nie węzły)
  node(id) { return (typeof id === 'string' || typeof id === 'number') && Object.hasOwn(this.byId, id) ? this.byId[id] : null; }

  has(id) { return this.level(id) > 0; }

  level(id) { return (typeof id === 'string' || typeof id === 'number') && Object.hasOwn(this.levels, id) ? this.levels[id] || 0 : 0; }

  // rdzeń od początku, rozgałęzienia — gdy otwarty rodzic (którykolwiek, z `all` — wszyscy)
  grow() {
    let more = true;
    while (more) {
      more = false;
      for (const n of this.tree.nodes) if (!this.levels[n.id] && FREE(n) && !n.soon && (n.kind === 'core' || this.parentsOk(n))) { this.levels[n.id] = 1; more = true; }
    }
  }

  // bez rodziców — nigdy (także „wszyscy”: pusta lista to nie zgoda)
  parentsOk(n) { return n.all ? n.parents.length > 0 && n.parents.every((p) => this.has(p)) : n.parents.some((p) => this.has(p)); }

  /** 'owned' (wszystkie poziomy) | 'available' (rodzic kupiony — z `all` każdy; także kupiony częściowo) | 'locked' | 'soon' */
  state(id) {
    const n = this.node(id);
    if (!n) return 'locked';
    if (this.level(id) >= (FREE(n) ? 1 : n.levels)) return 'owned';
    if (n.soon) return 'soon';
    return this.has(id) || this.parentsOk(n) ? 'available' : 'locked';
  }

  /** Koszt następnego poziomu (null — wszystkie kupione albo nie do kupienia). */
  costOf(id) {
    const n = this.node(id), l = this.level(id);
    if (!n || FREE(n) || l >= n.levels) return null;
    return priceOf(n, l);
  }

  /** Whether `points` are enough to buy the next level of node `id` now. */
  canBuy(id, points) {
    const c = this.costOf(id);
    return c !== null && c >= 0 && this.state(id) === 'available' && points >= c;
  }

  buy(id, points) {
    if (!this.canBuy(id, points)) return false;
    this.spent += this.costOf(id);
    this.levels[id] = this.level(id) + 1;
    this.grow();
    return true;
  }

  /** Wszystko kupione, zsumowane: { klucz: suma liczb × poziom | true } (w Hive Hunger — premie roju i błyskawicy).
   *  Rozgałęzienie nie daje nic; klucz z liczbą i z true — liczba, bez względu na kolejność zakupów. */
  effects() {
    const e = {};
    for (const [id, l] of Object.entries(this.levels)) {
      const n = this.byId[id]; if (!n || n.kind === 'hub') continue;
      for (const [k, v] of Object.entries(n.effect || {})) { if (v !== true) e[k] = (typeof e[k] === 'number' ? e[k] : 0) + v * l; else if (typeof e[k] !== 'number') e[k] = true; }
    }
    return e;
  }

  toJSON() {
    return { levels: { ...this.levels }, spent: this.spent };
  }

  // { levels, spent } albo dawne { owned: [id], spent } (każdy kupiony raz). Kupione zostaje, także gdy drzewko dostało potem
  // wymaganie, którego gracz nie spełnia (właściciel, 2026-12-29): zmiana gry niczego mu nie zabiera
  load(d) {
    const { levels, owned, spent } = d && typeof d === 'object' ? d : {};   // zły wpis zapisu — jak pusty
    this.levels = {};
    // poziomy: liczby całkowite 1…poziomy węzła; wydane punkty — nie mniej niż koszt tych poziomów (zapis z ujemnym
    // „spent” nie dodaje punktów)
    if (levels && typeof levels === 'object') for (const [id, l] of Object.entries(levels)) { const n = Math.floor(+l); if (this.node(id) && Number.isFinite(n) && n > 0) this.levels[id] = Math.min(n, this.node(id).levels || 1); }
    else for (const id of Array.isArray(owned) ? owned : []) if (this.node(id)) this.levels[id] = 1;
    const cost = this.spentFor();
    this.spent = Number.isFinite(+spent) && +spent >= cost ? +spent : cost;
    this.grow();
  }

  // ile kosztowały obecne poziomy
  spentFor() {
    let s = 0;
    for (const [id, l] of Object.entries(this.levels)) { const n = this.byId[id]; if (n && !FREE(n)) for (let k = 0; k < l; k++) s += priceOf(n, k); }
    return s;
  }
}

// najtańsza droga do każdego osiągalnego węzła: Map id → { cost, steps, buy — kupione węzły }. „Wszyscy rodzice” — drogi
// rodziców razem, wspólny przodek raz (każdy rodzic ma swoją najtańszą drogę, więc przy wyborze dróg to przybliżenie),
// „którykolwiek” — najtańsza (przy równej cenie krótsza); rozgałęzienie bez kosztu i kroku. Od rdzenia, węzeł z najtańszą
// drogą pierwszy (jak u Dijkstry, z sumą dla „wszystkich” — Knuth 1977), więc pętla niczego nie psuje
function waysOf(t) {
  const done = new Map(), better = (a, b) => a.cost < b.cost || (a.cost === b.cost && a.steps < b.steps), left = new Map(t.nodes.filter((n) => !n.soon).map((n) => [n.id, n]));
  const kids = new Map(), next = new Map(), price = new Map(t.nodes.map((n) => [n.id, priceOf(n, 0)]));   // next — węzły o znanej już drodze, jeszcze nie zatwierdzone
  for (const n of left.values()) for (const p of n.parents) { if (!kids.has(p)) kids.set(p, []); kids.get(p).push(n); }
  const look = (n) => {
    const ps = n.parents.map((p) => done.get(p)); if (!ps.length || (n.all ? ps.some((p) => !p) : !ps.some(Boolean))) return;
    // „wszyscy rodzice”: suma różnych węzłów ich dróg — wspólny przodek kupuje się raz
    let r = n.all ? null : ps.filter(Boolean).reduce((a, p) => (better(p, a) ? p : a));
    if (n.all) { const buy = new Set(); for (const p of ps) for (const id of p.buy) buy.add(id); let cost = 0; for (const id of buy) cost += price.get(id); r = { cost, steps: Math.max(...ps.map((p) => p.steps)), buy }; }
    next.set(n.id, n.kind === 'hub' ? r : { cost: r.cost + price.get(n.id), steps: r.steps + 1, buy: new Set(r.buy).add(n.id) });
  };
  const settle = (id, w) => { done.set(id, w); left.delete(id); next.delete(id); for (const k of kids.get(id) || []) if (left.has(k.id)) look(k); };
  for (const n of [...left.values()]) if (n.kind === 'core') settle(n.id, { cost: 0, steps: 0, buy: new Set() });
  while (next.size) { let id = null; for (const [k, w] of next) if (id === null || better(w, next.get(id))) id = k; settle(id, next.get(id)); }
  return done;
}

// liczby drzewka: węzły (wszystkie, do kupienia, „wkrótce”), poziomy, koszt całości (wszystkie poziomy), najdroższa
// i najdłuższa droga od rdzenia (pierwsze poziomy, ceny jak przy zakupie). Drogi idą tylko przez węzły, które da się
// kupić („wkrótce” zamyka gałąź), także gdy połączenia tworzą pętlę — wynik nie zależy od kolejności węzłów.
export function treeStats(t) {
  const way = waysOf(t), reach = (id) => way.get(id) || { cost: Infinity, steps: Infinity };
  const buyable = t.nodes.filter((n) => !FREE(n) && !n.soon);
  const all = (n) => { let c = 0; for (let k = 0; k < n.levels; k++) c += priceOf(n, k); return c; };
  let longest = null, dearest = null;
  for (const n of buyable) { const r = reach(n.id); if (!isFinite(r.cost)) continue;
    if (!longest || r.steps > longest.steps) longest = { id: n.id, cost: r.cost, steps: r.steps };
    if (!dearest || r.cost > dearest.cost) dearest = { id: n.id, cost: r.cost, steps: r.steps }; }
  return { nodes: t.nodes.length, buyable: buyable.length, soon: t.nodes.filter((n) => n.soon).length,
    approx: t.nodes.some((n) => n.all && n.parents.length > 1),   // przy „wszystkich rodzicach” cena drogi to szacunek z góry (waysOf)
    levels: buyable.reduce((a, n) => a + n.levels, 0), total: buyable.reduce((a, n) => a + all(n), 0), longest, dearest };
}

// sprawdzanie drzewka (jak mały lekarz): [{ level: 'error' | 'warn' | 'info', code, id?, text }]
export function checkTree(t) {
  const out = [], byId = Object.fromEntries(t.nodes.map((n) => [n.id, n])), seen = new Set();
  const add = (level, code, id, text) => out.push({ level, code, ...(id ? { id } : {}), text });
  for (const id of t.dropped || []) add('error', 'duplicate-id', id, `Two nodes have the id "${id}" — only the first one was kept`);
  for (const id of t.wrong || []) add('error', 'bad-id', null, `A node with the id "${id}" was left out: this word is taken by the program — give it another id`);
  if (t.cut && t.cut.length) add('error', 'too-many', null, `The tree has more than ${MAX_NODES} nodes: ${t.cut.length} left out (${t.cut.slice(0, 5).join(', ')}${t.cut.length > 5 ? '…' : ''})`);
  // ten sam klucz efektu raz z liczbą, raz jako „włączone”: gra dostanie liczbę
  const kinds = {}; for (const n of t.nodes) if (n.kind !== 'hub') for (const [k, v] of Object.entries(n.effect)) (kinds['$' + k] ||= {})[v === true ? 'on' : 'num'] ||= n;
  for (const [k, x] of Object.entries(kinds)) if (x.on && x.num) add('warn', 'mixed-effect', x.on.id, `The effect "${k.slice(1)}" is a number in ${x.num.name} and just "on" in ${x.on.name}: only the numbers count`);
  for (const n of t.nodes) {
    if (n.kind === 'hub' && (n.cost || Object.keys(n.effect).length)) add('info', 'hub-cost', n.id, `${n.name} is a branch point: its cost and effect are not used`);
    if (seen.has(n.id)) add('error', 'duplicate-id', n.id, `Two nodes have the id "${n.id}"`); seen.add(n.id);
    for (const p of n.parents) if (!byId[p]) add('error', 'missing-parent', n.id, `${n.name}: no node "${p}" to grow from`);
    if (n.kind !== 'core' && !n.parents.length) add('error', 'no-parent', n.id, `${n.name} grows from nothing: it can never be bought`);
    if (n.kind !== 'core' && n.kind !== 'hub' && !n.text) add('warn', 'no-text', n.id, `${n.name} has no description`);
    if (!FREE(n) && !n.soon && !Object.keys(n.effect).length) add('warn', 'no-effect', n.id, `${n.name} can be bought but does nothing (no effect)`);
    if (!FREE(n) && !n.soon && !n.cost) add('info', 'free', n.id, `${n.name} costs nothing`);
    if (n.parents.includes(n.id)) add('error', 'self-parent', n.id, `${n.name} grows from itself`);
    if (!t.branches[n.branch]) add('warn', 'unknown-branch', n.id, `${n.name}: no branch "${n.branch}"`);
  }
  // pętle (węzeł jest swoim przodkiem)
  const state = {};
  const visit = (id, path) => {
    if (state[id] === 1) { add('error', 'cycle', id, `A loop: ${[...path.slice(path.indexOf(id)), id].map((x) => (byId[x] || {}).name || x).join(' → ')}`); return; }
    if (state[id] === 2 || !byId[id]) return;
    state[id] = 1; for (const p of byId[id].parents) if (p !== id) visit(p, [...path, id]); state[id] = 2;   // własny rodzic — osobne zgłoszenie (self-parent)
  };
  for (const n of t.nodes) visit(n.id, []);
  // nieosiągalne: nie da się ich kupić nawet z wszystkimi punktami (rodzic „wkrótce” albo nieosiągalny)
  const st = new TreeState(t); let grew = true;
  while (grew) { grew = false; for (const n of t.nodes) if (!st.has(n.id) && st.state(n.id) === 'available') { st.levels[n.id] = 1; st.grow(); grew = true; } }
  for (const n of t.nodes) if (!st.has(n.id) && !n.soon && !out.some((i) => i.id === n.id && i.level === 'error'))
    add('warn', 'unreachable', n.id, `${n.name} can't be reached: every way to it goes through a node that is "soon" or unreachable`);
  return out;
}

export const cloneTree = clone;
