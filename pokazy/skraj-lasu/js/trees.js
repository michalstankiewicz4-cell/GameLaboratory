// Drzewa: proceduralne pnie, gałęzie i gałązki; trzy poziomy szczegółu dla każdego wariantu.
// Las rośnie kwadratami wokół gracza i nie ma końca; to, co ma się zmienić, zmienia się tylko poza kadrem.
import * as THREE from 'three/webgpu';
import { Fn, float, vec2, vec3, attribute, texture, uv, positionWorld, normalMap, mix, smoothstep, varying, cameraPosition, positionLocal } from 'three/tsl';
import { rng, lerp, clamp, smooth, noise, fbm } from './util.js';
import { forestDist, pathDist, trackDist, houseDist, height, waterAt, bogAt, CAR, GATE, firstPath, nearProp } from './world.js';
import { placeInstance, instMesh, LeafMaterial, flatNormal, canopyAO, noiseAt, mossy } from './shading.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

class Mesher {
  constructor() { this.p = []; this.n = []; this.u = []; this.d = []; this.i = []; }
  tube(pts, rad, seg, vS, ao = 1, flare = 0, seed = 0) {
    const base = this.p.length / 3, a = V(), b = V(), t = V(); let ref = V(1, 0, 0), len = 0;
    for (let i = 0; i < pts.length; i++) {
      t.subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize();
      a.copy(ref).addScaledVector(t, -ref.dot(t)); if (a.lengthSq() < 1e-4) a.set(0, 0, 1).addScaledVector(t, -t.z); a.normalize(); ref = a.clone(); b.crossVectors(t, a);
      if (i) len += pts[i].distanceTo(pts[i - 1]);
      for (let s = 0; s <= seg; s++) {
        const an = s / seg * Math.PI * 2, c = Math.cos(an), q = Math.sin(an);
        let r = rad[i];
        if (flare) { const h = pts[i].y; r *= 1 + flare * Math.exp(-h * 2.6) * (0.55 + 0.9 * Math.pow(Math.abs(Math.sin(an * 2.5 + seed)), 2)) + 0.05 * (noise(c * 2 + 9 + seed, h * 1.4 + q * 2) - 0.5) * 2; }
        const nx = a.x * c + b.x * q, ny = a.y * c + b.y * q, nz = a.z * c + b.z * q;
        this.p.push(pts[i].x + nx * r, pts[i].y + ny * r, pts[i].z + nz * r); this.n.push(nx, ny, nz);
        this.u.push(s / seg * Math.max(1, Math.round(rad[0] * 6.28 / vS)), len / vS); this.d.push(ao * (flare ? lerp(0.55, 1, smooth(0, 0.7, pts[i].y)) : 1), 0, 0);
      }
    }
    const w = seg + 1;
    for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < seg; s++) { const k = base + i * w + s; this.i.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); }
  }
  // płat gałązki: od punktu wzdłuż dir, wygięty w dół
  card(o, dir, side, len, wid, droop, nrm, blend, ao, ph, mass = 0, segs = 2) {
    const base = this.p.length / 3, n = V().crossVectors(side, dir).normalize(), p = o.clone(), d = dir.clone(), v = V();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs; if (i) { p.addScaledVector(d, len / segs); d.y -= droop / segs; d.normalize(); }
      for (const s of [-1, 1]) {
        v.copy(p).addScaledVector(side, s * wid / 2).addScaledVector(n, -Math.abs(s) * wid * 0.05); this.p.push(v.x, v.y, v.z);
        const m = v.copy(n).lerp(nrm, blend).normalize(); this.n.push(m.x, m.y, m.z);
        this.u.push((s * 0.5 + 0.5) * 0.496 + 0.002 + mass * 0.5, t * 0.99 + 0.005); this.d.push(ao, ph, 0.35 + t * 0.9);
      }
      if (i < segs) { const k = base + i * 2; this.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
  }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('aData', new THREE.Float32BufferAttribute(this.d, 3)); g.setIndex(this.i); return g;
  }
}
export { Mesher };

