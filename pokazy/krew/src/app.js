import { obraz } from './obraz.js';
import { R, L, pred } from './ruch.js';
import { t, JEZ, zmien } from './jezyk.js';
import { osocze, obrot } from './osocze.js';
const $ = (i) => document.getElementById(i), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2;
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const KJ = 'gameLab.pokazy.krew.jakosc'; let jz = 'auto'; try { const q = localStorage.getItem(KJ); if (['auto', 'high', 'low'].includes(q)) jz = q; } catch {}

/* rytm serca: 70 uderzeń na minutę w prawdziwym tempie. Fala: szybki wzrost, spadek i mała druga fala po zamknięciu zastawki */
const UD = 70, fala = (f) => .50 + 1.45 * Math.exp(-(((f - .17) / (f < .17 ? .06 : .13)) ** 2)) + .34 * Math.exp(-(((f - .50) / .085) ** 2)); let sr = 0; for (let i = 0; i < 400; i++) sr += fala(i / 400) / 400;
const S = { widok: 'prad', rytm: true, podpisy: true, pauza: false, wol: 40, ty: 0, pi: 0, zo: 1, cel: { ty: 0, pi: 0, zo: 1 }, s: 40, sx: 0, tz: 0, f: 0, st: null, przej: 1, od: null };
let G, W, czeka = false, dlug = 0, kl = 0, sk = 1, sr_ = 16;
const BC = [9 / 70, 5 / 41, 7 / 83, 4 / 47], faz = () => [S.s / 70 % TAU, S.s / 41 % TAU, S.s / 83 % TAU, S.s / 47 % TAU];
const gie = (x, f) => [9 * Math.sin(x / 70 + f[0]) + 5 * Math.sin(x / 41 + f[1]), 7 * Math.sin(x / 83 + f[2]) + 4 * Math.sin(x / 47 + f[3])], gid = (x, f) => [BC[0] * Math.cos(x / 70 + f[0]) + BC[1] * Math.cos(x / 41 + f[1]), BC[2] * Math.cos(x / 83 + f[2]) + BC[3] * Math.cos(x / 47 + f[3])];

