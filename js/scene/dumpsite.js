// Wywrotki w scenie (środowisko ląd): śmieciarka wywrotna (prefab road/garbage, RoadKit) z zachowaniem „wywrotka”
// (js/behaviors/land/tipper.js) i nasyp z rampą (prefab structures/embankment, StructKit) z zachowaniem „wysypisko” —
// kolejka śmieciarek z kierowcą: każda po kolei podjeżdża z miejsca postoju na oś nasypu, cofa po rampie do krawędzi
// skarpy, otwiera klapę, podnosi skrzynię, dopycha płytą, opuszcza i odjeżdża; następna rusza, gdy poprzednia stanie
// na miejscu odjazdu. Ładunek to przedmioty sceny (zachowanie „przedmiot”, wspólny świat przedmiotów) ułożone
// w skrzyniach; grunt nasypu czują koła i przedmioty (kit.ground, js/engine/play.js).
// Kierowca nie oszukuje: jedzie tymi samymi siłami (gaz, hamulec, skręt kół) co gracz — prowadzi go „pościg za punktem”
// (pure pursuit) po torze z odcinków i łuków, na wstecznym — za punktem za tylnym tandemem; prędkość z drogi do końca.
//   tipperBehavior   — BEHAVIORS.tipper (gracz: W / S jazda, A / D skręt, ↑ / ↓ skrzynia, R / F klapa, ← / → płyta)
//   dumpsiteBehavior — BEHAVIORS.dumpsite (kolejka śmieciarek bez zachowania; kamera stoi na nasypie)
// Opis: docs/scene/README.md („Wywrotki i wysypisko”).
import * as THREE from '../../vendor/three/three.module.js';
import { createTipper } from '../behaviors/land/tipper.js';

const D2R = Math.PI / 180, MOVING = 0.5;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// w grze model siedzi w uchwycie ustawionym na pozycji obiektu (js/engine/world.js); zachowanie ustawia sam model we
// współrzędnych świata — uchwyt na zero (jak przeładowarka w behaviors.js)
function freeKit(built) { const r = built.root; r.position.set(0, 0, 0); r.quaternion.identity(); r.scale.set(1, 1, 1); r.updateMatrixWorld(true); return built.kit; }
const groundOf = (world) => ({ height: (x, z) => { const h = world.terrainAt ? world.terrainAt(x, z) : 0; return h == null ? 0 : h; }, grip: world.gripAt || null });

export const tipperBehavior = {
  label: 'Refuse truck', labelPl: 'Śmieciarka', env: 'land', throttle: [-1, 1], lever: false, signals: ['moving', 'tipping', 'empty'],
  fits: (prefabId) => prefabId === 'road/garbage',
  keys: 'W / S: drive · A / D: steer · ↑ / ↓: body · R / F: tailgate · ← / →: ejector plate',
  keysPl: 'W / S: jazda · A / D: skręt · ↑ / ↓: skrzynia · R / F: klapa · ← / →: płyta wypychająca',
  create(obj, built, world) {
    if (!built.kit || !built.kit.pose || !world.items) return null;
    const k = freeKit(built);
    const t = createTipper(k, { x: obj.pos[0], z: obj.pos[2], yaw: obj.rot[1] * D2R, ground: groundOf(world), items: world.items });
    let pedal = 0, hyd = 0, was = null;
    return {
      state: t.drive.state,
      step(dt, c) {
        pedal = c.throttle || 0;
        const ctl = { throttle: pedal, steer: -(c.rudder || 0), brake: c.brake || 0, tip: -(c.elevator || 0), gate: -(c.stick || 0), eject: c.aileron || 0, dt };
        hyd = Math.max(Math.abs(ctl.tip), Math.abs(ctl.gate), Math.abs(ctl.eject));
        t.step(dt, ctl); t.sync();
      },
      // dźwięk: pompa hydrauliki przy pracy siłowników; klapa dobija
      sound() {
        const shots = [], g = t.gate > 0.02;
        if (was != null && g !== was) shots.push({ sound: 'hydraulic', params: { time: 0.8, pitch: 0.9, lock: 0.5 } });
        was = g;
        return { loops: [{ key: 'hydraulics', sound: 'pump', params: { load: 0.3 + hyd * 0.7 }, level: hyd > 0.05 ? 0.4 + hyd * 0.5 : 0 }], shots };
      },
      hud: () => ({ speed: t.drive.state.u * 3.6, unit: 'km/h', throttle: pedal, load: t.payload }),
      signals: () => ({ moving: Math.abs(t.drive.state.u) > MOVING, tipping: t.tip > 0.05, empty: t.payload < 1 }),
      save: () => ({ ...t.save(), pedal }),
      load(d) { t.load(d); pedal = +d.pedal || 0; },
      reset() { t.dispose(); },
    };
  },
};

