// Okno „Reguły” w edytorze: reguły gry sceny (js/scene/rules.js, opis docs/scene/rules.md) — liczby gry i co widzi
// gracz, koniec gry (gra stoi albo scena żyje dalej), lista reguł: gdy (wyzwalacz) → jeśli (warunki) → wtedy (skutki),
// gotowe wzory, JSON do podglądu i wklejenia. Każda zmiana idzie przez API (polecenie „rules”), więc Cofnij działa,
// a reguły są sprawdzone przez normalizeRules. Listy wyboru: obiekty sceny, sygnały ich zachowań, liczby gry, reguły.
import { TRIGGERS, CONDITIONS, EFFECTS, OPS, PLAY_CMDS } from '../../../js/scene/rules.js';
import { BEHAVIORS, behaviorOf } from '../../../js/scene/behaviors.js';
import { SCENES } from '../scenes/scenes.js';
import { saveSettingsOf } from '../../../js/scene/save.js';

const { t } = window.EditorI18n;
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => k != null && e.append(k)); return e; };
const clone = (o) => JSON.parse(JSON.stringify(o));
const kindOf = (o, list) => list.find((k) => o && o[k] !== undefined);

export function createRulesPanel(store, api, actions) {
  const box = $('rulesBody');
  const R = () => clone(store.scene.rules || { vars: {}, hud: [], end: 'stop', list: [] });
  // zapis przez API: reguły sprawdzone, krok historii
  function commit(r) {
    const res = api.run({ cmd: 'rules', set: r });
    if (!res.ok) actions.status(res.error);
  }
  const objects = () => store.scene.objects;
  const signalsOf = (name) => { const o = objects().find((x) => x.name === name || x.id === name); const b = o && behaviorOf(o, store.scene.env.surface); return b ? BEHAVIORS[b].signals || [] : []; };

  /* ---------------- pola ---------------- */
  const sel = (opts, value, on, cls = '') => {
    const s = el('select', { className: cls });
    for (const o of opts) { const [v, label] = Array.isArray(o) ? o : [o, o]; s.append(el('option', { value: v, textContent: label })); }
    if (value != null && ![...s.options].some((o) => o.value === String(value))) s.append(el('option', { value, textContent: value }));
    s.value = value ?? ''; s.addEventListener('change', () => on(s.value)); return s;
  };
  const txt = (value, on, ph = '', cls = '') => { const i = el('input', { type: 'text', value: value ?? '', placeholder: ph, className: cls }); i.addEventListener('change', () => on(i.value)); return i; };
  const num = (value, on, step = 1, cls = 'num') => { const i = el('input', { type: 'number', value: value ?? 0, step, className: cls }); i.addEventListener('change', () => on(+i.value)); return i; };
  const objSel = (value, on) => sel([['', t('rules.pickObj')], ...objects().map((o) => o.name)], value, on);
  const varSel = (r, value, on, withTime = true) => sel([...(withTime ? ['time'] : []), ...Object.keys(r.vars)], value, on);
  const btn = (label, fn, tip = '', cls = 'btn') => { const b = el('button', { type: 'button', className: cls, textContent: label, title: tip }); b.addEventListener('click', fn); return b; };

  // wyzwalacz albo warunek: rodzaj + jego pola (c — obiekt, zmieniany w miejscu; done — zapis)
  function testFields(r, c, kinds, done) {
    const k = kindOf(c, kinds) || kinds[0], row = el('div', { className: 'ruleTest' });
    row.append(sel(kinds.map((x) => [x, t('rules.k.' + x)]), k, (v) => {
      for (const x of Object.keys(c)) delete c[x];
      Object.assign(c, { start: { start: true }, time: { time: 30 }, every: { every: 10 }, action: { action: 'fire', object: '' }, choice: { choice: '' }, effect: { effect: 'explosion' },
        near: { near: '', to: '', dist: 10 }, far: { far: '', from: '', dist: 100 }, signal: { signal: '', object: '' }, var: { var: Object.keys(r.vars)[0] || 'time', op: '>=', value: 1 } }[v]);
      done();
    }, 'kind'));
    const set = (f) => (v) => { c[f] = v; done(); };
    switch (k) {
      case 'time': row.append(Array.isArray(c.time) ? txt(c.time.join('–'), (v) => { const m = v.split(/[–-]/).map(Number); c.time = m.length === 2 && m.every(Number.isFinite) ? m : +m[0] || 0; done(); }) : num(c.time, set('time')), el('span', { textContent: 's' })); break;
      case 'every': row.append(num(c.every, set('every')), el('span', { textContent: 's' })); break;
      case 'action': row.append(objSel(c.object, set('object')), txt(c.action, set('action'), t('rules.ph.action'))); break;
      case 'choice': row.append(txt(c.choice, set('choice'), t('rules.ph.choice'))); break;
      case 'effect': row.append(txt(c.effect, set('effect'), t('rules.ph.effect'))); break;
      case 'near': case 'far': { const ref = k === 'near' ? 'to' : 'from';
        row.append(objSel(c[k], set(k)), el('span', { textContent: t('rules.' + ref) }), objSel(Array.isArray(c[ref]) ? '' : c[ref], set(ref)), num(c.dist, set('dist')), el('span', { textContent: 'm' })); break; }
      case 'signal': row.append(objSel(c.object, (v) => { c.object = v; c.signal = signalsOf(v)[0] || ''; done(); }), sel(signalsOf(c.object).map((s) => [s, t('rules.sig.' + s)]), c.signal, set('signal')));
        if (kinds === CONDITIONS) row.append(sel([['on', t('rules.sigOn')], ['off', t('rules.sigOff')]], c.value === false ? 'off' : 'on', (v) => { if (v === 'off') c.value = false; else delete c.value; done(); }));
        break;
      case 'var': row.append(varSel(r, c.var, set('var')), sel(OPS, c.op, set('op'), 'op'), num(c.value, set('value'))); break;
      default: break;
    }
    return row;
  }
  // skutek: rodzaj + pola
  function effectFields(r, e, done) {
    const k = kindOf(e, EFFECTS) || 'win', row = el('div', { className: 'ruleTest' });
    row.append(sel(EFFECTS.map((x) => [x, t('rules.e.' + x)]), k, (v) => {
      for (const x of Object.keys(e)) delete e[x];
      Object.assign(e, { win: { win: '' }, lose: { lose: '' }, add: { add: Object.keys(r.vars)[0] || '', value: 1 }, set: { set: Object.keys(r.vars)[0] || '', value: 0 },
        enable: { enable: '' }, disable: { disable: '' }, wait: { wait: 2 }, cmd: { cmd: 'ui', banner: '' }, next: { next: SCENES[0] ? SCENES[0].id : '' }, save: { save: '' } }[v]);
      done();
    }, 'kind'));
    const set = (f) => (v) => { e[f] = v; done(); };
    switch (k) {
      case 'win': case 'lose': row.append(txt(e[k], set(k), t('rules.ph.endText'))); break;
      case 'add': case 'set': row.append(varSel(r, e[k], set(k), false), num(e.value, set('value'))); break;
      case 'enable': case 'disable': row.append(sel([['', t('rules.pickRule')], ...r.list.map((x) => x.name)], e[k], set(k))); break;
      case 'wait': row.append(num(e.wait, set('wait'), 0.5), el('span', { textContent: 's' })); break;
      case 'save': row.append(txt(e.save, set('save'), t('rules.ph.saveLabel'), 'wide')); break;   // punkt kontrolny: zapis automatyczny z napisem
      case 'next': {   // następna scena (gotowa scena) i liczby gry, które do niej przechodzą
        const nm = (id) => { const c = window.GameLabCatalog && window.GameLabCatalog.scenes.find((x) => x.id === id); return c ? (window.EditorI18n.lang === 'pl' ? c.namePl || c.name : c.name) : id; };
        row.append(sel(SCENES.map((x) => [x.id, nm(x.id)]), e.next, set('next')),
          txt((e.keep || []).join(', '), (v) => { const k = v.split(/[,\s]+/).filter(Boolean); if (k.length) e.keep = k; else delete e.keep; done(); }, t('rules.ph.keep'), 'wide'));
        break;
      }
      case 'cmd': {
        const rest = { ...e }; delete rest.cmd;
        row.append(sel(PLAY_CMDS, e.cmd, (v) => { for (const x of Object.keys(e)) delete e[x]; Object.assign(e, { cmd: v }); done(); }, 'op'),
          txt(JSON.stringify(rest).slice(1, -1), (v) => { try { const o = JSON.parse('{' + v + '}'); for (const x of Object.keys(e)) if (x !== 'cmd') delete e[x]; Object.assign(e, o); done(); } catch (err) { actions.status(t('rules.badJson', { error: err.message })); } }, t('rules.ph.cmd'), 'wide'));
        break;
      }
      default: break;
    }
    return row;
  }

  /* ---------------- okno ---------------- */
  function render() {
    if (!box) return;
    const r = R(), save = () => commit(r);
    box.replaceChildren();
    // koniec gry
    const endSel = sel([['stop', t('rules.end.stop')], ['live', t('rules.end.live')]], r.end, (v) => { r.end = v; save(); }); endSel.title = t('rules.end.tip');
    box.append(el('div', { className: 'row' }, el('span', { textContent: t('rules.end') }), endSel, el('output')));
    // liczby gry i HUD
    box.append(el('h3', { textContent: t('rules.vars') }));
    const vars = el('div', { className: 'ruleVars' });
    const hudBox = (k) => { const c = el('input', { type: 'checkbox', checked: r.hud.includes(k), title: t('rules.hud.tip') }); c.addEventListener('change', () => { r.hud = c.checked ? [...r.hud, k] : r.hud.filter((x) => x !== k); save(); }); return el('label', { className: 'ruleHud' }, c, t('rules.hud')); };
    vars.append(el('div', { className: 'ruleVar' }, el('b', { textContent: 'time' }), el('span', { className: 'ruleNote', textContent: t('rules.timeNote') }), hudBox('time')));
    for (const [k, v] of Object.entries(r.vars)) {
      vars.append(el('div', { className: 'ruleVar' }, el('b', { textContent: k }), num(v, (x) => { r.vars[k] = x; save(); }), hudBox(k),
        btn('✕', () => { delete r.vars[k]; r.hud = r.hud.filter((x) => x !== k); save(); }, t('rules.del'), 'btn x')));
    }
    const nv = el('input', { type: 'text', placeholder: t('rules.ph.var'), className: 'name' });
    vars.append(el('div', { className: 'ruleVar add' }, nv, btn(t('rules.addVar'), () => { const n = nv.value.trim(); if (!/^[A-Za-z_][A-Za-z0-9_]{0,30}$/.test(n) || n === 'time') { actions.status(t('rules.badVar')); return; } r.vars[n] = 0; r.hud.push(n); save(); })));
    box.append(vars);
    // reguły
    box.append(el('h3', { textContent: t('rules.list') }));
    r.list.forEach((rule, i) => {
      const card = el('div', { className: 'ruleCard' + (rule.off ? ' off' : '') });
      const name = txt(rule.name, (v) => { const old = rule.name; rule.name = v.trim() || old; for (const x of r.list) for (const e of x.then) for (const f of ['enable', 'disable']) if (e[f] === old) e[f] = rule.name; save(); }, '', 'name');
      const flag = (f, label, tip) => { const c = el('input', { type: 'checkbox', checked: !!rule[f], title: tip }); c.addEventListener('change', () => { if (c.checked) rule[f] = true; else delete rule[f]; save(); }); return el('label', { className: 'ruleFlag', title: tip }, c, label); };
      card.append(el('div', { className: 'ruleHead' }, name, flag('once', t('rules.once'), t('rules.once.tip')), flag('off', t('rules.off'), t('rules.off.tip')),
        btn('▲', () => { if (i) { r.list.splice(i - 1, 0, r.list.splice(i, 1)[0]); save(); } }, t('rules.up'), 'btn x'),
        btn('✕', () => { r.list.splice(i, 1); save(); }, t('rules.del'), 'btn x')));
      card.append(el('div', { className: 'ruleLbl', textContent: t('rules.when') }), testFields(r, rule.when, TRIGGERS, save));
      card.append(el('div', { className: 'ruleLbl', textContent: t('rules.if') }));
      (rule.if || []).forEach((c, j) => { const f = testFields(r, c, CONDITIONS, save); f.append(btn('✕', () => { rule.if.splice(j, 1); if (!rule.if.length) delete rule.if; save(); }, t('rules.del'), 'btn x')); card.append(f); });
      card.append(btn(t('rules.addIf'), () => { (rule.if || (rule.if = [])).push({ var: Object.keys(r.vars)[0] || 'time', op: '>=', value: 1 }); save(); }, '', 'btn small'));
      card.append(el('div', { className: 'ruleLbl', textContent: t('rules.then') }));
      rule.then.forEach((e, j) => { const f = effectFields(r, e, save); f.append(btn('✕', () => { rule.then.splice(j, 1); save(); }, t('rules.del'), 'btn x')); card.append(f); });
      card.append(btn(t('rules.addThen'), () => { rule.then.push({ cmd: 'ui', banner: '' }); save(); }, '', 'btn small'));
      box.append(card);
    });
    if (!r.list.length) box.append(el('p', { className: 'note', textContent: t('rules.none') }));
    // gotowe wzory
    const first = objects()[0] ? objects()[0].name : '';
    const add = (rule, vars = {}) => { Object.assign(r.vars, vars); for (const k of Object.keys(vars)) if (!r.hud.includes(k)) r.hud.push(k); if (!r.hud.includes('time')) r.hud.push('time'); rule.name = uniq(r, rule.name); r.list.push(rule); save(); };
    box.append(el('div', { className: 'btns ruleTpl' },
      btn(t('rules.tpl.time'), () => add({ name: t('rules.tpl.timeName'), when: { time: 60 }, then: [{ lose: t('rules.tpl.timeText') }] }), t('rules.tpl.time.tip')),
      btn(t('rules.tpl.points'), () => add({ name: t('rules.tpl.pointsName'), when: { action: 'fire', object: first }, then: [{ add: 'score', value: 1 }] }, { score: 0 }), t('rules.tpl.points.tip')),
      btn(t('rules.tpl.reach'), () => add({ name: t('rules.tpl.reachName'), when: { near: first, to: objects()[1] ? objects()[1].name : first, dist: 20 }, then: [{ win: t('rules.tpl.reachText') }] }), t('rules.tpl.reach.tip')),
      btn(t('rules.tpl.empty'), () => add({ name: t('rules.tpl.emptyName'), when: { start: true }, then: [{ cmd: 'ui', banner: '' }] }))));
    // zapis gry w scenie (js/scene/save.js, docs/scene/save.md): sloty gracza, kiedy zapis automatyczny, F5 / F9 — przez API (saveSettings)
    const sv = saveSettingsOf(store.scene), setSv = (patch) => { const res = api.run({ cmd: 'saveSettings', ...patch }); if (!res.ok) actions.status(res.error); };
    box.append(el('h3', { textContent: t('save.title') }));
    const slots = num(sv.slots, (v) => setSv({ slots: v })); slots.min = 0; slots.max = 9; slots.title = t('save.slots.tip');
    box.append(el('div', { className: 'row' }, el('span', { textContent: t('save.slots') }), slots, el('output')));
    const autoBox = (k) => { const c = el('input', { type: 'checkbox', checked: sv.auto.includes(k) }); c.addEventListener('change', () => setSv({ auto: c.checked ? [...sv.auto, k] : sv.auto.filter((x) => x !== k) })); return el('label', { className: 'ruleFlag' }, c, t('save.auto.' + k)); };
    const every = num(sv.every, (v) => setSv({ every: v }), 30); every.min = 30;
    box.append(el('div', { className: 'ruleSave', title: t('save.auto.tip') }, el('span', { textContent: t('save.auto') }), autoBox('pause'), autoBox('rule'), autoBox('every'), every, el('span', { textContent: 's' })));
    const keys = el('input', { type: 'checkbox', checked: sv.keys }); keys.addEventListener('change', () => setSv({ keys: keys.checked }));
    box.append(el('label', { className: 'ruleFlag', title: t('save.keys.tip') }, keys, t('save.keys')), el('p', { className: 'note', textContent: t('save.note') }));
    // JSON
    const ta = el('textarea', { className: 'ruleJson', spellcheck: false, value: store.scene.rules ? JSON.stringify(store.scene.rules, null, 1) : '' });
    box.append(el('details', { className: 'ruleJsonBox' }, el('summary', { textContent: t('rules.json') }), ta,
      el('div', { className: 'btns' }, btn(t('rules.apply'), () => { let d = null; try { d = ta.value.trim() ? JSON.parse(ta.value) : null; } catch (err) { actions.status(t('rules.badJson', { error: err.message })); return; } commit(d); }),
        btn(t('rules.clear'), () => commit(null)))));
  }
  const uniq = (r, n) => { let s = n, i = 2; while (r.list.some((x) => x.name.toLowerCase() === s.toLowerCase())) s = `${n} ${i++}`; return s; };
  $('rulesOpen').addEventListener('click', () => { if (window.LabWindows) window.LabWindows.show('rules', true); render(); });
  // przerysowanie po zmianie reguł, obiektów (nazwy na listach) i całej sceny; nie w trakcie pisania w polu
  let pending = false;
  // „place” to też ruch obiektu (przeciąganie uchwytu, wiele razy na sekundę): przerysowanie tylko, gdy zmieniła się nazwa
  const namesKey = () => store.scene.objects.map((o) => o.id + ':' + o.name).join('|');
  let names = namesKey();
  store.on((what) => { if (!['rules', 'scene', 'objects', 'place'].includes(what)) return; if (what === 'place') { const k = namesKey(); if (k === names) return; names = k; } else names = namesKey(); if (box.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA') { pending = true; return; } render(); });
  box.addEventListener('focusout', () => { if (pending) { pending = false; setTimeout(render, 0); } });
  render();
  return { render };
}