/* poza kamery w układzie naczynia: miejsce (dx od osi odniesienia, y, z), kierunek, kąt widzenia, ostrość */
const NE = () => { const b = S.st.b; return { x: b[0], y: b[1], z: b[2], r: b[3], f: Math.atan2(b[2], b[1]) }; };
function poza() {
  const kat = (yaw, pit, up) => { const cp = Math.cos(pit); return up(cp * Math.cos(yaw), cp * Math.sin(yaw), Math.sin(pit)); };
  if (S.widok === 'prad') { const d = kat(.36 + S.ty, -.12 + S.pi, (a, b, c) => [a, c, b]); return { p: [0, 4, -11], d, fov: 70 / S.zo, ostro: 17, ap: .045, kl: 0, sw: 0 }; }
  if (S.widok === 'sciana') { const n = NE(), dl = 23 / S.zo, a = 2.62 + S.ty, e = clamp(.30 + S.pi, .04, 1.25), r = [Math.cos(n.f), Math.sin(n.f)], u = [-r[1], r[0]], cx = Math.cos(a) * Math.cos(e) * dl, cu = Math.sin(a) * Math.cos(e) * dl, cr = Math.sin(e) * dl; let y = n.y - r[0] * cr + u[0] * cu, z = n.z - r[1] * cr + u[1] * cu; const m = Math.hypot(y, z), g = R - 3.4; if (m > g) { y *= g / m; z *= g / m; } const c = [n.y - r[0] * .5, n.z - r[1] * .5], d = norm([-cx, c[0] - y, c[1] - z]); return { p: [cx, y, z], d, fov: 50, ostro: Math.max(6, Math.hypot(cx, c[0] - y, c[1] - z) - n.r * .75), ap: .050, kl: 0, sw: 1.1, przy: n.x }; }
  const dl = 74 / S.zo, a = -1.22 + S.ty, e = clamp(.16 + S.pi, -.6, .8), p = [Math.cos(a) * Math.cos(e) * dl, Math.sin(e) * dl, -Math.sin(a) * Math.cos(e) * dl]; return { p, d: norm(p.map((v) => -v)), fov: 46, ostro: dl - 9, ap: .030, kl: 1.02, sw: 0 };
}
function macierz(d, fov, n, fa) {
  const r = norm(cross(d, [0, 1, 0])), u = cross(r, d), h = Math.tan(fov * Math.PI / 360) * Math.max(1, .80 / (innerWidth / innerHeight)), w = h * innerWidth / innerHeight;
  const V = [r[0], u[0], -d[0], 0, r[1], u[1], -d[1], 0, r[2], u[2], -d[2], 0, 0, 0, 0, 1], P = [1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -(fa + n) / (fa - n), -1, 0, 0, -2 * fa * n / (fa - n), 0], vp = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) vp[j * 4 + i] += P[k * 4 + i] * V[j * 4 + k];
  return { r, u, w, h, vp };
}
/* osocze: kamera wolno płynie przed siebie między białkami, 1 jednostka = 1 nm */
let O = null, danO = null; const daneOs = () => (danO ||= fetch(new URL('../dane/bialka.bin', import.meta.url)).then((r) => { if (!r.ok) throw new Error('bialka.bin ' + r.status); return r.arrayBuffer(); }));
async function otworzOs() {
  if (O) return; const b = await daneOs(); G.wczytaj(b); const h = Math.tan(25 * Math.PI / 180) * Math.max(1, .80 / (innerWidth / innerHeight)), w = h * innerWidth / innerHeight, pion = innerWidth < innerHeight, m = (a, b, d) => [a * w * d, b * h * d, -d];
  O = osocze(pion ? [[0, m(-.42, .47, 36), 0], [1, m(.42, .15, 41), 0], [2, m(-.08, -.10, 63), 1.0]] : [[0, m(-.46, .20, 33), 0], [1, m(.44, .16, 38), 0], [2, m(0, .10, 66), 1.12]]);
}
function kadrOs() {
  const cp = Math.cos(S.pi), d = [Math.sin(S.ty) * cp, Math.sin(S.pi), -Math.cos(S.ty) * cp], q = { fov: 50 / S.zo, ostro: 37 }, { r, u, w, h, vp } = macierz(d, q.fov, .6, 420); S.q = q;
  return { os: 1, vp, c: [0, 0, 0], t: S.tz, k3: [...r, ...u, ...d.map((v) => -v)], tan: [w, h], sw: norm([-.52, .74, .16]), ostro: q.ostro, ap: .030, jas: 1.04, bl: (jz === 'low' ? .6 : 1) * Math.sqrt(S.zo), sx2: Math.hypot(1, 1 / w), sy2: Math.hypot(1, 1 / h), h };
}
function kadr() {
  if (S.widok === 'osocze') return kadrOs();
  let q = poza(); if (S.widok === 'sciana') { let d = q.przy - S.s % L; d -= L * Math.round(d / L); S.s += d; }   /* kamera jedzie z neutrofilem */
  if (S.przej < 1 && S.od) { const k = S.przej * S.przej * (3 - 2 * S.przej), o = S.od; q = { ...q, p: q.p.map((v, i) => mix(o.p[i], v, k)), d: norm(q.d.map((v, i) => mix(o.d[i], v, k))), fov: mix(o.fov, q.fov, k), ostro: mix(o.ostro, q.ostro, k), ap: mix(o.ap, q.ap, k), sw: mix(o.sw, q.sw, k) }; }
  S.q = q; const f = faz(), g = gie(q.p[0], f), b = gid(q.p[0], f), c = [q.p[0], q.p[1] * S.pu + g[0], q.p[2] * S.pu + g[1]], d = norm([q.d[0], q.d[1] + b[0] * q.d[0], q.d[2] + b[1] * q.d[0]]);
  const { r, u, w, h, vp } = macierz(d, q.fov, S.widok === 'bok' ? 4 : .6, 420);
  const ka = 1.475, sx = ((S.s % L) + L) % L;
  return { vp, c, f, t: S.tz, pu: S.pu, L, sx, sw_: S.s % 9728, dx: S.s % 1.5, bok: q.kl > 0 ? 1 : 0, ciecie: q.kl > 0 ? 7.5 : 0, kl: q.kl > 0 ? [Math.cos(ka), Math.sin(ka), ka, q.kl] : [0, 0, 0, 0], k3: [...r, ...u, ...d.map((v) => -v)], tan: [w, h], sw: norm([.22, .84, .48].map((v, i) => v - q.sw * q.d[i])), ostro: q.ostro, ap: q.ap, jas: q.kl > 0 ? 1.12 : 1.06, bl: jz === 'low' ? .55 : 1, sx2: Math.hypot(1, 1 / w), sy2: Math.hypot(1, 1 / h), gie: (x) => gie(x, f), h };
}

