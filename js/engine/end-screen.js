// Silnik GameLaboratory · ekran końca gry (reguły gry: wygrana / przegrana — js/scene/rules.js): karta nad widokiem z
// napisem reguły, liczbami gry (rules.hud) i przyciskami „Zagraj jeszcze raz”, „Stop” oraz — gdy scena żyje dalej
// (rules.end: 'live') — „Graj dalej” (chowa kartę). Wygląd: js/gameui/css/end.css (tokeny stron laboratoriów).
//   createEndScreen(container, { again, stop }) → { show({ kind, text, rows, live }), hide(), shown }
import { t } from './i18n.js';

export function createEndScreen(container, { again, stop }) {
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  let box = null;
  function hide() { if (box) { box.remove(); box = null; } }
  function show({ kind, text, rows = [], live = false }) {
    hide();
    box = el('div', 'gameEnd ' + (kind === 'win' ? 'win' : 'lose'));
    const card = el('div', 'gameEndCard');
    card.append(el('b', 'gameEndHead', t(kind === 'win' ? 'end.win' : 'end.lose')));
    if (text) card.append(el('p', 'gameEndText', text));
    if (rows.length) { const dl = el('dl', 'gameEndVars'); for (const [k, v] of rows) dl.append(el('dt', null, k), el('dd', null, v)); card.append(dl); }
    const btns = el('div', 'gameEndBtns');
    const b = (label, fn, main) => { const x = el('button', main ? 'main' : '', label); x.type = 'button'; x.addEventListener('click', () => { hide(); fn(); }); btns.append(x); };
    b(t('end.again'), again, true);
    if (live) b(t('end.keep'), () => {});
    b(t('end.stop'), stop);
    card.append(btns); box.append(card); container.append(box);
    btns.querySelector('button').focus({ preventScroll: true });
  }
  return { show, hide, get shown() { return !!box; } };
}
