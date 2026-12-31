// Prawdziwy lis: chodzi, siada, nasłuchuje. Gdy zobaczy, że ktoś idzie w jego stronę, biegnie za najbliższe drzewo i znika.
// Bryła i nogi z odwrotnej kinematyki pochodzą z lisa z pokazu „SCP w celi”; tu ma jeden ogon i dochodzi galop.
import * as THREE from 'three/webgpu';
import { Fn, uniform, uniformArray, float, vec3, vec4, attribute, texture3D, positionLocal, normalLocal, positionWorld, mix, smoothstep, varying, instanceIndex, transformNormalToView, dot, mrt, int } from 'three/tsl';
import { cialo, ST, KOSCI, OKO } from './lis-cialo.js';
import { U, LeafMaterial, canopyAO } from './shading.js';
import { height, waterAt, forestDist } from './world.js';
import { rng, clamp, lerp, smooth } from './util.js';

const { sin, cos, PI, hypot, max, min, atan2, abs, sqrt, exp } = Math, st = PI / 180, NK = KOSCI.length, WE = 10, DLO = 0.44, G0 = ST.glo, ii = Object.fromEntries(KOSCI.map((k, i) => [k, i]));
/* macierze 3×4 kolumnami */
const mul = (A, B) => { const o = new Array(12); for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = A[r] * B[c * 3] + A[3 + r] * B[c * 3 + 1] + A[6 + r] * B[c * 3 + 2] + (c === 3 ? A[9 + r] : 0); return o; };
const pkt = (M, p) => [0, 1, 2].map(r => M[r] * p[0] + M[3 + r] * p[1] + M[6 + r] * p[2] + M[9 + r]), kie = (M, p) => [0, 1, 2].map(r => M[r] * p[0] + M[3 + r] * p[1] + M[6 + r] * p[2]);
const Rz = a => [cos(a), sin(a), 0, -sin(a), cos(a), 0, 0, 0, 1, 0, 0, 0], Ry = a => [cos(a), 0, -sin(a), 0, 1, 0, sin(a), 0, cos(a), 0, 0, 0], Rx = a => [1, 0, 0, 0, cos(a), sin(a), 0, -sin(a), cos(a), 0, 0, 0];
const wok = (p, q, R) => { const o = R.slice(); for (let r = 0; r < 3; r++) o[9 + r] = q[r] - (R[r] * p[0] + R[3 + r] * p[1] + R[6 + r] * p[2]); return o; };
const n3 = a => { const l = hypot(...a) || 1; return a.map(x => x / l); }, kr3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], od = (a, b) => a.map((x, i) => x - b[i]), dl = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), lus = (p, z) => [p[0], p[1], p[2] * z];
const uklad = d => { const x = n3(d), y = n3(kr3([0, 0, 1], x)), z = kr3(x, y); return [...x, ...y, ...z]; };
const kosc = (a, b, A, B) => { const F = uklad(od(b, a)), G = uklad(od(B, A)), R = new Array(12).fill(0); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) R[c * 3 + r] += G[k * 3 + r] * F[k * 3 + c]; return wok(a, A, R); };
function staw(A, C, l1, l2, bieg) { const v = od(C, A); let d = hypot(...v); const D = v.map(x => x / (d || 1)); d = clamp(d, abs(l1 - l2) + .001, l1 + l2 - .0005); const x = (l1 * l1 + d * d - l2 * l2) / (2 * d), h = sqrt(max(0, l1 * l1 - x * x)), q = bieg[0] * D[0] + bieg[1] * D[1] + bieg[2] * D[2], p = n3(bieg.map((g, i) => g - D[i] * q)); return { E: A.map((a, i) => a + D[i] * x + p[i] * h), C: A.map((a, i) => a + D[i] * d) }; }
const POZY = {
  stoi: { px: -.20, py: .345, a0: 0, a1: 0, a2: 0, a3: 0, fx: .120, fz: .050, fp: 0, hx: -.204, hz: .054, hp: 0, bie: 0 },
  siedzi: { px: -.135, py: .112, a0: 47 * st, a1: -4 * st, a2: -9 * st, a3: 4 * st, fx: .122, fz: .040, fp: 0, hx: .018, hz: .082, hp: 64 * st, bie: .5 },
};

