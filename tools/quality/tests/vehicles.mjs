// Próby naprawionych błędów: tor i dźwięk szyn, jazda po lądzie, lądownik, lot samolotu i jego stery, chodzenie, okręt,
// orbita oraz bryły sztywne (przedmioty, otoczka, kapsuły). Numery — zgłoszenia z docs/history/audits/p001-p398.md. Na kodzie sprzed
// naprawy wykazują błąd (sprawdzone na 0.204.11, commit 6bd5b04). Laboratoria: pages.mjs.
import { fakeAudio, withNodes } from './world.mjs';
const caught = (fn) => { try { return { v: fn() }; } catch (e) { return { e }; } };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

export default async function tests(env) {
  const { imp, THREE, quiet } = env;
  const { createItems, newObb } = await imp('js/behaviors/land/items.js'), { pathTrack } = await imp('js/behaviors/rail/path.js');
  const { createDrive } = await imp('js/behaviors/land/drive.js'), { createLander } = await imp('js/behaviors/land/lander.js'), { createWalk } = await imp('js/behaviors/land/walk.js');
  const { createFlight } = await imp('js/behaviors/air/flight.js'), plane = await imp('js/models/air/spitfire.js');
  const H = 1 / 240, cube = (W, at, v = [0, 0, 0], more = {}) => { const it = W.add({ mass: 1, half: [0.1, 0.1, 0.1], kind: 'cube', at, ...more }); it.v.set(...v); return it; };
  const lander = (o) => createLander({ mass: 1000, thrust: 2e4, reverse: 5e3, lift: 2e4, torque: 1e4, inertia: 1e3, cda: 1, mu: 0.6, contacts: [[1, -1, 1], [-1, -1, 1], [1, -1, -1], [-1, -1, -1]], crashSpeed: 5 }, o);
  const wall = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); return m; };
  const walker = (add = [], ground = () => 0) => { const scene = new THREE.Scene(); for (const m of add) scene.add(m); scene.updateMatrixWorld(true); return createWalk({ x: 0, y: 0, z: 0, yaw: 0 }, { scene, ground }); };
  const walk = (w, sec, c) => { for (let i = 0; i < sec * 60; i++) w.step(1 / 60, c); return w.state; };

  return [
    { id: 'P-64', name: 'bryła usunięta przez maszynę nie zderza się w tym samym kroku, a nowa już się liczy', run(t) {
      const W = createItems(), a = cube(W, [0, 5, 0], [5, 0, 0]), b = cube(W, [0.19, 5, 0]); let n = null;
      const off = W.hook(() => { if (!n) { W.remove(a); n = cube(W, [9, 5, 9]); } }); W.stepFixed(H); off();
      t.ok(near(b.v.x, 0, 1e-9), `sąsiad: ${b.v.x.toFixed(3)} m/s`); t.ok(n.v.y < -0.03, `nowa bryła spada: ${n.v.y.toFixed(4)} m/s`);
    } },
    { id: 'P-71', name: 'punkt w środku ściany nie zmienia objętości i bezwładności', async run(t) {
      const { convexFromPoints } = await imp('js/behaviors/land/convex.js'), C = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) C.push(x, y, z);
      const ref = convexFromPoints(C, 1); for (const [n, p] of [['na początku', [0, 1, 0, ...C]], ['na końcu', [...C, 0, 1, 0]], ['na krawędzi', [...C, 1, 1, 0]], ['kilka', [0.3, 1, 0.2, ...C, -0.5, 1, 0.5, 1, 0, 0]]]) {
        const r = convexFromPoints(p, 1); t.ok(near(r.vol, 8, 1e-9), `${n}: ${r.vol.toFixed(3)} m³`); t.ok(r.invI.elements.every((x, i) => near(x, ref.invI.elements[i], 1e-9)), `${n}: tensor jak sześcianu`); t.ok(r.verts.length === 8, `${n}: narożników ${r.verts.length}`); }
    } },
    { id: 'P-74', name: 'kapsuły o przecinających się osiach stykają się', async run(t) {
      const { createRigid } = await imp('js/behaviors/land/mech/rigid.js');
      for (const [n, axis] of [['prostopadłe', [0, 0, 1]], ['równoległe', [1, 0, 0]]]) { const W = createRigid({ gravity: 0 }), cap = (x) => W.addBody({ m: 1, I: [0.1, 0.1, 0.1], x: [0, 0, 0], q: [0, 0, 0, 1], shapes: [{ a: x.map((v) => -v), b: x, r: 0.1 }] });
        const A = cap([1, 0, 0]), B = cap(axis); W.addContact(A, B, { mu: 0 }); W.step(1 / 60); const d = Math.hypot(...[0, 1, 2].map((k) => A.x[k] - B.x[k])); t.ok(d > 0.19 && d < 5, `${n}: rozsunięte o ${d.toFixed(3)} m`); }
    } },
    { id: 'P-80', name: 'śpiąca bryła uderzona przez maszynę dostaje impuls od razu', run(t) {
      const hit = (sleep) => { const W = createItems(), it = cube(W, [0, 5, 0]); if (sleep) { it.sleep2 = true; it.sleep = 1; } const o = newObb(); o.c.set(-0.29, 5, 0); o.ax[0].set(1, 0, 0); o.ax[1].set(0, 1, 0); o.ax[2].set(0, 0, 1); o.e = [0.2, 0.2, 0.2]; o.v.set(5, 0, 0); W.kinematic([o]); W.stepFixed(H); return [it.v.x, o.J.x]; };
      const a = hit(false), b = hit(true); t.ok(a[0] > 4, `czynna: ${a[0].toFixed(2)} m/s`); t.ok(near(a[0], b[0], 0.05) && near(a[1], b[1], 0.05), `śpiąca: ${b[0].toFixed(2)} m/s, odrzut ${b[1].toFixed(2)} (czynna ${a[1].toFixed(2)}) N·s`);
      const W = createItems(), it = cube(W, [0, 5, 0]), o = newObb(); it.sleep2 = true; o.c.set(0, 4.75, 0); o.ax[0].set(1, 0, 0); o.ax[1].set(0, 1, 0); o.ax[2].set(0, 0, 1); o.e = [0.2, 0.16, 0.2]; W.kinematic([o]); W.stepFixed(H); t.ok(it.sleep2, 'stojąca maszyna nie budzi');
    } },
    { id: 'P-100', name: 'tarcie jest takie samo w każdym kierunku', run(t) {
      const loss = (a) => { const W = createItems(), it = cube(W, [0, 0.1, 0]); for (let i = 0; i < 60; i++) { it.sleep = 0; W.stepFixed(H); } it.v.set(15 * Math.cos(a), it.v.y, 15 * Math.sin(a)); it.sleep2 = false; W.stepFixed(H); return 15 - Math.hypot(it.v.x, it.v.z); };
      const L = [0, 30, 45, 60, 90].map((d) => loss(d * Math.PI / 180)); t.ok(L[0] > 0.01, `strata wzdłuż osi ${L[0].toFixed(5)} m/s`); t.ok(Math.max(...L) / Math.min(...L) < 1.03, `straty: ${L.map((x) => x.toFixed(5)).join(', ')}`);
    } },
    { id: 'P-165', name: 'za krótki tor jest odrzucany z opisem', run(t) {
      const e = caught(() => pathTrack([[0, 0], [0.001, 0]])).e; t.ok(e && /too short/.test(e.message), e ? e.message : 'zwrócił tor'); const k = pathTrack([[0, 0], [2, 0]]); t.ok(near(k.station(k.L).px, 2, 1e-6), 'tor 2 m działa');
    } },
    { id: 'P-166', name: 'za ciasny łuk jest odrzucany zamiast szyny o ujemnej długości', run(t) {
      const e = caught(() => pathTrack([[0, 0], [1, 0], [1, 1]], { step: 1, smooth: 0 })).e; t.ok(e && /too tight/.test(e.message), e ? e.message : 'zwrócił tor');
      const k = pathTrack([[0, 0], [20, 0], [34, 6], [40, 20]], { step: 2, smooth: 2 }); t.ok(k.base.every((b) => b.len > 0), 'zwykły łuk ma szyny dodatniej długości');
    } },
    { id: 'P-167', name: 'nawrót kończy się w tym samym punkcie dla grafiki i fizyki', run(t) {
      const k = pathTrack([[0, 0], [20, 0], [10, 5]], { step: 20, smooth: 0 }), e = k.station(k.L); t.ok(near(e.px, 10, 0.01) && near(e.pz, 5, 0.01), `koniec osi: ${e.px.toFixed(2)}, ${e.pz.toFixed(2)}`);
      for (const g of k.segs.filter((x) => x.kind === 'arc')) { const b = k.base.find((x) => x.kind === 'arc' && x.cx === g.cx), m = k.station(g.s0 + g.len / 2), th = Math.atan2(m.pz - g.cz, m.px - g.cx), d = Math.atan2(Math.sin(th - b.mid), Math.cos(th - b.mid)); t.ok(Math.abs(d) < 1e-6 && near(b.th1 - b.th0, g.len / g.r, 1e-6), `środek łuku: różnica ${d.toFixed(4)} rad`); }
    } },
    { id: 'P-168', name: 'hamulec działa na gąsienicach', run(t) {
      const go = (brake) => { const d = createDrive({ mass: 2e4, power: 4e5, maxSpeed: 12, turnRadius: 0, wheelbase: 4, gauge: 2.5, length: 6, width: 3, height: 2, mu: 0.6 }); for (let i = 0; i < 120; i++) d.step(1 / 60, { throttle: 1 }); const u0 = d.state.u; let min = 9; for (let i = 0; i < 180; i++) { d.step(1 / 60, { throttle: 1, brake }); min = Math.min(min, d.state.u); } return [u0, d.state.u, min]; };
      const a = go(0), b = go(1); t.ok(a[1] > a[0], `bez hamulca ${a[1].toFixed(2)} m/s`); t.ok(Math.abs(b[1]) < 0.02 && b[2] > -0.02, `z hamulcem ${b[0].toFixed(2)} → ${b[1].toFixed(3)} m/s, bez cofania (${b[2].toFixed(3)})`);
    } },
    { id: 'P-169', name: 'sam skręt kół nie rusza stojącego pojazdu', run(t) {
      const mk = () => createDrive({ mass: 1500, power: 1e5, maxSpeed: 40, turnRadius: 5.5, wheelbase: 2.7, length: 4.4, width: 1.8, height: 1.5, mu: 0.9 }), d = mk(); for (let i = 0; i < 120; i++) d.step(1 / 60, { steer: 1 });
      const s = d.state; t.ok(Math.hypot(s.x, s.z) < 0.01 && Math.abs(s.yaw) < 0.01, `przesunięcie ${Math.hypot(s.x, s.z).toFixed(3)} m, obrót ${(s.yaw * 57.3).toFixed(1)}°`);
      for (const [thr, sg] of [[0.3, 1], [-0.5, -1]]) { const e = mk(); for (let i = 0; i < 240; i++) e.step(1 / 60, { throttle: thr, steer: 1 }); t.ok(e.state.yaw * sg > 0.3, `gaz ${thr}: obrót ${(e.state.yaw * 57.3).toFixed(0)}°`); }
    } },
    { id: 'P-170', name: 'dźwięk szyn gra na wysokości toru (też P-171: nieudany start wraca)', async run(t) {
      globalThis.AudioContext ||= withNodes(fakeAudio()); const { createRailSounds } = await imp('js/audio/rail-sounds.js'), { mixer } = await imp('js/audio/mixer.js'), M = mixer(), at = []; M.bus('sfx');
      const move = M.move, make = M.at; let fail = 0, starts = 0; M.move = (p, pos) => { at.push(pos); return move(p, pos); }; M.at = (...a) => { if (++starts === fail) throw new Error('awaria'); return make(...a); };
      try {
        const sim = { events: [{ k: 'joint', s: 1, x: 4, y: 0, z: 5 }], st: { speed: 5 }, bodies: [{ p: [4, 0.8, 5], flangeP: 6e4 }] }, S = createRailSounds(); S.listen(sim, 1, (x, z) => (x === 4 && z === 5 ? 25 : 0)); S.stop();
        const ys = at.map((p) => p[1]); t.ok(ys.some((y) => near(y, 25, 1e-9)) && ys.some((y) => near(y, 25.8, 1e-9)) && ys.every((y) => y >= 25), `wysokości źródeł: ${ys.map((y) => y.toFixed(1)).join(', ')}`);
        for (const n of [1, 2]) { const Q = createRailSounds(); sim.events = []; starts = 0; fail = n; const a = caught(() => Q.listen(sim, 1)), n0 = starts, b = caught(() => Q.listen(sim, 1)); t.ok(!a.e && !b.e, `awaria źródła ${n}: ${(a.e || b.e || { message: 'bez wyjątku' }).message}`); t.ok(starts === n0 + 1, `źródło ${n} startuje ponownie (prób: ${n0}, potem ${starts - n0})`); Q.stop(); }
      } finally { M.move = move; M.at = make; }
    } },
    { id: 'P-172', name: 'rozbity lądownik nie odlatuje', run(t) {
      const L = lander({ p: [0, 3, 0] }); L.state.v[1] = -8; for (let i = 0; i < 60 && !L.state.crashed; i++) L.step(1 / 60, {}, { g: 9.81, rho: 0 }); t.ok(L.state.crashed, `uderzenie ${L.state.impact.toFixed(1)} m/s`);
      let top = 0; for (let i = 0; i < 180; i++) { L.step(1 / 60, { lift: 1, throttle: 1 }, { g: 9.81, rho: 0 }); top = Math.max(top, L.state.p[1]); } t.ok(top < 3 && L.state.speed < 1, `najwyżej ${top.toFixed(1)} m, na końcu ${L.state.speed.toFixed(2)} m/s`);
    } },
    { id: 'P-176', name: 'lądowanie tylko wtedy, gdy podpory niosą ciężar', run(t) {
      const L = lander({ p: [0, 0.96, 0] }); L.state.v[1] = 5; L.step(1 / 240, {}, { g: 9.81, rho: 0 }); t.ok(!L.state.onGround, 'odrywa się od gruntu'); const M = lander({ p: [0, 1, 0] }); for (let i = 0; i < 240; i++) M.step(1 / 60, {}, { g: 9.81, rho: 0 }); t.ok(M.state.onGround, 'stoi');
    } },
    { id: 'P-173', name: 'stojący samolot nie zgłasza przeciągnięcia ani nośności', run(t) {
      const f = createFlight(plane.info.flight, plane.info.mass, { p: [0, 500, 0] }); f.state.v = [0, -11, 11]; f.step(H, {}); t.ok(f.state.stall, `spada stromo: CL ${f.state.CL.toFixed(2)}`); f.state.v = [0, 0, 0]; f.step(H, {}); t.ok(!f.state.stall && f.state.CL === 0, `stoi: stall ${f.state.stall}, CL ${f.state.CL}`);
    } },
    { id: 'P-192', name: 'samolot liczy grawitację i powietrze planety', async run(t) {
      const { BEHAVIORS } = await imp('js/scene/behaviors.js'), go = (world) => { const root = new THREE.Object3D(), b = BEHAVIORS.flight.create({ prefab: 'air/x', pos: [0, 500, 0], rot: [0, 0, 0] }, { kit: { def: plane.info }, root }, world); b.step(1 / 60, { throttle: 1 }); const v0 = root.position.y; for (let i = 0; i < 60; i++) b.step(1 / 60, { throttle: 1 }); return [root.position.y - v0, b.hud()]; };
      const f = (env) => { const s = createFlight(plane.info.flight, plane.info.mass, { p: [0, 500, 0] }); for (let i = 0; i < 240; i++) s.step(H, { throttle: 1 }, () => 0, [0, 0, 0], env); return s.state; };
      const m = f({ g: 1.62, rho: 0 }), e = f({}); t.ok(near(m.v[1], -1.62, 0.01) && Math.abs(m.v[2]) < 1e-9 && m.thrust === 0, `Księżyc: spada ${m.v[1].toFixed(2)} m/s, ciąg ${m.thrust}`); t.ok(e.thrust > 1000, `Ziemia: ciąg ${e.thrust.toFixed(0)} N`);
      const r = caught(() => [go({ gravity: 1.62, airDensity: 0 }), go({})]); t.ok(!r.e && r.v[0][0] < -0.5 && Math.abs(r.v[0][0] - r.v[1][0]) > 0.3, r.e ? r.e.stack.slice(0, 200) : `scena: ${r.v.map((x) => x[0].toFixed(2)).join(' i ')} m w 1 s`);
    } },
    { id: 'P-196', name: 'kółko ogonowe, stery, lotki i klapy wychylają się tak, jak działają', run(t) {
      const K = plane.build(), v = new THREE.Vector3(), set = (o) => { for (let i = 0; i < 120; i++) K.update(0, 0.05, { throttle: 0, ...o }); K.group.updateMatrixWorld(true); };
      const edge = (g) => { let b = null, z = 1e9; g.traverse((m) => { if (m.isMesh) for (let p = m.geometry.attributes.position, i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (v.z < z) { z = v.z; b = [m, i]; } } }); return b; };
      const pos = ([m, i]) => new THREE.Vector3().fromBufferAttribute(m.geometry.attributes.position, i).applyMatrix4(m.matrixWorld), moved = (g, o) => { set({}); const e = edge(g), a = pos(e); set(o); return pos(e).sub(a); };
      const turn = (c) => { const f = createFlight(plane.info.flight, plane.info.mass, { p: [0, 1000, 0] }); f.state.v = [0, 0, 100]; for (const k of [0, 1, 2]) f.state.w[k] = 0; const g = createFlight(plane.info.flight, plane.info.mass, { p: [0, 1000, 0] }); g.state.v = [0, 0, 100]; for (let i = 0; i < 12; i++) { f.step(H, { gear: 0, ...c }); g.step(H, { gear: 0 }); } return f.state.w.map((x, k) => x - g.state.w[k]); };
      // fizyka: nos w lewo — obrót +y; nos w górę — −x; przechył w lewo (lewe skrzydło +x w dół) — −z
      const W = [turn({ rudder: 1 })[1], turn({ elevator: 1 })[0], turn({ aileron: 1 })[2]]; t.ok(W[0] > 0.1 && W[1] < -0.1 && W[2] < -0.1, `fizyka: dodatnie — nos w lewo, w górę, przechył w lewo (${W.map((x) => x.toFixed(2)).join(', ')} rad/s)`);
      const r = moved(K.parts.rudder[0], { rudder: 1 }); t.ok(r.x > 0.1, `ster kierunku w lewo: ${r.x.toFixed(2)} m`); for (const e of K.parts.elevator) { const d = moved(e, { elevator: 1 }); t.ok(d.y > 0.05, `ster wysokości w górę: ${d.y.toFixed(2)} m`); }
      for (const a of K.parts.aileron) { const d = moved(a, { aileron: 1 }), left = a.position.x > 0; t.ok(left ? d.y > 0.05 : d.y < -0.05, `lotka ${left ? 'lewa' : 'prawa'}: ${d.y.toFixed(2)} m`); } for (const f of K.parts.flap) { const d = moved(f, { flaps: 1 }); t.ok(d.y < -0.1, `klapa w dół: ${d.y.toFixed(2)} m`); }
      set({ rudder: 1 }); t.ok(near(K.parts.tailWheel.rotation.y, -0.5, 0.01), `kółko ogonowe ${K.parts.tailWheel.rotation.y.toFixed(2)} rad (fizyka −0,5)`);
    } },
    { id: 'lot-ster', name: 'strzałka w prawo przechyla samolot w prawo, E skręca w prawo — w locie i na ziemi', async run(t) {
      const { BEHAVIORS } = await imp('js/scene/behaviors.js'), go = (y, sec, c) => { const root = new THREE.Object3D(), b = BEHAVIORS.flight.create({ prefab: 'air/x', pos: [0, y, 0], rot: [0, 0, 0] }, { kit: { def: plane.info }, root }, {}); for (let i = 0; i < sec * 60; i++) b.step(1 / 60, c); const at = (...a) => new THREE.Vector3(...a).applyQuaternion(root.quaternion); return { nose: -at(0, 0, 1).x, up: at(0, 0, 1).y, bank: at(1, 0, 0).y }; };
      const a = go(1000, 0.3, { aileron: 1, gear: false }), r = go(1000, 0.3, { rudder: 1, gear: false }), e = go(1000, 0.3, { elevator: 1, gear: false }), g = go(0, 5, { rudder: 1, throttle: 0.3 }); t.ok(a.bank > 0.1, `→: przechył w prawo ${a.bank.toFixed(2)}`); t.ok(r.nose > 0.1, `E w locie: nos w prawo ${r.nose.toFixed(2)}`); t.ok(g.nose > 0.1, `E na ziemi: nos w prawo ${g.nose.toFixed(2)}`); t.ok(e.up > 0.1, `↓: nos w górę ${e.up.toFixed(2)}`);
    } },
    { id: 'P-179', name: 'lekkie wychylenie to wolniejszy chód', run(t) {
      const v = [0.1, 0.5, 1].map((k) => walk(walker(), 2, { side: k }).speed), d = walk(walker(), 2, { side: 1, forward: 1 }).speed; t.ok(near(v[0], 0.14, 0.01) && near(v[1], 0.7, 0.01) && near(v[2], 1.4, 0.01), v.map((x) => x.toFixed(2)).join(', ') + ' m/s'); t.ok(near(d, 1.4, 0.01), `po przekątnej ${d.toFixed(2)} m/s`);
    } },
    { id: 'P-180', name: 'wysoki próg terenu zatrzymuje, schodek i zbocze nie', run(t) {
      const go = (g) => walk(walker([], g), 3, { side: 1 }); let s = go((x) => (x > 1 ? 3 : 0)); t.ok(s.x <= 1.001 && s.y < 0.01, `próg 3 m: x ${s.x.toFixed(2)}, y ${s.y.toFixed(2)}`); s = go((x) => (x > 1 ? 0.25 : 0)); t.ok(s.x > 3 && near(s.y, 0.25, 0.02), `schodek 25 cm: x ${s.x.toFixed(2)}`); s = go((x) => Math.max(0, x) * 0.7); t.ok(s.x > 3, `zbocze 35°: x ${s.x.toFixed(2)}`);
    } },
    { id: 'P-198', name: 'ściana pod nierówną skalą odpycha jak zwykła', run(t) {
      const go = (bake) => { const g = new THREE.Group(), m = wall(4, 4, 0.2, 0, 1, 0); g.scale.set(3, 1, 0.5); g.position.set(0, 0, -2); m.rotation.y = 0.5; g.add(m); g.updateMatrixWorld(true); let o = g; if (bake) o = new THREE.Mesh(m.geometry.clone().applyMatrix4(m.matrixWorld), m.material); if (bake) o.geometry.computeVertexNormals(); const s = walk(walker([o]), 3, { forward: 1, side: 0.3 }); return [s.x, s.z]; };
      const a = go(false), b = go(true); t.ok(near(a[0], b[0], 0.02) && near(a[1], b[1], 0.02), `skala: ${a.map((x) => x.toFixed(3))}, wbudowana: ${b.map((x) => x.toFixed(3))}`);
    } },
    { id: 'P-199', name: 'strop niższy od postaci zatrzymuje', run(t) {
      const go = (y) => walk(walker([wall(4, 0.4, 6, 3.5, y + 0.2, 0)]), 3, { side: 1 }).x; t.ok(go(1.71) < 1.25, `spód 1,71 m: x ${go(1.71).toFixed(2)}`); t.ok(go(1.82) > 3, `spód 1,82 m: x ${go(1.82).toFixed(2)}`);
    } },
    { id: 'P-182', name: 'mielizna hamuje tak samo przy 30 i 60 krokach na sekundę', async run(t) {
      const { createShip } = await imp('js/behaviors/water/ship.js'), go = (n) => { const s = createShip({ mass: 1e6, power: 1e6, vmax: 10, turnR: 100, length: 100, beam: 10, bow: 50, stern: -50 }); s.state.vf = 10; for (let i = 0; i < n; i++) s.step(1 / n, {}, [], 0, () => false); return s.state.vf; };
      const v = [30, 60, 120].map(go); t.ok(Math.max(...v) - Math.min(...v) < 0.15, `po 1 s: ${v.map((x) => x.toFixed(2)).join(', ')} m/s`); t.ok(v[1] > 0 && v[1] < 9, 'hamuje i nie cofa');
    } },
    { id: 'P-197', name: 'okręt w dryfie pokazuje prędkość i ruch', async run(t) {
      const { BEHAVIORS } = await imp('js/scene/behaviors.js'), root = new THREE.Object3D(), b = BEHAVIORS.ship.create({ prefab: 'sea/x', pos: [0, 0, 0], rot: [0, 0, 0] }, { kit: { length: 20, beam: 4 }, root }, { waves: [], isWater: () => true });
      b.state.vs = 1.3; b.state.vf = 0; t.ok(near(b.hud().speed, 1.3 * 1.94384, 1e-6) && b.signals().moving, `dryf 1,3 m/s: ${b.hud().speed.toFixed(2)} kn, moving ${b.signals().moving}`); b.state.vs = 0; b.state.vf = -2; t.ok(near(b.hud().speed, -2 * 1.94384, 1e-6), `wstecz: ${b.hud().speed.toFixed(2)} kn`);
    } },
    { id: 'P-184', name: 'orbita po wczytaniu zapisu idzie dalej tak samo', async run(t) {
      const { createOrbit, circularVelocity } = await imp('js/behaviors/space/orbit.js'), mu = 1000, rel = [10, 0, 0], mk = () => createOrbit({ mu }, { rel: rel.slice(), vel: circularVelocity(rel, mu) }), a = mk(), b = mk(); for (let i = 0; i < 45; i++) a.step(1 / 30);
      for (const k of ['rel', 'vel']) for (let i = 0; i < 3; i++) b.state[k][i] = a.state[k][i]; a.step(1 / 30); b.step(1 / 30); const d = Math.hypot(...a.state.vel.map((x, i) => x - b.state.vel[i])); t.ok(d < 1e-9, `różnica prędkości ${d.toExponential(2)} m/s`);
    } },
  ];
}
