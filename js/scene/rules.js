// Reguły gry jako dane (moduł Rules na schemacie silnika; opis i decyzje: docs/scene/rules.md). Bez Three.js i DOM:
// dane, sprawdzanie i wykonanie. Reguły leżą w scenie (pole „rules”), działają tylko w grze (▶ Graj, strona gry) —
// słuchają zdarzeń i stanu gry, sprawdzają warunki, wykonują skutki; danych sceny nie zmieniają.
//
//   rules: { vars: { score: 0 }, hud: ['score', 'time'], end: 'stop' | 'live', list: [ reguła… ], use: [] }
//     vars  liczby gry z wartością na start (wracają na każde ▶ Graj); „time” — czas gry (s), zawsze jest
//     hud   które liczby pokazać graczowi (linia stanu, UI gry sceny: stan „rules”)
//     end   po wygranej / przegranej: 'stop' — gra stoi pod ekranem końca, 'live' — scena żyje dalej (wybór w oknie Reguły)
//     use   zarezerwowane: zestawy reguł z zasobów (możliwość C z opisu — później)
//   reguła: { name, when: wyzwalacz, if: [warunek…], then: [skutek…], once, off }
//
//   WHEN — wyzwalacze: start · time (s, raz) · every (s) · action (+ object) · choice (wybór w dialogu UI gry) ·
//     effect (rodzaj albo zasób efektu) · near / far (+ to | from, dist m) · signal (+ object, sygnał zachowania:
//     zbocze — z „nie” na „tak”) · var (+ op, value: zbocze — warunek staje się prawdą)
//   IF — warunki (wszystkie): var · near · far · signal (trwa; value: false — nie trwa) · time [od, do] albo od
//   THEN — skutki po kolei: win · lose · add · set · enable · disable · wait (s) · cmd (polecenie API w grze: ui,
//     effect, sound, music, act, camera — js/scene/api.js) · next (następna scena — id gotowej sceny; keep: [liczby gry
//     przeniesione do jej reguł], np. punkty między poziomami) · save (zapis automatyczny — punkt kontrolny z napisem;
//     js/scene/save.js, docs/scene/save.md)
//
//   normalizeRules(dane) → reguły poprawione albo null (pusta scena bez reguł)
//   renameRule(lista, reguła, nazwa) → nadana nazwa: wolna (powtórzona — „(2)”), odwołania enable / disable idą za nią
//   checkRules(scene, { signalsOf(obj) → [nazwy sygnałów] | null, scenes: [id gotowych scen] }) → [{ level, code, rule, text, object? }]
//   createRuleRun(rules, hooks) → { start({ restore }), frame(dt), stop(), vars, time, ended, hudText(), state(), save(), load(stan) }
//     start({ restore: true }) — bez reguł „start” (zapis gry: potem load); save() / load() — stan reguł do zapisu gry;
//     load(stan, { sameScene }) → [ostrzeżenia] (sameScene: false — scena zmieniona od zapisu)
//     hooks: { events (szyna js/core/events.js), objects () → obiekty sceny, positionOf(id) → [x,y,z] | null,
//              signal(id, nazwa) → bool, run(polecenie) → wynik API, onEnd({ kind, text }), onNext({ scene, keep }), onSave(napis),
//              log(rodzaj, tekst) }
import { sceneHash } from './save.js';

export const TRIGGERS = ['start', 'time', 'every', 'action', 'choice', 'effect', 'near', 'far', 'signal', 'var'];
export const CONDITIONS = ['var', 'near', 'far', 'signal', 'time'];
export const EFFECTS = ['win', 'lose', 'add', 'set', 'enable', 'disable', 'wait', 'cmd', 'next', 'save'];
export const PLAY_CMDS = ['ui', 'effect', 'sound', 'music', 'act', 'camera'];
export const OPS = ['==', '!=', '<', '<=', '>', '>='];
export const MAX_RULES = 200;
const NAME_MAX = 60;
const NAME = /^[A-Za-z_][A-Za-z0-9_]{0,30}$/;

