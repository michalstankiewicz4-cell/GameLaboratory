// Ścieżki lasu bez końca. Przed graczem rosną odnogi, za nim zostaje jedna droga: ślad, którym przyszedł.
// W śladzie jest zawsze jeden objazd, więc powrót jest dłuższy o około 20 m. Wszystkie zmiany dzieją się poza kadrem.
import { PATH, GATE, homeDist, forestDist, setTrails, touchMap } from './world.js';
import { rng, clamp, lerp } from './util.js';

const CELL = 8, STEP = 2, FAR = 190, GROW = 115, EXTRA = 20;
const len = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };

export function makeTrails(seed) {
  const r = rng(seed), s = { edges: new Set(), back: [], at: null, extra: 0, detour: null, changed: [], forks: 0 };
  let hash = new Map();
  const put = (a, b) => { const k = `${Math.floor((a[0] + b[0]) / 2 / CELL)},${Math.floor((a[1] + b[1]) / 2 / CELL)}`; let l = hash.get(k); if (!l) hash.set(k, l = []); l.push(a[0], a[1], b[0], b[1]); };
  function rehash(px, pz) {
    hash = new Map();
    for (const e of s.edges) for (let i = 1; i < e.pts.length; i++) put(e.pts[i - 1], e.pts[i]);
    for (let i = 1; i < s.back.length; i++) if (Math.abs(s.back[i][0] - px) < 230 && Math.abs(s.back[i][1] - pz) < 230) put(s.back[i - 1], s.back[i]);
  }
  function dist(x, z) {
    let best = 1e6; const i = Math.floor(x / CELL), j = Math.floor(z / CELL);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      const l = hash.get(`${i + a},${j + b}`); if (!l) continue;
      for (let k = 0; k < l.length; k += 4) { const vx = l[k + 2] - l[k], vz = l[k + 3] - l[k + 1], t = clamp(((x - l[k]) * vx + (z - l[k + 1]) * vz) / (vx * vx + vz * vz + 1e-9)), dx = l[k] + vx * t - x, dz = l[k + 1] + vz * t - z, d = dx * dx + dz * dz; if (d < best) best = d; }
    }
    return best > 1e5 ? 1e3 : Math.sqrt(best);
  }
  setTrails(dist);
  const mark = p => { for (const q of p) { touchMap(q[0], q[1]); s.changed.push(q); } };
  const headingOf = p => { const n = p.length, a = p[Math.max(0, n - 4)], b = p[n - 1]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };

  // odcinek: wije się, ucieka od łąki i od innych ścieżek
  function draw(x, z, dir, L) {
    const pts = [[x, z]], n = Math.round(L / STEP), ph = r() * 6.28, f = r.range(0.16, 0.3), bend = r.range(-0.012, 0.012); let bad = 0, d = dir;
    for (let i = 1; i <= n; i++) {
      d += Math.sin(i * f * STEP / 2 + ph) * 0.085 + bend; x += Math.cos(d) * STEP; z += Math.sin(d) * STEP; pts.push([x, z]);
      const o = i * STEP > 10 ? dist(x, z) : 1e3; if (o < 11) bad += 11 - o; if (forestDist(x, z) < 45) bad += 45 - forestDist(x, z);
    }
    return { pts, bad };
  }
  function add(from, x, z, dir, L) {
    let best = null; for (let k = 0; k < 9; k++) { const q = draw(x, z, dir + (k ? r.range(-0.12, 0.12) * k : 0), L); if (!best || q.bad < best.bad) best = q; if (!q.bad) break; }
    if (from && from.kids.length && best.bad > 30) return null; // na drugą odnogę nie ma tu miejsca
    const e = { pts: best.pts, kids: [], parent: from }; if (from) from.kids.push(e); s.edges.add(e); mark(e.pts); return e;
  }
  function grow(e) {
    const p = e.pts[e.pts.length - 1], d = headingOf(e.pts), fork = !s.forks || r() < 0.58, L = () => r.range(32, 62);
    if (fork) { const a = r.range(0.38, 0.75), b = r.range(0.38, 0.75); if (add(e, p[0], p[1], d - a, L())) for (const q of e.kids[0].pts) put(q, q); if (add(e, p[0], p[1], d + b, L())) s.forks++; if (r() < 0.12) add(e, p[0], p[1], d, L()); }
    else add(e, p[0], p[1], d, L());
  }
  function root() { const p = PATH.slice(0, PATH.indexOf(GATE) + 1).reverse().filter((_, i) => i % 3 === 0).map(q => [q.x, q.z]), e = { pts: p, kids: [], parent: null }; s.edges.add(e); s.at = e; mark(p); }
  const drop = e => { s.edges.delete(e); for (const k of e.kids) k.parent = null; if (e.parent) e.parent.kids = e.parent.kids.filter(k => k !== e); mark(e.pts); };

  function crumbs(px, pz) {
    const B = s.back, home = px > GATE.x - 1 && (homeDist(px, pz) < 3.5 || forestDist(px, pz) < 5);
    if (home) { s.back = [[px, pz]]; s.extra = 0; s.detour = null; return B.length > 1; }
    if (!B.length) B.push([px, pz]); const l = B[B.length - 1], d = Math.hypot(px - l[0], pz - l[1]); if (d < 1.5) return false;
    // wejście na własny ślad: odtąd wraca, a przebyta część znów prowadzi w głąb
    for (let i = 0; i < B.length - 5; i++) if (Math.hypot(B[i][0] - px, B[i][1] - pz) < 2.2) {
      const tail = B.splice(i + 1); let e = s.tail;
      if (e && s.edges.has(e) && e.pts.length < 26 && Math.hypot(e.pts[0][0] - tail[tail.length - 1][0], e.pts[0][1] - tail[tail.length - 1][1]) < 6) e.pts.unshift(B[i], ...tail);
      else { const kid = [...s.edges].find(q => !q.parent && Math.hypot(q.pts[0][0] - tail[tail.length - 1][0], q.pts[0][1] - tail[tail.length - 1][1]) < 14); e = { pts: [B[i], ...tail], kids: kid ? [kid] : [], parent: null }; if (kid) kid.parent = e; s.edges.add(e); }
      s.tail = s.at = e; if (s.detour && B.length <= s.detour + 2) { s.detour = null; s.extra = 0; } return true;
    }
    B.push([px, pz]); touchMap(px, pz); s.changed.push([px, pz]); return true;
  }
  // objazd: kawałek śladu daleko za plecami skręca łukiem o 20 m dłuższym, a stary zarasta
  function bend(hidden) {
    const B = s.back; if (s.extra || B.length < 46) return null; let i = B.length - 1, d = 0;
    while (i > 0 && d < 34) { d += Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1]); i--; } const b = i; let L = 0;
    while (i > 0 && L < 24) { L += Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1]); i--; } const a = i; if (a < 2) return null;
    const old = B.slice(a, b + 1); if (!old.every(q => hidden(q[0], q[1]))) return null;
    const A = B[a], C = B[b], ux = C[0] - A[0], uz = C[1] - A[1], w = Math.hypot(ux, uz) || 1; let best = null;
    for (const side of [-1, 1]) {
      let h = 6, p; do { h += 0.5; p = []; for (let k = 0; k <= 26; k++) { const t = k / 26, o = Math.pow(Math.sin(t * Math.PI), 0.8) * h * side, m = lerp(0, 1, t); p.push([A[0] + ux * m - uz / w * o, A[1] + uz * m + ux / w * o]); } } while (len(p) < L + EXTRA && h < 30);
      let bad = 0; for (const q of p.slice(5, 22)) { if (!hidden(q[0], q[1])) bad += 50; if (forestDist(q[0], q[1]) < 10 || (q[0] > GATE.x - 4 && homeDist(q[0], q[1]) < 7)) bad += 20; for (const e of s.edges) for (const y of e.pts) if (Math.hypot(y[0] - q[0], y[1] - q[1]) < 5) bad++; }
      if (!best || bad < best.bad) best = { bad, p };
    }
    if (best.bad > 14) return null;
    B.splice(a, b - a + 1, ...best.p); s.extra = len(best.p) - L; s.detour = a; mark(old); mark(best.p); return old;
  }
  let wait = 0;
  // hidden(x, z) = miejsce poza kadrem; zwraca punkty zarośniętego śladu, jeśli właśnie powstał objazd
  s.update = (dt, px, pz, hidden) => {
    if ((wait -= dt) > 0) return null; wait = 0.2; let ch = crumbs(px, pz);
    if (!s.edges.size && Math.hypot(px - GATE.x, pz - GATE.z) < 150) { root(); ch = true; }
    let near = null, nd = 4; for (const e of s.edges) for (const q of e.pts) { const d = Math.hypot(q[0] - px, q[1] - pz); if (d < nd) { nd = d; near = e; } }
    if (near) s.at = near; if (s.at && !s.edges.has(s.at)) s.at = null;
    // z odnóg minionych zostaje tylko ślad gracza
    const keep = new Set(), walk = e => { if (keep.has(e)) return; keep.add(e); e.kids.forEach(walk); }; if (s.at) walk(s.at); if (px > GATE.x) for (const e of s.edges) keep.add(e);
    for (const e of [...s.edges]) {
      let dmin = 1e9; for (const q of e.pts) dmin = Math.min(dmin, Math.hypot(q[0] - px, q[1] - pz));
      if (dmin > FAR || (!keep.has(e) && dmin > 13 && e.pts.every(q => hidden(q[0], q[1], 60)))) { drop(e); ch = true; }
      else if (keep.has(e) && !e.kids.length) { const q = e.pts[e.pts.length - 1]; if (Math.hypot(q[0] - px, q[1] - pz) < GROW && s.edges.size < 44) { rehash(px, pz); grow(e); ch = true; } }
    }
    const grown = bend(hidden); if (grown || ch) rehash(px, pz); return grown;
  };
  root(); rehash(GATE.x, GATE.z); for (let k = 0; k < 6; k++) for (const e of [...s.edges]) { const q = e.pts[e.pts.length - 1]; if (!e.kids.length && Math.hypot(q[0] - GATE.x, q[1] - GATE.z) < GROW) { grow(e); rehash(GATE.x, GATE.z); } }
  s.dist = dist; s.backLength = () => len(s.back); return s;
}
