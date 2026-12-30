// Modele na planetę strony startowej z prawdziwych modeli silnika. Przeglądarka składa scenkę według przepisu (./recipes.js),
// siatka jest upraszczana (./mesh.mjs), a barwy wierzchołków zdjęte z obrazu (./bake-page.js). Wynik: assets/globe/<nazwa>.bin,
// czyta go js/start/globe/models/baked.js. To tylko element strony startowej: laboratoria i doktor modeli go nie znają.
//   npm i --prefix ~/.cache/gamelab-globe meshoptimizer      (raz)
//   node tools/globe/bake.mjs polonez [masonry …] [--pictures folder]     przepisy: node tools/globe/bake.mjs --list
// Opis: docs/tools/globe.md.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join as path } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { ROOT, serve, launch } from '../shared/headless.mjs';
import { compact, crease, extent, inset, join, normals, pack, simplify, spread, subdivide, weld } from './mesh.mjs';

const stop = (m) => { console.error(m); process.exit(1); };
// tri — trójkąty po uproszczeniu; edge — najdłuższy bok (ułamek wielkości, rośnie, gdy trójkątów wyszłoby ponad 2 · tri); r, h — promień podstawy i wysokość w jednostkach planety;
// cull — bez ścian niewidocznych z zewnątrz; crease — od jakiego załamania krawędź jest ostra (rad); fine, keep — części upraszczane
// osobno i mniej; turn — obrót (stopnie); floor — model staje na y = 0; leaves, leaf — ile liści zostaje i ile razy większe; gain — rozjaśnienie (liście przyciemnia cień korony)
const DEFAULTS = { tri: 9000, edge: 0.1, r: 0.8, h: 1.35, cull: true, crease: 0.6, fine: null, keep: 0.4, turn: 0, floor: true, weld: 2e-4, tol: 0.008, leaves: 0, leaf: 1, gain: 1 };

async function simplifier() {
  try { const m = await import(pathToFileURL(createRequire(path(homedir(), '.cache', 'gamelab-globe', 'x.js')).resolve('meshoptimizer/simplifier')).href); await m.MeshoptSimplifier.ready; return m.MeshoptSimplifier; }
  catch (e) { return stop(`Brak pakietu meshoptimizer (${e.code || e.message}). Zainstaluj: npm i --prefix ~/.cache/gamelab-globe meshoptimizer`); }
}
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'), f32 = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const pick = (P, keep) => { const n = keep.reduce((s, k) => s + (k ? 9 : 0), 0), Q = new Float32Array(n); let q = 0; keep.forEach((k, t) => { if (k) { Q.set(P.subarray(t * 9, t * 9 + 9), q); q += 9; } }); return Q; };

