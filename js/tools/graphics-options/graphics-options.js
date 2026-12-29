// Narzędzie: tabela opcji grafiki (tools/graphics-options.html). Katalog js/core/graphics-options.js: opcja, wartości,
// domyślna, presety MIN / NORMAL / MAX, koszt, kiedy ma sens, czy AUTO ją zmienia w grze; koszt zmierzony
// w laboratorium opcji grafiki (gameLab.graphics.costs.v1, na wybranej scenie). Zaznaczone opcje → JSON dla definicji
// UI gry (screens.graphics) albo zestaw pod nazwą (zasób „graphics”).
import { GRAPHICS_OPTIONS, GRAPHICS_GROUPS, sceneHas, optionsFor } from '../../core/graphics-options.js';
import { saveAsset } from '../../scene/assets.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => k != null && e.append(k)); return e; };
const PL = () => window.LabMenu && window.LabMenu.LANG === 'pl';
const L = (x) => (PL() && x.labelPl) || x.label;
const T = (en, pl) => (PL() ? pl : en);
const KEY = 'gameLab.graphicsTool.v1';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const costs = read('gameLab.graphics.costs.v1', {});
const S = { space: false, sea: true, shadows: true, pick: null, scene: Object.keys(costs)[0] || '', ...read(KEY, {}) };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* bez zapisu */ } };

const COST = { none: T('none', 'brak'), low: T('low', 'mały'), medium: T('medium', 'średni'), high: T('high', 'duży') };
const NEEDS = { space: T('space', 'kosmos'), sea: T('sea', 'morze'), shadows: T('sun shadows', 'cienie słońca') };
const fmt = (o, v) => { if (v === undefined) return ''; if (o.kind === 'toggle') return v ? T('on', 'wł.') : T('off', 'wył.'); const x = o.options && o.options.find((y) => y.value === v); return x ? L(x) : String(v); };
const range = (o) => (o.kind === 'slider' ? `${o.min}…${o.max}` : o.kind === 'toggle' ? T('on / off', 'wł. / wył.') : o.options.map(L).join(' · '));
const has = () => sceneHas({ surface: S.sea ? 'sea' : 'land', space: S.space, sea: S.sea, shadows: S.shadows });

function draw() {
  const fits = new Set(optionsFor(has()).map((o) => o.id)), pick = new Set(S.pick || [...fits]), c = costs[S.scene];
  const head = el('tr', {}, ...['', T('Option', 'Opcja'), T('Values', 'Wartości'), T('Default', 'Domyślnie'), 'MIN', 'NORMAL', 'MAX', T('Cost', 'Koszt'), T('Only with', 'Tylko gdy'), 'AUTO', T('Measured', 'Zmierzone')].map((t) => el('th', { textContent: t })));
  const rows = [head];
  for (const g of GRAPHICS_GROUPS.slice(1)) {
    rows.push(el('tr', { className: 'goGroup' }, el('td', { colSpan: 11, textContent: L(g) })));
    for (const o of GRAPHICS_OPTIONS.filter((x) => x.group === g.id)) {
      const box = el('input', { type: 'checkbox', checked: pick.has(o.id) });
      box.onchange = () => { const p = new Set(S.pick || [...fits]); if (box.checked) p.add(o.id); else p.delete(o.id); S.pick = [...p]; save(); json(); };
      const m = c && c.items && c.items[o.id];
      rows.push(el('tr', { className: fits.has(o.id) ? '' : 'goNo', title: o.hint ? L({ label: o.hint, labelPl: o.hintPl }) : '' },
        el('td', {}, box), el('td', { textContent: L(o) }), el('td', { textContent: range(o) }), el('td', { className: 'num', textContent: fmt(o, o.def) }),
        ...['min', 'normal', 'max'].map((t) => el('td', { className: 'num', textContent: o.tiers ? fmt(o, o.tiers[t]) : '' })),
        el('td', { className: 'goCost', textContent: COST[o.cost] }), el('td', { textContent: o.needs ? NEEDS[o.needs] : '' }),
        el('td', { textContent: o.auto === false ? T('keeps', 'nie zmienia') : o.tiers ? T('steps', 'zmienia') : '' }),
        el('td', { className: 'num', textContent: m == null ? '' : `${m >= 0 ? '+' : ''}${m.toFixed(1)} ms` })));
    }
  }
  $('table').replaceChildren(...rows);
  json();
}
function json() {
  const ids = S.pick || optionsFor(has()).map((o) => o.id);
  $('json').textContent = JSON.stringify({ graphics: S.pick ? { standard: true, options: ['preset', ...ids] } : 'standard' }, null, 1).replace(/\n\s*/g, ' ');
}

for (const [id, k] of [['hasSpace', 'space'], ['hasSea', 'sea'], ['hasShadows', 'shadows']]) { $(id).checked = S[k]; $(id).onchange = () => { S[k] = $(id).checked; save(); draw(); }; }
const scenes = Object.keys(costs);
$('costScene').replaceChildren(...(scenes.length ? scenes : ['']).map((s) => el('option', { value: s, textContent: s || T('— not measured yet —', '— jeszcze nie mierzone —') })));
$('costScene').value = S.scene; $('costScene').onchange = () => { S.scene = $('costScene').value; save(); draw(); };
$('all').onclick = () => { S.pick = null; save(); draw(); };
$('none').onclick = () => { S.pick = []; save(); draw(); };
$('copy').onclick = async () => {   // „Skopiowane” dopiero po zapisie do schowka (obietnica może zostać odrzucona — brak uprawnień)
  try { await navigator.clipboard.writeText($('json').textContent); $('note').textContent = T('Copied.', 'Skopiowane.'); } catch { $('note').textContent = T('Could not copy (clipboard not allowed).', 'Nie udało się skopiować (schowek niedostępny).'); }
};
$('save').onclick = () => {
  const n = $('name').value.trim(); if (!n) { $('note').textContent = T('Give the set a name.', 'Podaj nazwę zestawu.'); return; }
  const ids = S.pick || optionsFor(has()).map((o) => o.id);
  $('note').textContent = saveAsset('graphics', n, { options: ['preset', ...ids], costs: costs[S.scene] ? costs[S.scene].items : {} }) ? T('Saved: ', 'Zapisane: ') + n : T('The browser did not save it.', 'Przeglądarka nie zapisała.');
};
draw();
window.GraphicsOptionsTool = { pick: () => S.pick || optionsFor(has()).map((o) => o.id), json: () => $('json').textContent };
