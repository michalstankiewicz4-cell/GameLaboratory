// Zjawy: po każdym odwróceniu się w lesie coś stoi tam, gdzie nic nie stało. Z daleka to postać spleciona z korzeni,
// a gdy się podchodzi, te same pędy płynnie rozplatają się w krzew. Zmiana miejsca dzieje się wyłącznie poza kadrem.
// Potwora nigdy nie widać wprost: stoi daleko, częściowo za pniami, albo zza drzewa wystaje mu tylko kawałek głowy z oczami.
import * as THREE from 'three/webgpu';
import { Fn, float, vec2, vec3, attribute, texture, uv, positionLocal, normalLocal, positionWorld, cameraPosition, normalMap, mix, smoothstep, varying, sin, cos, time } from 'three/tsl';
import { U, instMesh, LeafMaterial, flatNormal, canopyAO, gust } from './shading.js';
import { height, pathDist, forestDist, canopyAt } from './world.js';
import { rng, clamp, lerp, smooth } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), N = 11, SEG = 6;
const curve = (p, n) => { const c = new THREE.CatmullRomCurve3(p, false, 'centripetal'); return Array.from({ length: n }, (_, i) => c.getPoint(i / (n - 1))); };

// jeden pęd w dwóch położeniach: a = część postaci, b = łodyga krzewu
class Strands {
  constructor(seed) { this.r = rng(seed); this.pa = []; this.na = []; this.pb = []; this.nb = []; this.u = []; this.t = []; this.i = []; this.stems = []; }
  frame(pts, rad, P, Q) {
    const t = V(), a = V(), b = V(); let ref = V(1, 0, 0);
    for (let i = 0; i < N; i++) {
      t.subVectors(pts[Math.min(i + 1, N - 1)], pts[Math.max(i - 1, 0)]); if (t.lengthSq() < 1e-9) t.set(0, 1, 0); t.normalize(); a.copy(ref).addScaledVector(t, -ref.dot(t)); if (a.lengthSq() < 1e-4) a.set(0, 0, 1).addScaledVector(t, -t.z); a.normalize(); ref = a.clone(); b.crossVectors(t, a);
      for (let s = 0; s <= SEG; s++) { const q = s / SEG * 6.2832, c = Math.cos(q), d = Math.sin(q), nx = a.x * c + b.x * d, ny = a.y * c + b.y * d, nz = a.z * c + b.z * d; P.push(pts[i].x + nx * rad[i], pts[i].y + ny * rad[i], pts[i].z + nz * rad[i]); Q.push(nx, ny, nz); }
    }
  }
  add(A, ra, late = 0.3, core = 0) {
    const r = this.r, k = this.pa.length / 3, id = this.stems.length, an = id * 2.4 + r.range(-0.3, 0.3), H = core ? r.range(1.2, 1.7) : r.range(1.3, 2.9), lean = r.range(0.12, 0.5), B = [], p = V(Math.cos(an) * 0.1, -0.12, Math.sin(an) * 0.1), d = V(Math.cos(an) * lean, 1, Math.sin(an) * lean).normalize();
    for (let i = 0; i < N; i++) { B.push(p.clone()); d.x += Math.cos(an) * 0.05 + r.range(-0.07, 0.07); d.z += Math.sin(an) * 0.05 + r.range(-0.07, 0.07); d.normalize(); p.addScaledVector(d, H / N); }
    this.stems.push(B); this.frame(A, ra, this.pa, this.na); this.frame(B, B.map((_, i) => (core ? 0.03 : 0.019) * (1 - i / N * 0.9)), this.pb, this.nb);
    for (let i = 0; i < N; i++) for (let s = 0; s <= SEG; s++) { this.u.push(s / SEG, i / N * 2.2 + id * 0.37); this.t.push(late + r() * 0.0, core, id * 0.17 % 1); if (i < N - 1 && s < SEG) { const e = k + i * (SEG + 1) + s; this.i.push(e, e + 1, e + SEG + 1, e + 1, e + SEG + 2, e + SEG + 1); } }
  }
  // wiązka pędów owinięta wokół kości, w środku ciemny rdzeń
  limb(path, n, R0, R1, w, late, rdz = true) {
    const c = curve(path, N), r = this.r, tw = r.range(0.6, 1.5) * (r() < 0.5 ? -1 : 1), ph = r() * 6;
    for (let j = 0; j < n; j++) { const A = c.map((q, i) => { const t = V().subVectors(c[Math.min(i + 1, N - 1)], c[Math.max(i - 1, 0)]).normalize(), s = V().crossVectors(t, V(0.31, 0.2, 1)).normalize(), u = V().crossVectors(s, t), a = ph + j / n * 6.283 + i / N * tw, R = lerp(R0, R1, i / (N - 1)) * r.range(0.85, 1.15); return q.clone().addScaledVector(s, Math.cos(a) * R).addScaledVector(u, Math.sin(a) * R); }); this.add(A, A.map((_, i) => w * r.range(0.75, 1.2) * (1 - i / N * 0.25)), late); }
    if (rdz) this.add(c, c.map((_, i) => lerp(R0, R1, i / (N - 1)) * 0.92), late, 1);
  }
  finger(a, b, c, w, late) { const p = curve([a, b, c], N); this.add(p, p.map((_, i) => w * (1 - i / N * 0.85) * (1 + 0.35 * Math.exp(-(((i - 5) / 1.1) ** 2)))), late); }
  hand(o, dir, side, L, late, w = 0.011) { const up = V().crossVectors(side, dir).normalize(); for (let i = 0; i < 5; i++) { const s = (i - 2) * 0.24, d = dir.clone().addScaledVector(side, s).normalize(), k = L * (i === 0 ? 0.65 : 1 - Math.abs(i - 2.4) * 0.1), m = o.clone().addScaledVector(d, k * 0.5).addScaledVector(up, 0.03), e = m.clone().addScaledVector(d, k * 0.42).addScaledVector(up, -k * 0.2); this.finger(o, m, e, w, late); } }
  head(o, up, face, s, late) { // pusta twarz: głowa z oplatających ją pędów, bez rysów, z dwiema jamami
    const x = V().crossVectors(up, face).normalize(), f = V().crossVectors(x, up).normalize(), P = (a, b) => { const c = Math.cos(b) * 0.115 * s; return o.clone().addScaledVector(up, Math.sin(b) * 0.175 * s).addScaledVector(x, Math.sin(a) * c).addScaledVector(f, Math.cos(a) * c * 1.08); };
    for (let j = 0; j < 15; j++) { const a = j / 15 * 6.283, fr = Math.cos(a), dx = Math.abs(Math.sin(a)); const A = Array.from({ length: N }, (_, i) => { const b = lerp(-1.45, 1.5, i / (N - 1)), eye = fr > 0.6 && Math.abs(b - 0.15) < 0.45 ? (dx > 0.15 && dx < 0.6 ? -0.035 : 0) : 0, q = P(a + Math.sin(b * 2 + j) * 0.09, b); return q.addScaledVector(f, eye * s); }); this.add(A, A.map(() => this.r.range(0.011, 0.018) * s), late); }
    const c = [-0.17, -0.14, -0.1, -0.05, 0, 0.05, 0.09, 0.12, 0.145, 0.165, 0.175].map(h => o.clone().addScaledVector(up, h * s)); this.add(c, c.map((_, i) => 0.098 * s * Math.sqrt(Math.max(0.02, 1 - ((i - 4.6) / 5.6) ** 2))), late, 1);
    return [-1, 1].map(q => o.clone().addScaledVector(f, 0.104 * s).addScaledVector(x, q * 0.043 * s).addScaledVector(up, 0.028 * s));
  }
}