/* barwy futra: rudy grzbiet, biały podbródek, pierś i koniec ogona, czarne skarpety i tyły uszu */
const mx = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), gl = smooth;
function bGlowa(h) {
  const az = abs(h[2]); let c = mx([.50, .155, .032], [.40, .115, .026], gl(.02, .045, h[1])); const pol = gl(.010, .032, az) * gl(.02, -.018, h[1] + .10 * (h[0] - .03));
  let bi = gl(0, -.011, h[1] + .030 * gl(.10, .02, h[0]) - .30 * max(az - .018, 0)); bi = max(bi, gl(-.012, -.019, h[1]), pol * .9); c = mx(c, [.74, .70, .63], bi * gl(-.03, 0, h[0] + .03 * bi));
  const pas = gl(.0065, .002, abs(h[1] - (.0045 - .16 * (h[0] - .075)))) * gl(.074, .084, h[0]) * gl(.125, .112, h[0]) * gl(.004, .010, az); c = mx(c, [.050, .032, .024], pas * .75); return mx(c, [.36, .13, .05], gl(.10, .13, h[0]) * gl(-.012, -.004, h[1]) * .5);
}
function barwa(p, rod) {
  const h = od(p, G0); if (rod > 1.5) return [.55, .40, .30]; if (rod > .5) return mx([.36, .11, .03], [.024, .019, .017], gl(.045, .066, h[1]));
  if (h[0] > .1335) return [.014, .012, .012]; if (h[0] > -.045 && h[1] > -.075) { const g = bGlowa(h), m = gl(-.045, -.010, h[0] + .25 * (h[1] + .02)), s = mx([.45, .135, .030], [.76, .72, .66], gl(-.020, -.045, h[1] - .55 * h[0])); return mx(s, g, m); }
  let c = mx([.54, .185, .048], [.37, .098, .022], gl(.33, .42, p[1])); c = mx(c, [.62, .27, .10], gl(.34, .29, p[1]) * .6); const az = abs(p[2]); let br = gl(.292, .262, p[1] + .10 * az) * gl(-.25, -.20, p[0]) * lerp(1, gl(.050, .030, az), gl(-.05, -.12, p[0])); br = max(br, gl(.115, .165, p[0] - .1925 * (p[1] - .33)) * gl(.40, .33, p[1] - .55 * (p[0] - .14)) * gl(.052, .034, az)); c = mx(c, [.92, .88, .81], br);
  if (p[1] < .275) { const f = p[0] > 0, n = f ? gl(.235, .150, p[1]) : gl(.175, .115, p[1] - .25 * max(p[0] + .19, 0)), r = mx([.46, .145, .034], [.62, .32, .14], gl(.035, .022, az) * .6); c = mx(c, r, f ? gl(.268, .245, p[1]) : gl(.262, .235, p[1])); c = mx(c, [.026, .020, .018], n * (f ? 1 : .92)); } return c;
}
const grub = u => lerp(.021, .057, gl(0, .40, u)) * (1 - .16 * gl(.62, .88, u)) * sqrt(max(1 - (max(u - .62, 0) / .38) ** 2, 0));