const str = (v, n = 80) => (typeof v === 'string' ? v.slice(0, n) : v == null ? '' : String(v).slice(0, n));
const fin = (v) => Number.isFinite(+v);
const kindOf = (o, list) => list.find((k) => o && o[k] !== undefined && o[k] !== null && o[k] !== false);

// jeden wyzwalacz albo warunek: tylko znane pola, liczby jako liczby
function cleanTest(o, list) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const k = kindOf(o, list); if (!k) return null;
  const c = {};
  switch (k) {
    case 'start': c.start = true; break;
    case 'time': if (Array.isArray(o.time) && o.time.length === 2 && o.time.every(fin)) c.time = o.time.map(Number); else if (fin(o.time)) c.time = +o.time; else return null; break;
    case 'every': if (!(+o.every > 0 && fin(o.every))) return null; c.every = +o.every; break;
    case 'action': c.action = str(o.action, 40); if (o.object) c.object = str(o.object); break;
    case 'choice': c.choice = str(o.choice, 120); break;
    case 'effect': c.effect = str(o.effect, 40); break;
    case 'near': case 'far': {
      c[k] = str(o[k]); const ref = k === 'near' ? 'to' : 'from', r = o[ref] ?? o.to ?? o.from;
      c[ref] = Array.isArray(r) && r.length === 3 && Array.from(r).every(fin) ? r.map(Number) : str(r);
      c.dist = fin(o.dist) && +o.dist > 0 ? +o.dist : 10; break;
    }
    case 'signal': c.signal = str(o.signal, 40); c.object = str(o.object); if (o.value === false) c.value = false; break;
    case 'var': c.var = str(o.var, 31); c.op = OPS.includes(o.op) ? o.op : '>='; c.value = fin(o.value) ? +o.value : 0; break;
    default: return null;
  }
  return c;
}
function cleanEffect(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const k = kindOf(o, EFFECTS); if (!k) return null;
  switch (k) {
    case 'win': case 'lose': return { [k]: str(o[k] === true ? '' : o[k], 200) };
    case 'add': case 'set': return { [k]: str(o[k], 31), value: fin(o.value) ? +o.value : k === 'add' ? 1 : 0 };
    case 'enable': case 'disable': return { [k]: str(o[k]) };
    case 'wait': return +o.wait >= 0 ? { wait: Math.min(3600, +o.wait) } : null;
    case 'cmd': return PLAY_CMDS.includes(o.cmd) ? JSON.parse(JSON.stringify(o)) : null;
    case 'save': return { save: str(o.save === true ? '' : o.save, 60) };
    case 'next': { const keep = (Array.isArray(o.keep) ? o.keep : []).map((x) => str(x, 31)).filter((x) => NAME.test(x)); return { next: str(o.next, 40), ...(keep.length ? { keep } : {}) }; }
    default: return null;
  }
}
// nazwa jedna na regułę (włącz / wyłącz, API i zapis gry szukają reguły po nazwie): powtórzona dostaje „(2)”, „(3)”…
// Dopisek mieści się w limicie, więc nazwa raz nadana nie zmienia się przy następnym sprawdzeniu
function freeName(name, taken) {
  const base = str(name, NAME_MAX); let n = base;
  for (let k = 2; taken.has(n.toLowerCase()); k++) { const tail = ` (${k})`; n = base.slice(0, NAME_MAX - tail.length) + tail; }
  return n;
}
// zmiana nazwy reguły z listy: inne reguły, które ją włączają albo wyłączają, wskazują dalej tę samą
export function renameRule(list, rule, name) {
  const old = rule.name.toLowerCase(), n = freeName(String(name ?? '').trim() || rule.name, new Set(list.filter((r) => r !== rule).map((r) => r.name.toLowerCase())));
  for (const r of list) for (const e of r.then || []) for (const f of ['enable', 'disable']) if (typeof e[f] === 'string' && e[f].toLowerCase() === old) e[f] = n;
  return (rule.name = n);
}
export function normalizeRules(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  const vars = {};
  for (const [k, v] of Object.entries(d.vars || {})) if (NAME.test(k) && k !== 'time' && k !== '__proto__' && fin(v)) vars[k] = +v;
  const hud = (Array.isArray(d.hud) ? d.hud : []).map((x) => str(x, 31)).filter((x) => x === 'time' || Object.hasOwn(vars, x));   // własne pola (nie „constructor” z prototypu)
  const taken = new Set();
  const list = (Array.isArray(d.list) ? d.list : []).filter((r) => r && typeof r === 'object').slice(0, MAX_RULES).map((r, i) => {
    // brak „when” — reguła startowa; „when”, „if” albo „then” podane, ale nie do odczytania (literówka, every: 0) — reguła
    // wyłączona i oznaczona (bad), żeby pomyłka nie zmieniła jej w bezwarunkową. Oznaczenie zdejmuje włączenie (bez off)
    const w = cleanTest(r.when, TRIGGERS), when = w || { start: true };
    const given = Array.isArray(r.if) ? r.if : r.if != null ? [r.if] : [], tests = given.map((x) => cleanTest(x, CONDITIONS)), iff = tests.filter(Boolean);
    const effects = (Array.isArray(r.then) ? r.then : r.then ? [r.then] : []).map(cleanEffect), then = effects.filter(Boolean);   // jeden zły skutek też wyłącza regułę: reszta bez niego zrobiłaby co innego
    const bad = [...(r.when != null && !w ? ['when'] : []), ...tests.flatMap((x, j) => (x ? [] : ['if ' + (j + 1)])), ...effects.flatMap((x, j) => (x ? [] : ['then ' + (j + 1)]))];
    if (r.off && Array.isArray(r.bad)) for (const x of r.bad.slice(0, 20)) if (/^(when|(if|then) \d{1,3})$/.test(x) && !bad.includes(x)) bad.push(x);
    const name = freeName(str(r.name, NAME_MAX) || 'Rule ' + (i + 1), taken);
    taken.add(name.toLowerCase());
    return { name, when, ...(iff.length ? { if: iff } : {}), then, ...(r.once ? { once: true } : {}), ...(r.off || bad.length ? { off: true } : {}), ...(bad.length ? { bad } : {}) };
  });
  const use = (Array.isArray(d.use) ? d.use : []).map((x) => str(x, 40)).filter(Boolean);
  if (!list.length && !Object.keys(vars).length && !use.length) return null;
  return { vars, hud, end: d.end === 'live' ? 'live' : 'stop', list, ...(use.length ? { use } : {}) };
}