const PEEK = 0.32; // jak daleko od osi ciała jest głowa, która wygląda zza pnia
const POSES = {
  dlon(S) { // dłoń wyrastająca z ziemi
    S.limb([V(0, -0.2, 0), V(0.02, 0.25, 0), V(0, 0.55, 0.04)], 7, 0.12, 0.15, 0.03, 0.1);
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.36, x = Math.sin(a), h = i === 0 ? 0.55 : 1 - Math.abs(i - 2.3) * 0.12, b = V(x * 0.13, 0.55, 0.03), m = V(x * 0.42, 0.55 + 0.6 * h, 0.1), e = V(x * 0.5, 0.55 + 1.0 * h, 0.5), t = V(x * 0.42, 0.45 + 0.9 * h, 0.72); const p = curve([b, m, e, t], N); S.add(p, p.map((_, k) => 0.05 * (1 - k / N * 0.72) * (1 + 0.28 * Math.exp(-(((k - 4) / 0.9) ** 2)) + 0.25 * Math.exp(-(((k - 7) / 0.8) ** 2)))), 0.2 + i * 0.12); for (let q = 0; q < 2; q++) { const z = p.map((v, k) => v.clone().add(V(Math.sin(k * 0.9 + q * 3) * 0.04, 0, Math.cos(k * 0.9 + q * 3) * 0.04 * (1 - k / N)))); S.add(z, z.map((_, k) => 0.014 * (1 - k / N * 0.7)), 0.3); } } return [];
  },
  kuca(S) { // skulona postać, kolana przy głowie
    for (const s of [-1, 1]) { S.limb([V(s * 0.1, 0.22, -0.16), V(s * 0.19, 0.5, 0.05), V(s * 0.21, 0.66, 0.2)], 4, 0.05, 0.04, 0.017, 0.2); S.limb([V(s * 0.21, 0.66, 0.2), V(s * 0.19, 0.33, 0.2), V(s * 0.17, -0.02, 0.14)], 4, 0.038, 0.028, 0.014, 0.1); S.limb([V(s * 0.17, 0.74, -0.06), V(s * 0.3, 0.52, 0.14), V(s * 0.12, 0.36, 0.33)], 3, 0.03, 0.02, 0.013, 0.45); S.hand(V(s * 0.12, 0.36, 0.33), V(-s * 0.7, -0.15, 0.3).normalize(), V(0, 1, 0.2).normalize(), 0.24, 0.5); }
    S.limb([V(0, 0.18, -0.2), V(0, 0.48, -0.22), V(0, 0.76, -0.06)], 9, 0.11, 0.1, 0.024, 0.35); S.limb([V(0, 0.68, -0.1), V(0, 0.8, -0.01), V(0.01, 0.89, 0.07)], 4, 0.07, 0.04, 0.014, 0.6); return S.head(V(0.02, 0.95, 0.1), V(0.12, 1, 0.12).normalize(), V(0, 0.02, 1).normalize(), 1, 0.7);
  },
  stoi(S) { // za wysoka, za długie ręce, głowa przekrzywiona
    for (const s of [-1, 1]) { S.limb([V(s * 0.1, 1.12, 0), V(s * 0.12, 0.6, 0.05), V(s * 0.11, -0.05, 0)], 5, 0.062, 0.034, 0.02, 0.15); S.limb([V(s * 0.21, 1.78, 0), V(s * 0.3, 1.3, -0.03), V(s * 0.27, 0.82, 0.07)], 4, 0.038, 0.02, 0.015, 0.4); S.hand(V(s * 0.27, 0.82, 0.07), V(s * 0.05, -1, 0.12).normalize(), V(0, 0.1, 1).normalize(), 0.42, 0.5); }
    S.limb([V(0, 1.06, 0), V(0, 1.4, -0.04), V(0, 1.74, -0.01)], 11, 0.1, 0.15, 0.026, 0.3); for (const s of [-1, 1]) S.limb([V(s * 0.02, 1.95, 0.02), V(s * 0.12, 1.84, 0), V(s * 0.22, 1.72, 0)], 4, 0.035, 0.05, 0.018, 0.45); S.limb([V(0, 1.68, 0), V(0.01, 1.86, 0.01), V(0.05, 2.04, 0.04)], 5, 0.07, 0.036, 0.015, 0.6); return S.head(V(0.075, 2.13, 0.05), V(0.46, 1, 0.05).normalize(), V(0, -0.12, 1).normalize(), 1.06, 0.7);
  },
  wyglada(S) { // zza pnia wystaje tylko kawałek głowy: leży bokiem, czubkiem na zewnątrz, więc widać oboje oczu, a broda i reszta są za drzewem
    S.limb([V(0, -0.1, 0), V(0.01, 0.7, -0.02), V(0, 1.35, 0)], 9, 0.045, 0.05, 0.018, 0.2); S.limb([V(0, 1.3, 0), V(0.05, 1.62, 0), V(PEEK - 0.12, 1.74, 0.02)], 6, 0.05, 0.036, 0.015, 0.5); return S.head(V(PEEK, 1.78, 0.04), V(1, 0.3, 0).normalize(), V(0, -0.02, 1).normalize(), 1.22, 0.7);
  },
  chwyt(S) { // czarna dłoń obejmuje pień; pień o promieniu 1 = ułożenie po łuku, promień dopasowuje shader (iRot.w)
    const arc = (a, y, o = 0) => V(Math.sin(a) * (0.2 + o), y, Math.cos(a) * (0.2 + o));
    for (let i = 0; i < 5; i++) { // palce: od krawędzi pnia ku środkowi, każdy z zagiętym końcem
      const y = i === 4 ? -0.10 : 0.085 - i * 0.047, L = i === 4 ? 0.62 : [0.98, 1.16, 1.1, 0.86][i], a0 = 1.3, n = 11, p = Array.from({ length: n }, (_, k) => { const u = k / (n - 1), a = a0 - L * u * (i === 4 ? 0.8 : 1); return arc(a, y * (1 + u * 0.55) + (i === 4 ? -0.05 * u : 0) + Math.sin(u * 3.1) * 0.006, 0.012 + 0.012 * Math.exp(-(((u - 0.38) / 0.1) ** 2)) + 0.009 * Math.exp(-(((u - 0.7) / 0.08) ** 2)) - 0.004 * u); });
      S.add(p, p.map((_, k) => { const u = k / (n - 1); return (i === 4 ? 0.021 : 0.0185) * (1 - u * 0.6) * (1 + 0.32 * Math.exp(-(((u - 0.38) / 0.07) ** 2)) + 0.26 * Math.exp(-(((u - 0.7) / 0.06) ** 2))); }), 0.3 + i * 0.06, 1);
    }
    for (let i = 0; i < 4; i++) { const p = Array.from({ length: N }, (_, k) => { const u = k / (N - 1); return arc(1.18 + 0.75 * u, lerp(0.085 - i * 0.047, -0.02, u), 0.016); }); S.add(p, p.map(() => 0.027), 0.2, 1); } // grzbiet dłoni, już za krawędzią
    const w = curve([arc(1.9, -0.01, 0.014), V(0.02, -0.12, -0.26), V(-0.02, -0.7, -0.24)], N); S.add(w, w.map((_, k) => 0.03 - k * 0.0006), 0.1, 1); return [];
  },
  pelznie(S) { // na czworakach, łokcie i kolana wyżej niż grzbiet
    for (const s of [-1, 1]) { S.limb([V(s * 0.14, 0.62, 0.3), V(s * 0.46, 0.92, 0.42), V(s * 0.5, 0.45, 0.72), V(s * 0.42, 0.02, 0.78)], 4, 0.036, 0.02, 0.015, 0.2); S.hand(V(s * 0.42, 0.04, 0.78), V(s * 0.15, -0.05, 1).normalize(), V(1, 0, 0), 0.34, 0.25); S.limb([V(s * 0.12, 0.6, -0.42), V(s * 0.48, 0.98, -0.5), V(s * 0.5, 0.45, -0.72), V(s * 0.44, 0.0, -0.66)], 4, 0.05, 0.026, 0.018, 0.15); }
    S.limb([V(0, 0.58, -0.46), V(0, 0.74, -0.05), V(0, 0.62, 0.36)], 11, 0.1, 0.14, 0.024, 0.35); S.limb([V(0, 0.6, 0.3), V(0, 0.66, 0.46), V(0.02, 0.75, 0.58)], 4, 0.07, 0.036, 0.014, 0.6); return S.head(V(0.03, 0.8, 0.62), V(0.75, 0.75, -0.2).normalize(), V(0, 0.05, 1).normalize(), 1.02, 0.7);
  },
};
const PLANTS = { dlon: 'hazel', kuca: 'beech', stoi: 'rowan', wyglada: 'hazel', chwyt: 'hazel', pelznie: 'beech' }; // w co się rozplata