const SPEC = {
  pine: { H: 23, r: 0.23, crown: 0.6, prim: 34, len: 3.3, up: [0.15, 0.75], sec: 6, size: 1.35, wid: 1.0, droop: 0.12, bark: 'pineBark', vS: 0.95, bend: 0.5, wobble: 0.5, shape: t => 0.55 + 0.6 * Math.sin(t * 2.5), stubs: 26, card: 2 },
  birch: { H: 17.5, r: 0.13, crown: 0.26, prim: 46, len: 3.1, up: [0.5, 1.0], sec: 6, size: 1.05, wid: 0.85, droop: 1.3, bark: 'birchBark', vS: 0.85, bend: 0.9, wobble: 0.55, shape: t => Math.sin(Math.min(1, t * 1.5 + 0.35) * 1.75) * (1 - t * 0.55), stubs: 4, card: 2 },
  oak: { H: 16.5, r: 0.33, crown: 0.24, prim: 30, len: 5.6, up: [0.15, 0.7], sec: 9, size: 1.25, wid: 1.15, droop: 0.35, bark: 'oakBark', vS: 1.25, bend: 0.9, wobble: 0.9, shape: t => Math.sin(Math.min(1, t * 1.15 + 0.32) * 2.3), stubs: 5, card: 3 },
  spruce: { H: 21, r: 0.21, crown: 0.07, bark: 'pineBark', vS: 0.95, bend: 0.4, wobble: 0.12 },
  hazel: { H: 3.1, bush: true, bark: 'oakBark', vS: 0.8 },
  beech: { H: 21.5, r: 0.27, crown: 0.3, prim: 32, len: 4.7, up: [0.45, 1.1], sec: 8, size: 1.3, wid: 1.05, droop: 0.25, bark: 'beechBark', vS: 1.3, bend: 0.6, wobble: 0.7, shape: t => Math.sin(Math.min(1, t * 1.1 + 0.3) * 2.35), stubs: 2, card: 3 },
  aspen: { H: 18.5, r: 0.15, crown: 0.4, prim: 38, len: 2.7, up: [0.35, 0.95], sec: 6, size: 0.95, wid: 0.9, droop: 0.4, bark: 'beechBark', vS: 0.9, bend: 1.0, wobble: 0.6, shape: t => Math.sin(Math.min(1, t * 1.3 + 0.3) * 2.0), stubs: 8, card: 2 },
  larch: { H: 23.5, r: 0.21, crown: 0.3, prim: 52, len: 3.4, up: [-0.12, 0.6], sec: 6, size: 1.15, wid: 0.85, droop: 0.85, bark: 'pineBark', vS: 0.95, bend: 0.6, wobble: 0.35, shape: t => 0.12 + Math.pow(1 - t, 0.75), stubs: 16, card: 2 },
  rowan: { H: 7.2, r: 0.07, crown: 0.26, prim: 20, len: 2.0, up: [0.5, 1.15], sec: 5, size: 0.72, wid: 0.72, droop: 0.4, bark: 'beechBark', vS: 0.7, bend: 1.0, wobble: 0.6, shape: t => Math.sin(Math.min(1, t * 1.2 + 0.3) * 2.2), stubs: 2, card: 2 },
  juniper: { H: 3.2, column: true, bush: true, bark: 'pineBark', vS: 0.6 },
  dead: { H: 14, r: 0.2, crown: 0.18, prim: 24, len: 3.0, up: [-0.15, 0.8], sec: 5, bare: true, droop: 0.5, bark: 'deadBark', vS: 0.9, bend: 0.5, wobble: 1.3, shape: t => 0.35 + Math.sin(Math.min(1, t + 0.15) * 2.9) * 0.9, stubs: 10, card: 0 },
};
const LEAF = { juniper: 'spruce' };
// ile miejsca od ścieżki potrzebuje gatunek
const GAP = { spruce: 3.2, oak: 2.4, beech: 2.1, hazel: 1.9, juniper: 1.7 };
const LODC = [1, 0.8, 0.5], LODS = [1, 1.1, 1.4];