/* podpisy: po jednej komórce każdego rodzaju, najlepiej widocznej; zostaje, dopóki jest w kadrze */
const kartka = (k) => { const e = document.createElement('div'); e.className = 'lab'; e.innerHTML = '<i></i><span><b></b><em></em><s></s></span>'; $('podp').append(e); return { k, e, i: -1, wiek: 0, on: 0, str: -1 }; }, POD = ['bi', 'cz', 'pl'].map(kartka), PODO = ['alb', 'igg', 'fib'].map(kartka), PLYN = kartka('os');
const zapal = (o, p, dt) => { o.on = clamp(o.on + (p && S.podpisy && S.przej >= 1 ? dt * 3 : -dt * 4), 0, 1); o.e.style.opacity = o.on; };
/* kartka z podpisem staje po prawej, lewej, pod albo nad kółkiem — tam, gdzie nie zasłania innych podpisów, kółek i pasków */
let zajete = [], kolejka = []; const nakl = (p, q) => Math.max(0, Math.min(p[2], q[2]) - Math.max(p[0], q[0])) * Math.max(0, Math.min(p[3], q[3]) - Math.max(p[1], q[1]));
const odNowa = () => { const g = $('gora'), k = $('skala'); zajete = [[g.offsetLeft, 0, g.offsetLeft + g.offsetWidth, g.offsetTop + g.offsetHeight + 4], [k.offsetLeft, 0, k.offsetLeft + k.offsetWidth, k.offsetTop + k.offsetHeight + 4], [0, $('ui').offsetTop - 4, innerWidth, innerHeight + 400]]; const n = $('hin'); if (!n.classList.contains('koniec')) { const r = n.getBoundingClientRect(); zajete.push([r.left, r.top - 4, r.right, r.bottom]); } kolejka = []; };
function postaw(o, p, r, lewo) {
  const bi = innerWidth, he = innerHeight, pr = clamp(r * he / 2, 9, 260), x = (p.a * .5 + .5) * bi, y = (.5 - p.b * .5) * he, sp = o.e.lastChild; o.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; o.e.style.setProperty('--r', (pr * 2.1).toFixed(0) + 'px');
  if (!o.sz) o.sz = [sp.offsetWidth, sp.offsetHeight]; o.kolko = [x - pr * .85, y - pr * .85, x + pr * .85, y + pr * .85]; kolejka.push([o, sp, x, y, pr, lewo]);
}
const rozstaw = () => { for (const k of kolejka) ustawKartke(...k); };
function ustawKartke(o, sp, x, y, pr, lewo) {
  const bi = innerWidth, [w, h] = o.sz, g = pr * 1.05 + 10, sr = clamp(x - w / 2, 8, bi - w - 8) - x, M = [[g, -22], [-g - w, -22], [sr, g - 2], [sr, -g - h + 2], [sr, pr * .5]], kol = [o.str, ...(lewo ? [1, 0] : [0, 1]), 2, 3, 4].filter((v) => v >= 0);
  let naj = 1e9, str = 0; for (const j of kol) { const q = [x + M[j][0], y + M[j][1], x + M[j][0] + w, y + M[j][1] + h]; let z = (Math.max(0, 6 - q[0]) + Math.max(0, q[2] - bi + 6)) * 400 + (j === 4 ? 900 : 0); for (const n of zajete) z += nakl(q, n); for (const [i] of kolejka) if (i !== o) z += nakl(q, i.kolko); if (z < naj - 1) { naj = z; str = j; } }
  o.str = str; const [mx, my] = M[str]; sp.style.left = mx.toFixed(0) + 'px'; sp.style.top = my.toFixed(0) + 'px'; zajete.push([x + mx - 4, y + my - 4, x + mx + w + 4, y + my + h + 4]);
}
const nazwij = (o, n, k = n) => { if (o.n === n) return; o.n = n; o.str = -1; o.e.querySelector('b').textContent = t(k); const [a, ...z] = t(n + '_').split(' · '); o.e.querySelector('em').textContent = a; o.e.querySelector('s').textContent = z.length ? ' · ' + z.join(' · ') : ''; o.sz = 0; };
/* w osoczu: po jednym białku każdego rodzaju, najlepiej obróconym do kamery */
function podpisyOs(K, dt) {
  odNowa();
  const v = K.vp, d = K.k3.slice(6).map((x) => -x); PODO.forEach((o, ty) => {
    const oc = (a) => { const x = O.zaw(O.P[a * 3] - O.kam[0]), y = O.zaw(O.P[a * 3 + 1] - O.kam[1]), z = O.zaw(O.P[a * 3 + 2] - O.kam[2]), w = v[3] * x + v[7] * y + v[11] * z; if (w < 18 || w > (ty === 2 ? 72 : 52)) return null; const p = { w, a: (v[0] * x + v[4] * y + v[8] * z) / w, b: (v[1] * x + v[5] * y + v[9] * z) / w }; return Math.abs(p.a) > .80 || p.b > .60 || p.b < -.52 ? null : p; };
    const zaslon = (q) => { for (let b = 0; b < O.N; b++) { if (O.T[b] === 2) continue; const x = O.zaw(O.P[b * 3] - O.kam[0]), y = O.zaw(O.P[b * 3 + 1] - O.kam[1]), z = O.zaw(O.P[b * 3 + 2] - O.kam[2]), w = v[3] * x + v[7] * y + v[11] * z; if (w < 2 || w > q.w - 5) continue; if (Math.hypot(((v[0] * x + v[4] * y + v[8] * z) / w - q.a) * K.tan[0], ((v[1] * x + v[5] * y + v[9] * z) / w - q.b) * K.tan[1]) * w < (O.T[b] ? 6 : 4)) return true; } return false; };
    const przod = (a) => { const n = obrot(O.Q, a * 4, ...(ty === 2 ? [1, 0, 0] : [0, 0, 1])), c = Math.abs(dot(n, d)); return ty === 2 ? 1 - c : c; }; o.wiek += dt;
    let p = o.i >= 0 ? oc(o.i) : null; if (p && o.wiek > 2) { o.wiek = 0; if (przod(o.i) < .35 || zaslon(p)) p = null; } if (!p && (o.on <= 0 || o.i < 0)) { let bw = 1.6, best = null; for (let a = 0; a < O.N; a++) { if (O.T[a] !== ty) continue; const q = oc(a); if (!q) continue; const w = Math.abs(q.w - (ty === 2 ? 58 : 35)) * .035 + Math.abs(q.a - [-.45, .45, 0][ty]) * .6 + Math.abs(q.b - .1) * .4 + (1 - przod(a)) * 1.6 - (O.BOH.includes(a) ? .5 : 0); if (w < bw && !zaslon(q)) { bw = w; best = [a, q]; } } if (best) { o.i = best[0]; p = best[1]; o.wiek = 0; } else o.i = -1; }
    zapal(o, p, dt); if (p) { nazwij(o, o.k); postaw(o, p, [4.9, 7.6, 3.2][ty] / p.w / K.h, ty !== 1); }
  }); rozstaw();
}
function podpisy(K, dt) {
  odNowa();
  const st = S.st, bi = innerWidth, he = innerHeight, rzut = (x, y, z) => { let d = x - K.sx; d -= L * Math.round(d / L); const g = K.gie(d), X = d - K.c[0], Y = y * K.pu + g[0] - K.c[1], Z = z * K.pu + g[1] - K.c[2], v = K.vp, w = v[3] * X + v[7] * Y + v[11] * Z; return { w, a: (v[0] * X + v[4] * Y + v[8] * Z) / w, b: (v[1] * X + v[5] * Y + v[9] * Z) / w, X, Y, Z }; };
  const DAN = { cz: [st.q, 18, 3.6], bi: [st.b, 9, 6.5], pl: [st.p, 6, 1.4] }; let cie = null; const zas = (p, m, ja) => { if (!cie) { cie = []; for (let i = 0; i < st.q.length; i += 18) { if (K.ciecie && st.q[i + 1] * K.kl[0] + st.q[i + 2] * K.kl[1] > K.ciecie) continue; const q = rzut(st.q[i], st.q[i + 1], st.q[i + 2]); if (q.w > 1 && q.w < 90) cie.push([q.X, q.Y, q.Z, i, q.w]); } } const l = Math.hypot(p.X, p.Y, p.Z), d = [p.X / l, p.Y / l, p.Z / l]; let n = 0; for (const c of cie) { if (c[3] === ja) continue; const s = c[0] * d[0] + c[1] * d[1] + c[2] * d[2]; if (s < 1 || s > l - m) continue; if ((c[0] - d[0] * s) ** 2 + (c[1] - d[1] * s) ** 2 + (c[2] - d[2] * s) ** 2 < 9) n++; } return n; };
  /* osocze w przekroju: największa luka między krwinkami */
  { const o = PLYN; let p = null; if (K.ciecie) { o.wiek += dt; if (o.i < 0 || o.wiek > 3) { let nb = 0; const x0 = o.x, y0 = o.y; for (let i = 0; i < 260; i++) { const f = o.i >= 0 && i === 0, x = f ? x0 - K.sx : -34 + (i * 7.3) % 74, y = f ? y0 : -17.8 + (i * 4.7) % 35.6; let m = f ? 1.6 : 0, d = 1e9; const q = rzut(x + K.sx, y * K.kl[1], -y * K.kl[0] + 6); if (Math.abs(q.a) > .8 || Math.abs(q.b) > .5 || Math.hypot(y, 6) > R - .9) continue; for (const [A, k, r] of [[st.q, 18, 3.9], [st.b, 9, 6.8], [st.p, 6, 1.6]]) for (let j = 0; j < A.length; j += k) { let dx = A[j] - x - K.sx; dx -= L * Math.round(dx / L); if (Math.abs(dx) > 14) continue; const dp = A[j + 1] * K.kl[0] + A[j + 2] * K.kl[1]; if (dp < -15 || (k === 18 && dp > K.ciecie)) continue; d = Math.min(d, Math.hypot(dx, A[j + 1] * K.kl[1] - A[j + 2] * K.kl[0] - y) - r); } if (d + m > nb) { nb = d + m; o.x = x + K.sx; o.y = y; o.i = 0; } } o.wiek = 0; } if (o.i >= 0) p = rzut(o.x, o.y * K.kl[1], -o.y * K.kl[0] + 6); } else o.i = -1; zapal(o, p, dt); if (p) { nazwij(o, 'os'); postaw(o, p, .9 / p.w / K.h, true); } }
  const zaj = PLYN.i >= 0 && K.ciecie ? [[(rzut(PLYN.x, PLYN.y * K.kl[1], -PLYN.y * K.kl[0] + 6)).a, 0]] : []; for (const o of POD) {
    const [A, k, r0] = DAN[o.k]; o.wiek += dt; const oc = (i) => { if (K.ciecie && o.k === 'cz' && A[i + 1] * K.kl[0] + A[i + 2] * K.kl[1] > K.ciecie) return null; const p = rzut(A[i], A[i + 1], A[i + 2]); if (p.w < 5 || p.w > (o.k === 'bi' ? 95 : o.k === 'pl' ? (S.widok === 'bok' ? 75 : 30) : (S.widok === 'bok' ? 74 : 30)) || Math.abs(p.a) > .82 || p.b > .62 || p.b < -.55) return null; return p; };
    let p = o.i >= 0 && o.i < A.length ? oc(o.i) : null; if (p && o.wiek > 1.2) { o.wiek = 0; if (zas(p, r0 + 1, o.k === 'cz' ? o.i : -1) > (o.k === 'bi' ? 3 : 0)) p = null; } if (!p && (o.on <= 0 || o.i < 0)) { let best = null, bw = 1e9; const cx = o.k === 'cz' ? -.30 : o.k === 'pl' ? .32 : .1; for (let i = 0; i < A.length; i += k) { const q = oc(i); if (!q) continue; let w = Math.abs(q.w - S.q.ostro) * (o.k === 'cz' ? .10 : .05) + Math.abs(q.a - cx) + Math.abs(q.b) * .7; for (const z of zaj) if (Math.abs(z[0] - q.a) < .34 && Math.abs(z[1] - q.b) < .26) w += 3; if (w < bw) { const c = o.k === 'cz' ? i : -1; if (w > 2.9 || zas(q, r0 + 1, c) > (o.k === 'bi' ? 3 : 0)) continue; bw = w; best = [i, q]; } } if (best) { o.i = best[0]; p = best[1]; o.wiek = 0; } else o.i = -1; }
    zapal(o, p, dt); if (p) { const n = o.k === 'bi' ? (A[o.i + 4] > .5 ? 'l' : 'n') : o.k; nazwij(o, n, n === 'l' ? 'n' : n); zaj.push([p.a, p.b]); postaw(o, p, (o.k === 'bi' ? A[o.i + 3] : r0) / p.w / K.h, o.k !== 'bi'); }
  }
  rozstaw();
}