function build(name, seed) {
  const S = new Strands(seed), eyes = POSES[name](S), r = rng(seed + 9), g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  // oczy: dwie krople, które w krzewie giną w łodydze
  for (const e of eyes) { const s = new THREE.IcosahedronGeometry(1, 1), p = s.attributes.position, k = S.pa.length / 3, b = S.stems[0][3]; for (let i = 0; i < p.count; i++) { S.pa.push(e.x + p.getX(i) * 0.0105, e.y + p.getY(i) * 0.0105, e.z + p.getZ(i) * 0.0105); S.na.push(p.getX(i), p.getY(i), p.getZ(i)); S.pb.push(b.x, b.y, b.z); S.nb.push(p.getX(i), p.getY(i), p.getZ(i)); S.u.push(0, 0); S.t.push(0.6, 2, 0); S.i.push(k + i); } }
  // karta przyjmuje najwyżej 8 buforów wierzchołków: opóźnienie jedzie w posB.w, rdzeń (część całkowita) i numer pędu (ułamek) w norB.w
  const four = (a, q) => { const o = []; for (let i = 0; i < a.length / 3; i++) o.push(a[i * 3], a[i * 3 + 1], a[i * 3 + 2], S.t[i * 3 + q]); return o; }; for (let i = 0; i < S.t.length; i += 3) S.t[i + 1] += S.t[i + 2] * 0.4;
  F('position', S.pa, 3); F('normal', S.na, 3); F('posB', four(S.pb, 0), 4); F('norB', four(S.nb, 1), 4); F('uv', S.u, 2); g.setIndex(S.i);
  // liście: w postaci zwinięte do punktu na pędzie, w krzewie rozłożone
  const L = { a: [], b: [], n: [], u: [], d: [], i: [] }, bs = S.pa, W = SEG + 1; S.stems.forEach((B, q) => { for (let i = 3; i < N; i++) for (let c = 0; c < 2; c++) {
    if (r() > 0.62) continue; const k = L.a.length / 3, o = B[i], a = r() * 6.283, d = V(Math.cos(a), r.range(-0.1, 0.9), Math.sin(a)).normalize(), s = V().crossVectors(d, V(r() - 0.5, 1, r() - 0.5)).normalize(), n = V().crossVectors(s, d).normalize(), l = r.range(0.42, 0.7), w = l * 0.8, v = (q * N + i) * W * 3, ph = r(), ao = clamp(0.4 + i / N * 0.7), out = V(o.x, 0.5, o.z).normalize();
    for (let t = 0; t < 3; t++) for (const e of [-1, 1]) { const p = o.clone().addScaledVector(d, l * t / 2).addScaledVector(s, e * w / 2); p.y -= t * t * 0.035; const m = n.clone().lerp(out, 0.6).normalize(); L.a.push(bs[v], bs[v + 1], bs[v + 2]); L.b.push(p.x, p.y, p.z); L.n.push(m.x, m.y, m.z); L.u.push((e * 0.5 + 0.5) * 0.496 + 0.002, t / 2 * 0.99 + 0.005); L.d.push(ao, ph, 0.35 + t * 0.45); }
    L.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4, k + 3, k + 5, k + 4);
  } });
  const f = new THREE.BufferGeometry(), G = (n, a, k) => f.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); G('position', L.a, 3); G('posB', L.b, 3); G('normal', L.n, 3); G('uv', L.u, 2); G('aData', L.d, 3); f.setIndex(L.i); return { wood: g, leaf: f };
}