// ---------- kierowca: tor (punkty co 0,5 m), pościg za punktem, prędkość z drogi do końca ----------
function polyline(pts) {   // pts: [[x, z]...] → punkty co 0,5 m
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5));
    for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  return out;
}
function arc(cx, cz, r, a0, a1, n = 24) { const o = []; for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; o.push([cx + r * Math.sin(a), cz + r * Math.cos(a)]); } return o; }

const PHASES = ['wait', 'enter', 'reverse', 'gate', 'tip', 'settle', 'push', 'back', 'lower', 'close', 'leave', 'done'];
function createDriver(t, wheelbase) {
  let path = null, rev = false, idx = 0, vmax = 0, done = true;
  const s = () => t.drive.state;
  return {
    go(p, reverse, speed) { path = polyline(p); rev = reverse; idx = 0; vmax = speed; done = false; },
    // zapis gry: tor i postęp po nim (wznowienie dokładnie tam, gdzie był, bez nowego toru z innego miejsca)
    save: () => ({ path: path ? path.map(([x, z]) => [Math.round(x * 1e3) / 1e3, Math.round(z * 1e3) / 1e3]) : null, rev, idx, vmax, done }),
    load(d) {
      const ok = d && (d.path === null || (Array.isArray(d.path) && d.path.length >= 2 && d.path.every((q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite))));
      if (!ok) return false;
      path = d.path; rev = !!d.rev; vmax = Number.isFinite(d.vmax) ? d.vmax : 0; done = d.done !== false || !path;
      idx = path && Number.isInteger(d.idx) ? clamp(d.idx, 0, path.length - 1) : 0;
      return true;
    },
    get done() { return done; },
    get left() { return path ? (path.length - 1 - idx) * 0.5 : 0; },
    control() {
      const st = s();
      if (done || !path) return { brake: 1 };
      const fx = Math.sin(st.yaw), fz = Math.cos(st.yaw), lx = Math.cos(st.yaw), lz = -Math.sin(st.yaw);
      // punkt odniesienia: przód — oś przednia, wstecz — środek tandemu
      const ref = rev ? -2.3 : 2.3, px = st.x + fx * ref, pz = st.z + fz * ref;
      for (let k = idx, best = Infinity, end = Math.min(path.length, idx + 60); k < end; k++) { const d = (path[k][0] - px) ** 2 + (path[k][1] - pz) ** 2; if (d < best) { best = d; idx = k; } }
      const Ld = rev ? 7 : Math.max(4, 2.5 + Math.abs(st.u) * 1.2), j = Math.min(path.length - 1, idx + Math.round(Ld / 0.5));
      // cel w układzie pojazdu i kąt do niego względem kierunku jazdy
      const dx = path[j][0] - px, dz = path[j][1] - pz, tl = dx * lx + dz * lz, tf = dx * fx + dz * fz;
      const alpha = Math.atan2(tl, rev ? -tf : tf), dist = Math.max(1, Math.hypot(dx, dz));
      const delta = Math.atan(2 * wheelbase * Math.sin(alpha) / dist), steer = clamp(delta / Math.max(0.1, t.drive.def.steerMax), -1, 1);
      // prędkość: do vmax, hamowanie przed końcem (0,5 m/s²)
      const lastProj = ((path[path.length - 1][0] - px) * (rev ? -fx : fx) + (path[path.length - 1][1] - pz) * (rev ? -fz : fz));
      const togo = Math.max(0, lastProj);   // do końca toru wzdłuż kierunku jazdy
      if (idx >= path.length - 2 && lastProj < 0.15) { if (Math.abs(st.u) < 0.05) done = true; return { brake: 1, steer }; }
      const want = Math.min(vmax, Math.sqrt(2 * 0.5 * togo) + 0.15), v = Math.abs(st.u) * ((st.u < 0) === rev || Math.abs(st.u) < 0.05 ? 1 : -1);
      if (v > want + 0.3) return { brake: clamp((v - want) * 0.5, 0.2, 1), steer };
      return { throttle: (rev ? -1 : 1) * clamp((want - v) * 0.9 + 0.15, 0, 1), steer };
    },
  };
}