function build(kind, seed, lod) {
  const S = SPEC[kind], w = new Mesher(), f = new Mesher(), r = rng(seed), keep = rng(seed + 5);
  const center = V(0, S.H * (S.bush ? 0.45 : 0.68), 0), rad = V(S.len || 3, S.H * 0.36, S.len || 3), tmp = V();
  const outward = p => tmp.set((p.x - center.x) / rad.x, (p.y - center.y) / rad.y + 0.25, (p.z - center.z) / rad.z).normalize().clone();
  const depthAO = p => clamp(0.3 + 0.75 * Math.hypot((p.x - center.x) / rad.x, (p.y - center.y) / rad.y, (p.z - center.z) / rad.z), 0.3, 1);
  const leaf = (o, dir, size, wid, droop, blend = 0.72) => {
    const side = V().crossVectors(dir, V(r() - 0.5, r() * 1.2 + 0.3, r() - 0.5)).normalize(), ph = r();
    if (keep() < LODC[lod]) f.card(o, dir, side, size * LODS[lod], wid * LODS[lod], droop, outward(o), blend, depthAO(o), ph, lod === 2 ? 1 : 0, lod === 2 ? 1 : 2);
  };
  if (S.column) { // jałowiec: wąski, ciemny słup z gęstych gałązek
    const n = lod === 0 ? 150 : lod === 1 ? 90 : 40;
    if (lod < 2) for (let i = 0; i < 4; i++) { const a = i * 1.6, d = V(Math.cos(a) * 0.1, 1, Math.sin(a) * 0.1).normalize(); w.tube([V(0, -0.1, 0), V(0, 0, 0).addScaledVector(d, S.H * 0.5), V(0, 0, 0).addScaledVector(d, S.H * 0.85)], [0.035, 0.022, 0.006], lod ? 3 : 5, S.vS, 0.6); }
    for (let i = 0; i < n; i++) { const t = Math.pow(i / n, 0.9), a = i * 2.4 + r.range(-0.3, 0.3), q = 0.34 * Math.sin(Math.min(1, t * 0.8 + 0.2) * 3.05) + 0.04, o = V(Math.cos(a) * q * 0.45, 0.05 + t * S.H * 0.88, Math.sin(a) * q * 0.45), d = V(Math.cos(a) * 0.55, 0.95, Math.sin(a) * 0.55).normalize(), k = r.range(0.42, 0.68) * (lod === 2 ? 1.6 : 1); f.card(o, d, V(-Math.sin(a), r.range(-0.2, 0.2), Math.cos(a)).normalize(), k, k * 0.75, 0.05, V(Math.cos(a), 0.35, Math.sin(a)).normalize(), 0.75, clamp(0.5 + q + t * 0.3, 0.4, 1), r(), lod === 2 ? 1 : 0, 2); }
    return { wood: w.geo(), leaf: f.geo() };
  }
  if (S.bush) {
    for (let s = 0; s < 9; s++) {
      const a = s / 9 * 6.283 + r(), L = S.H * r.range(0.6, 1.05), lean = r.range(0.2, 0.62), pts = [], rd = []; const p = V(Math.cos(a) * 0.12, -0.1, Math.sin(a) * 0.12), d = V(Math.cos(a) * lean, 1, Math.sin(a) * lean).normalize();
      for (let i = 0; i <= 7; i++) { pts.push(p.clone()); rd.push(0.022 * (1 - i / 8.5)); d.x += Math.cos(a) * 0.07 + r.range(-0.08, 0.08); d.z += Math.sin(a) * 0.07 + r.range(-0.08, 0.08); d.normalize(); p.addScaledVector(d, L / 7); }
      if (lod < 2) w.tube(pts, rd, lod ? 3 : 6, S.vS);
      for (let i = 1; i <= 7; i++) for (let k = 0; k < 5; k++) { const b = r() * 6.283, q = V(Math.cos(b), r.range(-0.1, 0.8), Math.sin(b)).normalize(); leaf(pts[i], q, r.range(0.5, 0.8), r.range(0.45, 0.62), 0.45, 0.45); }
    }
    return { wood: w.geo(), leaf: f.geo() };
  }
  // pień
  const n = lod === 0 ? 26 : lod === 1 ? 10 : 5, pts = [], rd = [], ox = r() * 50, bow = S.wobble;
  const at = t => V((noise(ox, t * 3) - 0.5) * bow * 2.2 * t + (noise(ox + 9, t * 9) - 0.5) * bow * 0.35 * t, S.H * t, (noise(ox + 20, t * 3) - 0.5) * bow * 2.2 * t + (noise(ox + 30, t * 9) - 0.5) * bow * 0.35 * t);
  const rAt = t => S.r * Math.pow(1 - t * 0.93, 0.85);
  for (let i = 0; i <= n; i++) { const t = Math.pow(i / n, 1.35); pts.push(at(t)); rd.push(rAt(t)); }
  pts[0].y = -0.35;
  w.tube(pts, rd, lod === 0 ? 18 : lod === 1 ? 8 : 5, S.vS, 1, lod < 2 ? (kind === 'oak' ? 0.75 : 0.42) : 0.3, seed);
  if (kind === 'spruce') {
    const rows = lod === 0 ? 44 : lod === 1 ? 26 : 13;
    for (let i = 0; i < rows; i++) {
      const t = lerp(S.crown, 0.985, Math.pow(i / rows, 0.92)), q = 1 - t, L = (0.35 + 3.3 * Math.pow(q, 0.82)) * r.range(0.85, 1.1), k = lod === 0 ? 11 : lod === 1 ? 8 : 5, a0 = r() * 6;
      for (let j = 0; j < k; j++) {
        const a = a0 + j / k * 6.283 + r.range(-0.2, 0.2), d = V(Math.cos(a), lerp(-0.22, 0.5, t * t), Math.sin(a)).normalize(), side = V(-Math.sin(a), r.range(-0.35, 0.35), Math.cos(a)).normalize(), o = at(t), LL = L * r.range(0.72, 1.12);
        const nn = V(d.x * 0.7, 0.7, d.z * 0.7).normalize(), ao = clamp(0.34 + q * 0.2 + t * 0.6, 0.3, 1) * r.range(0.8, 1.05);
        f.card(o.clone().addScaledVector(d, 0.02), d, side, LL, LL * (lod === 2 ? 0.95 : 0.66), 0.42, nn, 0.75, ao, r(), lod === 2 ? 1 : (j & 1), lod === 0 ? 3 : 2);
        if (lod === 0 && L > 1.1) { const m = o.clone().addScaledVector(d, LL * 0.45); m.y -= 0.12 * LL * 0.45; f.card(m, V(d.x, d.y - 0.75, d.z).normalize(), side, LL * 0.42, LL * 0.4, 0.3, nn, 0.7, ao * 0.75, r(), 0, 1); }
      }
    }
    if (lod < 2) for (let i = 0; i < 18; i++) { const t = r.range(0.02, 0.12), a = r() * 6.283, o = at(t), d = V(Math.cos(a), -0.12, Math.sin(a)); w.tube([o, o.clone().addScaledVector(d, r.range(0.4, 1.3))], [0.012, 0.004], 3, 1, 0.7); }
    return { wood: w.geo(), leaf: f.geo() };
  }
  // suche kikuty na pniu
  if (lod < 2) for (let i = 0; i < S.stubs; i++) { const t = r.range(0.12, S.crown), a = r() * 6.283, o = at(t), d = V(Math.cos(a), r.range(-0.1, 0.35), Math.sin(a)).normalize(), L = r.range(0.15, 1.1); w.tube([o, o.clone().addScaledVector(d, L * 0.6), o.clone().addScaledVector(d, L).add(V(0, r.range(-0.1, 0.05), 0))], [0.022, 0.014, 0.005], lod ? 3 : 5, 1, 0.8); }
  for (let i = 0; i < S.prim; i++) {
    const t = lerp(S.crown, 0.99, Math.pow((i + r() * 0.8) / S.prim, 0.85)), ct = (t - S.crown) / (1 - S.crown), a = i * 2.4 + r.range(-0.5, 0.5);
    const L = S.len * Math.max(0.18, S.shape(ct)) * r.range(0.7, 1.15), el = lerp(S.up[0], S.up[1], ct) + r.range(-0.15, 0.2), d = V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), o = at(t), bp = [], br = [], k = lod ? 4 : 7, r0 = Math.min(rAt(t) * 0.62, 0.02 + L * 0.016);
    const p = o.clone(); const pr = [];
    for (let q = 0; q <= 7; q++) { pr.push(p.clone()); p.addScaledVector(d, L / 7); d.x += r.range(-0.14, 0.14); d.z += r.range(-0.14, 0.14); d.y += r.range(-0.1, 0.12) - S.droop * 0.05; d.normalize(); }
    for (let q = 0; q <= k; q++) { bp.push(pr[Math.round(q / k * 7)]); br.push(r0 * (1 - q / k * 0.86)); }
    if (lod < 2 || S.bare) w.tube(bp, br, lod ? lod === 2 ? 3 : 4 : 7, S.vS, 0.85);
    for (let j = 0; j < S.sec; j++) {
      const q = lerp(0.28, 1, (j + r() * 0.7) / S.sec), b = pr[Math.min(7, Math.round(q * 7))], sa = a + (j & 1 ? 1 : -1) * r.range(0.35, 1.15), se = el * 0.7 + r.range(-0.3, 0.6), sd = V(Math.cos(sa) * Math.cos(se), Math.sin(se), Math.sin(sa) * Math.cos(se)), sl = L * (1 - q * 0.6) * r.range(0.25, 0.5) + 0.15, e = b.clone().addScaledVector(sd, sl); e.y -= S.droop * 0.12 * sl;
      if (S.bare) { // sęki i zagięte palce suchych gałęzi
        const e2 = e.clone().add(V(Math.cos(sa + 0.9) * sl * 0.5, -sl * r.range(0.1, 0.6), Math.sin(sa + 0.9) * sl * 0.5)); if (lod < 2 || j & 1) w.tube([b, b.clone().lerp(e, 0.5).add(V(0, 0.05, 0)), e, e2], [r0 * 0.4, r0 * 0.3, r0 * 0.2, 0.003], lod === 0 ? 5 : 3, S.vS, 0.8);
        if (lod === 0) for (let c = 0; c < 2; c++) { const m = b.clone().lerp(e, r.range(0.4, 0.95)), ca = sa + r.range(-1.3, 1.3); w.tube([m, m.clone().add(V(Math.cos(ca) * sl * 0.35, r.range(-0.2, 0.1) * sl, Math.sin(ca) * sl * 0.35))], [r0 * 0.14, 0.002], 3, S.vS, 0.8); }
        continue;
      }
      if (lod === 0) w.tube([b, b.clone().lerp(e, 0.5).add(V(0, 0.03, 0)), e], [r0 * 0.32, r0 * 0.22, 0.004], 4, S.vS, 0.8);
      for (let c = 0; c < S.card; c++) { const m = b.clone().lerp(e, c / S.card * 0.75 + 0.2), ca = sa + r.range(-0.9, 0.9), ce = se + r.range(-0.6, 0.5) - S.droop * 0.35; leaf(m, V(Math.cos(ca) * Math.cos(ce), Math.sin(ce), Math.sin(ca) * Math.cos(ce)).normalize(), S.size * r.range(0.75, 1.15), S.wid * r.range(0.8, 1.15), S.droop, 0.68); }
    }
  }
  return { wood: w.geo(), leaf: f.geo() };
}