const turn = (v, a) => { const s = sin(a), c = cos(a); return vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))); };
export function makeApparitions(T, scene, forest, audio) {
  const r = rng(Date.now() & 0xffff), CAP = 3, kinds = {}, slots = [];
  for (const [q, name] of Object.keys(POSES).entries()) {
    const G = build(name, 40 + q), mk = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; }, pos = mk(), rot = mk(), ip = attribute('iPos', 'vec4'), ir = attribute('iRot', 'vec4');
    const wood = new THREE.MeshStandardNodeMaterial({ metalness: 0 }), late = attribute('posB', 'vec4').w, cw = attribute('norB', 'vec4').w, id = cw.fract().mul(2.5), K = smoothstep(late.mul(0.45), late.mul(0.45).add(0.55), ir.y), kv = varying(K), core = varying(cw.floor()), eyeOn = varying(ir.w), st = uv();
    wood.positionNode = Fn(() => {
      const k = K.toVar(), m = k.mul(k.oneMinus()).mul(4), grip = name === 'chwyt', rad = positionLocal.xz.length().max(0.001), a = grip ? vec3(positionLocal.x.mul(rad.add(ir.w).sub(0.2).div(rad)), positionLocal.y, positionLocal.z.mul(rad.add(ir.w).sub(0.2).div(rad))) : positionLocal, b = attribute('posB', 'vec4').xyz.sub(vec3(0, grip ? 1.35 : 0, grip ? 0.5 : 0)), h = grip ? float(0) : a.y;
      // postać ledwo widocznie oddycha i kołysze głową; w trakcie zmiany pędy wiją się
      const live = vec3(sin(time.mul(0.55).add(ir.z.mul(9))).mul(0.018).add(sin(time.mul(1.3)).mul(0.004)), 0, cos(time.mul(0.41).add(ir.z.mul(5))).mul(0.012)).mul(h.mul(h).mul(0.35));
      const writhe = vec3(sin(id.mul(40).add(time.mul(1.7)).add(h.mul(4))), sin(id.mul(23).add(time.mul(1.2))).mul(0.4), cos(id.mul(31).add(time.mul(1.5)).add(h.mul(3)))).mul(m).mul(0.075).mul(smoothstep(0, 0.4, h));
      const g = gust(ip.xz), wind = b.y.mul(b.y).mul(0.004).mul(g).mul(k), far = positionLocal.mul(ip.w).add(ip.xyz).sub(cameraPosition).length(), glint = normalLocal.mul(cw.floor().sub(1).max(0)).mul(far.mul(0.00095).sub(0.0105).max(0)), p = mix(a.add(live).add(glint), b, k).add(writhe).add(vec3(sin(time.mul(1.4).add(ir.z.mul(6))).mul(wind), 0, cos(time.mul(1.1)).mul(wind)));
      normalLocal.assign(turn(mix(normalLocal, attribute('norB', 'vec4').xyz, k).normalize(), ir.x)); return turn(p, ir.x).mul(ip.w).add(ip.xyz);
    })();
    const bark = texture(T.oakBark.map, st).rgb, isCore = smoothstep(0.5, 0.9, core).mul(smoothstep(1.6, 1.1, core)), isEye = smoothstep(1.6, 1.9, core);
    wood.colorNode = mix(mix(bark.mul(vec3(0.34, 0.31, 0.29)), name === 'chwyt' ? vec3(0.004, 0.0035, 0.004) : vec3(0.006, 0.005, 0.005), isCore), bark.mul(0.95), kv).mul(isEye.oneMinus());
    const nt = texture(T.oakBark.nor, st); wood.normalNode = normalMap(nt.mul(vec3(1, 1, 0)).add(vec3(0, 0, 1)).xyz.toVar(), vec2(0.9)); wood.roughnessNode = mix(0.62, 0.92, kv); wood.aoNode = canopyAO(0.6);
    wood.emissiveNode = vec3(1.0, 0.9, 0.66).mul(isEye).mul(eyeOn).mul(kv.oneMinus().pow(2)).mul(U.day.mul(0.8).add(0.045));
    const leaf = new LeafMaterial({ side: THREE.DoubleSide }, 1.0, 0.05), lk = smoothstep(attribute('aData', 'vec3').y.mul(0.3).add(0.42), attribute('aData', 'vec3').y.mul(0.2).add(0.8), ir.y), d3 = varying(attribute('aData', 'vec3')), dist = positionWorld.sub(cameraPosition).length();
    leaf.positionNode = Fn(() => { const d = attribute('aData', 'vec3'), g = gust(ip.xz).mul(d.z), p = mix(positionLocal, attribute('posB', 'vec3').sub(vec3(0, name === 'chwyt' ? 1.35 : 0, name === 'chwyt' ? 0.5 : 0)), lk).toVar(), t = d.y.mul(6.283); p.addAssign(vec3(sin(time.mul(2.1).add(t)).mul(0.05), sin(time.mul(2.7).add(t.mul(2))).mul(0.045), cos(time.mul(2.4).add(t)).mul(0.04)).mul(g).mul(lk)); normalLocal.assign(turn(normalLocal, ir.x)); return turn(p, ir.x).mul(ip.w).add(ip.xyz); })();
    const map = texture(T[PLANTS[name]], uv()); leaf.maskNode = map.a.greaterThanEqual(mix(0.5, 0.38, smoothstep(5, 40, dist))); leaf.colorNode = Fn(() => { return map.rgb.mul(d3.x.mul(0.45).add(0.6)); })(); leaf.normalNode = flatNormal(); leaf.aoNode = canopyAO(0.8).mul(d3.x);
    const meshes = [[G.wood, wood], [G.leaf, leaf]].map(([g, m]) => { const o = instMesh(g, pos, rot, 1, m); scene.add(o); return o; }); pos.array[1] = -80; pos.array[3] = 1; kinds[name] = { pos, rot, meshes };
  }
  const TREE = { wyglada: 1, chwyt: 1 }, S = { level: 0, dread: 0, slots, seen: 0 }, ORDER = ['wyglada', 'chwyt', 'kuca', 'dlon', 'stoi', 'pelznie']; let wait = 1, frames = 0;
  const angle = (pl, x, z) => { const dx = x - pl.x, dz = z - pl.z, d = Math.hypot(dx, dz) || 1; return Math.acos(clamp((-Math.sin(pl.yaw) * dx - Math.cos(pl.yaw) * dz) / d, -1, 1)); };

  // jaką część postaci zasłaniają pnie i krzewy, patrząc od gracza: 9 promieni przez jej szerokość
  function cover(near, ax, az, bx, bz, half) {
    const vx = bx - ax, vz = bz - az, l = Math.hypot(vx, vz), nx = -vz / l, nz = vx / l; let n = 0;
    for (let i = -4; i <= 4; i++) { const o = i / 4 * half; for (const t of near) { const u = ((t.x - ax) * vx + (t.z - az) * vz) / (l * l); if (u < 0.015 || u > 0.99) continue; const side = (t.x - ax) * nx + (t.z - az) * nz; if (Math.abs(side - o * u) < t.w) { n++; break; } } }
    return n / 9;
  }
  // miejsce za plecami, daleko, blisko drogi powrotnej
  function place(pl, any) {
    const back = pl.yaw + Math.PI, pool = ORDER.slice(0, Math.min(ORDER.length, 3 + Math.floor(S.level / 1.5))).filter(k => slots.filter(s => s.kind === k).length < CAP); if (!pool.length) return null;
    const kind = r() < 0.55 ? r.pick(pool.filter(k => TREE[k]).length ? pool.filter(k => TREE[k]) : pool) : r.pick(pool), peek = !!TREE[kind], dist = peek ? lerp(20, 15, S.dread) : lerp(36, 27, S.dread); let best = null;
    const near = []; for (const t of forest.trees) { const dx = t.x - pl.x, dz = t.z - pl.z; if (dx * dx + dz * dz < 50 * 50) near.push({ x: t.x, z: t.z, w: t.kind === 'hazel' ? 0.75 * t.s : t.kind === 'spruce' ? 1.7 * t.s : t.kind === 'juniper' ? 0.4 : Math.max(0.05, (t.hit - 0.22) / 1.25), t }); }
    const fits = (x, z) => (any || angle(pl, x, z) > 1.75) && forestDist(x, z) > 9 && !slots.some(s => Math.hypot(s.x - x, s.z - z) < 6), score = (x, z, d, extra) => Math.min(pathDist(x, z), 12) * 0.35 + Math.abs(d - dist) * 0.2 + extra + r() * 1.5;
    if (peek) for (const q of near) { // pień na tyle gruby, żeby schować ciało, i nic przed nim
      if (q.t.hit < 0.44 || q.t.kind === 'spruce') continue; const d = Math.hypot(q.x - pl.x, q.z - pl.z); if (d < dist - 3 || d > dist + 7 || !fits(q.x, q.z)) continue;
      const sx = (pl.z - q.z) / d, sz = -(pl.x - q.x) / d, hx = q.x + sx * (q.w + 0.12), hz = q.z + sz * (q.w + 0.12), rest = near.filter(o => o !== q); if (cover(rest, pl.x, pl.z, hx, hz, 0.12) > 0.12) continue;
      const sc = score(q.x, q.z, d, 0); if (!best || sc < best.sc) best = { sc, x: q.x, z: q.z, tree: q.t };
    } else for (let i = 0; i < 90; i++) { // postać widać tylko częściowo, między pniami
      const a = back + r.range(-1.3, 1.3) * (any ? 2.4 : 1), d = dist + r.range(-5, 9), x = pl.x - Math.sin(a) * d, z = pl.z - Math.cos(a) * d; if (!fits(x, z) || pathDist(x, z) < 2 || near.some(t => Math.hypot(t.x - x, t.z - z) < t.w + 0.35)) continue;
      const c = cover(near, pl.x, pl.z, x, z, kind === 'pelznie' ? 0.5 : 0.3); if (c < 0.4 || c > 0.8) continue; const sc = score(x, z, d, 0); if (!best || sc < best.sc) best = { sc, x, z };
    }
    if (!best) return null; const s = { kind, x: best.x, z: best.z, tree: best.tree, y: height(best.x, best.z) - 0.02, rot: Math.atan2(pl.x - best.x, pl.z - best.z), s: peek ? 1 : r.range(0.94, 1.08) * (kind === 'dlon' ? r.range(0.8, 1.05) : 1), k: 0, eye: 1, ph: r(), state: 'armed', hide: 0, low: r.range(-0.4, 0.2), R: 0 }; if (kind === 'chwyt') s.s = r.range(1.15, 1.4);
    if (kind === 'wyglada') s.y += s.low; if (peek) lurk(s, pl); return s;
  }
  // trzyma się za pniem: gdy gracz idzie bokiem, obchodzi drzewo razem z nim, więc wystaje zawsze ten sam kawałek głowy
  function lurk(s, pl) {
    if (s.kind === 'chwyt') { const y = 1.35 + s.low, [cx, cz, R] = forest.axis(s.tree, y), d = Math.hypot(pl.x - cx, pl.z - cz) || 1; s.x = cx; s.z = cz; s.y = s.tree.y + y; s.R = R / s.s; s.rot = Math.atan2((pl.x - cx) / d, (pl.z - cz) / d) + lerp(0.05, 1.5, smooth(0, 1, s.hide)); return; } // chowając się, zsuwa się za pień
    const [cx, cz, R] = forest.axis(s.tree, 1.78 + s.low), d = Math.hypot(pl.x - cx, pl.z - cz) || 1, fx = (pl.x - cx) / d, fz = (pl.z - cz) / d, out = R * (1 + (R + 0.2) / d) - PEEK + lerp(0.05, -0.34, smooth(0, 1, s.hide));
    s.rot = Math.atan2(fx, fz); s.x = cx - fx * (R + 0.2) + fz * out; s.z = cz - fz * (R + 0.2) - fx * out;
  }
  S.update = (dt, pl, hidden) => {
    frames++; const deep = forestDist(pl.x, pl.z) > 16 && canopyAt(pl.x, pl.z) > 0.9; S.dread += ((deep ? 1 - Math.exp(-S.level / 6) : 0) - S.dread) * Math.min(1, dt * 0.25); if (!deep && forestDist(pl.x, pl.z) < 0) S.level = Math.max(0, S.level - dt * 0.06); U.dread.value = S.dread; wait -= dt;
    for (let i = slots.length - 1; i >= 0; i--) {
      const s = slots[i], d = Math.hypot(s.x - pl.x, s.z - pl.z), an = angle(pl, s.x, s.z), off = hidden(s.x, s.z);
      if (s.state === 'armed') { if (s.tree) lurk(s, pl); if (an < 0.95 && d < 60) { s.state = 'seen'; S.level++; S.seen++; wait = 2.5; audio.bark('creak', s.x, s.y + 1.2, s.z); } else if (d > 56 || d < 11 || !deep) { if (off) slots.splice(i, 1); } }
      else {
        // zza pnia najpierw chowa głowę, dopiero potem rośnie tam krzew
        if (s.tree) { if (d < 13.5) s.hide = Math.min(1, s.hide + dt * 0.9); if (s.k < 0.05) lurk(s, pl); }
        const goal = s.tree ? (s.hide < 1 ? 0 : 1) : smooth(23, 14, d); s.to = Math.max(s.to || 0, goal); const v = d < 9 ? 1.5 : 0.36; if (s.k < s.to) { if (s.k < 0.03 && s.to > 0.03) audio.bark('in', s.x, s.y + 1, s.z); s.k = Math.min(s.to, s.k + dt * v); }
        if (off && (d > 72 || (s.k < 0.05 && (s.away = (s.away || 0) + dt) > 1.5))) slots.splice(i, 1); else if (!off) s.away = 0; // nie podszedł, odwrócił się: już jej tam nie ma
      }
    }
    if (deep && pl.active && wait < 0 && !slots.some(s => s.state === 'armed')) { if (slots.length > 9) { const o = slots.findIndex(s => s.k > 0.9 && hidden(s.x, s.z)); if (o >= 0) slots.splice(o, 1); } const p = place(pl); if (p) slots.push(p); wait = 0.35; }
    if (frames < 4) return; // pierwsze klatki kompilują shadery
    for (const name in kinds) { const K = kinds[name]; let n = 0; for (const s of slots) if (s.kind === name && n < CAP) { K.pos.array.set([s.x, s.y, s.z, s.s], n * 4); K.rot.array.set([s.rot, s.k, s.ph, s.kind === 'chwyt' ? s.R : s.eye], n * 4); n++; } if (n) K.pos.needsUpdate = K.rot.needsUpdate = true; for (const m of K.meshes) { m.geometry.instanceCount = n; m.visible = n > 0; } }
  };
  // las się zmienił: dawne zjawy znikają, w nowych miejscach stoi ich kilka
  S.shuffle = pl => { slots.length = 0; S.level++; for (let i = 0; i < 3; i++) { const p = place(pl, true); if (p) slots.push(p); } wait = 1; };
  S.place = place; S.ORDER = ORDER; return S;
}