let hud = 0; function pasek(K, dt) {
  hud -= dt; if (hud > 0) return; hud = .25; const px = innerHeight / 2 / K.h / K.ostro, um = [1, 2, 5, 10, 20, 50].find((v) => v * px > (innerWidth < 641 ? 34 : 56)) || 50; $('sb').style.width = (um * px).toFixed(0) + 'px'; $('sbt').textContent = um + ' µm'; if (K.os) { const n = [1, 2, 5, 10, 20].find((v) => v * px > (innerWidth < 641 ? 34 : 56)) || 20, ml = px * .2646; $('sb').style.width = (n * px).toFixed(0) + 'px'; $('sbt').textContent = n + ' nm'; $('pow').textContent = t('powm', ml.toLocaleString(JEZ === 'pl' ? 'pl-PL' : 'en-US', { maximumFractionDigits: 1 })); $('wol').textContent = t('wolm'); $('opis').textContent = t('opisO', Math.round(ml * 7.8)); return; } $('opis').textContent = t('opis'); const pw = px * 264.6, l = pw > 1e4 ? Math.round(pw / 1e3) * 1e3 : Math.round(pw / 100) * 100; $('pow').textContent = t('pow', l.toLocaleString(JEZ === 'pl' ? 'pl-PL' : 'en-US', { useGrouping: 'always' })); $('wol').textContent = t('wolniej', S.wol);
}

