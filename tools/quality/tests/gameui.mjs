// Próby naprawionych błędów: drzewka ulepszeń (TreeKit) jako dane — import, zakupy, premie, statystyki, lekarz, tło.
// Numery — zgłoszenia z docs/history/audits/p001-p398.md. Na kodzie sprzed naprawy wykazują błąd (sprawdzone na 0.204.13, commit
// 52103b0). Okna, ekrany i HUD w przeglądarce: pages.mjs.
const caught = (fn) => { try { return { v: fn() }; } catch (e) { return { e }; } };

export default async function tests(env) {
  const { imp } = env, K = await imp('js/gameui/tree/tree.js'), core = { id: 'core', kind: 'core' };
  const node = (id, parents = ['core'], more = {}) => ({ id, name: id, kind: 'trait', parents, cost: 1, text: 'x', effect: { ['e' + id]: 1 }, ...more });
  const tree = (nodes, more = {}) => K.normalizeTree({ format: 'gamelab-tree', nodes, ...more }), codes = (t) => K.checkTree(t).map((x) => x.code);

  return [
    { id: 'P-118', name: 'drzewko: rozgałęzienie nie daje premii', run(t) {
      const T = tree([core, { id: 'h', kind: 'hub', parents: ['core'], effect: { power: 5 } }, node('a', ['h'])]), s = new K.TreeState(T); t.ok(s.has('h') && !('power' in s.effects()), `premie na start: ${JSON.stringify(s.effects())}`); s.buy('a', 9); t.ok(s.effects().ea === 1, 'zwykły węzeł daje'); t.ok(codes(T).includes('hub-cost'), 'lekarz mówi to samo');
    } },
    { id: 'P-119', name: 'drzewko: dodany rdzeń nie zabiera id zwykłemu węzłowi', run(t) {
      const T = tree([node('core', ['x'], { effect: { p: 7 } }), node('x', ['core'])]), ids = T.nodes.map((n) => n.id), s = new K.TreeState(T); t.ok(new Set(ids).size === ids.length && T.nodes.filter((n) => n.kind === 'core').length === 1, `id: ${ids}`); t.ok(!s.effects().p && s.state('core') !== 'owned', `węzeł „core” na start: ${s.state('core')}, premie ${JSON.stringify(s.effects())}`); t.ok(tree([node('a')]).nodes[0].id === 'core', 'bez konfliktu: core');
    } },
    { id: 'P-120', name: 'drzewko: statystyki nie idą przez węzeł „wkrótce”', run(t) {
      const s = K.treeStats(tree([core, node('s', ['core'], { soon: true, cost: 10 }), node('b', ['s'], { cost: 100 }), node('c', ['core'], { cost: 7 })])); t.ok(s.dearest && s.dearest.id === 'c' && s.dearest.cost === 7 && s.longest.id === 'c', `najdroższa: ${JSON.stringify(s.dearest)}`);
    } },
    { id: 'P-233', name: 'drzewko: statystyki z pętlą nie zależą od kolejności węzłów', run(t) {
      const a = node('A', ['B', 'core'], { cost: 2 }), b = node('B', ['A'], { cost: 9 }), go = (l) => { const s = K.treeStats(tree([core, ...l])); return [s.longest, s.dearest].map((x) => `${x.id} ${x.cost}/${x.steps}`).join(', '); }; t.ok(go([a, b]) === go([b, a]) && go([a, b]) === 'B 11/2, B 11/2', `${go([a, b])} i ${go([b, a])}`);
      const all = K.treeStats(tree([core, node('p', ['core'], { cost: 3 }), node('q', ['core'], { cost: 4 }), node('z', ['p', 'q'], { all: true, cost: 5 })])); t.ok(all.dearest.cost === 12 && all.longest.steps === 2, `wszyscy rodzice: ${JSON.stringify(all.dearest)}`);
    } },
    { id: 'P-245', name: 'drzewko: droga w statystykach kosztuje tyle, co zakupy', run(t) {
      const T = tree([core, node('a', ['core'], { cost: 2.6 }), node('b', ['a'], { cost: 2.6 })]), s = new K.TreeState(T); s.buy('a', 99); s.buy('b', 99); const d = K.treeStats(T).dearest; t.ok(d.cost === s.spent && s.spent === 6, `droga ${d.cost}, wydane ${s.spent}`);
    } },
    { id: 'P-227', name: 'drzewko: premia nie zależy od kolejności zakupów', run(t) {
      const T = tree([core, node('a', ['core'], { effect: { M: true } }), node('b', ['core'], { effect: { M: 5 } })]), go = (l) => { const s = new K.TreeState(T); l.forEach((id) => s.buy(id, 9)); return s.effects().M; }; t.ok(go(['a', 'b']) === go(['b', 'a']) && go(['a', 'b']) === 5, `${go(['a', 'b'])} i ${go(['b', 'a'])}`); t.ok(go(['a']) === true, 'samo „włączone” zostaje'); t.ok(codes(T).includes('mixed-effect'), 'lekarz zgłasza pomieszane rodzaje');
    } },
    { id: 'P-228', name: 'drzewko: własny rodzic jest zgłoszony i nie otwiera gałęzi', run(t) {
      const T = tree([core, node('p', ['p', 'core'], { all: true })]), s = new K.TreeState(T), c = codes(T); t.ok(c.includes('self-parent') && !c.includes('cycle'), `lekarz: ${c}`); t.ok(s.state('p') === 'locked' && !s.buy('p', 9), `stan ${s.state('p')}`); const u = caught(() => K.treeStats(T)); t.ok(!u.e && !u.v.dearest, 'statystyki liczą się');
    } },
    { id: 'P-244', name: 'drzewko: „wszyscy rodzice” bez rodziców to nie zgoda', run(t) {
      const T = tree([core, node('a', [], { all: true, cost: 3 })]), s = new K.TreeState(T); t.ok(s.state('a') === 'locked' && !s.buy('a', 9), `stan ${s.state('a')}`); t.ok(codes(T).includes('no-parent'), 'lekarz: no-parent');
    } },
    { id: 'P-243', name: 'drzewko: nowsza wersja pliku jest odrzucana z opisem', run(t) {
      for (const v of [2, 0, 'x']) { const e = caught(() => tree([], { version: v })).e; t.ok(e && /version/.test(e.message), `wersja ${v}: ${e ? e.message : 'przyjęta'}`); } t.ok(tree([]).version === 1 && tree([], { version: 1 }).version === 1, 'bez wersji i wersja 1 działają');
    } },
    { id: 'P-246', name: 'drzewko: ponowny import nie gubi węzłów, a limit jest zgłoszony', run(t) {
      const list = Array.from({ length: 1000 }, (_, i) => node('n' + i)), a = tree(list), b = K.normalizeTree(JSON.parse(JSON.stringify(a))), ids = (x) => x.nodes.map((n) => n.id).join(); t.ok(a.nodes.length <= K.MAX_NODES && ids(a) === ids(b), `węzłów ${a.nodes.length}, po ponownym imporcie ${b.nodes.length}`); t.ok(codes(a).includes('too-many'), 'pominięte zgłoszone');
      const c = tree([...list, core]); t.ok(c.nodes.some((n) => n.kind === 'core') && c.nodes.length === K.MAX_NODES, 'rdzeń z końca listy zostaje'); t.ok(!codes(tree(list.slice(0, 999))).includes('too-many'), '999 i rdzeń mieszczą się');
    } },
    { id: 'P-121', name: 'drzewko: spóźnione tło nie trafia do zamkniętego widoku ani na nowsze', async run(t) {
      const { backgroundWatcher } = await imp('js/gameui/tree/background.js'), { saveAsset } = await imp('js/scene/assets.js'), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), save = (seed) => saveAsset('image', 'tło', { subject: 'planet', technique: 'oil', surface: 'canvas', seed, size: 64 }); save(1);
      let n = 0; const A = backgroundWatcher(() => 'tło', () => { n++; }); A.get(); A.dispose(); await wait(400); t.ok(n === 0, `po zamknięciu: ${n} wywołań`); let m = 0; const B = backgroundWatcher(() => 'tło', () => { m++; }); B.get(); save(2); B.get(); await wait(400); t.ok(m === 1, `dwa zapisy obrazu: ${m} wywołań`); B.dispose();
    } },
    { id: 'P-527', name: 'drzewko: kupione ulepszenie zostaje, gdy drzewko dostanie nowe wymaganie', run(t) {
      const tree = (more, parents) => K.normalizeTree({ nodes: [core, ...more, { id: 'up', parents, all: true, cost: 3, effect: { hp: 9 } }] }), a = new K.TreeState(tree([], ['core'])); t.ok(a.buy('up', 10), 'kupione w starym drzewku');
      const b = new K.TreeState(tree([{ id: 'req', parents: ['core'], cost: 2 }], ['core', 'req'])); b.load(JSON.parse(JSON.stringify(a.toJSON()))); t.ok(b.state('up') === 'owned' && b.effects().hp === 9 && b.spent === 3 && b.state('req') === 'available', `po zmianie: ${b.state('up')}, hp ${b.effects().hp}, wydane ${b.spent}, nowe wymaganie ${b.state('req')}`);
    } },
  ];
}
