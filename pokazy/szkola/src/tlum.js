// Tłum: ludzie widzą się z wyprzedzeniem i dobierają kurs oraz tempo tak, żeby się minąć. Nikt nie przechodzi przez drugiego,
// a skręt i zmiana prędkości mają granice, więc nie ma uskoków w bok. Gdy dwie osoby wchodzą sobie w drogę, skręcają tułów i mijają się bokiem:
// na tę chwilę zajmują mniej miejsca (właściciel, 2026-12-30).
const PI = Math.PI, TAU = PI * 2, C = 1.5, hash = new Map(), OFF = [0, .22, -.22, .45, -.45, .75, -.75, 1.15, -1.15, 1.75, -1.75], SPD = [1, .62, .28, 0];
const wrap = (d) => { d %= TAU; return d > PI ? d - TAU : d < -PI ? d + TAU : d; }, key = (x, z) => Math.floor(x / C) * 4096 + Math.floor(z / C);
/** co krok: spis wszystkich ludzi { x, y, z, vx, vz, r, still } */
export function begin(L) { hash.clear(); for (const o of L) { const k = key(o.x, o.z), c = hash.get(k); if (c) c.push(o); else hash.set(k, [o]); } }
/** ile miejsca zajmuje osoba idąca bokiem */
export const WASKO = .52; const pr = (n, k = n.bok || 0) => n.r * (1 - (1 - WASKO) * k);
const near = []; function around(o, R) { near.length = 0; const a = Math.floor((o.x - R) / C), b = Math.floor((o.x + R) / C), c = Math.floor((o.z - R) / C), d = Math.floor((o.z + R) / C); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) for (const n of hash.get(i * 4096 + j) || []) if (n !== o && Math.abs(n.y - o.y) < 1.1 && (n.x - o.x) ** 2 + (n.z - o.z) ** 2 < R * R) near.push(n); return near; }
/** czas do zderzenia przy prędkości (vx, vz); Infinity — miną się */
function ttc(o, n, vx, vz, R) { const dx = n.x - o.x, dz = n.z - o.z, c = dx * dx + dz * dz - R * R, wx = vx - n.vx * .85, wz = vz - n.vz * .85, b = dx * wx + dz * wz; if (c < 0) return b > 0 ? 0 : Infinity; const a = wx * wx + wz * wz, D = b * b - a * c; return b <= 0 || D <= 0 || a < 1e-6 ? Infinity : (b - Math.sqrt(D)) / a; }
/** czy ktoś z naprzeciwka albo stojący zastawia drogę z bliska; ustala, którym bokiem się minąć (piersią do tej osoby) */
function zajscie(o, L, v) { let b = null, bm = 1.35; const s = Math.sin(o.head), c = Math.cos(o.head); for (const n of L) { const dx = n.x - o.x, dz = n.z - o.z, m = Math.hypot(dx, dz), w = dx * s + dz * c; if (m > bm || w < -.25 || Math.abs(dx * c - dz * s) > .62 || n.vx * s + n.vz * c > v * .35) continue; bm = m; b = n; } if (!b) return false; if (!(o.bokT > 0) && !(o.bok > .1)) { const q = (b.x - o.x) * c - (b.z - o.z) * s; o.bokZ = b.bokT > 0 && b.bokZ ? b.bokZ : Math.abs(q) > .04 ? Math.sign(q) : -1; } o.bokT = .45; return true; }
/** czy na odcinku jest coś, co spełnia f; sprawdza co najwyżej co 10 cm, więc długi krok nie przeskoczy ściany */
const poDrodze = (f, x0, z0, x1, z1, min = 1) => { const n = Math.max(min, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .1)); for (let i = 1; i <= n; i++) if (f(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)) return true; return false; };
/**
 * Jeden krok w stronę (tx, tz) z tempem v. o trzyma stan: head (kurs), spd (prędkość), plan. free(x, z) — czy tam wolno stanąć.
 * Zwraca przebytą drogę; o.x, o.z są już przesunięte.
 */