function siatka() {
  const c = cialo(), n = c.v.length / 19, P = [], N = [], C = [], K = [], W = [], B = [], I = [...c.I];
  for (let i = 0; i < n; i++) { const o = i * 19, v = c.v, p = [v[o], v[o + 1], v[o + 2]]; P.push(...p); N.push(v[o + 3], v[o + 4], v[o + 5]); C.push(v[o + 6], v[o + 7], v[o + 8], v[o + 9]); for (let k = 0; k < 4; k++) { K.push(v[o + 10 + k]); W.push(v[o + 14 + k]); } B.push(...barwa(p, v[o + 18])); }
  const dod = (p, m, com, d, k, w, b) => { P.push(...p); N.push(...m); C.push(...com, d); K.push(k[0], k[1] ?? 0, 0, 0); W.push(w[0], w[1] ?? 0, 0, 0); B.push(...b); };
  // oczy: bursztynowe, ze źrenicą
  for (const z of [1, -1]) { const b0 = P.length / 3, o = [OKO.os[0], OKO.os[1], OKO.os[2] * z], c0 = [G0[0] + OKO.c[0], G0[1] + OKO.c[1], OKO.c[2] * z]; for (let j = 0; j <= 8; j++) for (let i = 0; i <= 12; i++) { const f = i / 12 * 2 * PI, h = j / 8 * PI, d = [cos(h), sin(h) * cos(f), sin(h) * sin(f)], q = d[0] * o[0] + d[1] * o[1] + d[2] * o[2]; dod(c0.map((v, r) => v + d[r] * OKO.r * 1.03), d, [0, 0, 0], 0, [ii.glo], [1], q > .93 ? [.004, .004, .004] : q > .55 ? [.62, .27, .03] : [.05, .03, .02]); } for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) { const a = b0 + j * 13 + i; I.push(a, a + 13, a + 1, a + 1, a + 13, a + 14); } }
  // ogon: rura w spoczynku leży wzdłuż +x, każdy węzeł krzywej to osobna kość
  const b0 = P.length / 3, NU = 24, NA = 12; for (let i = 0; i <= NU; i++) for (let j = 0; j <= NA; j++) { const u = i / NU, a = j / NA * 2 * PI, R = grub(u), r = R * .36 + .0015, x = u * (WE - 1), k = min(WE - 2, x | 0), f = x - k, m = n3([-(grub(min(u + .02, 1)) - grub(max(u - .02, 0))) / (.04 * DLO) * .8, cos(a), sin(a)]), low = gl(.2, -.8, cos(a)); let c = mx([.47, .150, .034], [.56, .22, .065], low); c = mx(c, [.10, .055, .032], .2 * gl(.08, .3, u) * gl(.86, .6, u)); c = mx(c, [.80, .77, .71], gl(.80, .86, u)); dod([u * DLO, cos(a) * r, sin(a) * r], m, [1, 0, 0], R * .64 + .004, [NK + k, NK + k + 1], [1 - f, f], c); }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NA; j++) { const a = b0 + i * (NA + 1) + j, b = a + NA + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.InstancedBufferGeometry(), F = (nm, a, k) => g.setAttribute(nm, new THREE.Float32BufferAttribute(a, k)); F('position', P, 3); F('normal', N, 3); F('aC', C, 4); F('aK', K, 4); F('aW', W, 4); F('color', B, 3); g.setIndex(I); return g;
}
/* wzór włosów: odległość do najbliższego z losowych punktów i jego liczba; powtarza się co 16 komórek */
function wzor() {
  const N = 48, K = 12, r = rng(5), P = new Float32Array(K * K * K * 4).map(() => r()), d = new Uint8Array(N * N * N * 4); let o = 0;
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) / 4, y = (j + .5) / 4, q = (k + .5) / 4, a = x | 0, b = y | 0, c = q | 0; let m = 9, v = 0; for (let n = 0; n < 27; n++) { const u = a + n % 3 - 1, w = b + ((n / 3) | 0) % 3 - 1, e = c + ((n / 9) | 0) - 1, h = (((u + K) % K) + K * (((w + K) % K) + K * ((e + K) % K))) * 4, s = (u + P[h] - x) ** 2 + (w + P[h + 1] - y) ** 2 + (e + P[h + 2] - q) ** 2; if (s < m) { m = s; v = P[h + 3]; } } d[o++] = min(255, sqrt(m) * 255); d[o++] = v * 255; o += 2; }
  const t = new THREE.Data3DTexture(d, N, N, N); t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export function makeFox(scene, forest, audio) {
  const NB = NK + WE, vecs = Array.from({ length: NB * 3 }, () => new THREE.Vector4()), B = uniformArray(vecs, 'vec4'), LAY = 12, geo = siatka(); geo.instanceCount = LAY;
  const clip = uniform(new THREE.Vector4(0, 0, 0, 1)), move = uniform(new THREE.Vector3()), m = new LeafMaterial({ side: THREE.DoubleSide }, 0.35, 0.04), t = float(instanceIndex).div(LAY - 1), tv = varying(t), aC = attribute('aC', 'vec4'), rest = varying(attribute('position', 'vec3')), len = varying(aC.w), col = varying(attribute('color', 'vec3'));
  m.positionNode = Fn(() => {
    const k = attribute('aK', 'vec4'), w = attribute('aW', 'vec4'), X = vec4(0).toVar(), Y = vec4(0).toVar(), Z = vec4(0).toVar(); for (const c of ['x', 'y', 'z', 'w']) { const i = int(k[c].add(0.5)).mul(3); X.addAssign(B.element(i).mul(w[c])); Y.addAssign(B.element(i.add(1)).mul(w[c])); Z.addAssign(B.element(i.add(2)).mul(w[c])); }
    const p = vec4(attribute('position', 'vec3'), 1), n = attribute('normal', 'vec3'), s = aC.xyz, rot = v => vec3(dot(X.xyz, v), dot(Y.xyz, v), dot(Z.xyz, v)), P = vec3(dot(X, p), dot(Y, p), dot(Z, p)), Nn = rot(n).normalize().toVar(), S = rot(s).toVar(), l = aC.w;
    normalLocal.assign(Nn.add(S.mul(0.25).mul(t)).normalize()); return P.add(Nn.mul(l).mul(t).mul(float(1).sub(t.mul(0.32)))).add(S.mul(0.92).add(vec3(0, -0.18, 0)).mul(l).mul(t).mul(t).mul(0.85));
  })();
  const W3 = wzor(), hair = texture3D(W3, rest.div(0.0215)), tuft = texture3D(W3, rest.div(0.093).add(0.37));
  m.colorNode = Fn(() => {
    dot(positionWorld, clip.xyz).greaterThan(clip.w).discard(); // zniknięcie: za pniem ciało już nie wychodzi z drugiej strony
    const L = hair.g.mul(0.42).add(0.58).mul(smoothstep(0.25, 0.9, tuft.r).mul(-0.3).add(1)), q = tv.div(L), r = mix(0.72, 0.18, q); tv.greaterThan(0.04).and(hair.r.greaterThan(r).or(q.greaterThan(1))).discard();
    return col.mul(hair.g.mul(0.4).add(0.8)).mul(mix(0.42, 1.12, tv.max(smoothstep(0.004, 0.001, len))));
  })();
  m.normalNode = transformNormalToView(varying(normalLocal)).normalize(); m.aoNode = canopyAO(0.4).mul(mix(0.35, 1, tv));
  m.mrtNode = mrt({ velocity: Fn(() => { const a = U.vp.mul(vec4(positionWorld, 1)), b = U.vpOld.mul(vec4(positionWorld.sub(move), 1)); return vec4(a.xy.div(a.w).sub(b.xy.div(b.w)), 0, 1); })() });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.layers.set(1); mesh.visible = true; scene.add(mesh);

  const r = rng(Date.now() & 0xffff), s = { x: 0, y: -80, z: 0, kat: 0, v: 0, sk: 0, faz: 0, w: 0, gy: 0, gp: 0, state: 'brak', t: 0, wait: 12, goal: null, tree: null, side: 1, runs: 0, lag: 0 }, M = KOSCI.map(() => Rz(0)); let frames = 0, time = 0, step = 0;
  function pose(dt, eye) {
    time += dt; const sit = s.state === 'siedzi' ? 1 : 0; s.w += (sit - s.w) * (1 - exp(-dt * 3.2)); const p = {}; for (const k in POZY.stoi) p[k] = lerp(POZY.stoi[k], POZY.siedzi[k], s.w);
    const go = min(1, s.v / .25) * gl(.35, .05, s.w), R = gl(1.1, 3.2, s.v), LC = lerp(.43, 1.35, R), POD = lerp(.64, .32, R), S = LC * POD / 2, up = lerp(.042, .10, R); s.faz += s.v / LC * dt; const f = s.faz * 2 * PI, br = sin(time * 1.55);
    p.py += go * (.0055 * cos(f * 2 + .6) * (1 - R) + R * (.022 * sin(f + 2.2) - .018)) + .0012 * br; const bio = go * .035 * sin(f) * (1 - R), flex = go * R * .13 * sin(f + .5);
    M[0] = wok(ST.mied, [p.px, p.py, 0], mul(Ry(bio), Rz(p.a0 + go * .018 * sin(f * 2) * (1 - R) + go * R * .07 * sin(f + 1.1)))); M[1] = mul(M[0], wok(ST.grz, ST.grz, mul(Ry(-bio), Rz(p.a1 - flex)))); M[2] = mul(M[1], wok(ST.kla, ST.kla, mul(Ry(-bio * .8), Rz(p.a2 + flex * .55))));
    const q0 = pkt(M[2], ST.glo), lx = eye[0] - s.x, lz = eye[2] - s.z, kx = lx * cos(s.kat) - lz * sin(s.kat) - q0[0], kz = lx * sin(s.kat) + lz * cos(s.kat), ky = eye[1] - s.y - q0[1], pat = atan2(-kz, kx), wide = s.state === 'czujny' ? 1.35 : .5, look = s.state === 'ucieka' ? 0 : abs(pat) < 2.4 ? clamp(pat, -wide, wide) : 0, e = 1 - exp(-dt * (s.state === 'czujny' ? 9 : 3));
    s.gy += (look - s.gy) * e; s.gp += ((s.state === 'ucieka' ? -.1 : clamp(atan2(ky, hypot(kx, kz)), -.4, .5)) - s.gp) * e;
    M[3] = mul(M[2], wok(ST.szy, ST.szy, mul(Ry(s.gy * .45), Rz(p.a3 + s.gp * .25 - go * .22 - R * .35 * go)))); M[4] = wok(G0, pkt(M[3], G0), mul(Ry(s.gy), Rz(s.gp - .06))); const lay = s.state === 'ucieka' ? .5 : 0;
    for (const [i, z] of [[5, 1], [6, -1]]) { const b = [G0[0] + .010, G0[1] + .036, .030 * z]; M[i] = mul(M[4], wok(b, b, mul(Ry(.05 * sin(time * .9 + z) + lay * z * .3), Rz(.03 * sin(time * 1.3 + z * 2) + lay)))); }
    const leg = fa => { let u = (s.faz + fa) % 1; if (u < 0) u++; if (u < POD) return [lerp(S, -S, u / POD) * go, 0, 0]; const t = (u - POD) / (1 - POD), g = t * t * (3 - 2 * t); return [lerp(-S, S, g) * go, sin(t * PI) * up * go, sin(min(1, t * 1.25) * PI) * go]; };
    for (const [z, L, ft, ff] of [[1, 'L', 0, lerp(.25, .44, R)], [-1, 'P', lerp(.5, .10, R), lerp(.75, .55, R)]]) {
      { const [dx, dy, zg] = leg(ff), P = [p.fx + dx, .026 + dy, p.fz * z], Q = Rz(p.fp - zg * 1.05), C = kie(Q, od(lus(ST.W, z), lus(ST.P, z))).map((v, i) => v + P[i]), A = pkt(M[2], lus(ST.S, z)), q = staw(A, C, dl(ST.S, ST.E), dl(ST.E, ST.W), [-1, .18 * p.bie, .22 * z]); M[ii['F' + L + '0']] = kosc(lus(ST.S, z), lus(ST.E, z), A, q.E); M[ii['F' + L + '1']] = kosc(lus(ST.E, z), lus(ST.W, z), q.E, q.C); M[ii['F' + L + '2']] = wok(lus(ST.W, z), q.C, Q); M[ii['F' + L + '3']] = wok(lus(ST.P, z), pkt(M[ii['F' + L + '2']], lus(ST.P, z)), Rz(-zg * .55)); }
      { const [dx, dy, zg] = leg(ft), P = [p.hx + dx, .024 - .010 * p.bie + dy, p.hz * z], Q = Rz(p.hp - zg * .75 - go * max(0, -dx / S) * .30), C = kie(Q, od(lus(ST.C, z), lus(ST.M, z))).map((v, i) => v + P[i]), A = pkt(M[0], lus(ST.H, z)), q = staw(A, C, dl(ST.H, ST.K), dl(ST.K, ST.C), [1, .25 - .3 * p.bie * p.bie, z * (.08 + 1.15 * p.bie * p.bie)]); M[ii['T' + L + '0']] = kosc(lus(ST.H, z), lus(ST.K, z), A, q.E); M[ii['T' + L + '1']] = kosc(lus(ST.K, z), lus(ST.C, z), q.E, q.C); M[ii['T' + L + '2']] = wok(lus(ST.C, z), q.C, Q); M[ii['T' + L + '3']] = wok(lus(ST.M, z), pkt(M[ii['T' + L + '2']], lus(ST.M, z)), Rz(-zg * .5)); }
    }
    // ogon wlecze się za skrętem, w biegu wyprostowany, przy siedzeniu owija łapy
    s.lag += (s.sk - s.lag) * (1 - exp(-dt * 3)); const c = cos(s.kat), z = sin(s.kat), sl = atan2(height(s.x + c * .3, s.z - z * .3) - height(s.x - c * .3, s.z + z * .3), .6), SW = mul([c, 0, -z, 0, 1, 0, z, 0, c, s.x, s.y, s.z], Rz(sl * (1 - s.w * .7))), out = [], root = pkt(M[0], ST.og), h = DLO / (WE - 1); let q = root, bk = [0, 0, 1];
    for (let j = 0; j < WE; j++) { const u = j / (WE - 1), sway = sin(time * 1.1 - u * 2.4) * .16 * u * (1 - R) + sin(f - u * 2) * .10 * u * go + s.lag * .30 * u, run = [-1, -.30 + .55 * u * u + R * (.28 - .3 * u) + .10 * sin(f * 2 - u * 3) * go, sway], si = [-.55 + 1.5 * u, max(-.55 + .55 * u * 1.6, -.5), .75 * sin(u * 2.4) + .2], d = n3(run.map((v, i) => lerp(v, si[i], s.w))), n = n3(kr3(bk, d)), b = kr3(d, n); bk = b; const x = j * h; out.push([...d, ...n, ...b, q[0] - d[0] * x, q[1] - d[1] * x, q[2] - d[2] * x]); q = [q[0] + d[0] * h, max(q[1] + d[1] * h, .05), q[2] + d[2] * h]; }
    [...M, ...out].forEach((m0, i) => { const a = mul(SW, m0); for (let k = 0; k < 3; k++) vecs[i * 3 + k].set(a[k], a[3 + k], a[6 + k], a[9 + k]); });
  }
  const turnTo = (dt, x, z, v, rate) => { const dx = x - s.x, dz = z - s.z; let a = atan2(-dz, dx) - s.kat; a = atan2(sin(a), cos(a)); s.sk += (clamp(a * 4, -rate, rate) - s.sk) * (1 - exp(-dt * 9)); s.v += (v * clamp(1.2 - abs(a) * .6, .25, 1) - s.v) * (1 - exp(-dt * 5)); return hypot(dx, dz); };
  function spawn(pl, hidden) { for (let i = 0; i < 40; i++) { const a = r() * 6.283, d = r.range(17, 32), x = pl.x + cos(a) * d, z = pl.z + sin(a) * d; if (forestDist(x, z) < 4 || waterAt(x, z) > -.05 || !hidden(x, z)) continue; let ok = true; forest.around(x, z, 1.4, t => { if (t.hit || t.kind === 'hazel') ok = false; }); if (!ok) continue; Object.assign(s, { x, z, y: height(x, z), kat: r() * 6.283, v: 0, state: r() < .5 ? 'siedzi' : 'stoi', t: r.range(5, 12), goal: null }); s.w = s.state === 'siedzi' ? 1 : 0; clip.value.set(0, 0, 0, 1); return true; } return false; }
  // najbliższe drzewo, za którym da się schować
  function shelter(pl) { let best = null, bd = 1e9; forest.around(s.x, s.z, 14, t => { if (t.hit < .42 || t.kind === 'juniper') return; const d = hypot(t.x - s.x, t.z - s.z), away = hypot(t.x - pl.x, t.z - pl.z); if (away < 5 || d < 1) return; const c = d + max(0, 9 - away); if (c < bd) { bd = c; best = t; } }); return best; }
  s.update = (dt, pl, hidden) => {
    if (frames++ < 3) { pose(dt, [0, 0, 0]); return; }
    if (s.state === 'brak') { mesh.visible = false; if (pl.active && (s.wait -= dt) < 0) { s.wait = spawn(pl, hidden) ? 0 : 1.5; } return; }
    const ox = s.x, oy = s.y, oz = s.z, dx = s.x - pl.x, dz = s.z - pl.z, d = hypot(dx, dz) || 1, sp = hypot(pl.vx, pl.vz), toward = sp > .6 && (pl.vx * dx + pl.vz * dz) / (sp * d) > .72; s.t -= dt; mesh.visible = true;
    if (s.state === 'ucieka') {
      const T = s.tree, R = (T.hit - .22) / 1.25, ax = (T.x - pl.x), az = (T.z - pl.z), l = hypot(ax, az) || 1, ux = ax / l, uz = az / l, nx = -uz * s.side, nz = ux * s.side, back = R + .55; // n = kierunek biegu za pniem
      if (s.leg === 0) { const gx = T.x + ux * back - nx * 1.5, gz = T.z + uz * back - nz * 1.5; if (turnTo(dt, gx, gz, 5.4, 6) < .7 || (s.stuck += dt) > 5) s.leg = 1; }
      else { turnTo(dt, T.x + ux * back + nx * 3, T.z + uz * back + nz * 3, 4.8, 9); clip.value.set(nx, 0, nz, T.x * nx + T.z * nz + .02); if ((s.x - T.x) * nx + (s.z - T.z) * nz > .85 || (s.stuck += dt) > 8) { s.state = 'brak'; s.wait = r.range(35, 80); s.runs++; mesh.visible = false; return; } }
      if ((step -= dt) < 0) { step = .13; audio.rustle(s.x, s.y, s.z, .7); }
    } else {
      if (s.state !== 'czujny' && ((toward && d < 21) || d < 8)) { s.state = 'czujny'; s.t = .55; }
      if (s.state === 'czujny') { s.v *= exp(-dt * 8); s.sk *= exp(-dt * 8); if (s.t < 0) { if (!toward && d > 9) { s.state = 'stoi'; s.t = 3; } else { s.tree = shelter(pl); if (s.tree) { const ax = s.tree.x - pl.x, az = s.tree.z - pl.z; s.side = (s.x - s.tree.x) * -az + (s.z - s.tree.z) * ax > 0 ? -1 : 1; s.state = 'ucieka'; s.leg = 0; s.stuck = 0; } else if (hidden(s.x, s.z)) { s.state = 'brak'; s.wait = 20; return; } else s.t = .3; } } }
      else if (s.state === 'idzie') { if (turnTo(dt, s.goal[0], s.goal[1], .55, 2) < .4 || s.t < 0) { s.state = r() < .5 ? 'siedzi' : 'stoi'; s.t = r.range(5, 13); } if ((step -= dt) < 0) { step = .5; audio.rustle(s.x, s.y, s.z, .22); } }
      else { s.v *= exp(-dt * 6); s.sk *= exp(-dt * 6); if (s.t < 0 && s.w < .1 || s.t < -1.5) { for (let i = 0; i < 12; i++) { const a = r() * 6.283, x = s.x + cos(a) * 5, z = s.z + sin(a) * 5; let ok = waterAt(x, z) < -.05 && forestDist(x, z) > 2; forest.around((x + s.x) / 2, (z + s.z) / 2, 3, t => { const u = ((t.x - s.x) * (x - s.x) + (t.z - s.z) * (z - s.z)) / 25; if (t.hit && u > 0 && u < 1.1 && hypot(s.x + (x - s.x) * u - t.x, s.z + (z - s.z) * u - t.z) < t.hit + .15) ok = false; }); if (ok) { s.goal = [x, z]; s.state = 'idzie'; s.t = 14; break; } } if (s.state !== 'idzie') s.t = 3; } else if (s.t < 0 && s.state === 'siedzi') s.state = 'stoi'; }
      if (d > 60 && hidden(s.x, s.z)) { s.state = 'brak'; s.wait = r.range(6, 20); return; }
    }
    s.kat += s.sk * dt; s.x += cos(s.kat) * s.v * dt; s.z -= sin(s.kat) * s.v * dt; forest.around(s.x, s.z, 1, t => { if (!t.hit) return; const R = (t.hit - .22) / 1.25 + .14, a = s.x - t.x, b = s.z - t.z, q = hypot(a, b); if (q < R && q > 1e-3) { s.x = t.x + a / q * R; s.z = t.z + b / q * R; } }); s.y += (height(s.x, s.z) - s.y) * min(1, dt * 14);
    move.value.set(s.x - ox, s.y - oy, s.z - oz); pose(dt, [pl.x, pl.y + 1.5, pl.z]);
  };
  s.spawn = spawn; s.pose = pose; s.mesh = mesh; s.clip = clip; return s;
}
