// Farba w sprayu. Smuga to łańcuch krótkich odcinków; każdy jest przycięty do prawdziwych trójkątów ściany, mebla albo szyby (podparcie.js), więc zagina się na krawędziach
// i nie wystaje w powietrze. Na tym, co się rusza (drzwi, okna, meble), farba jest przyczepiona i rusza się razem z nim. Zmywa ją pani Danuta (naprawy.js).
import { THREE, clamp } from './rdzen.js';
import { lit } from './swiatlo.js';
import { group } from './budynek.js';
import { group as silownia } from './silownia.js';
import { DOORS } from './plan.js';
import * as PP from './podparcie.js';
import * as Z from './zniszczenia.js';
export const KOLORY = [['#17181a', ['czarny', 'black']], ['#f4f4f0', ['biały', 'white']], ['#c8231c', ['czerwony', 'red']], ['#e87a12', ['pomarańczowy', 'orange']], ['#f0c51a', ['żółty', 'yellow']], ['#23893c', ['zielony', 'green']], ['#1f57b8', ['niebieski', 'blue']], ['#d23a8e', ['różowy', 'pink']]];
/* odcinek farby liczy się jako sztuka; najstarsze znikają dopiero po przekroczeniu ILE. ZASIEG — jak daleko sięga strumień (m), stożek rozszerza się z odległością */
const ILE = 3000, ZASIEG = 1.7, KROK = .07, SKOK = .4, R0 = .012, STOZEK = .05, NAD = .0012, W = 13; export const promienPlamy = (t) => R0 + STOZEK * t;
const K3 = KOLORY.map(([c]) => new THREE.Color(c)), v = new THREE.Vector3(), m4 = new THREE.Matrix4(), e1 = new THREE.Matrix4(); export const plamy = [];
/** siatki w stałej kolejności: numer siatki trafia do zapisu gry */
let SPIS = []; export function start() { SPIS = []; for (const G of [group, silownia]) G.traverse((o) => { if (o.isMesh) SPIS.push(o); }); }
let mat = null; const material = () => mat ||= lit(new THREE.MeshStandardMaterial({ roughness: .5, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { key: 'spray', czyste: 1, vHead: 'in vec3 aF; in vec4 aC; out vec3 vF; out vec4 vC;', vert: (s) => s.replace('#include <project_vertex>', '#include <project_vertex>\nvF=aF; vC=aC;'), fHead: 'in vec3 vF; in vec4 vC;',
  /* vF: wzdłuż i w poprzek w promieniach plamy, długość odcinka; w aC część całkowita alfy to ziarno; brzeg jest miękki i ziarnisty, a dookoła siadają pojedyncze kropelki */ color: '{ vec2 q=vec2(vF.x<0.?vF.x:max(vF.x-vF.z,0.),vF.y); float d=length(q), zi=floor(vC.a+.001), h=wetH(floor(vF.xy*13.)+zi*7.), g=wetN(vF.xy*9.+zi*5.3); diffuseColor.rgb=vC.rgb; float a=smoothstep(1.02,.5,d+(h-.5)*.34+(g-.5)*.2); a=max(a,step(.93,h)*smoothstep(1.35,.8,d)*.8); diffuseColor.a=a*clamp(fract(vC.a),0.,1.); if(diffuseColor.a<.02) discard; }' });

/* ---------- warstwy: jedna na to, co stoi, i po jednej na każdą ruchomą rzecz ---------- */
const WAR = new Map(), klucz = (o, i) => o ? `${o.id}|${i}` : '';
function warstwa(o, i) { const k = klucz(o, i); let w = WAR.get(k); if (w) return w; const m = new THREE.Mesh(new THREE.BufferGeometry(), material()); m.frustumCulled = false; m.receiveShadow = true; m.userData.pomin = true; m.matrixAutoUpdate = false; m.renderOrder = o?.material === undefined || !o.material.transparent ? 1 : 7; /* na szybie: po deszczu za oknem */ w = { k, o, i, m, n: 0, poj: 0 }; miejsceNa(w, 2048); Z.group.add(m); WAR.set(k, w); return w; }
function miejsceNa(w, ile) { if (ile <= w.poj) return; w.poj = Math.max(ile, w.poj * 2); const D = new Float32Array(w.poj * W); if (w.D) D.set(w.D.subarray(0, w.n * W)); w.D = D; w.m.geometry.dispose(); const g = w.m.geometry = new THREE.BufferGeometry(); w.B = new THREE.InterleavedBuffer(D, W); w.B.setUsage(THREE.DynamicDrawUsage); for (const [k, n, od] of [['position', 3, 0], ['normal', 3, 3], ['aF', 3, 6], ['aC', 4, 9]]) g.setAttribute(k, new THREE.InterleavedBufferAttribute(w.B, n, od)); g.setDrawRange(0, w.n); }
const dopisz = (w, V) => { const n = V.length / W; miejsceNa(w, w.n + n); w.D.set(V, w.n * W); w.B.addUpdateRange(w.n * W, V.length); w.B.needsUpdate = true; w.n += n; w.m.geometry.setDrawRange(0, w.n); w.m.visible = w.n > 0; };
function odNowa(K) { for (const k of K) { const w = WAR.get(k); if (!w) continue; w.n = 0; for (const p of plamy) for (const c of p.cz) if (c.k === k) dopisz(w, c.V); w.B.clearUpdateRanges(); w.B.needsUpdate = true; w.m.geometry.setDrawRange(0, w.n); w.m.visible = w.n > 0; if (!w.n && w.o) { w.m.removeFromParent(); w.m.geometry.dispose(); WAR.delete(k); } } }
/** zmywa podane plamy */
export function zmyj(L) { const S = new Set(L), K = new Set(); for (const p of S) for (const c of p.cz) K.add(c.k); for (let i = plamy.length - 1; i >= 0; i--) if (S.has(plamy[i])) plamy.splice(i, 1); odNowa(K); }

/* ---------- jeden odcinek farby ---------- */
const tnij = (P, a, zn, g) => { const O = []; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], x = zn * A[a] - g, y = zn * B[a] - g; if (x <= 0) O.push(A); if (x < 0 && y > 0 || x > 0 && y < 0) { const t = x / (x - y); O.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]); } } return O; };
/** od a do b po powierzchni o normalnej n; r — promień, sila — krycie 0…1, kol — numer farby */
function odcinek(a, b, n, r, sila, kol, zr) {
  let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]; const d = ux * n[0] + uy * n[1] + uz * n[2]; ux -= d * n[0]; uy -= d * n[1]; uz -= d * n[2]; let L = Math.hypot(ux, uy, uz); if (L < 1e-4) { L = 0; const q = Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; ux = q[1] * n[2] - q[2] * n[1]; uy = q[2] * n[0] - q[0] * n[2]; uz = q[0] * n[1] - q[1] * n[0]; } const l = Math.hypot(ux, uy, uz); ux /= l; uy /= l; uz /= l; const wx = n[1] * uz - n[2] * uy, wy = n[2] * ux - n[0] * uz, wz = n[0] * uy - n[1] * ux, R = r * 1.35, G = Math.max(.03, r * .9);
  const [T, N] = PP.trojkaty(), Q = PP.zrodla(), X = [0, 1, 2].map((i) => [Math.min(a[i], b[i]) - R - G, Math.max(a[i], b[i]) + R + G]), ziarno = Math.floor(Math.random() * 64), c = K3[kol], cz = new Map(); let z = 0;
  for (let i = 0; i < N; i += 9) { while (z + 1 < Q.length && Q[z + 1].od <= i) z++; let poza = false; for (let k = 0; k < 3 && !poza; k++) { const p = T[i + k], q = T[i + 3 + k], s = T[i + 6 + k], [x0, x1] = X[k]; poza = p < x0 && q < x0 && s < x0 || p > x1 && q > x1 && s > x1; } if (poza) continue;
    let nx = (T[i + 4] - T[i + 1]) * (T[i + 8] - T[i + 2]) - (T[i + 5] - T[i + 2]) * (T[i + 7] - T[i + 1]), ny = (T[i + 5] - T[i + 2]) * (T[i + 6] - T[i]) - (T[i + 3] - T[i]) * (T[i + 8] - T[i + 2]), nz = (T[i + 3] - T[i]) * (T[i + 7] - T[i + 1]) - (T[i + 4] - T[i + 1]) * (T[i + 6] - T[i]); const nl = Math.hypot(nx, ny, nz); if (nl < 1e-12) continue; nx /= nl; ny /= nl; nz /= nl; if (nx * n[0] + ny * n[1] + nz * n[2] < .2) continue; /* strumień leci z jednej strony: tył i boki odwrócone zostają czyste */
    let P = [0, 3, 6].map((k) => { const x = T[i + k] - a[0], y = T[i + k + 1] - a[1], w = T[i + k + 2] - a[2]; return [x * ux + y * uy + w * uz, x * wx + y * wy + w * wz, x * n[0] + y * n[1] + w * n[2]]; }); for (const [q, s, g] of [[0, -1, R], [0, 1, L + R], [1, -1, R], [1, 1, R], [2, -1, G], [2, 1, G]]) { P = tnij(P, q, s, g); if (P.length < 3) break; } if (P.length < 3) continue;
    const V = []; for (let k = 1; k + 1 < P.length; k++) for (const [s, t, h] of [P[0], P[k], P[k + 1]]) V.push(a[0] + s * ux + t * wx + h * n[0] + nx * NAD, a[1] + s * uy + t * wy + h * n[1] + ny * NAD, a[2] + s * uz + t * wz + h * n[2] + nz * NAD, nx, ny, nz, s / r, t / r, L / r, c.r, c.g, c.b, ziarno + sila * .99); const q = Q[z], o = q.M ? q.o : null, k = klucz(o, q.i); if (!cz.has(k)) cz.set(k, { k, o, i: q.i, M: q.M, V: [] }); cz.get(k).V.push(...V); }
  if (!cz.size) return null; const p = { cz: [], x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, n, r, sila, kol, L: L / r, zr: null };
  for (const q of cz.values()) { const V = new Float32Array(q.V); if (q.M) { /* do układu drzwi, okna albo mebla */ e1.copy(q.M).invert(); const e = q.M.elements; for (let i = 0; i < V.length; i += W) { v.set(V[i], V[i + 1], V[i + 2]).applyMatrix4(e1); V[i] = v.x; V[i + 1] = v.y; V[i + 2] = v.z; const x = V[i + 3], y = V[i + 4], w = V[i + 5]; v.set(e[0] * x + e[1] * y + e[2] * w, e[4] * x + e[5] * y + e[6] * w, e[8] * x + e[9] * y + e[10] * w).normalize(); V[i + 3] = v.x; V[i + 4] = v.y; V[i + 5] = v.z; } } p.cz.push({ k: q.k, o: q.o, i: q.i, V }); dopisz(warstwa(q.o, q.i), V); }
  /* do zapisu gry: końce i kierunek w układzie tego, na czym farba naprawdę jest */ const q = zr?.M ? zr : null; if (q) e1.copy(q.M).invert(); const wl = (x) => q ? v.set(...x).applyMatrix4(e1).toArray() : x; p.zr = { o: q?.o || null, i: q ? q.i : -1, a: wl(a), b: wl(b), t: wl([a[0] + n[0], a[1] + n[1], a[2] + n[2]]) };
  plamy.push(p); if (plamy.length > ILE) zmyj(plamy.slice(0, 60)); return p;
}