/** liście (części z nazwą „leaf…”): co któryś, powiększony i spłaszczony do rombu z dwóch trójkątów */
function leaves(P, groups, most, scale) {
  const V = [], S = [], F = []; let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const total = groups.reduce((s, [, , n]) => s + n, 0), share = Math.min(1, most / total), k = Math.min(5, Math.sqrt(1 / share)) * scale;
  for (const [from, tri, n] of groups) for (let i = 0; i < n; i++) {
    if (rnd() > share) continue; const L = P.subarray((from + i * tri) * 9, (from + (i + 1) * tri) * 9), c = [0, 0, 0], m = L.length / 3; for (let j = 0; j < L.length; j++) c[j % 3] += L[j] / m;
    let u = null, w = null, a = 0, b = 0; for (let j = 0; j < m; j++) { const d = c.map((q, x) => L[j * 3 + x] - q), l = Math.hypot(...d); if (l > a) { a = l; u = d; } } if (a < 1e-9) continue;
    for (let j = 0; j < m; j++) { const d = c.map((q, x) => L[j * 3 + x] - q), t = (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / a / a, e = d.map((q, x) => q - u[x] * t), l = Math.hypot(...e); if (l > b) { b = l; w = e; } } if (!w) continue;
    const at = V.length / 3; for (const [d, g] of [[u, 1], [w, 1], [u, -1], [w, -1]]) { V.push(...c.map((q, x) => q + d[x] * g * k)); S.push(...c.map((q, x) => q + d[x] * g * 0.3)); } F.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  return { m: { V: Float64Array.from(V), F: Uint32Array.from(F) }, S: Float64Array.from(S) };
}

async function bake(page, S, name, pictures) {
  const got = await page.evaluate((n) => window.Bake.start(n), name), o = { ...DEFAULTS, ...got.options }; let P = f32(got.P), fine = [], groups = []; const size = extent(P).size;
  const paint = async (A, N) => { const r = await page.evaluate(([p, n, t]) => window.Bake.paint(p, n, t), [b64(Float32Array.from(A)), b64(Float32Array.from(N)), o.tol]); return { ...r, C: new Uint8Array(Buffer.from(r.C, 'base64')) }; };
  { let k = 0; const re = o.fine && new RegExp(o.fine), keep = []; for (const [part, tris, copies] of got.parts) { const leaf = o.leaves && /^leaf|leaves/i.test(part); if (leaf) groups.push([k, tris / copies, copies]); for (let i = 0; i < tris; i++) { keep.push(!leaf); fine.push(!!re && re.test(part)); } k += tris; } if (groups.length) { groups = leaves(P, groups, o.leaves, o.leaf); fine = fine.filter((_, i) => keep[i]); P = pick(P, keep); } else groups = null; }
  if (process.env.PARTS) console.log(got.parts.map(([a, b]) => `${a} ${b}`).join(', ').slice(0, 1500));
  const before = P.length / 9;
  if (o.cull) {   // cztery punkty na trójkąt: środek i trzy bliżej rogów
    const T = P.length / 9, A = new Float32Array(T * 12), N = new Float32Array(T * 12);
    for (let t = 0; t < T; t++) { const q = P.subarray(t * 9, t * 9 + 9), ab = [q[3] - q[0], q[4] - q[1], q[5] - q[2]], ac = [q[6] - q[0], q[7] - q[1], q[8] - q[2]], n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]], l = Math.hypot(...n) || 1, m = [0, 1, 2].map((c) => (q[c] + q[c + 3] + q[c + 6]) / 3); for (let s = 0; s < 4; s++) for (let c = 0; c < 3; c++) { A[t * 12 + s * 3 + c] = s ? m[c] * 0.15 + q[(s - 1) * 3 + c] * 0.85 : m[c]; N[t * 12 + s * 3 + c] = n[c] / l; } }
    const { C } = await paint(A, N), see = Array.from({ length: T }, (_, t) => [0, 1, 2, 3].some((s) => C[(t * 4 + s) * 4 + 3] === 255)); P = pick(P, see); fine = fine.filter((_, i) => see[i]);
  }
  let m = simplify(S, weld(pick(P, fine.map((f) => !f)), size * o.weld), o.tri);
  if (fine.some(Boolean)) { const w = weld(pick(P, fine), size * o.weld / 4); m = join(m, simplify(S, w, Math.round(w.F.length / 3 * o.keep))); }
  if (o.edge) for (let e = o.edge, base = m; ; e *= 1.4) { m = subdivide(base, size * e); if (m.F.length / 3 <= o.tri * 2 || e > 0.5) break; }
  m = compact(m); let at = m.V; if (o.crease) { m = crease(m, o.crease); at = inset(m); }
  if (groups) { const s = new Float64Array(at.length + groups.S.length); s.set(at); s.set(groups.S, at.length); m = join(m, groups.m); at = s; }
  const { C, miss, picture } = await paint(at, normals(m)); spread(C, m.F); if (o.gain !== 1) for (let i = 0; i < C.length; i++) if (i % 4 < 3) C[i] = Math.min(255, Math.round(C[i] * o.gain ** (1 / 2.2)));
  if (pictures) writeFileSync(path(pictures, `${name}.png`), Buffer.from(picture, 'base64'));
  // ustawienie na planecie: środek nad podstawą, wielkość z r i h
  const a = o.turn * Math.PI / 180, V = m.V.slice(); for (let i = 0; i < V.length; i += 3) { const x = V[i], z = V[i + 2]; V[i] = x * Math.cos(a) + z * Math.sin(a); V[i + 2] = -x * Math.sin(a) + z * Math.cos(a); }
  const e = extent(V), c = [(e.lo[0] + e.hi[0]) / 2, o.floor ? e.lo[1] : 0, (e.lo[2] + e.hi[2]) / 2]; let far = 0; for (let i = 0; i < V.length; i += 3) far = Math.max(far, Math.hypot(V[i] - c[0], V[i + 2] - c[2]));
  const k = Math.min(o.r / far, o.h / (e.hi[1] - c[1])); for (let i = 0; i < V.length; i++) V[i] = (V[i] - c[i % 3]) * k;
  const bin = pack(V, m.F, C), dir = path(ROOT, 'assets', 'globe'); mkdirSync(dir, { recursive: true }); writeFileSync(path(dir, `${name}.bin`), bin);
  console.log(`${name}: ${Math.round(before)} → ${m.F.length / 3} trójkątów, ${V.length / 3} wierzchołków, bez barwy ${miss}, skala ${k.toPrecision(4)}, wysokość ${((e.hi[1] - c[1]) * k).toFixed(2)}, ${Math.round(bin.length / 1024)} kB`);
}

const args = process.argv.slice(2), cut = args.indexOf('--pictures'), pictures = cut < 0 ? null : args.splice(cut, 2)[1]; if (pictures && !existsSync(pictures)) stop(`nie ma folderu ${pictures}`);
const S = await simplifier(), { srv, base } = await serve(), browser = await launch(); let bad = 0;
async function open() {
  const page = await (await browser.newContext({ viewport: { width: 800, height: 600 }, bypassCSP: true })).newPage(); page.setDefaultTimeout(600000);
  page.on('pageerror', (e) => console.error('  błąd strony:', e.message.slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error') console.error('  konsola:', m.text().slice(0, 300)); });
  await page.goto(`${base}labs/scale.html`, { waitUntil: 'commit' }); await page.addScriptTag({ type: 'module', url: `${base}tools/globe/bake-start.js` }); await page.waitForFunction(() => window.Bake); return page;
}
{ const page = await open(), all = await page.evaluate(() => window.Bake.names()); if (args[0] === '--list' || !args.length) { console.log(all.join('\n')); args.length = 0; } for (const n of args) if (!all.includes(n)) stop(`nie ma przepisu „${n}” (tools/globe/recipes.js); są: ${all.join(', ')}`); await page.context().close(); }
for (const n of args) { const page = await open(); try { await bake(page, S, n, pictures); } catch (e) { bad++; console.error(`${n}: ${e.message.slice(0, 600)}`); } await page.context().close(); }
await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