export function steer(o, tx, tz, v, dt, free, mur = () => false) {
  if (!(dt > 0 && dt < 10)) return 0; // czas stoi: nic się nie rusza i nie ma prędkości
  const want = Math.atan2(tx - o.x, tz - o.z), dist = Math.hypot(tx - o.x, tz - o.z); o.head ??= want; o.spd ??= 0; o.think = (o.think ?? 0) - dt; o.stuck ??= 0;
  if (o.think <= 0) {
    o.think = .1 + .05 * ((o.id || 0) % 3); const L = around(o, 2.6); /* w tłumie, który idzie w tę samą stronę, każdy zbliża się do jego tempa; pilne sprawy tego nie słuchają */ { let n = 0, w = 0; const s = Math.sin(o.head), c = Math.cos(o.head); if (!o.pilne) for (const b of L) { const u = b.vx * s + b.vz * c, d = (b.x - o.x) * s + (b.z - o.z) * c; if (u > .35 && d > -.4) { n++; w += u; } } o.rytm = n > 2 ? .6 * Math.min(v, w / n) + .4 * v : 0; } if (o.rytm) v = o.rytm; const mk = zajscie(o, L, v), tight = o.stuck > 5 ? 0 : o.stuck > 2.2 ? .4 : o.stuck > 1 ? .7 : 1, here = o.stuck < 6 && free(o.x, o.z); let best = 1e9; o.oh = 0; o.os = 1;
    if (L.length || o.stuck > .3 || o.oh0) for (const f of OFF) { const h = want + f, sx = Math.sin(h), cz = Math.cos(h), wall = here && !free(o.x + sx * .34, o.z + cz * .34) ? 5 : here && !free(o.x + sx * .7, o.z + cz * .7) && dist > .8 ? 1.2 : 0; for (const s of SPD) { if (!s && f) continue; let T = Infinity, e = 0; for (const n of L) { const t = ttc(o, n, sx * v * s, cz * v * s, (pr(o, mk ? 1 : o.bok || 0) + pr(n, mk && n.idzie ? 1 : n.bok || 0)) * tight); if (t < T) T = t; if (t === 0) e += 4; } const c = Math.abs(f) * .75 + (f > 0 ? .07 : 0) + Math.abs(wrap(h - o.head)) * .35 + (1 - s) * .95 + (s ? wall : 0) + (T < 2.4 ? 1.5 * (2.4 - T) / (T + .28) : 0) + (s ? e : 0); if (c < best) { best = c; o.oh = f; o.os = s; } } }
    o.oh0 = o.oh !== 0 || o.os < 1;
  }
  o.bokT = Math.max(0, (o.bokT || 0) - dt); o.bok = Math.max(0, Math.min(1, (o.bok || 0) + (o.bokT > 0 ? 4.5 : -2.6) * dt));
  if (o.rytm && !o.pilne) v = Math.min(v, o.rytm); const slow = dist < .5 ? Math.max(.35, dist * 2) : 1, vs = v * o.os * slow, dh = wrap(want + o.oh - o.head), turn = (o.spd < .4 ? 5.5 : 3.4) * dt; o.head += Math.max(-turn, Math.min(turn, dh)); const lag = Math.abs(dh) > .9 ? .35 : 1; o.spd += Math.max(-4.5 * dt, Math.min(2.6 * dt, vs * lag - o.spd));
  const go = Math.min(o.spd * dt, Math.max(dist, .001) * 1.02), a = Math.abs(dh) < .5 && dist < .6 ? want : o.head; let nx = o.x + Math.sin(a) * go, nz = o.z + Math.cos(a) * go;
  for (const n of around(o, .8)) { const dx = nx - n.x, dz = nz - n.z, m = Math.hypot(dx, dz), R = (pr(o) + pr(n)) * (o.stuck > 5 ? 0 : o.stuck > 2.2 ? .5 : .85); if (m < R && m > 1e-4) { const k = Math.min(R - m, (.9 + o.spd) * dt); nx += dx / m * k; nz += dz / m * k; } }
  const da = (x, z) => !poDrodze((a, b) => !free(a, b), o.x, o.z, x, z), stoi = (x, z) => poDrodze(mur, o.x, o.z, x, z, 2);
  if (o.stuck < 6 && free(o.x, o.z) && !da(nx, nz)) { if (da(nx, o.z)) nz = o.z; else if (da(o.x, nz)) nx = o.x; else { nx = o.x; nz = o.z; } }
  // przez ścianę nie przechodzi nikt, także wypchnięty przez tłum: kto wszedł w jej margines, wraca na swoją stronę
  if (stoi(nx, nz)) { if (mur(o.x, o.z)) { let g = null; for (let r = .1; r < .45 && !g; r += .1) for (let i = 0; i < 8; i++) { const s = Math.sin(i * PI / 4), c = Math.cos(i * PI / 4); if (!mur(o.x + s * r, o.z + c * r)) { g = [s, c, r]; break; } } if (g) { const k = Math.min(g[2], 1.2 * dt); nx = o.x + g[0] * k; nz = o.z + g[1] * k; } else { nx = o.x; nz = o.z; } } else if (!stoi(nx, o.z)) nz = o.z; else if (!stoi(o.x, nz)) nx = o.x; else { nx = o.x; nz = o.z; } }
  const d = Math.hypot(nx - o.x, nz - o.z); o.stuck = d < v * dt * .25 ? o.stuck + dt : Math.max(0, o.stuck - dt * 2); o.vx = (nx - o.x) / dt; o.vz = (nz - o.z) / dt; o.x = nx; o.z = nz; return d;
}