/* ---------- malowanie ---------- */
let ost = null, zeb = null; export const przerwij = () => { ost = null; };
/** jedna klatka z wciśniętym przyciskiem; zwraca miejsce trafienia albo null */
export function maluj(E, d, kol, oko) {
  if (!zeb || Math.hypot(oko.x - zeb.x, oko.y - zeb.y, oko.z - zeb.z) > .45 || PP.ruszylo()) { zeb = oko.clone(); PP.zbierz(oko.x, oko.y, oko.z); }
  const traf = (x, y, z) => { const h = PP.promien(E.x, E.y, E.z, x, y, z, ZASIEG); if (!h) return null; let n = h.n; if (n[0] * x + n[1] * y + n[2] * z > 0) n = n.map((e) => -e); return { p: [h.x, h.y, h.z], n, t: h.t, zr: PP.zrodlo(h.k) }; }, h = traf(d.x, d.y, d.z); if (!h) { ost = null; return null; }
  const r = promienPlamy(h.t), sila = clamp(1.06 - h.t * .28, .45, .97), od = ost && Math.hypot(...h.p.map((x, i) => x - ost.p[i])); if (ost && od < r * .35 && ost.kol === kol) return h;
  const pas = (a, b) => odcinek(a.p, b.p, b.n, promienPlamy((a.t + b.t) / 2), sila, kol, b.zr);
  if (!ost || od > SKOK || ost.kol !== kol) pas(h, h); else { /* szybki ruch ręki: po drodze mogą być krawędzie, więc odcinki są krótkie i każdy szuka swojej powierzchni */ const ile = Math.ceil(od / KROK); let a = ost; for (let i = 1; i <= ile; i++) { let b = h; if (i < ile) { v.set(...ost.p).lerp(new THREE.Vector3(...h.p), i / ile).sub(E).normalize(); b = traf(v.x, v.y, v.z); if (!b) { a = null; continue; } } const blisko = a && Math.hypot(...b.p.map((x, k) => x - a.p[k])) < KROK * 2.5, plasko = a && a.n[0] * b.n[0] + a.n[1] * b.n[1] + a.n[2] * b.n[2] > .9; pas(blisko && plasko ? a : b, b); a = b; } }
  ost = { ...h, kol }; return h;
}
/** skrzydło wyłamanych drzwi: nowe będzie czyste */
const wylamane = (o) => DOORS.some((d) => d.broken && d.leaves?.some((l) => { for (let u = o; u; u = u.parent) if (u === l) return true; return false; }));
/** co klatkę: farba idzie za drzwiami, oknem i meblem, a z rozbitej rzeczy znika na dobre */
export function krok() { let X = null; for (const w of WAR.values()) { if (!w.o) continue; PP.macierz(w.o, w.i, w.m.matrix); const zyje = Math.abs(w.m.matrix.determinant()) > 1e-9 && !wylamane(w.o); if (!zyje) { (X ||= []).push(w.k); continue; } let u = w.o, wid = true; while (u) { if (!u.visible) { wid = false; break; } u = u.parent; } w.m.visible = wid && w.n > 0; w.m.matrixWorldNeedsUpdate = true; } if (X) { const K = new Set(X); for (const p of plamy) p.cz = p.cz.filter((c) => !K.has(c.k)); const L = plamy.filter((p) => !p.cz.length); odNowa(K); if (L.length) zmyj(L); } }
/** odpadł tynk albo jest dziura: farba z tego miejsca też odpada */
Z.on.mur = (w) => { const X = w.ax === 'x', L = plamy.filter((p) => { const o = (X ? p.z : p.x) - w.c, a = X ? p.x : p.z; return Math.abs(p.n[X ? 2 : 0]) > .7 && Math.abs(o) < w.th / 2 + .06 && a > w.a0 && a < w.a1 && p.y > w.y0 && p.y < w.y1 && Z.obite(w, a, p.y, o > 0 ? 1 : 0); }); if (L.length) zmyj(L); };