function materials(T, kind) {
  const S = SPEC[kind], B = T[S.bark];
  const wood = new THREE.MeshStandardNodeMaterial({ metalness: 0 });
  wood.positionNode = placeInstance('wood', S.bend ?? 1);
  const h = varying(positionLocal.y), ao = varying(attribute('aData', 'vec3').x), tint = varying(attribute('iRot', 'vec4').y);
  let c = texture(B.map, uv()).rgb.mul(tint.mul(0.4).add(0.72));
  if (kind === 'pine') c = mix(c.mul(0.82), c.mul(vec3(1.9, 1.02, 0.55)), smoothstep(7, 14, h)); // rdzawa kora w górze sosny
  if (kind === 'birch') c = mix(c.mul(vec3(0.42, 0.38, 0.34)), c, smoothstep(0.1, 1.9, h.add(texture(B.map, uv().mul(0.3)).r)));
  if (kind === 'larch') c = c.mul(vec3(1.12, 0.92, 0.82));
  if (kind === 'aspen') c = mix(c.mul(vec3(0.62, 0.6, 0.55)), c.mul(vec3(1.12, 1.17, 0.94)), smoothstep(0.3, 3.2, h.add(texture(B.map, uv().mul(0.3)).r)));
  if (kind === 'rowan') c = c.mul(vec3(0.72, 0.68, 0.64));
  wood.colorNode = kind === 'hazel' ? c : mossy(c, smoothstep(2.4, 0, h).mul(kind === 'pine' ? 0.12 : 0.24));
  const nt = texture(B.nor, uv());
  wood.normalNode = normalMap(nt.mul(vec3(1, 1, 0)).add(vec3(0, 0, 1)).xyz.toVar(), vec2(kind === 'birch' ? 0.7 : 1));
  wood.roughnessNode = float(0.9); wood.aoNode = canopyAO(h).mul(ao).mul(nt.b.mul(0.7).add(0.45));

  if (S.bare) return { wood };
  const needle = kind === 'pine' || kind === 'spruce' || kind === 'juniper', leaf = new LeafMaterial({ side: THREE.DoubleSide }, needle ? 0.45 : 1.05, needle ? 0.03 : 0.06);
  leaf.positionNode = placeInstance('leaf', S.bend ?? 1);
  const m = texture(T[LEAF[kind] || kind], uv()), d = varying(attribute('aData', 'vec3')), dist = positionWorld.sub(cameraPosition).length();
  // wycięcie liścia w maskNode, nie w kolorze: od three.js r188 cień nie liczy koloru materiału bez przezroczystości
  leaf.maskNode = Fn(() => {
    const rag = noiseAt(uv().mul(vec2(7, 3.5)).add(d.y.mul(7))).b.sub(0.5).mul(smoothstep(8, 30, dist)).mul(1.5); // poszarpane brzegi z daleka
    return m.a.greaterThanEqual(mix(0.5, 0.36, smoothstep(5, 60, dist)).add(rag));
  })();
  leaf.colorNode = Fn(() => {
    const v = d.y.sub(0.5).mul(0.3).add(1), warm = mix(vec3(0.96, 1.0, 0.95), vec3(1.16, 1.02, 0.72), tint);
    return m.rgb.mul(v).mul(kind === 'juniper' ? warm.mul(vec3(0.82, 0.95, 1.05)) : warm).mul(d.x.mul(0.45).add(0.6));
  })();
  leaf.normalNode = flatNormal(); leaf.aoNode = canopyAO(h).mul(d.x);
  return { wood, leaf };
}