/* ---------------- lekarz: reguły, które nie zadziałają ---------------- */
export function checkRules(scene, { signalsOf = () => null, scenes = null } = {}) {
  const R = scene.rules, out = []; if (!R) return out;
  const objs = scene.objects, names = new Set(R.list.map((r) => r.name.toLowerCase()));
  const find = (ref) => { if (typeof ref !== 'string') return null; const n = ref.toLowerCase(); return objs.find((o) => o.id === ref) || objs.find((o) => o.name.toLowerCase() === n) || null; };   // najpierw dokładne id
  const add = (level, code, r, text, o) => out.push({ level, code, rule: r.name, text, ...(o ? { object: o.id, name: o.name } : {}) });
  const refObj = (r, ref, what) => {
    if (Array.isArray(ref)) return null; const o = find(ref);
    if (!o) { add('error', 'rule-object', r, `Rule "${r.name}": ${what} "${ref}" — no such object in the scene`); return o; }
    // nazwa, którą nosi kilka obiektów: reguła bierze pierwszy — ostrzeżenie (id jest jednoznaczne)
    const same = o.id === ref ? 1 : objs.filter((x) => x.name.toLowerCase() === String(ref).toLowerCase()).length;
    if (same > 1) add('warn', 'rule-object-ambiguous', r, `Rule "${r.name}": ${same} objects are named "${ref}" — the rule uses the first; rename them or use the id`, o);
    return o;
  };
  const settable = (r, v) => { if (v === 'time') add('error', 'rule-time-set', r, `Rule "${r.name}": the clock "time" can only be read — a rule cannot set or add to it; use a number of your own`); else varOk(r, v); };
  const varOk = (r, v) => { if (v !== 'time' && !Object.hasOwn(R.vars, v)) add('error', 'rule-var', r, `Rule "${r.name}": the number "${v}" is not in rules.vars`); };
  const test = (r, c) => {
    if (c.object != null && c.object !== '') { const o = refObj(r, c.object, 'object');
      if (o && c.signal) { const s = signalsOf(o); if (s && !s.includes(c.signal)) add('error', 'rule-signal', r, `Rule "${r.name}": ${o.name} has no signal "${c.signal}" (its signals: ${s.join(', ') || 'none'})`, o); } }
    for (const k of ['near', 'far']) if (c[k] != null) { refObj(r, c[k], 'object'); refObj(r, k === 'near' ? c.to : c.from, 'object'); }
    if (c.var != null) varOk(r, c.var);
    if (Array.isArray(c.time) && c.time[0] > c.time[1]) add('warn', 'rule-time-range', r, `Rule "${r.name}": time [${c.time[0]}, ${c.time[1]}] — the start is after the end, so it never holds; swap the numbers`);
  };
  const enabledBy = new Set();
  for (const r of R.list) for (const e of r.then) if (e.enable) enabledBy.add(e.enable.toLowerCase());
  for (const r of R.list) {
    if (r.bad) { add('error', 'rule-unreadable', r, `Rule "${r.name}": ${r.bad.join(', ')} — not a known trigger, condition or effect (or a wrong value), so the rule is switched off; correct it and switch the rule on`); continue; }
    test(r, r.when); (r.if || []).forEach((c) => test(r, c));
    for (const e of r.then) {
      if (e.add != null) settable(r, e.add); if (e.set != null) settable(r, e.set);
      for (const k of ['enable', 'disable']) if (e[k] != null && !names.has(e[k].toLowerCase())) add('error', 'rule-ref', r, `Rule "${r.name}": ${k} "${e[k]}" — no rule of that name`);
      if (e.cmd && (e.id != null || e.name != null)) refObj(r, e.name ?? e.id, 'command object');
      if (e.next != null) { if (scenes && !scenes.includes(e.next)) add('error', 'rule-scene', r, `Rule "${r.name}": next scene "${e.next}" — no ready scene of that id (${scenes.join(', ')})`); (e.keep || []).forEach((v) => varOk(r, v)); }
    }
    if (!r.then.length) add('warn', 'rule-empty', r, `Rule "${r.name}" does nothing (no effects in "then")`);
    if (Array.isArray(r.when.time)) add('warn', 'rule-time-trigger', r, `Rule "${r.name}": when time [${r.when.time.join(', ')}] — a range is a condition (if), not a trigger: it never fires; use one number (seconds) or move it to "if"`);
    if (r.off && !enabledBy.has(r.name.toLowerCase())) add('warn', 'rule-never', r, `Rule "${r.name}" is off at the start and no rule enables it: it never runs`);
  }
  for (const h of R.hud) if (h !== 'time' && !Object.hasOwn(R.vars, h)) add('warn', 'rule-var', { name: 'hud' }, `rules.hud: "${h}" is not in rules.vars`);
  return out;
}