/* ---------- zapis ---------- */
const mm = (x) => Math.round(x * 1000) / 1000;
export const zapisz = () => plamy.flatMap((p) => { const s = p.zr.o ? SPIS.indexOf(p.zr.o) : -1; return p.zr.o && s < 0 ? [] : [[s, p.zr.i, ...[...p.zr.a, ...p.zr.b, ...p.zr.t].map(mm), mm(p.r), mm(p.sila), p.kol]]; });
export function wczytaj(L) { zmyj([...plamy]); const X = []; for (const e of Array.isArray(L) ? L.slice(0, ILE) : []) { if (!Array.isArray(e) || e.length !== 14 || !e.every(Number.isFinite) || !K3[e[13]] || e[11] < .005 || e[11] > .2) continue; const o = e[0] < 0 ? null : SPIS[e[0]]; if (o === undefined || o?.isInstancedMesh && !(e[1] >= 0 && e[1] < o.count)) continue; let P = [e.slice(2, 5), e.slice(5, 8), e.slice(8, 11)]; if (o) { PP.macierz(o, o.isInstancedMesh ? e[1] : -1, m4); if (Math.abs(m4.determinant()) < 1e-9) continue; P = P.map((p) => v.set(...p).applyMatrix4(m4).toArray()); } const n = P[2].map((x, i) => x - P[0][i]), l = Math.hypot(...n); if (!(l > .2) || Math.hypot(...P[1].map((x, i) => x - P[0][i])) > SKOK) continue; X.push({ P, n: n.map((x) => x / l), o, i: e[1], r: e[11], sila: clamp(e[12]), kol: e[13] }); }
  /* otoczenie zbiera się raz na skupisko plam */ while (X.length) { const c = X[0].P[0]; PP.zbierz(c[0], c[1] + .6, c[2]); for (let i = X.length - 1; i >= 0; i--) { const q = X[i]; if (Math.hypot(q.P[0][0] - c[0], q.P[0][2] - c[2]) > 1.9 || Math.abs(q.P[0][1] - c[1]) > 1.2) continue; X.splice(i, 1); odcinek(q.P[0], q.P[1], q.n, q.r, q.sila, q.kol, PP.zrodla().find((z) => z.o === q.o && z.i === q.i) || null); } } zeb = null; }
