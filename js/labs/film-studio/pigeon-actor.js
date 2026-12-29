// Gołąb na planie „studio”: prawdziwy model (BirdKit, dane docs/labs/birds/pigeon.md) i jego ruch, sterowany listą poleceń
// w czasie akcji. Ruch ptaka ma pamięć (prędkość, faza kroku, rozglądanie), a film pyta o dowolną chwilę — dlatego liczy się
// raz, w stałym kroku 1/60 s, i zapisuje stan każdego kroku; chwila t to stan sprzed niej i dokładna reszta czasu.
// createPigeon(spots) → { group, script(moves), at(t), where(t) → Vector3 (bez liczenia ptaka; to samo miejsce, w którym at(t) go postawi), dispose() }
//   spots — { nazwa: (t) → { p: Vector3, yaw } } — gdzie może usiąść; moves — [{ at, do, to }], według czasu:
//   do: 'stand' stoi · 'peck' dziobie · 'walk' idzie do to (po stole) · 'fly' leci do to · 'gone' — nie ma go w kadrze
import * as THREE from '../../../vendor/three/three.module.js';
import '../../models/life/creatures/pigeon.js';

const STEP = 1 / 60, WALK = 0.22, FLY = 2.6, T0 = -1;
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const angle = (a, b, u) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;

