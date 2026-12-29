// Próby naprawionych błędów: zniszczenia (DestructKit), wspólny świat brył, chwytak, trąba, blacha. Numery — zgłoszenia
// z docs/history/audits/p001-p398.md. Każda próba na kodzie sprzed naprawy wykazuje błąd (sprawdzone na 0.204.4, commit 5bcbb3b;
// P-63 — na 0.204.3, commit 327d9ac). P-65b pilnuje przyszłych budynków.
import { square, ring, cube, part, copy } from './env.mjs';

export default async function tests(env) {
  const { imp, THREE, V3, quiet } = env;
  const { createWorld } = await imp('js/behaviors/land/destruct/world.js');
  const { createItems } = await imp('js/behaviors/land/items.js');
  const world = (parts, opts = {}, at = {}) => { const w = createWorld(new THREE.Scene(), { chips: false, ...opts }); w.addHouse({ parts }, at); return w; };
  const thing = (w, pos, { half = 0.1, m = 1, sleep = false, onSync = null } = {}) => w.addObject({ position: V3(...pos), quaternion: new THREE.Quaternion() }, { m, pts: cube(half), r: half * 1.74, sleep, onSync });
  const shade = (w, h) => { const c = new THREE.Color(); h.b.mesh.getColorAt(h.iid, c); return +c.r.toFixed(3); };   // jasność kawałka na karcie
  const deep = (y) => createItems({ ground: { height: () => y } });
  const strong = (p) => { p.hp = p.hpMax = 1e4; return p; };
  const H = 1 / 240;

  return [
    { id: 'P-60', name: 'przedmiot zgnieciony w prasie uderza nowymi wymiarami', run(t) {
      const W = deep(-100), w = world([part(0, 1, [-1], { mat: 'concrete', t: 0.2 })], { items: W }), p = w.buildings[0].parts[0];
      const it = W.add({ mass: 5, half: [1, 1, 1], kind: 'box', at: [6, 1, 3] }); it.v.set(0, 0, -8); w.update(1 / 60);
      W.setScale(it, [0.1, 0.1, 0.1]); it.p.set(0, 1, 0.7); it.v.set(0, 0, -7.5);
      const hp = p.hp; w.update(H); t.ok(p.hp === hp, `20 cm przedmiot 70 cm od ściany: wytrzymałość ${hp} → ${p.hp}`);
    } },
    { id: 'P-61', name: 'szybki przedmiot nie przeskakuje ściany, wynik nie zależy od klatek', run(t) {
      const loss = [15, 30, 60, 120, 240].map((fps) => {
        const W = deep(-100), w = world([part(0, 1, [-1], { mat: 'concrete' })], { items: W }), p = strong(w.buildings[0].parts[0]);
        const it = W.add({ mass: 1, half: [0.05, 0.05, 0.05], kind: 'box', at: [0, 1.05, 2.03] }); it.v.set(0, 0, -36);
        for (let s = 0; s < 0.2; s += 1 / fps) { W.step(1 / fps); w.update(1 / fps); }
        t.ok(p.hp < 1e4 && it.p.z > 0, `${fps} kl./s: ubytek ${(1e4 - p.hp).toFixed(1)}, przedmiot na z = ${it.p.z.toFixed(2)}`);
        return 1e4 - p.hp;
      });
      t.ok(Math.max(...loss) - Math.min(...loss) < 1, `ubytki ${loss.map((x) => x.toFixed(1)).join(', ')}`);
      const w = world([part(0, 1, [-1], { mat: 'concrete' })]), p = strong(w.buildings[0].parts[0]), b = thing(w, [0, 1.05, 2.03], { half: 0.05 });
      b.v.set(0, 0, -36); for (let i = 0; i < 6; i++) w.update(1 / 30);
      t.ok(p.hp < 1e4 && b.p.z > 0, `własny świat brył: ubytek ${(1e4 - p.hp).toFixed(1)}, z = ${b.p.z.toFixed(2)}`);
    } },
    { id: 'P-69', name: 'ściana odpycha tylko to, co się do niej zbliża', run(t) {
      for (const [z, vz] of [[0.1, 9], [-0.1, -9], [0.12, -9], [-0.12, 9]]) {
        const w = world([part(0, 1, [-1], { mat: 'concrete' })]), p = strong(w.buildings[0].parts[0]);
        const b = { p: V3(0, 1, z), v: V3(0, 0, vz), m: 5, r: 0.2, kind: 'item', cool: 0, sleep2: false }; w.collide(b);
        const away = z * vz > 0;
        t.ok(away ? b.v.z === vz && p.hp === 1e4 : b.v.z * vz < 0 && p.hp < 1e4 && b.p.z * z > 0, `z ${z}, prędkość ${vz} → ${b.v.z.toFixed(2)}, ubytek ${(1e4 - p.hp).toFixed(0)}`);
      }
    } },
    { id: 'P-62', name: 'zabrana w locie część liczy się jako zniszczona, dokładnie raz', run(t) {
      const mk = () => world([part(0, 1, [-1]), part(1, 3, [0])]), w = mk(), B = w.buildings[0], p = B.parts[1];
      w.drop(p); const before = B.volGone; w.removeBody([...w.bodies][0]);
      const u = mk(); u.load(copy(w.save()));
      t.ok(p.state === 'gone' && Math.abs(B.volGone - before - p.vol) < 1e-6 && u.bodies.size === 0, `stan ${p.state}, ubytek ${(B.volGone - before).toFixed(3)} z ${p.vol.toFixed(3)}, po wczytaniu brył ${u.bodies.size}`);
      const q = mk(), c = q.buildings[0].parts[1]; q.drop(c); for (let i = 0; i < 200; i++) q.update(1 / 60);
      t.ok(Math.abs(q.buildings[0].volGone - c.vol) < 0.02, `rozbita o ziemię: ubytek ${q.buildings[0].volGone.toFixed(3)} z ${c.vol.toFixed(3)}`);
    } },
    { id: 'P-65', name: 'zły wielokąt w zapisie jest odrzucony, zanim świat się zmieni', run(t) {
      const mk = () => world([part(0, 1, [-1])]);
      const bad = { '33 wierzchołki': ring(33, 0.5), 'zerowe pole': [[0, 0], [1, 0], [2, 0]], punkt: [[0, 0], [0, 0], [0, 0]], 'prawie płaski': [[0, 0], [1, 0], [1, 1e-9]] };
      for (const [name, poly] of Object.entries(bad)) for (const frag of [true, false]) {
        const w = mk(); w.buildings[0].parts[0].hp *= 0.5; const s = copy(w.save());
        if (frag) s.f.push({ k: 'frag', r: [0, 0], poly, p: [0, 1, 0], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], s: 0, age: 0 });
        else s.b[0].p[0] = { s: 'broken', hp: 1, c: [{ poly, c: [0, 0], a: 0.1, hp: 1, on: true }] };
        const u = mk(), p = u.buildings[0].parts[0], hp = p.hp; let r; try { r = u.load(s); } catch (e) { r = e.message; }
        t.ok(r === false && p.hp === hp && p.state === 'intact', `${name} (${frag ? 'odłamek' : 'kawałek ściany'}): wynik ${r}, wytrzymałość ${hp} → ${p.hp}`);
      }
      const w = mk(); w.hit(V3(0, 1, 0), V3(0, 0, 3e4)); for (let i = 0; i < 20; i++) w.update(1 / 60);
      const n = w.stats().fragments, u = mk(), r = u.load(copy(w.save()));
      t.ok(r === true && n > 0 && u.stats().fragments === n, `zwykły zapis: odłamków ${n} → ${u.stats().fragments}`);
    } },
    { id: 'P-65b', name: 'każda część każdego budynku ma bryłę do fizyki (także budynki Warszawy)', async run(t) {
      const { HOUSES, buildHouse } = await imp('js/labs/city/destruct/houses.js'), { convexFromPoints } = await imp('js/behaviors/land/convex.js');
      let n = 0, max = 0; const seen = new Set();
      for (const k of Object.keys(HOUSES)) for (const p of (await buildHouse(k, { seed: 1 })).parts) {
        const key = p.t.toFixed(3) + JSON.stringify(p.poly.map((q) => [q[0].toFixed(3), q[1].toFixed(3)])); n++; max = Math.max(max, p.poly.length);
        if (seen.has(key)) continue; seen.add(key);
        try { convexFromPoints(p.poly.flatMap((q) => [q[0] - p.poly[0][0], q[1] - p.poly[0][1], p.t / 2, q[0] - p.poly[0][0], q[1] - p.poly[0][1], -p.t / 2]), 1); } catch (e) { t.ok(false, `${k}, część ${p.id}: ${e.message}`); }
      }
      t.ok(n > 0, `${n} części, najwięcej wierzchołków ${max} (granica 32)`);
    } },
    { id: 'P-68', name: 'gruz w głębokiej dolinie spada do dna', run(t) {
      const W = deep(-40), w = createWorld(new THREE.Scene(), { chips: false, items: W, ground: () => 0 });
      w.addHouse({ parts: [part(0, 1, [-1]), part(1, 3, [0])] }, { y: 0 }); w.drop(w.buildings[0].parts[1]);
      const b = [...w.bodies][0]; let y = 0; for (let i = 0; i < 1200 && w.bodies.has(b); i++) { W.step(1 / 60); y = b.p.y; w.update(1 / 60); }
      t.ok(y < -38 && w.stats().fragments > 0, `część zniknęła na wysokości ${y.toFixed(1)}, odłamków ${w.stats().fragments}`);
      const f = thing(w, [0, -100, 0]); w.update(1 / 60); t.ok(!w.bodies.has(f), 'bryła daleko pod gruntem nadal znika');
    } },
    { id: 'P-70', name: 'pęknięcia (ciemniejszy odcień) wracają po wczytaniu', run(t) {
      for (const hidden of [false, true]) {
        const mk = () => world([part(0, 1, [-1])], {}, { hidden }), w = mk(), p = w.buildings[0].parts[0];
        w.hit(V3(0, 1, 0.1), V3(0, 0, p.hpMax * 0.6)); for (let i = 0; i < 5; i++) w.update(1 / 60);
        const u = mk(), q = u.buildings[0].parts[0]; u.load(copy(w.save())); for (let i = 0; i < 5; i++) u.update(1 / 60);
        const a = shade(w, p.handle), b = shade(u, q.handle); t.ok(a < 0.99 && a === b, `${hidden ? 'budynek odsłonięty później' : 'budynek widoczny'}: ${a} → ${b}`);
      }
      const w = world([part(0, 1, [-1])]), p = w.buildings[0].parts[0]; p.hp = p.hpMax / 2; w.setChar(p, 0.5);
      t.ok(Math.abs(shade(w, p.handle) - 0.56 * 0.86) < 0.01, `zwęglenie nie kasuje pęknięć: ${shade(w, p.handle)}`);
    } },
    { id: 'P-77', name: 'chwytak po wczytaniu gry trzyma gruz i przedmiot', async run(t) {
      const { collectSave, applySave } = await imp('js/engine/game-save.js'), { normalizeSave } = await imp('js/scene/save.js');
      const { createGrapple } = await imp('js/behaviors/land/grapple.js'), truck = await imp('js/models/junkyard/vehicle/grapple-truck.js');
      const mk = () => {
        const W = deep(0), w = world([part(0, 1, [-1]), part(1, 3, [0])], { items: W }, { id: 'dom', x: 30 });
        const g = createGrapple(truck.build(0), { x: 0, z: 0, yaw: 0, items: W, scene: new THREE.Scene() }), box = W.add({ mass: 5, half: [0.2, 0.2, 0.2], kind: 'box', at: [3, 0.2, 9] });
        const runs = [{ id: 'item', obj: { id: 'b', name: 'b' }, run: { state: box } }, { id: 'grapple', obj: { id: 'g', name: 'g' }, run: { save: (c) => g.save(c), load: (d, c) => g.load(d, c) } }];
        return { W, w, g, box, G: { scene: { name: 's', objects: [], env: {} }, runs, items: W, destruct: { world: w }, camera: { position: V3() }, orbit: { target: V3() }, time: 1, phase: 'playing' } };
      };
      const a = mk(); a.w.hit(V3(30, 1, 0), V3(0, 0, 5e4)); for (let i = 0; i < 3; i++) { a.W.step(1 / 60); a.w.update(1 / 60); }
      const frag = [...a.w.bodies].filter((b) => b.kind === 'frag')[4];
      for (const it of [frag, a.box]) { it.held = true; it.local = V3(0.1, -1, 0.2); it.qRel = new THREE.Quaternion(0, 0.6, 0, 0.8); a.g.held.add(it); }
      const S = normalizeSave(copy(collectSave(a.G))), b = mk(); applySave(S, b.G);
      const held = [...b.g.held], q = held.find((x) => x.kind === 'frag');
      t.ok(held.length === 2 && held.includes(b.box) && q && q.held && Math.abs(q.mass / frag.mass - 1) < 0.01 && q.local.distanceTo(frag.local) < 1e-3, `trzyma: ${held.map((x) => x.kind).join(', ') || 'nic'}, ładunek ${a.g.payload.toFixed(1)} → ${b.g.payload.toFixed(1)} kg`);
      const c = mk(); S.objects.g.state.held = [0, 'd99999', 'd-1', 'dx', -1, null]; applySave(S, c.G); t.ok(c.g.held.size <= 1, `złe numery pominięte: trzyma ${c.g.held.size}`);
    } },
    { id: 'P-78', name: 'podniesiona śpiąca bryła jest rysowana tam, gdzie jest', run(t) {
      const w = world([part(0, 1, [-1])]); let y = 0; const b = thing(w, [5, 0.1, 0], { sleep: true, onSync: (x) => { y = x.p.y; } });
      for (let i = 0; i < 3; i++) w.update(1 / 60); b.held = true; b.p.y = 5; w.update(1 / 60); w.update(1 / 60);
      t.ok(y === 5, `bryła na 5 m, na obrazie ${y} m`);
    } },
    { id: 'P-79', name: 'po zabraniu podpory stos spada, a odległe rzeczy śpią dalej', run(t) {
      for (const how of ['usunięta', 'podniesiona']) {
        const W = deep(-10), w = createWorld(new THREE.Scene(), { chips: false, items: W, ground: () => -10 });
        const base = W.add({ mass: 50, half: [0.5, 0.5, 0.5], kind: 'box', at: [0, 0, 0] }); base.fixed = true;
        const low = thing(w, [0, 0.75, 0], { half: 0.25, m: 5 }), top = W.add({ mass: 2, half: [0.1, 0.1, 0.1], kind: 'box', at: [0, 1.11, 0] }), far = W.add({ mass: 2, half: [0.1, 0.1, 0.1], kind: 'box', at: [30, -9.9, 0] });
        const go = (n) => { for (let i = 0; i < n; i++) { W.step(1 / 60); w.update(1 / 60); } };
        go(120); const slept = low.sleep2 && top.sleep2 && far.sleep2;
        base.fixed = false; if (how === 'usunięta') W.remove(base); else { base.held = true; base.p.set(9, 9, 9); }
        go(1); const calm = far.sleep2; go(120);
        t.ok(slept && calm && low.p.y < -9 && top.p.y < -8.9, `podpora ${how}: dolna na ${low.p.y.toFixed(2)}, górna na ${top.p.y.toFixed(2)}, odległa śpi: ${calm}`);
      }
    } },
    { id: 'P-98', name: 'nowy przedmiot zderza się z gruzem od razu, w każdej fazie okna', run(t) {
      const first = (phase, coarse) => {
        const W = deep(-1e4), f = W.addHull({ pts: cube(0.25), mass: 5, p: [0, 0, 0], group: 'debris', coarseStep: coarse ? 1 / 60 : 0 });
        for (let i = 0; i < 8 + phase; i++) W.stepFixed(H);
        const it = W.add({ mass: 5, half: [0.25, 0.25, 0.25], kind: 'box', at: [0.45, f.p.y, 0] }); it.v.set(-10, f.v.y, 0);
        for (let n = 1; n <= 12; n++) { W.stepFixed(H); if (Math.abs(f.v.x) > 0.01) return n; } return 99;
      };
      for (const ph of [0, 1, 2, 3]) t.ok(first(ph, true) === first(ph, false), `faza ${ph}: impuls w kroku ${first(ph, true)}, bez okien w ${first(ph, false)}`);
    } },
    { id: 'P-134', name: 'włączenie zderzeń gruzu działa od następnego kroku', run(t) {
      const W = deep(-1e4), mk = (x, v) => W.addHull({ pts: cube(0.25), mass: 5, p: [x, 0, 0], v: [v, 0, 0], group: 'debris', coarseStep: 1 / 60 }), a = mk(-0.22, 1); mk(0.22, -1);
      for (let i = 0; i < 5; i++) W.stepFixed(H); const v = a.v.x; W.groupLimit('debris', 10); W.stepFixed(H);
      t.ok(a.v.x < v - 0.1, `prędkość ${v.toFixed(2)} → ${a.v.x.toFixed(2)}`);
    } },
    { id: 'P-99', name: 'zmiana kroku świata: gruz liczy się w nowym rytmie i nie gubi czasu', run(t) {
      const mk = () => { const W = deep(-1e4); return [W, W.addHull({ pts: cube(0.25), mass: 5, p: [0, 0, 0], group: 'debris', coarseStep: 1 / 60 })]; };
      const [W, f] = mk(); for (let i = 0; i < 8; i++) W.stepFixed(H); const v = []; for (let i = 0; i < 4; i++) { W.stepFixed(1 / 60); v.push(f.v.y.toFixed(3)); }
      t.ok(new Set(v).size === 4, `prędkości po kolejnych krokach 1/60 s: ${v.join(' ')}`);
      const [X, g] = mk(); let s = 0; for (const h of [H, H, 2 * H, H, 1 / 60, 1 / 60, 1 / 60, H, H, H, H, H, H, H, H]) { X.stepFixed(h); s += h; }
      t.ok(Math.abs(-g.v.y - 9.81 * s) < 0.05, `prędkość ${(-g.v.y).toFixed(3)}, z czasu ${(9.81 * s).toFixed(3)} m/s`);
    } },
    { id: 'P-132', name: 'błędne ustawienia gruzu nic nie zmieniają', run(t) {
      const w = world([part(0, 1, [-1])]); w.setDebris({ solidSize: 0.5, all: 100 }); let err = ''; try { w.setDebris({ solidSize: 2, all: -1 }); } catch (e) { err = e.message; }
      const b = thing(w, [0, 9, 5], { half: 0.5 }); t.ok(err && b.solid === true, `błąd: ${err || 'brak'}; odłamek 0,87 m przy progu 0,5 m duży: ${b.solid}`);
    } },
    { id: 'P-133', name: 'limit gruzu nie zostaje po zakończonym świecie', run(t) {
      const W = deep(-1e4), mk = (o) => createWorld(new THREE.Scene(), { chips: false, items: W, ...o }); mk({ debris: { all: 50 } }).dispose();
      const w = mk({}), a = thing(w, [-0.3, 0, 0], { half: 0.25, m: 5 }), b = thing(w, [0.3, 0, 0], { half: 0.25, m: 5 }); a.v.set(1, 0, 0); b.v.set(-1, 0, 0);
      for (let i = 0; i < 60; i++) W.stepFixed(H); t.ok(a.v.x > 0.9, `odłamki mijają się: prędkość ${a.v.x.toFixed(2)}`);
    } },
    { id: 'P-138', name: 'kawałki zwęglonego odłamka zostają zwęglone', run(t) {
      const mk = () => world([part(0, 30, [-1], { poly: square(1.5), t: 0.3 })]), s = copy(mk().save()); s.b[0].p[0] = { s: 'gone', hp: 0 }; s.b[0].h = false;
      s.f = [{ k: 'frag', r: [0, 0], poly: square(1.4), p: [0, 30, 0], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], s: 0, age: 1, ch: 0.9 }];
      const u = mk(); u.load(s); t.ok(shade(u, [...u.bodies][0].handle) < 0.3, `odłamek po wczytaniu: jasność ${shade(u, [...u.bodies][0].handle)}`);
      for (let i = 0; i < 400; i++) u.update(1 / 60); const f = [...u.bodies];
      t.ok(f.length > 1 && f.every((b) => b.char === 0.9) && shade(u, f[0].handle) < 0.3, `kawałków ${f.length}, zwęglenie ${[...new Set(f.map((b) => b.char))].join(', ')}, jasność ${shade(u, f[0].handle)}`);
    } },
    { id: 'P-139', name: 'wyjątek słuchacza przy pękaniu odłamka nie psuje świata', run(t) {
      const slab = { poly: square(1.5), t: 0.3 }, w = world([part(0, 30, [-1], slab), part(1, 33, [0], slab)]), p = w.buildings[0].parts[1], M = p.M.toArray().join(); let armed = true, err = null;
      w.onFragment((b) => { if (b.from === p && armed && b.born > 0.5) { armed = false; throw new Error('słuchacz'); } });
      w.breakPart(p, [0, 0], 0.4, V3(0, 0, 1), true); for (let i = 0; i < 400 && !err; i++) try { w.update(1 / 60); } catch (e) { err = e.message; }
      const vol = [...w.bodies].filter((b) => b.from === p).reduce((s, b) => s + b.vol, 0);
      t.ok(err === 'słuchacz' && p.M.toArray().join() === M && Math.abs(vol - p.vol) < 0.05, `układ części cały: ${p.M.toArray().join() === M}, objętość gruzu ${vol.toFixed(2)} z ${p.vol.toFixed(2)}`);
    } },
    { id: 'P-66', name: 'trąba liczy zgnieciony przedmiot w nowym rozmiarze', async run(t) {
      const { createTornadoPlayer } = await imp('js/behaviors/land/tornado-player.js'), W = deep(0), it = W.add({ mass: 20, half: [0.9, 0.9, 0.9], kind: 'box', at: [1.5, 0.9, 0] });
      const T = createTornadoPlayer({ control: { drive() {}, step: () => ({ top: 40 }), release() {} }, items: W });
      for (let i = 0; i < 5; i++) T.step(1 / 60, [0, 0]); const carried = T.P.held.length; W.setScale(it, [0.05, 0.05, 0.05]); for (let i = 0; i < 100; i++) T.step(1 / 60, [0, 0]);
      t.ok(carried === 1 && it.removed && T.P.V < 0.01, `niesiony ${carried}, zjedzony ${it.removed}, przyrost ${T.P.V.toFixed(4)} m³`);
    } },
    { id: 'P-63', name: 'odłamek budynku w prasie to przeszkoda, nie awaria', async run(t) {
      const { Crusher } = await imp('js/behaviors/land/machines/crusher.js'), W = deep(-5);
      const L = { ram: { start: -1, end: 0.9, thickness: 0.1, force: 1e6, speed: 1, size: [0.1, 0.9, 0.9] }, chamber: { center: [0, 0, 0], half: [1, 0.5, 0.5] } };
      const mods = { can: { info: { minScale: { x: 0.2, y: 0.2, z: 0.2 }, crush: { x: 1, y: 1, z: 1 } } } };
      const go = (kind) => {
        for (const it of [...W.list]) W.remove(it); W.add({ mass: 1, half: [0.4, 0.2, 0.2], kind, name: kind, at: [0.5, 0, 0] });
        const root = new THREE.Group(), ram = new THREE.Group(), seen = new Set(); root.add(ram);
        const c = new Crusher({ name: 't', W, kit: { mods, info: (k) => mods[k].info, replace() {} }, root, layout: L, axis: 'x', ramGroup: ram, wall: 1, eject: false }); c.start();
        for (let i = 0; i < 4000; i++) { for (const it of W.list) { it.p.set(0.5, 0, 0); it.v.set(0, 0, 0); } c.step(H); seen.add(c.state); }
        const n = c.crushed; c.dispose(); return [n, [...seen].join(' → ')];
      };
      const can = go('can'), frag = go('frag'); t.ok(can[0] > 0, `puszka zgnieciona (${can[1]})`); t.ok(/retract/.test(frag[1]), `odłamek: ${frag[1]}`);
    } },
    { id: 'P-28', name: 'awaria wątku blachy nie gubi zleconych kroków', async run(t) {
      const { createShell } = await imp('js/behaviors/land/deform/shell.js'), g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3).translate(0, 3, 0); let wk; const real = globalThis.Worker;
      globalThis.Worker = class { constructor() { wk = this; } postMessage() {} terminate() {} };
      try {
        const s = createShell([g], { mass: 5, worker: true }), r = createShell([g], { mass: 5 }), C = { ground: { y: -100, friction: 0.5 } }; let end = false;
        s.step(1 / 60, C); s.step(1 / 60, C); s.settled().then(() => { end = true; }); await quiet(() => wk.onerror({ message: 'próba' })); s.step(1 / 60, C); for (let i = 0; i < 3; i++) r.step(1 / 60, C); await null;
        t.ok(end && Math.abs(s.particles[1] - r.particles[1]) < 1e-4, `po 3 krokach ${s.particles[1].toFixed(4)} m, bez awarii ${r.particles[1].toFixed(4)} m`);
      } finally { globalThis.Worker = real; }
    } },
  ];
}
