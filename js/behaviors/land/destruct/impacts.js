// DestructKit — uderzenia, wiatr i zderzenia brył z częściami (część świata zniszczeń, world.js).
//   createImpacts(C, S) → { hit(point, J, { radius }), windDamage(x, z, R, speedAt, dt), collide(body) }
//   C: wspólny stan świata (world.js): query, reveal, colorOf, batches, simT, frame; S: pękanie i statyka (statics.js)
//   hit        uderzenie: punkt [Vector3], impuls [Vector3, N·s]; cała część traci wytrzymałość (z odległością), pęka
//              przy zerze; pęknięta — kawałki w zasięgu odpadają. Zwraca liczbę pęknięć.
//   windDamage wiatr niszczy części w promieniu R ponad progiem materiału (szyby pierwsze, ściany ostatnie)
//   collide    szybka, ciężka bryła (przedmiot, gruz, spadająca część) uderza w część: niszczy albo odbija się;
//              liczy się cała droga bryły w tej klatce (dt), więc szybka nie przeskoczy cienkiej ściany
import * as THREE from '../../../../vendor/three/three.module.js';
import { MATS } from '../../../models/houses/materials.js';
import { inside, distTo, bounds } from '../../../models/houses/geom2d.js';

const _p = new THREE.Vector3(), _v = new THREE.Vector3(), _n = new THREE.Vector3();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const xr = (p) => { const b = bounds(p.poly); return [b[0], b[2]]; };
const yr = (p) => { const b = bounds(p.poly); return [b[1], b[3]]; };