const CH = 24, NEAR = 126, HIGH = 160, SEE = 240; // bok kwadratu lasu, zasięg sadzenia i zasięg ścian lasu wokół łąki
export const KINDS = { pine: 3, birch: 3, oak: 3, spruce: 3, hazel: 3, beech: 2, aspen: 2, larch: 2, rowan: 2, juniper: 2, dead: 3 };
// siedliska: [gatunek, waga]
const SITES = [
  [['spruce', 46], ['pine', 16], ['dead', 9], ['larch', 14], ['birch', 9], ['rowan', 6]],
  [['pine', 48], ['birch', 12], ['juniper', 14], ['larch', 10], ['oak', 8], ['spruce', 8]],
  [['beech', 50], ['oak', 20], ['spruce', 10], ['aspen', 6], ['rowan', 8], ['dead', 6]],
  [['birch', 28], ['aspen', 32], ['pine', 14], ['rowan', 12], ['spruce', 8], ['dead', 6]],
];

const BOGSITE = [['dead', 40], ['birch', 34], ['aspen', 12], ['spruce', 14]]; // na bagnie
export function makeForest(T, scene, opt) {
  let RAD = NEAR; // gdy dron jest w górze, las sięga dalej
  let salt = 0; // rośnie po każdej wielkiej zmianie lasu
  const groups = new Map(), chunks = new Map(), fixed = new Map(); // fixed = las sprzed rozbudowy, zawsze ten sam
  const r = rng(2024), r2 = rng(4048), old = [], nearPath = firstPath;
  const free = (x, z, m) => nearPath(x, z) > m && trackDist(x, z) > m + 0.8 && houseDist(x, z) > 5.5 + m && Math.hypot(x - CAR.x, z - CAR.z) > 5;
  const taken = new Map(), key = (x, z) => ((x + 200) / 4 | 0) * 1000 + ((z + 200) / 4 | 0), ck = (x, z) => `${Math.floor(x / CH)},${Math.floor(z / CH)}`;
  const crowded = (x, z, d) => { const i = (x + 200) / 4 | 0, j = (z + 200) / 4 | 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const t of taken.get((i + a) * 1000 + j + b) || []) if (Math.hypot(t[0] - x, t[1] - z) < d) return true; return false; };
  const tree = (q, kind, x, z, s, solid) => ({ kind, v: q() * KINDS[kind] | 0, x, z, y: height(x, z), s, rot: q() * 6.283, tint: q(), ph: q(), lean: q.range(-0.03, 0.03), hit: solid ? (SPEC[kind].r || 0.3) * s * 1.25 + 0.22 : 0, live: true });
  const put = (kind, x, z, s, solid) => { const k = key(x, z); if (!taken.has(k)) taken.set(k, []); taken.get(k).push([x, z]); old.push(tree(r, kind, x, z, s, solid)); };
  for (let i = 0; i < 26000 * opt.trees; i++) {
    const x = r.range(-112, 165), z = r.range(-140, 140), d = forestDist(x, z), main = x < 20;
    if (d < 0.6 || d > (main ? 95 : 34)) continue;
    if (!free(x, z, 1.35) || crowded(x, z, d < 7 ? 2.6 : 3.1)) continue;
    const n = fbm(x * 0.035 + 7, z * 0.035, 3), q = r(); let kind;
    if (d < 9) kind = q < 0.36 ? 'oak' : q < 0.72 ? 'birch' : q < 0.85 ? 'pine' : 'spruce';
    else kind = n > 0.54 ? (q < 0.55 ? 'spruce' : q < 0.9 ? 'pine' : 'birch') : (q < 0.66 ? 'pine' : q < 0.82 ? 'birch' : q < 0.92 ? 'oak' : 'spruce');
    if (kind === 'spruce' && nearPath(x, z) < 3.6) kind = 'pine';
    if (kind === 'oak' && nearPath(x, z) < 2.6) kind = 'birch';
    put(kind, x, z, r.range(0.72, 1.14) * (d < 5 ? 0.8 : 1) * (kind === 'spruce' && r() < 0.35 ? r.range(0.18, 0.5) : 1), true);
  }
  for (let i = 0; i < 5200; i++) {
    const x = r.range(-95, 140), z = r.range(-115, 115), d = forestDist(x, z);
    if (d < -3 || d > 60) continue;
    if (r() > (d < 6 ? 0.55 : 0.07 + 0.16 * smooth(0.5, 0.65, fbm(x * 0.06, z * 0.06, 2)))) continue;
    if (!free(x, z, 1.9) || crowded(x, z, 1.5)) continue;
    put('hazel', x, z, r.range(0.45, 1.2), false);
  }
  // więcej gatunków także na skraju: część drzew zmienia gatunek, miejsca zostają
  const swap = { oak: ['beech', 0.4], birch: ['aspen', 0.35], pine: ['larch', 0.25], hazel: ['rowan', 0.16], spruce: ['dead', 0.07] };
  for (const t of old) { const [k, p] = swap[t.kind], q = r2(); if (q < p && forestDist(t.x, t.z) > 2) { t.kind = k; t.v = r2() * KINDS[k] | 0; if (k === 'rowan') t.s = r2.range(0.6, 1.1); t.hit = (SPEC[k].r) * t.s * 1.25 + 0.22; } }
  // samotna brzoza i dąb przy domku oraz krzewy na łące
  put('birch', 41.5, -19, 1, true); put('oak', 59, -23, 1.05, true); put('birch', 60, 2, 0.8, true); put('hazel', 44, -17.5, 0.9, false); put('hazel', 57.5, -9, 0.8, false);
  const inOld = (x, z) => { const d = forestDist(x, z); return x > -66 && x < 165 && Math.abs(z) < 140 && d <= (x < 20 ? 95 : 34); }, solids = [];
  for (const t of old) if (inOld(t.x, t.z) && !nearProp(t.x, t.z)) { const k = ck(t.x, t.z); if (!fixed.has(k)) fixed.set(k, []); fixed.get(k).push(t); if (t.hit) solids.push([t.x, t.z, t.hit]); }

  // --- kwadrat lasu: zawsze ten sam dla tych samych współrzędnych ---
  const wants = t => t.gate || pathDist(t.x, t.z) > (GAP[t.kind] || 1.45) * (t.low ? 0.75 : 1);
  function plant(cx, cz, full) {
    if (!full) { const all = fixed.get(`${cx},${cz}`); for (const t of all) t.live = true; return { all, dirty: false, full, x: (cx + 0.5) * CH, z: (cz + 0.5) * CH }; } // dalekie ściany lasu wokół łąki
    const q = rng((cx * 73856093) ^ (cz * 19349663) ^ (77 + salt * 7919)), all = [], X = cx * CH, Z = cz * CH, near = (x, z, m) => { for (const t of all) { const a = t.x - x, b = t.z - z; if (a * a + b * b < m * m) return true; } return false; }, depth = Math.hypot(X - GATE.x, Z - GATE.z), rot = 0.6 + 1.2 * smooth(40, 260, depth);
    const mid = !inOld(X, Z) || !inOld(X + CH, Z + CH) || !inOld(X, Z + CH) || !inOld(X + CH, Z);
    if (mid) for (let i = 0; i < 190 * opt.trees; i++) {
      const x = X + q.range(0.7, CH - 0.7), z = Z + q.range(0.7, CH - 0.7); if (inOld(x, z) || near(x, z, 3.05) || waterAt(x, z) > -0.10) continue;
      const bog = bogAt(x, z) > 0.12, n = fbm(x * 0.021 + 90 + salt * 5.7, z * 0.021 + 31, 2), site = bog ? BOGSITE : SITES[clamp((n - 0.3) * 10, 0, 3.99) | 0], sum = site.reduce((a, k) => a + k[1] * (k[0] === 'dead' ? rot : 1), 0); let w = q() * sum, kind = site[0][0];
      for (const k of site) { w -= k[1] * (k[0] === 'dead' ? rot : 1); if (w < 0) { kind = k[0]; break; } }
      all.push(tree(q, kind, x, z, q.range(0.72, 1.16) * (kind === 'spruce' && q() < 0.3 ? q.range(0.18, 0.5) : 1), kind !== 'juniper'));
    }
    if (mid) for (let i = 0; i < 55; i++) { const x = X + q() * CH, z = Z + q() * CH; if (inOld(x, z) || q() > 0.07 + 0.2 * smooth(0.5, 0.65, fbm(x * 0.06, z * 0.06, 2)) || near(x, z, 1.5) || waterAt(x, z) > -0.05) continue; all.push(tree(q, q() < 0.75 ? 'hazel' : 'rowan', x, z, q.range(0.45, 1.15), false)); }
    for (const [kind, f] of low) for (const t of f(q, X, Z, CH)) if (!near(t.x, t.z, 0.5)) all.push({ kind, low: true, y: height(t.x, t.z) - 0.02, tint: q(), ph: q(), lean: 0, hit: 0, live: true, rot: q() * 6.283, ...t });
    const c = { salt, all: [...(fixed.get(`${cx},${cz}`) || []), ...(extra.get(`${cx},${cz}`) || []), ...all], dirty: false, full, x: X + CH / 2, z: Z + CH / 2 }; for (const t of c.all) t.live = wants(t); return c;
  }
  const extra = new Map(); // dosadzone: gęstwiny na ścieżce i zarośnięty ślad
  const api = { busy: false }, low = new Map(); // paprocie i kamienie dokładane z ground.js

  // --- rysowanie: każda odmiana ma listę żywych drzew i trzy poziomy szczegółu ---
  const CAP = [320, 1000, 1500];
  function group(kind, v, parts, lod, cap) {
    const mk = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; }, pos = mk(), rot = mk();
    const meshes = parts.map(([g, m]) => { const q = instMesh(g, pos, rot, 0, m); scene.add(q); return q; }), id = `${kind}${v}`; if (!groups.has(id)) groups.set(id, { kind, list: [], lods: [] }); groups.get(id).lods[lod] = { pos, rot, meshes, cap, n: 0 };
  }
  let k = 0;
  for (const kind in KINDS) { const M = materials(T, kind); for (let v = 0; v < KINDS[kind]; v++, k++) for (let lod = 0; lod < 3; lod++) { const g = build(kind, 100 + k * 7, lod), p = []; if (g.wood.index.count) p.push([g.wood, M.wood]); if (g.leaf.index.count) p.push([g.leaf, M.leaf]); group(kind, v, p, lod, CAP[lod]); } }
  function addLow(kind, parts, gen, range) { parts.forEach((p, v) => { group(kind, v, [p], 0, 900); groups.get(`${kind}${v}`).range = range; }); low.set(kind, gen); }

  const last = V(1e6, 0, 0), D = opt.lod, active = []; let stale = true, warm = 3, tickNo = 0;
  function relist() { stale = false; active.length = 0; for (const g of groups.values()) g.list.length = 0; for (const c of chunks.values()) for (const t of c.all) if (t.live) { (t.g ??= groups.get(t.kind + t.v)).list.push(t); if (!t.low) active.push(t); } }
  function update(cam, force, hidden) {
    const cx = Math.floor(cam.x / CH), cz = Math.floor(cam.z / CH), n = Math.ceil(SEE / CH), todo = [];
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const id = `${cx + a},${cz + b}`, d = Math.hypot((cx + a + 0.5) * CH - cam.x, (cz + b + 0.5) * CH - cam.z); if (d > SEE || (d > RAD && !fixed.has(id))) continue; const c = chunks.get(id); if (!c || (!c.full && d < RAD)) todo.push([d, cx + a, cz + b, id]); }
    if (todo.length) { todo.sort((p, q) => p[0] - q[0]); for (const q of force ? todo : todo.slice(0, 1)) chunks.set(q[3], plant(q[1], q[2], q[0] < RAD)); stale = true; for (const [id, c] of chunks) if (Math.hypot(c.x - cam.x, c.z - cam.z) > (c.full && !fixed.has(id) ? RAD : SEE) + 40) chunks.delete(id); }
    if (!todo.length) { let n = 0; for (const [id, c] of chunks) if (c.full && c.salt !== salt && n < 2) { const [a, b] = id.split(',').map(Number); chunks.set(id, plant(a, b, true)); stale = true; n++; } }
    api.busy = todo.length > 0; // sadzenie kosztuje: w tej klatce mapa świata czeka
    // zmiana ścieżki: drzewa przybywają i znikają tylko tam, gdzie kamera nie patrzy
    let turn = tickNo++; if (hidden) for (const c of chunks.values()) if (c.dirty && turn++ % 24 === 0) { let left = false; for (const t of c.all) { const w = wants(t); if (w === t.live) continue; if (hidden(t.x, t.z)) { t.live = w; stale = true; } else left = true; } c.dirty = left; }
    if (!force && last.distanceTo(cam) < 2.5 && (!stale || api.busy || tickNo % 8)) return; // kilka kwadratów naraz = jedno przeliczenie
    if (stale && (force || !api.busy || tickNo % 8 === 0)) relist(); last.copy(cam); if (warm) warm--;
    for (const g of groups.values()) {
      for (const l of g.lods) l.n = 0; const m = SPEC[g.kind]?.bush ? 0.55 : 1, one = g.range, d0 = D[0] * m, d1 = D[1] * m, d2 = m < 1 ? 100 : 400, far = (one || d2) ** 2, q0 = d0 * d0, q1 = d1 * d1;
      for (const t of g.list) {
        const X = t.x - cam.x, Z = t.z - cam.z, d = X * X + Z * Z; if (d > far) continue; const l = g.lods[one || d < q0 ? 0 : d < q1 ? 1 : 2]; if (l.n >= l.cap) continue;
        const o = l.n++ * 4, p = l.pos.array, q = l.rot.array; p[o] = t.x; p[o + 1] = t.y - 0.03; p[o + 2] = t.z; p[o + 3] = t.s; q[o] = t.rot; q[o + 1] = t.tint; q[o + 2] = t.ph; q[o + 3] = t.lean;
      }
      if (warm) for (const l of g.lods) if (!l.n) { l.pos.array.set([cam.x, -90, cam.z, 0.01]); l.n = 1; } // pierwsze klatki kompilują shadery wszystkich gatunków
      for (const l of g.lods) { for (const a of [l.pos, l.rot]) { a.clearUpdateRanges(); if (l.n) { a.addUpdateRange(0, l.n * 4); a.needsUpdate = true; } } for (const q of l.meshes) { q.geometry.instanceCount = l.n; q.visible = l.n > 0; } }
    }
  }
  const at = (x, z) => chunks.get(ck(x, z));
  function around(x, z, m, f) { for (let a = Math.floor((x - m) / CH); a <= Math.floor((x + m) / CH); a++) for (let b = Math.floor((z - m) / CH); b <= Math.floor((z + m) / CH); b++) { const c = chunks.get(`${a},${b}`); if (c) for (const t of c.all) if (t.live && Math.abs(t.x - x) < m && Math.abs(t.z - z) < m) f(t); } }
  // czy między dwoma punktami nie stoi pień ani gęsty krzew
  function clear(ax, az, bx, bz, skip) {
    const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1; let ok = true;
    around((ax + bx) / 2, (az + bz) / 2, Math.sqrt(l2) / 2 + 3, o => { if (!ok || o === skip || o.low) return; const u = ((o.x - ax) * vx + (o.z - az) * vz) / l2, w = o.kind === 'hazel' ? 1.1 * o.s : o.kind === 'spruce' ? 2.4 * o.s : o.kind === 'juniper' ? 0.7 : 0.45; if (u > 0.05 && u < (w > 0.6 ? 1.15 : 0.98) && Math.hypot(ax + vx * u - o.x, az + vz * u - o.z) < w) ok = false; });
    return ok;
  }
  const touch = pts => { for (const p of pts) for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { const c = at(p[0] + a, p[1] + b); if (c) c.dirty = true; } };
  // krzew na zarośniętej ścieżce: pojawia się, gdy nikt nie patrzy
  const grow = (kind, x, z, s, gate) => { const t = tree(r2, kind, x, z, s, false), k = ck(x, z), c = chunks.get(k); t.gate = gate; t.live = false; if (!extra.has(k)) extra.set(k, []); extra.get(k).push(t); if (c?.full) { t.y = height(x, z); c.all.push(t); c.dirty = true; } };
  // gęstwina w poprzek ścieżki: kurtyna z leszczyny i jarzębiny, przez którą trzeba przejść
  const thicket = (x, z, ux, uz) => { for (let i = 0; i < 9; i++) { const v = (i - 4) * 0.62, u = (i % 2 ? 0.45 : -0.45); grow(i % 4 === 3 ? 'rowan' : 'hazel', x + ux * u - uz * v, z + uz * u + ux * v, r2.range(0.8, 1.15), true); } };
  // las się zmienia: te same miejsca, inne drzewa; bliskie kwadraty od razu, dalsze po dwa na klatkę
  function reseed(cam) { salt++; for (const [id, c] of chunks) if (c.full && Math.hypot(c.x - cam.x, c.z - cam.z) < 60) { const [a, b] = id.split(',').map(Number); chunks.set(id, plant(a, b, true)); } stale = true; }
  // siatka samego pnia (pierwsza rura w geometrii LOD0), potrzebna twarzom w korze
  const trunk = t => ({ geo: groups.get(t.kind + t.v).lods[0].meshes[0].geometry, seg: 18, rings: 27, bark: T[SPEC[t.kind].bark] });
  // oś i promień pnia na wysokości y nad ziemią, w świecie
  function axis(t, y) {
    const { geo, seg, rings } = trunk(t), p = geo.attributes.position, w = seg + 1, h = y / t.s; let i = 0; while (i < rings - 2 && p.getY((i + 1) * w) < h) i++;
    const c = [0, 0, 0]; for (const q of [i, i + 1]) { let x = 0, z = 0; for (let s = 0; s < seg; s++) { x += p.getX(q * w + s) / seg; z += p.getZ(q * w + s) / seg; } const k = clamp((h - p.getY(i * w)) / (p.getY((i + 1) * w) - p.getY(i * w))), f = q === i ? 1 - k : k; c[0] += x * f; c[1] += z * f; c[2] += Math.hypot(p.getX(q * w) - x, p.getZ(q * w) - z) * f; }
    const x = c[0] + h * t.lean, a = Math.cos(t.rot), b = Math.sin(t.rot); return [t.x + (x * a + c[1] * b) * t.s, t.z + (c[1] * a - x * b) * t.s, c[2] * t.s];
  }
  return Object.assign(api, { update, solids, trees: active, crowded, trunk, addLow, touch, grow, around, clear, axis, wide: on => { RAD = on ? HIGH : NEAR; }, thicket, reseed, groups, chunks });
}
