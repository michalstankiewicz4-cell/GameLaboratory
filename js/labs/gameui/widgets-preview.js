// Laboratorium UI gry — podgląd widżetów przy scenie (js/gameui/widgets.js) w bieżącej skórce: karta właściwości
// „zaznaczonej” skrzyni, pierścień czynności na środku sceny, podpis przy kursorze nad środkiem, okienko ilości (czynność
// „Take…”), menu pod prawym przyciskiem, pasek ikon z dwiema szufladami i dymek komunikatów. W grze te same widżety
// dostają prawdziwy obiekt i jego położenie na ekranie (tryb gry laboratorium chemicznego: js/labs/chemistry/play.js).
// widgetsPreview(root, view) → { show(b), shown, onShow }
import { h } from '../../gameui/dom.js';
import { createCard, createRing, createTip, createAmount, createMenu, createDock, createToast } from '../../gameui/widgets.js';

export function widgetsPreview(root, view) {
  const layer = h('div', { class: 'gLayer', hidden: true }); root.append(layer);
  let crate = 24, open = false;
  const card = createCard(layer, { emptyTitle: 'Nothing selected' });
  const stats = h('div', { class: 'gStats' });
  const info = () => stats.replaceChildren(...[['Mass', `${crate} kg`], ['Contents', 'spare parts'], ['Lid', open ? 'open' : 'closed']].flatMap(([a, b]) => [h('span', {}, a), h('b', {}, b)]));
  card.add('crate', stats); card.add('none', h('p', { class: 'gNote' }, 'Click the crate in the middle of the scene.'));
  const toast = createToast(layer), say = (t) => toast.show(t, 3);
  const ring = createRing(layer), amount = createAmount(layer), menu = createMenu(layer), tip = createTip(layer);
  const centre = () => { const r = view.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const take = (at) => amount.ask({ title: 'Take from the crate', unit: 'kg', value: 2, max: crate, step: 1, digits: 0, presets: [1, 2, 5, 10], all: 'all',
    wheel: (a, k) => a + k, ok: 'Take', cancel: 'Cancel', note: 'The mouse wheel changes the amount.', at, onOk: (a) => { crate -= a; info(); say(`Took ${a} kg.`); } });
  const actions = () => [
    { icon: '✋', label: 'Take…', fn: () => take(centre()) },
    { icon: open ? '▣' : '◰', label: open ? 'Close the lid' : 'Open the lid', fn: () => { open = !open; info(); say(open ? 'The lid is open.' : 'The lid is closed.'); }, on: open },
    { icon: '🔍', label: 'Inspect', fn: () => say('A wooden crate with steel corners.') },
    { icon: '✕', label: 'Throw away (disabled)', fn: () => {}, dis: true },
  ];
  const select = (on) => { card.show(on ? 'crate' : null, on ? 'Crate' : ''); if (on) { info(); ring.set(actions(), () => ring.set(actions(), null)); place(); } else ring.hide(); };
  const place = () => { const c = centre(); ring.at(c.x, c.y); };
  createDock(layer, {
    drawers: [
      { id: 'inv', icon: '🎒', label: 'Inventory', node: h('div', { class: 'gStats' }, ['Rope', '2', 'Torch', '1', 'Bolts', '36'].map((t, i) => h(i % 2 ? 'b' : 'span', {}, t))) },
      { id: 'help', icon: '?', label: 'Help', node: h('p', { class: 'gNote' }, 'Click selects, the ring holds the actions, the right button opens a menu, the bar opens drawers.') },
    ],
    quick: [{ icon: '★', label: 'Toast', fn: () => say('A message from the game.') }],
  });
  const onScene = (e) => e.target && e.target.tagName === 'CANVAS';   // nie przyciski UI (nakładka jest w #view)
  const near = (e) => { const c = centre(); return Math.hypot(e.clientX - c.x, e.clientY - c.y) < 60; };
  const onMove = (e) => tip(onScene(e) && near(e) ? `Crate · ${crate} kg` : '', e.clientX, e.clientY, 'hover');
  const onDown = (e) => { if (e.button === 0 && onScene(e)) { menu.close(); select(near(e)); } };
  const onMenu = (e) => { if (!onScene(e)) return; e.preventDefault(); menu.open(e.clientX, e.clientY, near(e) ? actions().filter((a) => !a.dis).map((a) => ({ label: `${a.icon}  ${a.label}`, fn: a.fn })) : [{ label: 'Nothing here', fn: () => {} }]); };
  let raf = 0, last = 0;
  const tick = (t) => { toast.step(last ? (t - last) / 1000 : 0); last = t; if (!ring.hidden) place(); raf = requestAnimationFrame(tick); };
  const api = {
    get shown() { return !layer.hidden; },
    show(b) {
      layer.hidden = !b;
      if (b) { view.addEventListener('pointermove', onMove); view.addEventListener('click', onDown); view.addEventListener('contextmenu', onMenu); select(false); last = 0; raf = requestAnimationFrame(tick); }
      else { view.removeEventListener('pointermove', onMove); view.removeEventListener('click', onDown); view.removeEventListener('contextmenu', onMenu); cancelAnimationFrame(raf); tip(''); menu.close(); amount.close(); }
      if (api.onShow) api.onShow(b);
    },
  };
  return api;
}
