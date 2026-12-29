// Gdzie jest prowadzący: miejsca w studiu i przejścia między nimi jako funkcja czasu akcji. Między miejscami stojącymi idzie
// (droga po łuku obok stołu, stopy z przebytej drogi); z fotela i na fotel przenosi go cięcie — tak się montuje vlogi.
// Polecenie wydane w trakcie marszu czeka, aż prowadzący dojdzie; cięcie na fotel działa od razu.
// createMoves(k, mark, floor) → { set([{ at, to }]), at(t) → { x, z, yaw, sit, walk: { s, k }, place, moving }, jumps — chwile skoków }
//   k — 'A' (lewa strona) | 'B'; mark — fotel z modelu studia ({ seat, yaw })
import { makePath } from '../../render/film/path.js';


const RING = ['screen', 'side', 'front'], SPEED = 0.85, RAMP = 0.4, TURN = 0.55;
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const angle = (a, b, u) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;

export function createMoves(k, mark) {
  const s = k === 'A' ? -1 : 1, SPOT = { chair: [mark.seat[0], mark.seat[1], mark.yaw, 1], screen: [s * 1.62, -2, -s * 0.3, 0], side: [s * 1.75, 0.15, -s * 0.55, 0], front: [s * 0.55, 1.05, 0, 0] };
  const LEG = { 'screen side': [[s * 1.62, -2], [s * 1.74, -1], [s * 1.75, 0.15]], 'side front': [[s * 1.75, 0.15], [s * 1.45, 0.86], [s * 0.55, 1.05]], 'screen front': [[s * 1.62, -2], [s * 1.76, -1], [s * 1.74, 0.1], [s * 1.45, 0.86], [s * 0.55, 1.05]] };
  let list = [];
  function set(moves) {
    list = [{ at: -1e9, to: 'chair', path: null, end: -1e9 }];
    for (const m of moves) {
      if (!Object.hasOwn(SPOT, m.to)) continue;
      // cięcie (na fotel) działa od razu i kasuje przejścia, które jeszcze czekają; przejście czeka na koniec poprzedniego
      if (m.to === 'chair') while (list.length > 1 && list[list.length - 1].at >= m.at) list.pop();
      const last = list[list.length - 1], from = last.to; if (m.to === from) continue;
      let path = null; if (from !== 'chair' && m.to !== 'chair') { const a = RING.indexOf(from) < RING.indexOf(m.to), pts = LEG[a ? `${from} ${m.to}` : `${m.to} ${from}`]; path = makePath(a ? pts : pts.slice().reverse()); }
      const at = path ? Math.max(m.at, last.end) : m.at;
      list.push({ at, to: m.to, from, path, end: at + (path ? path.length / SPEED + RAMP + TURN : 0) });
    }
  }
  set([]);
  return {
    set, get jumps() { return list.slice(1).filter((m) => !m.path && m.at > 0.01).map((m) => m.at); },
    at(t) {
      let i = 0; while (i + 1 < list.length && list[i + 1].at <= t) i++;
      const m = list[i], S = SPOT[m.to], o = { x: S[0], z: S[1], yaw: S[2], sit: S[3], walk: null, place: m.to, moving: false }; if (!m.path || t >= m.end) return o;
      const D = m.path.length, T = D / SPEED + RAMP, u = t - m.at, d = u >= T ? D : u < RAMP ? SPEED * u * u / (2 * RAMP) : u > T - RAMP ? D - SPEED * (T - u) ** 2 / (2 * RAMP) : SPEED * (u - RAMP / 2);
      const p = m.path.at(Math.max(0, Math.min(D, d))), dir = Math.atan2(p.tangent.x, p.tangent.z), out = smooth(u / 0.4), into = smooth((u - T + 0.25) / (TURN + 0.2));
      return { ...o, x: p.position.x, z: p.position.z, yaw: angle(angle(SPOT[m.from][2], dir, out), S[2], into), walk: { s: d, k: smooth(u / RAMP) * smooth((T - u) / RAMP) }, moving: true };
    },
  };
}
