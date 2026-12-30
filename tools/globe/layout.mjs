// Rozmieszczenie miejsc na planecie strony startowej: grupy z js/start/globe/places.js stoją razem, w nierównych odstępach, dalej od innych grup,
// a linia łączy grupę po kolei i nie krzyżuje się z innymi (właściciel, 2026-12-29; pierwowzór: Tornado.io, tools/globe/layout.py).
//   node tools/globe/layout.mjs            liczy i pokazuje · --write wpisuje liczby do places.js · --tries 40 ile układów porównać
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GROUPS } from '../../js/start/globe/places.js';

const FILE = fileURLToPath(new URL('../../js/start/globe/places.js', import.meta.url)), arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : Number(process.argv[i + 1]); };
const FIRST = 'kraina-wulkanu/index.html', AT = [12, 6], HOME = [-19, 2];   // wulkan i środek pierwszego widoku (HOME w js/start/globe/globe.js)
const D = Math.PI / 180, STEPS = 1400, INNER = 13.2, OUTER = 17.5, LINKS = [14.5, 15.5, 17, 19, 22], MIDS = 13;   // najmniejsze odstępy w grupie i między grupami, długości linii i odstęp ich środków (stopnie)
let seed = 11; const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(6.283185 * rnd());
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], noise = (k) => [gauss() * k, gauss() * k, gauss() * k];
const lists = Object.values(GROUPS), files = lists.flatMap((g) => g.map((p) => p[0])), of = lists.flatMap((g, i) => g.map(() => i)), n = files.length, links = []; { let s = 0; for (const g of lists) { for (let i = 1; i < g.length; i++) links.push([s + i - 1, s + i]); s += g.length; } }
const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) / D;

/** czy łuki a–b i c–d się przecinają */
function crosses(a, b, c, d) { const p = cross(a, b), q = cross(c, d), s = (x) => (Math.abs(x) < 1e-6 ? 0 : Math.sign(x)); return s(dot(p, c)) * s(dot(p, d)) < 0 && s(dot(q, a)) * s(dot(q, b)) < 0 && dot(add(a, b), add(c, d)) > 0; }
const crossings = (P) => { let k = 0; for (let i = 0; i < links.length; i++) for (let j = i + 1; j < links.length; j++) if (crosses(P[links[i][0]], P[links[i][1]], P[links[j][0]], P[links[j][1]])) k++; return k; };
function attempt() {
  let C = lists.map(() => unit(noise(1))); const w = lists.map((g) => Math.sqrt(g.length));
  for (let t = 0; t < 500; t++) C = C.map((a, i) => { let f = [0, 0, 0]; C.forEach((b, j) => { if (i === j) return; const d = add(a, b, -1), l = len(d) + 1e-6; f = add(f, d, w[i] * w[j] / l ** 4); }); return unit(add(a, f, 0.0015)); });
  let P = of.map((g) => unit(add(C[g], noise(0.2)))); const want = links.map(() => LINKS[Math.floor(rnd() * LINKS.length)] * D), least = P.map((_, i) => P.map((__, j) => (of[i] === of[j] ? INNER + 3 * rnd() : OUTER) * D));
  for (let t = 0; t < STEPS; t++) {
    const F = P.map(() => [0, 0, 0]);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const d = add(P[i], P[j], -1), l = len(d) + 1e-6, m = least[i][j]; if (l < m) { const k = (m - l) / l * 0.3; F[i] = add(F[i], d, k); F[j] = add(F[j], d, -k); } }
    links.forEach(([a, b], i) => { const d = add(P[b], P[a], -1), l = len(d) + 1e-6, k = (l - want[i]) / l * 0.22; F[a] = add(F[a], d, k); F[b] = add(F[b], d, -k); });
    // środki linii też się odpychają, żeby linie różnych grup nie wchodziły na siebie
    const mid = links.map(([a, b]) => unit(add(P[a], P[b])));
    for (let i = 0; i < links.length; i++) for (let j = i + 1; j < links.length; j++) { const near = links[i].some((v) => links[j].includes(v)); if (near) continue; const d = add(mid[i], mid[j], -1), l = len(d) + 1e-6, m = MIDS * D; if (l < m) { const k = (m - l) / l * 0.15; for (const v of links[i]) F[v] = add(F[v], d, k); for (const v of links[j]) F[v] = add(F[v], d, -k); } }
    P = P.map((p, i) => unit(add(add(p, F[i]), noise(0.004 * (1 - t / STEPS)))));
  }
  let bad = 0, inner = 180, outer = 180; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = angle(P[i], P[j]); if (of[i] === of[j]) { inner = Math.min(inner, a); bad += Math.max(0, 12.4 - a) * 4; } else { outer = Math.min(outer, a); bad += Math.max(0, 15.5 - a) * 2; } }
  let long = 0; for (const [a, b] of links) { const l = angle(P[a], P[b]); long = Math.max(long, l); bad += Math.max(0, l - 26) * 2; } const x = crossings(P); return { P, cost: bad + x * 9, inner, outer, long, x };
}
let best = null; for (let i = 0; i < arg('--tries', 40); i++) { const a = attempt(); if (!best || a.cost < best.cost) best = a; }

// obrót całości: wulkan na swoim miejscu, a w pierwszym widoku jak najwięcej modeli, rozłożonych szeroko
const vec = ([la, lo]) => [Math.cos(la * D) * Math.cos(lo * D), Math.cos(la * D) * Math.sin(lo * D), Math.sin(la * D)], turn = (p, u, a) => add(add(p.map((v) => v * Math.cos(a)), cross(u, p), Math.sin(a)), u, dot(p, u) * (1 - Math.cos(a)));
const to = vec(AT), from = best.P[files.indexOf(FIRST)], axis = unit(cross(from, to)), all = best.P.map((p) => turn(p, axis, Math.acos(dot(from, to)))), home = vec(HOME);
const score = (P) => { const seen = P.filter((p) => dot(p, home) > Math.cos(60 * D)), m = seen.reduce((s, p) => add(s, p, 1 / seen.length), [0, 0, 0]); return seen.length - 9 * len(cross(home, m)); };
let P = all, top = -1e9; for (let a = 0; a < 360; a += 5) { const q = all.map((p) => turn(p, to, a * D)), s = score(q); if (s > top) { top = s; P = q; } }
console.log(`${n} miejsc w ${lists.length} grupach: koszt ${best.cost.toFixed(1)}, najbliżej w grupie ${best.inner.toFixed(1)}°, między grupami ${best.outer.toFixed(1)}°, najdłuższa linia ${best.long.toFixed(1)}°, skrzyżowań ${best.x}`);
if (process.argv.includes('--write')) {
  let t = readFileSync(FILE, 'utf8'); const fix = (v) => String(Math.round(v * 10) / 10 || 0);
  files.forEach((f, i) => { const id = f.match(/\?scene=(\w+)$/), key = id ? `scene('${id[1]}')` : `'${f}'`, lat = Math.asin(P[i][2]) / D, lon = Math.atan2(P[i][1], P[i][0]) / D, re = new RegExp(`(\\[${key.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}, )-?[\\d.]+, -?[\\d.]+`); if (!re.test(t)) throw new Error(`places.js: nie ma wpisu ${key}`); t = t.replace(re, `$1${fix(lat)}, ${fix(lon)}`); });
  writeFileSync(FILE, t); console.log('wpisane do js/start/globe/places.js');
}