function krokCzasu(dt) {
  S.tz += dt; S.f = (S.f + dt * UD / 60) % 1; const v = S.rytm ? fala(S.f) / sr : 1; S.pu = S.rytm ? 1 + .018 * (fala((S.f + .93) % 1) / sr - 1) : 1; $('ser').style.transform = `scale(${S.rytm ? (1 + .20 * Math.max(0, v - .8)).toFixed(3) : 1})`; return S.pauza ? 0 : dt / S.wol * v;
}
const kam = () => { const q = S.q; if (!q || S.widok === 'bok') return { on: 0 }; const x = (((S.s + q.p[0]) % L) + L) % L, w = S.widok === 'prad' ? [15, 4.2, 8.5] : [Math.max(3, q.ostro - 1), 3.6, 6.2]; return { on: 1, x, y: q.p[1], z: q.p[2], r: w[1], r2: w[2], dx: q.d[0] * w[0], dy: q.d[1] * w[0], dz: q.d[2] * w[0] }; };
function przyjmij(s, t0) { s.nowe = true; S.st = s; if (S.widok === 'prad') S.s += pred(Math.hypot(4, 11)) * (t0 || 0); czeka = false; }

addEventListener('resize', () => [...POD, ...PODO, PLYN].forEach((o) => { o.sz = 0; o.str = -1; }));
let ost = 0, wyst = 0; function klatka(tt) {
  if (!window.__reczne) requestAnimationFrame(klatka); const dt = Math.min((tt - ost) / 1000 || .016, .1); ost = tt; if (!S.st || document.hidden) return; rysujKlatke(dt); const ms = dt * 1000; sr_ += (ms - sr_) * .06; kl++;
  if (jz === 'auto' && kl > 50 && kl % 25 === 0) { if (sr_ > 24 && sk > .45) { sk *= .86; kl = 1; } else if (sr_ < 13 && sk < 1) { sk = Math.min(1, sk * 1.08); kl = 1; } }
}
function rysujKlatke(dt) {
  const k = 1 - Math.exp(-dt * 9); for (const a of ['ty', 'pi', 'zo']) S[a] += (S.cel[a] - S[a]) * k; if (S.przej < 1) S.przej = Math.min(1, S.przej + dt / 1.6); dlug += krokCzasu(dt);
  const dpr = Math.min(devicePixelRatio || 1, jz === 'high' ? 2 : jz === 'low' ? .8 : 1.5) * (jz === 'auto' ? sk : 1); G.rozmiar(Math.max(2, Math.round(innerWidth * dpr)), Math.max(2, Math.round(innerHeight * dpr)));
  if (S.widok === 'osocze') { O.kam[2] -= S.pauza ? 0 : dt * .8; O.krok(S.pauza ? 0 : dt); const K = kadrOs(); G.rysujOs(K, O); podpisyOs(K, dt); for (const o of [...POD, PLYN]) zapal(o, null, dt); pasek(K, dt); return; }
  const K = kadr(); G.rysuj(K, S.st); for (const o of PODO) zapal(o, null, dt); podpisy(K, dt); pasek(K, dt); if (!czeka) { czeka = true; const t0 = Math.min(dlug, .0016); dlug = 0; W.dalej(t0, kam()); }
}