export function createPigeon(spots) {
  const LK = window.LifeKit, bird = LK.build('pigeon', { seed: 3 }), move = LK.MOVES.bird, group = new THREE.Group(); group.name = 'pigeon'; group.add(bird.group); bird.group.traverse((o) => { o.frustumCulled = false; });
  let segs = [], log = [];
  // polecenia → odcinki: od kiedy do kiedy, skąd dokąd
  function script(list = []) {
    const moves = [...list].sort((a, b) => a.at - b.at);   // odcinki szukane są po kolei czasów
    let here = null, t = -1e9, yaw = null; segs = []; log = [];
    for (const m of moves) {
      const to = Object.hasOwn(spots, m.to) ? m.to : here, at = Math.max(m.at, t);
      if (m.do === 'gone') { segs.push({ t0: at, t1: at, kind: 'gone', from: to || 'table', to: to || 'table' }); here = to; continue; }
      if ((m.do === 'walk' || m.do === 'fly') && here && to && to !== here) {
        const a = spots[here](at).p, b = spots[to](at).p, d = a.distanceTo(b), dur = m.do === 'fly' ? 0.5 + d / FLY : 0.5 + d / WALK + 0.4; segs.push({ t0: at, t1: at + dur, kind: m.do, from: here, to }); t = at + dur; here = to; yaw = null;
      } else { here = to || here || 'table'; segs.push({ t0: at, t1: at, kind: m.do === 'peck' ? 'peck' : 'stand', from: here, to: here }); }
    }
    if (!segs.length) segs.push({ t0: -1e9, t1: -1e9, kind: 'gone', from: 'table', to: 'table' });
  }
  const segAt = (t) => { let i = 0; while (i + 1 < segs.length && segs[i + 1].t0 <= t) i++; return i; };
  // co robi w tej chwili: stan dla ruchu ptaka
  function doing(t) {
    const s = segs[segAt(t)]; if (t >= s.t1) return { act: s.kind === 'peck' ? 'peck' : 'stand', speed: 0 };
    if (s.kind === 'walk') return { act: t - s.t0 < 0.3 || s.t1 - t < 0.4 ? 'stand' : 'walk', speed: WALK };
    return s.kind === 'fly' ? { act: s.t1 - t < 0.42 ? 'stand' : 'fly', speed: 3 } : { act: 'stand', speed: 0 };
  }
  // polecenie spaceru z hamowaniem przed celem: walked — droga przebyta do tej chwili
  function order(i, t, walked) {
    const s = segs[i], st = doing(t); if (s.kind !== 'walk' || t >= s.t1 || st.act !== 'walk') return st;
    const rest = spots[s.from](t).p.distanceTo(spots[s.to](t).p) - walked; st.speed = Math.min(WALK, Math.sqrt(Math.max(0, 2.4 * rest))); if (rest < 0.002) { st.act = 'stand'; st.speed = 0; } return st;
  }
  // droga spaceru bez liczenia ptaka: ta sama prędkość co w jego ruchu (move/bird.js — przyspieszenie 1,2, hamowanie 1,5 m/s²),
  // w tych samych krokach; ułamek kroku na końcu
  const adv = (p, st, dt) => { const v = p.v + Math.max(-1.5 * dt, Math.min(1.2 * dt, (st.act === 'walk' ? st.speed : 0) - p.v)); return { v, w: p.w + v * dt }; };
  function gone(i, n) {
    const s = segs[i], n0 = Math.max(1, Math.ceil((s.t0 - T0) / STEP - 1e-9)), W = s.steps || (s.steps = []); if (n < n0) return { v: 0, w: 0 };
    while (W.length <= n - n0) { const p = W[W.length - 1] || { v: 0, w: 0 }; W.push(adv(p, order(i, T0 + (n0 + W.length) * STEP, p.w), STEP)); } return W[n - n0];
  }
  function walkedAt(t) { const i = segAt(t); if (segs[i].kind !== 'walk') return 0; const x = Math.max(0, (t - T0) / STEP), n = Math.floor(x), p = gone(i, n); return adv(p, order(i, t, p.w), (x - n) * STEP).w; }
  const P = new THREE.Vector3();
  // miejsce i kierunek: lot po łuku (start w górę, lądowanie z góry), spacer prosto z prędkością chodu z kroku ptaka
  function place(t, walked) {
    const i = segAt(t), s = segs[i], a = spots[s.from](t), b = spots[s.to](t);
    if (t >= s.t1 || (s.kind !== 'fly' && s.kind !== 'walk')) {
      const u = s.kind === 'fly' || s.kind === 'walk' ? smooth((t - s.t1) / 0.7) : 1, dir = Math.atan2(b.p.x - a.p.x, b.p.z - a.p.z); return { p: P.copy(b.p), yaw: s.from === s.to ? b.yaw : angle(dir, b.yaw, u), kind: s.kind };
    }
    const dir = Math.atan2(b.p.x - a.p.x, b.p.z - a.p.z), d = a.p.distanceTo(b.p), u0 = (t - s.t0) / (s.t1 - s.t0), turn = smooth((t - s.t0) / 0.3);
    if (s.kind === 'walk') return { p: P.lerpVectors(a.p, b.p, Math.min(1, walked / Math.max(0.01, d))), yaw: angle(a.yaw, dir, turn), kind: 'walk' };
    const u = u0 < 0.5 ? 2 * u0 * u0 * (1.35 - 0.7 * u0) : 1 - 2 * (1 - u0) * (1 - u0) * (1.35 - 0.7 * (1 - u0)); P.lerpVectors(a.p, b.p, u); P.y += (0.16 + 0.12 * d) * Math.sin(Math.PI * Math.min(1, u0 * 1.02)) ** 1.2;
    return { p: P, yaw: angle(a.yaw, dir, turn), kind: 'fly' };
  }
  const copy = (q) => ({ ...q });
  function advance(n) {   // stany do kroku n
    if (!log.length) { bird.q = null; move.animate(bird, T0, STEP, { act: 'stand', speed: 0 }); log.push({ q: copy(bird.q) }); }
    if (log.length <= n) bird.q = copy(log[log.length - 1].q);
    while (log.length <= n) {
      const t = T0 + log.length * STEP, i = segAt(t);
      move.animate(bird, t, STEP, order(i, t, segs[i].kind === 'walk' ? gone(i, log.length - 1).w : 0)); log.push({ q: copy(bird.q) });
    }
  }
  return {
    group, bird, script,
    where(t) { return place(t, walkedAt(t)).p.clone(); },
    at(t) {
      const s = segs[segAt(t)]; group.visible = s.kind !== 'gone' && segs[0].t0 <= Math.max(t, 0); if (!group.visible) return;
      const x = Math.max(0, (t - T0) / STEP), n = Math.floor(x), i = segAt(t); advance(n); bird.q = copy(log[n].q);
      move.animate(bird, t, (x - n) * STEP, order(i, t, s.kind === 'walk' ? gone(i, n).w : 0)); const w = place(t, walkedAt(t)); group.position.copy(w.p); group.rotation.y = w.yaw;
    },
    dispose() { group.removeFromParent(); if (bird.dispose) bird.dispose(); },
  };
}