/* ---------------- wykonanie w grze ---------------- */
export function createRuleRun(rules, hooks) {
  const R = rules, H = hooks, log = H.log || (() => {});
  let vars = {}, time = 0, ended = null, offs = [], queue = [], fired = new Set(), off = new Set(), edge = new Map(), everyAt = new Map();
  // pętla reguł (np. „x >= 1 → x = 0” i „x < 1 → x = 1”, albo dwie reguły startowe włączające się nawzajem): skutki
  // wywołują reguły od razu, więc bez limitu stos by się przepełnił — najwyżej MAX_FIRES uruchomień między klatkami,
  // reszta przepada (ostrzeżenie raz na grę, z nazwami reguł z pętli)
  const MAX_FIRES = 200;
  const EVERY_MAX = 10;   // uruchomień jednej reguły „co n s” w jednej klatce
  let fires = 0, recent = [], loopWarned = false;
  // chwila, od której liczą się opóźnienia (s czasu gry): zaplanowany czas wyzwalacza „time” / „every” albo koniec
  // poprzedniego „wait”, a przy zdarzeniach — teraz. Czas skutków nie zależy więc od podziału na klatki
  // — i nie zależą też warunki i liczba „time”: reguła z chwili 1 s widzi zegar 1 s, choć klatka kończy się później
  let at = 0, acting = 0, begun = null;   // begun — w trakcie start(): reguły startowe już włączone przez inną regułę
  const over = () => !!ended && (R.end === 'stop' || ended.kind === 'next');   // koniec: żadnych dalszych skutków
  const objects = () => (H.objects ? H.objects() : []);
  const find = (ref) => { if (typeof ref !== 'string' || !ref) return null; const n = ref.toLowerCase(); const all = objects(); return all.find((o) => o.id === ref) || all.find((o) => o.name.toLowerCase() === n) || null; };   // najpierw dokładne id, potem nazwa
  const pos = (ref) => { if (Array.isArray(ref)) return ref; const o = find(ref); return o ? H.positionOf(o.id) : null; };
  const dist = (a, b) => { const p = pos(a), q = pos(b); return p && q ? Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) : null; };   // null — któregoś obiektu nie ma: ani blisko, ani daleko
  const cmp = (a, op, b) => (op === '==' ? a === b : op === '!=' ? a !== b : op === '<' ? a < b : op === '<=' ? a <= b : op === '>' ? a > b : a >= b);
  const val = (v) => (v === 'time' ? at : Object.hasOwn(vars, v) ? vars[v] : 0);
  const same = (ref, ev) => { if (!ref) return true; const o = find(ref); return !!o && (ev.object === o.id); };
  // warunek w tej chwili (także wyzwalacze ze stanem: near, far, signal, var — ich zbocze liczy edge)
  function holds(c) {
    if (c.var != null) return cmp(val(c.var), c.op, c.value);
    if (c.near != null) { const d = dist(c.near, c.to); return d != null && d <= c.dist; }
    if (c.far != null) { const d = dist(c.far, c.from); return d != null && d > c.dist; }
    if (c.signal != null) { const o = find(c.object), on = o ? H.signal(o.id, c.signal) : null; return on == null ? false : c.value === false ? !on : !!on; }   // nie ma obiektu albo sygnału: ani włączony, ani wyłączony
    if (c.time != null) return Array.isArray(c.time) ? at >= c.time[0] && at <= c.time[1] : at >= c.time;
    return true;
  }
  const active = (r) => !r.bad && !off.has(r) && !(r.once && fired.has(r)) && !ended;
  function fire(r, why) {
    if (!active(r)) return;
    if (r.if && !r.if.every(holds)) return;
    if (++fires > MAX_FIRES) {
      if (!loopWarned) { loopWarned = true; log('warn', `Rules loop: more than ${MAX_FIRES} rule runs in one frame (${[...new Set(recent)].map((n) => `"${n}"`).join(', ')}) — stopped until the next frame`); }
      return;
    }
    recent.push(r.name); if (recent.length > 8) recent.shift();
    fired.add(r);
    log('info', `Rule "${r.name}" (${why})`);
    if (H.events) H.events.emit('rule', { name: r.name, why });
    const q = { r, steps: r.then.slice(), until: at }; queue.push(q);
    run(q);   // od razu i do końca (albo do „wait”) — także gdy wyzwolił ją skutek innej reguły: widzi stan z tej chwili
  }
  // skutki po kolei; „wait” odkłada resztę do chwili q.until
  function run(q) {
    while (q.steps.length) {
      if (over()) { q.steps.length = 0; break; }
      const e = q.steps.shift();
      if (e.wait) { q.until += e.wait; q.waiting = true; return; }
      acting++; try { effect(e, q.r); } finally { acting--; }
    }
    q.waiting = false; queue = queue.filter((x) => x !== q);
  }
  function effect(e, r) {
    if (e.win != null || e.lose != null) {
      if (ended) return;
      ended = { kind: e.win != null ? 'win' : 'lose', text: e.win ?? e.lose, rule: r.name, time: at };
      log(ended.kind === 'win' ? 'info' : 'warn', `${ended.kind === 'win' ? 'Win' : 'Lose'}: ${ended.text || r.name}`);
      if (H.events) H.events.emit(ended.kind, { text: ended.text, rule: r.name, vars: { ...vars, time: at } });
      if (H.onEnd) H.onEnd({ ...ended });
    } else if (e.add != null) setVar(e.add, val(e.add) + e.value, r);
    else if (e.set != null) setVar(e.set, e.value, r);
    else if (e.enable != null || e.disable != null) {
      const n = (e.enable ?? e.disable).toLowerCase(), t = R.list.find((x) => x.name.toLowerCase() === n); if (!t) return;
      if (e.enable == null) off.add(t);
      else if (!t.bad) { off.delete(t); if (t.when.start) { if (begun) begun.add(t); fire(t, 'enabled'); } }
    } else if (e.next != null) {
      if (ended) return;
      const keep = Object.fromEntries((e.keep || []).filter((k) => Object.hasOwn(vars, k)).map((k) => [k, vars[k]]));
      ended = { kind: 'next', text: e.next, rule: r.name, time: at };   // ta scena się kończy: dalej żadna reguła
      log('info', `Next scene: ${e.next}`);
      if (H.events) H.events.emit('next', { scene: e.next, keep, rule: r.name });
      if (H.onNext) H.onNext({ scene: e.next, keep });
    } else if (e.save != null) {
      if (H.onSave) H.onSave(e.save || r.name);
    } else if (e.cmd) {
      const res = H.run ? H.run(e) : { ok: false, error: 'no API here' };
      if (res && !res.ok) log('warn', `Rule "${r.name}": ${e.cmd} — ${res.error}`);
    }
  }
  function setVar(k, v, r) {
    if (k === 'time') return;
    if (!Number.isFinite(v)) { log('warn', `Rule "${r.name}": the number "${k}" would go beyond what can be stored — left at ${vars[k]}`); return; }
    vars[k] = v;
    if (H.events) H.events.emit('var', { var: k, value: v });
    testEdges();   // liczba gry zmieniona: reguły „var” od razu, nie dopiero w następnej klatce
  }
  // wyzwalacze ze stanem: zbocze — reguła rusza, gdy warunek staje się prawdą
  function testEdges() {
    for (const r of R.list) {
      const w = r.when; if (w.near == null && w.far == null && w.var == null && w.signal == null) continue;
      if (w.signal != null) continue;   // sygnały: zdarzenie „signal” (zbocze liczy gra)
      const now = holds(w), was = edge.get(r) || false; edge.set(r, now);
      if (now && !was) fire(r, w.var != null ? `${w.var} ${w.op} ${w.value}` : w.near != null ? 'near' : 'far');
    }
  }
  // zdarzenie wywołane skutkiem reguły zachowuje jej chwilę; z zewnątrz — teraz
  function on(name, fn) { if (H.events) offs.push(H.events.on(name, (ev) => { if (!acting) at = time; fn(ev); })); }
  return {
    start({ restore = false } = {}) {
      offs.forEach((f) => f()); offs = [];   // ponowny start: jeden komplet słuchaczy
      vars = { ...R.vars }; time = 0; ended = null; queue = []; fired = new Set(); edge = new Map(); everyAt = new Map();
      fires = 0; recent = []; loopWarned = false; at = 0;
      off = new Set(R.list.filter((r) => r.off));
      for (const r of R.list) if (r.when.every) everyAt.set(r, r.when.every);
      // zdarzenia szyny: akcje obiektów, wybory w dialogu, efekty, sygnały zachowań
      on('action', (ev) => { for (const r of R.list) if (r.when.action != null && (r.when.action === ev.action) && same(r.when.object, ev)) fire(r, 'action ' + ev.action); });
      // wybór: tekst odpowiedzi albo jej numer (od 0); zamknięcie okna bez wyboru (−1) to nie wybór
      on('ui', (ev) => { if (ev.choice == null || ev.choice === -1) return; for (const r of R.list) if (r.when.choice != null && (r.when.choice === String(ev.choice) || (ev.text != null && r.when.choice === String(ev.text).slice(0, 120)))) fire(r, 'choice'); });
      on('effect', (ev) => { const k = ev.kind || ev.asset; for (const r of R.list) if (r.when.effect != null && r.when.effect === k) fire(r, 'effect ' + k); });
      on('signal', (ev) => { if (!ev.on) return; for (const r of R.list) if (r.when.signal === ev.signal && same(r.when.object, ev)) fire(r, 'signal ' + ev.signal); });
      if (restore) return;   // zapis gry: stan przyjdzie z load()
      begun = new Set();   // reguła startowa włączona przez wcześniejszą już ruszyła — nie drugi raz
      try { for (const r of R.list) if (r.when.start && !begun.has(r)) fire(r, 'start'); } finally { begun = null; }
      // próg czasu 0 (albo mniej) jest już przekroczony na starcie — w klatkach („t0 < próg”) nigdy by nie zaszedł
      for (const r of R.list) if (typeof r.when.time === 'number' && r.when.time <= 0) fire(r, 'time 0 s');
      testEdges();
    },
    // zapis gry: liczby, czas, koniec, reguły już wykonane i wyłączone (po nazwach), zbocza, zegary „every”, skutki czekające po „wait”
    save() {
      const nm = (r) => r.name;
      return { vars: { ...vars }, time, ended: ended && { ...ended }, fired: [...fired].map(nm), off: [...off].map(nm), edge: [...edge].filter(([, v]) => v).map(([r]) => r.name),
        every: Object.fromEntries([...everyAt].map(([r, t]) => [r.name, t])), known: R.list.map(nm),   // known — reguły sceny w chwili zapisu
        queue: queue.filter((q) => q.waiting).map((q) => ({ rule: q.r.name, at: q.r.then.length - q.steps.length, wait: Math.max(0, q.until - time), then: sceneHash(q.r.then) })) };   // then — skrót skutków: zmieniona reguła nie dokończy starych
    },
    // reguły po nazwach (scena mogła się zmienić od zapisu — nieznane nazwy są pomijane); liczby — tylko te z rules.vars
    // stan z zapisu: każde pole sprawdzone osobno (zła wartość — pominięta), nic nie rzuca
    load(d, { sameScene = true } = {}) {
      const warn = []; if (!d || typeof d !== 'object') return warn;
      const fin = (x) => Number.isFinite(+x) && x !== null && x !== '';
      const by = (n) => (typeof n === 'string' ? R.list.find((r) => r.name === n) : undefined);
      const arr = (a) => (Array.isArray(a) ? a : []), set = (a) => new Set(arr(a).map(by).filter(Boolean));
      const plain = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
      for (const [k, v] of Object.entries(plain(d.vars))) if (Object.hasOwn(R.vars, k) && fin(v)) vars[k] = +v;
      time = fin(d.time) && +d.time >= 0 ? +d.time : 0;
      const e = d.ended;
      ended = e && typeof e === 'object' && ['win', 'lose', 'next'].includes(e.kind) ? { kind: e.kind, text: String(e.text ?? ''), rule: String(e.rule ?? ''), time: fin(e.time) ? +e.time : time } : null;
      fired = set(d.fired); off = set(d.off);
      // reguła dodana po zapisie zostaje, jak chce scena (wyłączona — wyłączona); starsze zapisy nie mają listy known —
      // wtedy, gdy scena się zmieniła, za dodaną uchodzi wyłączona, która się jeszcze nie wykonała
      const known = Array.isArray(d.known) ? set(d.known) : null;
      for (const r of R.list) if (r.bad) off.add(r); else if (r.off && (known ? !known.has(r) : !sameScene && !fired.has(r))) off.add(r);
      const ed = arr(d.edge); edge = new Map(R.list.map((r) => [r, ed.includes(r.name)]));
      for (const [n, t] of Object.entries(plain(d.every))) { const r = by(n); if (r && r.when.every && fin(t)) everyAt.set(r, +t); }
      queue = arr(d.queue).map((q) => { const r = q && typeof q === 'object' ? by(q.rule) : null; const at = q && Number.isInteger(q.at) && q.at >= 0 ? q.at : 0;
        if (!r) return null;
        if (q.then != null ? q.then !== sceneHash(r.then) : !sameScene) { warn.push(`rule "${r.name}": its effects changed since the save — what was waiting is dropped`); return null; }
        return { r, steps: r.then.slice(at), until: time + (fin(q.wait) && +q.wait >= 0 ? +q.wait : 0), waiting: true }; }).filter((q) => q && q.steps.length);
      at = time; return warn;
    },
    frame(dt) {
      if (over()) return;
      fires = 0;
      const t0 = time; time += dt;
      // co przypada na tę klatkę, po kolei według zaplanowanej chwili: wyzwalacze czasu i reguły czekające po „wait”
      // (o tej samej chwili — najpierw wyzwalacze). „co n s”: tyle uruchomień, ile okresów minęło, najwyżej EVERY_MAX
      const timed = R.list.filter((r) => typeof r.when.time === 'number' && t0 < r.when.time && time >= r.when.time), runs = new Map();
      while (!over()) {
        let due = Infinity, go = null;
        for (const r of timed) if (r.when.time < due) { due = r.when.time; go = () => { timed.splice(timed.indexOf(r), 1); fire(r, `time ${r.when.time} s`); }; }
        for (const [r, t] of everyAt) if (t <= time && t < due && (runs.get(r) || 0) < EVERY_MAX) { due = t; go = () => { runs.set(r, (runs.get(r) || 0) + 1); everyAt.set(r, t + r.when.every); fire(r, `every ${r.when.every} s`); }; }
        for (const q of queue) if (q.waiting && q.until <= time + 1e-9 && q.until < due) { due = q.until; go = () => run(q); }
        if (!go) break;
        at = due; go();
      }
      // reszta zaległości „co n s” przepada (termin przesuwa się za obecny czas), żeby nie rosła bez końca
      for (const [r, t] of everyAt) if (time >= t) everyAt.set(r, t + (Math.floor((time - t) / r.when.every) + 1) * r.when.every);
      at = time;
      if (!over()) testEdges();
    },
    stop() { offs.forEach((f) => f()); offs = []; queue = []; },
    get vars() { return { ...vars, time }; },
    get time() { return time; },
    get ended() { return ended && { ...ended }; },   // kopia: wynik gry zmienia tylko silnik reguł
    // linia stanu: liczby z rules.hud
    hudText() { return R.hud.map((k) => (k === 'time' ? `time ${fmtTime(time)}` : `${k} ${+val(k).toFixed(2)}`)).join(' · '); },
    state: () => ({ vars: { ...vars, time }, ended: ended && { ...ended }, off: [...off].map((r) => r.name), fired: [...fired].map((r) => r.name) }),
  };
}
export const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