function guziki() {
  document.documentElement.lang = JEZ; document.title = t('tyt'); $('tyt').textContent = t('tyt'); $('opis').textContent = t('opis'); $('wid').setAttribute('aria-label', t('widok'));
  for (const w of ['prad', 'sciana', 'bok', 'osocze']) { const b = document.createElement('button'); b.textContent = t(w); b.dataset.w = w; b.onclick = () => widok(w); $('wid').append(b); }
  const prz = (id, k, naz) => { const b = $(id); if (naz) b.querySelector('span').textContent = t(naz); b.setAttribute('aria-pressed', S[k]); b.onclick = () => { S[k] = !S[k]; b.setAttribute('aria-pressed', S[k]); }; }; prz('ryt', 'rytm', 'rytm'); prz('pod', 'podpisy', 'podpisy'); prz('pau', 'pauza', 'pauza'); $('ryt').title = t('ud', UD);
  const te = $('tem'); te.setAttribute('aria-label', t('tempo')); for (const v of [15, 40, 120]) te.append(new Option(t('wolniej', v), v)); te.value = 40; te.onchange = () => { S.wol = +te.value; hud = 0; };
  const ja = $('jak'); ja.setAttribute('aria-label', t('jak')); for (const [v, n] of [['auto', 'auto'], ['high', 'wys'], ['low', 'nis']]) ja.append(new Option(t('jak') + ': ' + t(n), v)); ja.value = jz; ja.onchange = () => { jz = ja.value; sk = 1; kl = 0; try { localStorage.setItem(KJ, jz); } catch {} };
  const j = $('jez'); j.textContent = JEZ === 'pl' ? 'EN' : 'PL'; j.setAttribute('aria-label', JEZ === 'pl' ? 'English' : 'Polski'); j.onclick = () => zmien(JEZ === 'pl' ? 'en' : 'pl'); $('hin').textContent = t('przec'); setTimeout(() => $('hin').classList.add('koniec'), 7000);
  const c = $('c'), P = new Map(); let roz = 0; c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); roz = 0; $('hin').classList.add('koniec'); }; const pu = (e) => { P.delete(e.pointerId); roz = 0; }; c.onpointerup = pu; c.onpointercancel = pu;
  const zoom = (k) => { S.cel.zo = clamp(S.cel.zo * k, S.widok === 'prad' || S.widok === 'osocze' ? .75 : .62, S.widok === 'prad' || S.widok === 'osocze' ? 3 : 2.4); }; c.onpointermove = (e) => { const o = P.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size > 1) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (roz) zoom(d / roz); roz = d; return; } const s = 2.6 / innerHeight / Math.sqrt(S.cel.zo); if (S.widok === 'prad' || S.widok === 'osocze') { S.cel.ty += -dx * s * .8; S.cel.pi = clamp(S.cel.pi + dy * s * .8, -1.2, 1.4); } else { S.cel.ty += (S.widok === 'bok' ? -1 : -1) * dx * s; S.cel.pi = clamp(S.cel.pi + dy * s, -1.3, 1.1); if (S.widok === 'bok') S.cel.ty = clamp(S.cel.ty, -.95, 1.5); } };
  c.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-clamp(e.deltaY, -120, 120) * .0016)); }, { passive: false });
  c.onkeydown = (e) => { const k = { ArrowLeft: ['ty', -.12], ArrowRight: ['ty', .12], ArrowUp: ['pi', .1], ArrowDown: ['pi', -.1] }[e.key]; if (k) { S.cel[k[0]] += k[1]; e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoom(1.12); else if (e.key === '-') zoom(1 / 1.12); else if (e.key === ' ') { $('pau').click(); e.preventDefault(); } }; oznacz();
}
const oznacz = () => document.querySelectorAll('#wid button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.w === S.widok));
/* między krwinkami a osoczem jest tysiąckrotna różnica skali, więc obraz przechodzi przez złotą barwę osocza */
let kol = 0; async function widok(w, od_razu) {
  if (w === S.widok && !od_razu) return; if (w !== 'osocze' && S.widok !== 'osocze') { kol++; $('zas').className = ''; return ustawWidok(w, od_razu); } const ja = ++kol; $('zas').className = 'on'; try { await Promise.all([w === 'osocze' && otworzOs(), od_razu || new Promise((r) => setTimeout(r, 450))]); } catch (e) { console.error(e); $('zas').className = ''; return; } if (ja !== kol) return;
  if (w !== 'osocze') S.q = null; ustawWidok(w, true); $('zas').className = '';
}
function ustawWidok(w, od_razu) { const n0 = S.s, o = S.q; S.widok = w; Object.assign(S.cel, { ty: 0, pi: 0, zo: 1 }); Object.assign(S, { ty: 0, pi: 0, zo: 1 }); S.przej = od_razu || !o || matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0; let dx = 0; if (w === 'sciana') { let d = NE().x - S.s % L; d -= L * Math.round(d / L); dx = d; S.s += d; } if (w === 'bok') { let d = NE().x + 16 - S.s % L; d -= L * Math.round(d / L); dx = d; S.s += d; } if (o) S.od = { ...o, p: [o.p[0] - dx, o.p[1], o.p[2]] }; for (const p of [...POD, ...PODO, PLYN]) { p.i = -1; p.str = -1; } $('ryt').hidden = $('tem').hidden = w === 'osocze'; hud = 0; oznacz(); }

function watek() { return new Promise((ok, zle) => { const bez = async () => { const { ruch } = await import('./ruch.js'); const m = ruch(); przyjmij(m.stan(), 0); W = { dalej: (x, k) => { Object.assign(m.kam, k); if (x > 0) m.dalej(x); przyjmij(m.stan(), x); } }; ok(); }; let w; try { w = new Worker(new URL('./watek.js', import.meta.url), { type: 'module' }); } catch { bez().catch(zle); return; } let zyje = false; w.onerror = () => { if (!zyje) { w.terminate(); bez().catch(zle); } }; w.onmessage = (e) => { przyjmij(e.data.s, e.data.t); if (!zyje) { zyje = true; W = { dalej: (x, k) => w.postMessage({ t: x, k }) }; ok(); } }; }); }
(async () => {
  guziki(); $('lad').querySelector('p').textContent = t('lad'); S.pu = 1; try { G = obraz($('c')); } catch (e) { console.error(e); $('lad').classList.add('blad'); $('lad').querySelector('p').textContent = e.message === 'webgl2' ? t('brak') : t('blad') + e.message.slice(0, 300); return; }
  await watek(); kadr(); czeka = true; W.dalej(.03, kam()); while (czeka) await new Promise((r) => setTimeout(r, 5)); S.s = 40; $('lad').remove();   /* chwila ruchu, żeby krwinki zrobiły miejsce kamerze */
  window.__krew = { S, widok, get O() { return O; }, rysujKlatke, G, kadr, get czeka() { return czeka; } }; if (!window.__reczne) requestAnimationFrame(klatka); setTimeout(() => daneOs().catch(() => { danO = null; }), 2500);
})().catch((e) => { console.error(e); const l = $('lad'); if (l) { l.classList.add('blad'); l.querySelector('p').textContent = t('blad') + e.message; } });