export function createImpacts(C, S) {
  function hit(point, J, { radius = 0.6 } = {}) {
    if (!(radius > 0 && radius < Infinity)) throw new Error('hit: radius — liczba skończona > 0');
    const Jl = J.length(); if (!(Jl >= 1e-3 && Jl < Infinity)) return 0;
    const hitSet = new Set(); C.query(point.x, point.z, radius + 0.5, hitSet);   // własny zbiór: słuchacz pęknięcia może w środku uderzyć jeszcze raz
    let broke = 0;
    for (const part of hitSet) {
      if (part.fixed) continue;
      _p.copy(point).applyMatrix4(part.Minv);
      const dz = Math.max(0, Math.abs(_p.z) - part.t / 2), dp = distTo(part.poly, _p.x, _p.y), d = Math.hypot(dz, dp);
      if (d > radius) continue;
      const fall = 1 - 0.7 * (d / radius), dmg = Jl * fall;
      const hx = _p.x, hy = _p.y;   // _p zmienia się przy odpadaniu kawałków
      C.reveal(part.bld);
      const hl = [clamp(_p.x, ...xr(part)), clamp(_p.y, ...yr(part))];
      if (part.state === 'intact') {
        part.hp -= dmg;
        if (part.hp <= 0) { S.breakPart(part, hl, clamp(-part.hp / part.hpMax + 0.35, 0.25, 1), J); broke++; }
        else tintDamage(part);
      } else {
        // pęknięta część: kawałki w zasięgu tracą wytrzymałość i odpadają
        let any = false;
        for (const c of part.cells) {
          if (!c.on) continue;
          const dc = Math.hypot(dz, distTo(c.poly, hx, hy));   // do samego kawałka — ta sama miara co dla całej części
          if (dc > radius) continue;
          c.hp -= dmg * (1 - 0.6 * dc / radius);
          if (c.hp <= 0) { S.detachCell(part, c, J.clone().multiplyScalar(clamp(1 / (c.a * part.t * MATS[part.mat].density), 0, 3) * 2)); any = true; broke++; }
        }
        if (any) S.settle(part);
      }
    }
    return broke;
  }
  // uszkodzona, jeszcze cała część ciemnieje (barwa — colorOf w world.js)
  function tintDamage(part) { if (part.handle) C.batches.color(part.handle, C.colorOf(part)); }

  function windDamage(x, z, R, speedAt, dt) {
    if (!(dt > 0)) return;
    const windSet = new Set(); C.query(x, z, R, windSet);
    for (const part of windSet) {
      if (part.fixed) continue;
      const b = part.aabb, cx = (b[0] + b[3]) / 2, cy = (b[1] + b[4]) / 2, cz = (b[2] + b[5]) / 2;
      const s = speedAt(cx, cy, cz), D = MATS[part.mat];
      if (!(s > D.wind && s < Infinity)) continue;   // słabszy niż próg albo brak odczytu wiatru w tym miejscu
      C.reveal(part.bld);
      const over = s - D.wind, dmg = over * over * (0.6 + part.a * 0.15) * dt * 4;
      const dir = _v.set(cx - x, 0, cz - z); const L = dir.length() || 1;
      const J = new THREE.Vector3(-dir.z / L, 0.6, dir.x / L).multiplyScalar(over * 3);
      if (part.state === 'intact') {
        part.hp -= dmg;
        if (part.hp <= 0) {
          _p.set(cx, cy, cz).applyMatrix4(part.Minv);
          S.breakPart(part, [_p.x, _p.y], clamp(over / 30, 0.3, 1), J, D.pattern === 'tiles' || D.pattern === 'sheet' || D.glass);
        } else tintDamage(part);
      } else if (part.state === 'broken') {
        // wiatr odrywa kawałki po kolei
        let any = false;
        for (const c of part.cells) if (c.on && Math.random() < dt * over * 0.05) { c.hp -= dmg * 3; if (c.hp <= 0) { S.detachCell(part, c, J); any = true; } }
        if (any) S.settle(part);
      }
    }
  }

  // droga bryły w tej klatce: od położenia z poprzedniej klatki; bryła, która dopiero się pojawiła (nowa, wczytana,
  // puszczona) — z prędkości; bez dt (wywołanie z zewnątrz) — samo położenie
  const _a = new THREE.Vector3(), _la = new THREE.Vector3(), _lb = new THREE.Vector3(), _hit = new THREE.Vector3();
  function pathStart(b, dt) {
    if (b.seen === C.frame - 1 && b.from0) _a.copy(b.from0); else _a.copy(b.p).addScaledVector(b.v, -(dt || 0));
    if (dt) { (b.from0 || (b.from0 = new THREE.Vector3())).copy(b.p); b.seen = C.frame; }
  }
  // pierwsze miejsce drogi (_la → _lb, układ części; ułamek 0…1), w którym bryła dotyka części: warstwa |z| ≤ zr i wielokąt
  // (pęknięta część — kawałek, który jeszcze stoi) poszerzone o bryłę; −1 — nie dotyka
  function contactAt(part, zr, pad) {
    const dz = _lb.z - _la.z; let s0 = 0, s1 = 1;
    if (Math.abs(dz) > 1e-9) { const u = (-zr - _la.z) / dz, w = (zr - _la.z) / dz; s0 = Math.max(0, Math.min(u, w)); s1 = Math.min(1, Math.max(u, w)); } else if (Math.abs(_la.z) > zr) return -1;
    if (s0 > s1) return -1;
    const len = Math.hypot(_lb.x - _la.x, _lb.y - _la.y) * (s1 - s0), n = clamp(Math.ceil(len / Math.max(0.05, pad)), 1, 32);
    for (let i = 0; i <= n; i++) {
      const s = s0 + (s1 - s0) * i / n, x = _la.x + (_lb.x - _la.x) * s, y = _la.y + (_lb.y - _la.y) * s;
      if (inside(part.poly, x, y, pad) && (part.state !== 'broken' || part.cells.some((c) => c.on && inside(c.poly, x, y, pad)))) return s;
    }
    return -1;
  }

  const colSet = new Set();
  function collide(b, dt = 0) {
    const sp = b.v.length();
    if (sp < 7 || b.m < 0.3) return;
    pathStart(b, dt);
    if ((b.cool || 0) > C.simT) return;
    if (b.kind !== 'item' && C.simT - b.born < 0.35) return;   // świeży kawałek leży jeszcze na murze, z którego wypadł
    colSet.clear(); C.query((_a.x + b.p.x) / 2, (_a.z + b.p.z) / 2, b.r + Math.max(Math.abs(_a.x - b.p.x), Math.abs(_a.z - b.p.z)) / 2, colSet);
    const y0 = Math.min(_a.y, b.p.y), y1 = Math.max(_a.y, b.p.y);
    let part = null, at = 2, side = 0;
    for (const q of colSet) {
      if (y1 < q.aabb[1] - b.r || y0 > q.aabb[4] + b.r) continue;
      _la.copy(_a).applyMatrix4(q.Minv); _lb.copy(b.p).applyMatrix4(q.Minv);
      const zr = q.t / 2 + b.r * 0.55, pad = b.r * 0.35, s = contactAt(q, zr, pad);
      if (s < 0 || s >= at) continue;
      // strona ściany, po której jest środek bryły; ściana odpycha tylko to, co się do niej zbliża. Wejście bokiem
      // (od góry, przez krawędź) — zawsze uderzenie
      const sd = _la.z >= 0 ? 1 : -1, edge = s > 0 && Math.abs(_la.z) <= zr;
      if (!edge && sd * _n.set(0, 0, 1).transformDirection(q.M).dot(b.v) >= 0) continue;
      part = q; at = s; side = sd;
    }
    if (!part) return;
    _hit.copy(_a).lerp(b.p, at);
    // gruz to luźne kawałki (kruszy się przy uderzeniu) — uderza słabiej niż lity przedmiot
    const J = b.v.clone().multiplyScalar(b.m * (b.thrown ? 0.9 : b.kind === 'frag' ? 0.2 : b.kind === 'part' ? 0.5 : 0.9));
    const before = part.state;
    hit(_hit, J, { radius: clamp(b.r * 1.3, 0.45, 1.6) });
    b.cool = C.simT + 0.12;
    if (part.state !== before || part.state === 'gone') b.v.multiplyScalar(0.65);
    else {
      _n.set(0, 0, side).transformDirection(part.M);
      const vn = b.v.dot(_n); if (vn < 0) b.v.addScaledVector(_n, -1.35 * vn);
      b.v.multiplyScalar(0.55);
      b.p.copy(_hit).addScaledVector(_n, 0.05); if (b.from0) b.from0.copy(b.p);   // zostaje po swojej stronie
    }
    C.wake(b);
  }
  return { hit, windDamage, collide };
}