export const dumpsiteBehavior = {
  label: 'Tipping site (queue of refuse trucks)', labelPl: 'Wysypisko (kolejka śmieciarek)', env: 'land', throttle: [0, 0], lever: false, signals: ['busy', 'finished'],
  fits: (prefabId) => prefabId === 'structures/embankment',
  keys: 'the trucks without a behaviour drive in turn: back up to the edge, tip, push out with the plate, drive away',
  keysPl: 'śmieciarki bez zachowania jadą po kolei: cofają do krawędzi, wywracają, dopychają płytą, odjeżdżają',
  create(obj, built, world) {
    const k = built.kit; if (!k || !k.dump || !world.items || !world.builtOf) return null;
    // układ nasypu w świecie: punkt lokalny → świat, kurs osi (przód wywrotki od skarpy, +z nasypu)
    const root = built.root; root.updateMatrixWorld(true);
    const W = (x, z) => { const v = new THREE.Vector3(x, 0, z).applyMatrix4(root.matrixWorld); return [v.x, v.z]; };
    const trucks = (world.objects || []).filter((o) => o.prefab === 'road/garbage' && o.behavior === '').map((o) => ({ o, b: world.builtOf(o.id) })).filter((x) => x.b && x.b.kit && x.b.kit.pose);
    if (!trucks.length) return null;
    // kolejność: od najbliższej podnóża rampy
    const foot = W(...k.dump.foot);
    trucks.sort((a, b) => Math.hypot(a.o.pos[0] - foot[0], a.o.pos[2] - foot[1]) - Math.hypot(b.o.pos[0] - foot[0], b.o.pos[2] - foot[1]));
    const ground = groundOf(world);
    const Q = trucks.map(({ o, b }, i) => {
      b.driven = true;
      const t = createTipper(freeKit(b), { x: o.pos[0], z: o.pos[2], yaw: o.rot[1] * D2R, ground, items: world.items });
      return { o, t, d: createDriver(t, b.kit.def.wheelbase + b.kit.def.wheelbase2 / 2), phase: 'wait', i, timer: 0 };
    });
    const P = k.dump, stopZ = 4.5, REF = 2.3, GATE_OPEN = 1.4, TIP_FULL = 0.87;   // środek wywrotki 4,5 m od krawędzi: zawias skrzyni tuż za krawędzią (tylny zwis nad skarpą)
    let cur = 0, finished = false;
    // tor wjazdu: z miejsca postoju prosto, łukiem R 12 m na oś nasypu, prostą po osi (przodem od skarpy)
    // miejsce postoju z boku osi (|x| > 12 m), przodem do osi: prosto do x = ±12, ćwiartka okręgu (środek (±12, z0 + 12))
    // na oś, potem 14 m prosto po osi
    const inv = root.matrixWorld.clone().invert();
    const local = (s) => new THREE.Vector3(s.x, 0, s.z).applyMatrix4(inv);
    function entry(q) {
      const p = local(q.t.drive.state), side = Math.sign(p.x) || -1, R = 12, z0 = p.z;
      const pts = [[p.x, z0], [side * R, z0], ...arc(side * R, z0 + R, R, Math.PI, Math.PI + side * Math.PI / 2), [0, z0 + R + 14]];
      return pts.map(([x, z]) => W(x, z));
    }
    function step(dt) {
      const q = Q[cur];
      for (const x of Q) { const c = x === q ? control(x, dt) : { brake: 1 }; x.t.step(dt, c); x.t.sync(); }
    }
    // kolejne kroki wywrotki: wjazd, cofanie do krawędzi, klapa, wywrót, chwila na zsunięcie, płyta tam i z powrotem,
    // opuszczenie, klapa, odjazd na swoje miejsce (pierwsza najdalej)
    function control(q, dt) {
      const t = q.t; q.timer += dt;
      switch (q.phase) {
        case 'wait': q.d.go(entry(q), false, 3.5); q.phase = 'enter'; return { brake: 1 };
        case 'enter': if (q.d.done) { q.d.go([W(0, local(t.drive.state).z - REF), W(0, stopZ - REF)], true, 2.2); q.phase = 'reverse'; } return q.d.control();   // tor dla środka tandemu (punkt odniesienia na wstecznym)
        case 'reverse': if (q.d.done) { q.phase = 'gate'; q.timer = 0; } return q.d.control();
        case 'gate': if (t.gate >= GATE_OPEN) { q.phase = 'tip'; q.timer = 0; } return { brake: 1, gate: 1 };
        case 'tip': if (t.tip >= TIP_FULL || (t.ram.stall && q.timer > 4)) { q.phase = 'settle'; q.timer = 0; } return { brake: 1, gate: 1, tip: 1 };
        case 'settle': if (q.timer > 3) { q.phase = 'push'; q.timer = 0; } return { brake: 1 };
        case 'push': if (t.eject >= 0.999 || (t.plate.stall && q.timer > 4)) { q.phase = 'back'; q.timer = 0; } return { brake: 1, eject: 1 };
        case 'back': if (t.eject <= 0.001) { q.phase = 'lower'; q.timer = 0; } return { brake: 1, eject: -1, tip: -1 };
        case 'lower': if (t.tip <= 0.001) { q.phase = 'close'; q.timer = 0; } return { brake: 1, tip: -1 };
        case 'close': if (t.gate <= 0.001) { q.phase = 'leave'; q.d.go([W(0, stopZ + REF), W(0, P.foot[1] + 60 + 14 * (Q.length - 1 - q.i))], false, 6); } return { brake: 1, gate: -1 };
        case 'leave': if (q.d.done) { q.phase = 'done'; if (cur < Q.length - 1) cur++; else finished = true; } return q.d.control();
        default: return { brake: 1 };
      }
    }
    return {
      state: Q[0].t.drive.state,
      step(dt) { step(dt); },
      hud: () => ({ speed: Q[cur].t.drive.state.u * 3.6, unit: 'km/h', throttle: 0, load: Q[cur].t.payload }),
      signals: () => ({ busy: !finished, finished }),
      save: () => ({ cur, finished, q: Q.map((x) => ({ t: x.t.save(), phase: x.phase, timer: x.timer, d: x.d.save() })) }),
      load(d) { cur = clamp(+d.cur || 0, 0, Q.length - 1); finished = !!d.finished; (Array.isArray(d.q) ? d.q : []).forEach((x, i) => { const q = Q[i]; if (!q || !x) return; q.t.load(x.t);
        // etap i licznik wracają; etapy jazdy (enter, reverse, leave) — tylko z zapisanym torem kierowcy (dawny zapis bez niego: od początku)
        const ph = PHASES.includes(x.phase) ? x.phase : 'wait', drives = ph === 'enter' || ph === 'reverse' || ph === 'leave';
        q.phase = drives && !q.d.load(x.d) ? 'wait' : ph; q.timer = q.phase === ph && Number.isFinite(x.timer) && x.timer >= 0 ? x.timer : 0; }); },
      reset() { for (const x of Q) x.t.dispose(); },
    };
  },
};
