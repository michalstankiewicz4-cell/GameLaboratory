// MatKit — kora drzew: generatory warstw kory jako dane (barwa RGBA i wysokość), bez DOM i bez Three.js. Jedno miejsce
// kory dla obu kitów roślin: GrowKit (laboratorium biologiczne — dąb, lagerstremia, brzoza: warstwa młoda, stara i gruba
// u nasady; mapę normalnych liczy kit z wysokości) i PlantKit (laboratorium roślin — kora gatunku z cech BARK_DRAW:
// bruzdy, płyty, łuski, pierścienie, smugi, żebra, romby, przetchlinki), a w MatKit rodzaj „bark” (laboratorium
// materiałów). Przeniesione z kitów bez zmian w liczeniu (właściciel, 2026-12-21: „kora jako powierzchnia, jak metal”) —
// ten sam wynik co do piksela; wspólna kora z parametrami — następny krok.
//   barkLayers('oak' | 'crape' | 'birch') → { old, young, rough? }: { W, H, rgba: Uint8ClampedArray, height: Float32Array, ns }
//     (ns — siła mapy normalnych z wysokości, jak dotąd w kicie); wyniki zapamiętane
//   plantBark(kind) → { W, H, rgba } — kora gatunku PlantKit (BARK_DRAW[kind]); bez wysokości (PlantKit rysuje samą barwą)
//   BARK_DRAW, BARK_STYLES — cechy kory gatunków PlantKit, lista stylów dla laboratorium materiałów
import { lcg } from '../../core/rng.js';

const px = (W, H) => ({ data: new Uint8ClampedArray((W || 0) * (H ?? W) * 4) });   // jak ImageData: data Uint8ClampedArray
// szum wartości powtarzalny na torusie o okresie P komórek (GrowKit)
function tileNoise(P, seed) {
  const r = lcg(seed), g = new Float32Array(P * P); for (let i = 0; i < g.length; i++) g[i] = r();
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = (i, j) => g[(((j % P) + P) % P) * P + (((i % P) + P) % P)];
    return (a(xi, yi) * (1 - sx) + a(xi + 1, yi) * sx) * (1 - sy) + (a(xi, yi + 1) * (1 - sx) + a(xi + 1, yi + 1) * sx) * sy;
  };
}
const layer = (d, W, H, height, ns) => ({ W, H, rgba: d.data, height, ns });

function oakBarkLayers() {
  // stara kora
  const W = 1024, H = 1024, h = new Float32Array(W * H), d = px(W, H);
  const n1 = tileNoise(16, 11), n2 = tileNoise(64, 12), n3 = tileNoise(8, 13), nl = tileNoise(12, 14), nc = tileNoise(32, 15);
  const RIDGES = 5;   // listew na szerokość kafla
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H;
    const warp = (n3(u * 8, v * 8) - 0.5) * 0.9 + (n1(u * 16, v * 16) - 0.5) * 0.25;
    const xr = u * RIDGES + warp, col = Math.floor(xr), fr = xr - col;
    let tri = 1 - Math.abs(fr - 0.5) * 2;                                  // 0 w bruździe, 1 na grzbiecie
    tri = Math.min(1, Math.max(0, (tri - 0.18) / 0.5)); tri = tri * tri * (3 - 2 * tri);
    // poprzeczne pęknięcia listew (płyty) — inne w każdej listwie
    const cr = ((v * 7 + ((col * 0.618) % 1) + (n1(col * 3.1, v * 16) - 0.5) * 0.25) % 1 + 1) % 1;
    const crack = Math.exp(-Math.pow((cr - 0.5) / 0.035, 2)) * (0.5 + 0.5 * n3(col * 2, v * 8));
    let hh = tri * (1 - crack * 0.8) + (n2(u * 64, v * 64) - 0.5) * 0.12 + (n1(u * 16, v * 32) - 0.5) * 0.15;
    h[y * W + x] = hh;
    // barwa: dno bruzd ciemnobrązowe, grzbiety szare, porosty szarozielone na grzbietach
    const lich = Math.max(0, nl(u * 12, v * 12) - 0.55) * 2.2 * tri, k = Math.max(0, Math.min(1, hh));
    let R = 52 + 118 * k, G = 45 + 108 * k, B = 37 + 92 * k;
    R += (n2(u * 64, v * 64) - 0.5) * 14; G += (n2(u * 64 + 7, v * 64) - 0.5) * 12;
    R = R * (1 - lich) + 160 * lich; G = G * (1 - lich) + 166 * lich; B = B * (1 - lich) + 128 * lich;
    const warm = (nc(u * 32, v * 32) - 0.5) * 0.18; R *= 1 + warm; B *= 1 - warm;
    const o = (y * W + x) * 4; d.data[o] = R; d.data[o + 1] = G; d.data[o + 2] = B; d.data[o + 3] = 255;
  }
  const old = layer(d, W, H, h, 6);
  // młoda kora: gładka, oliwkowoszara, podłużne smugi i jasne poprzeczne przetchlinki
  const w = 512, hy = new Float32Array(w * w), d2 = px(w, w);
  const m1 = tileNoise(32, 21), m2 = tileNoise(8, 22), m3 = tileNoise(64, 23);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / w;
    const streak = m1(u * 32, v * 4) - 0.5, len = m3(u * 64, v * 16);
    const lent = len > 0.8 ? (len - 0.8) * 5 : 0;
    const hh = streak * 0.15 + lent * 0.6 + (m2(u * 8, v * 8) - 0.5) * 0.1;
    hy[y * w + x] = hh;
    let R = 124 + streak * 26 + (m2(u * 8, v * 8) - 0.5) * 18, G = 120 + streak * 24, B = 100 + streak * 18;
    R += lent * 70; G += lent * 50; B += lent * 30;
    const o = (y * w + x) * 4; d2.data[o] = R; d2.data[o + 1] = G; d2.data[o + 2] = B; d2.data[o + 3] = 255;
  }
  const young = layer(d2, w, w, hy, 3);
  return { old, young };
}

function crapeBarkLayers() {
  const W = 1024, h = new Float32Array(W * W), d = px(W, W);
  const n1 = tileNoise(6, 31), n2 = tileNoise(12, 32), n3 = tileNoise(48, 33), n4 = tileNoise(4, 34);
  const COLS = [[226, 212, 186], [182, 112, 66], [150, 146, 134], [128, 136, 112], [204, 150, 104]];
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / W;
    // płaty wydłużone wzdłuż pnia: szum rozciągnięty w pionie, progi dzielą korę na plamy
    const a = n1(u * 6, v * 3 + (n4(u * 4, v * 4) - 0.5) * 0.8), b = n2(u * 12, v * 6);
    const layer = Math.min(4, Math.floor((a * 0.75 + b * 0.25) * 6.2 - 0.6));
    const k = Math.max(0, layer), col = COLS[k], edge = Math.abs(((a * 0.75 + b * 0.25) * 6.2 - 0.6) - Math.round((a * 0.75 + b * 0.25) * 6.2 - 0.6));
    const fine = (n3(u * 48, v * 24) - 0.5);
    h[y * W + x] = k * 0.06 + fine * 0.05 - Math.exp(-edge * 40) * 0.04;
    const shade = 1 + fine * 0.12 - Math.exp(-edge * 30) * 0.18;
    const o = (y * W + x) * 4; d.data[o] = col[0] * shade; d.data[o + 1] = col[1] * shade; d.data[o + 2] = col[2] * shade; d.data[o + 3] = 255;
  }
  const old = layer(d, W, W, h, 3);
  const w = 256, hy = new Float32Array(w * w), d2 = px(w, w), m1 = tileNoise(16, 41), m2 = tileNoise(64, 42);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / w, st = m1(u * 16, v * 4) - 0.5, fine = m2(u * 64, v * 64) - 0.5;
    hy[y * w + x] = st * 0.1 + fine * 0.05;
    const o = (y * w + x) * 4; d2.data[o] = 136 + st * 30 + fine * 14; d2.data[o + 1] = 84 + st * 18; d2.data[o + 2] = 62 + st * 12; d2.data[o + 3] = 255;
  }
  const young = layer(d2, w, w, hy, 2);
  return { old, young };
}

function birchBarkLayers() {
  const W = 1024, h = new Float32Array(W * W), d = px(W, W);
  const n1 = tileNoise(8, 51), n2 = tileNoise(32, 52), n3 = tileNoise(64, 53), nl = tileNoise(16, 54);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / W;
    // przetchlinki: krótkie poziome kreski (wzdłuż obwodu = u), gęste rzędy
    const row = (v * 26 + (n1(u * 8, v * 8) - 0.5) * 0.6) % 1, lenX = nl(u * 16, Math.floor(v * 26) * 3.7);
    const lent = Math.exp(-Math.pow((row - 0.5) / 0.05, 2)) * (lenX > 0.62 ? 1 : 0);
    const peel = n2(u * 32, v * 8), patch = n1(u * 8, v * 2), crack = Math.max(0, n3(u * 64, v * 16) - 0.8) * 4;
    let R = 232, G = 230, B = 222;
    R -= (1 - peel) * 18; G -= (1 - peel) * 16; B -= (1 - peel) * 10;
    if (patch < 0.3) { R -= 30; G -= 28; B -= 22; }                     // starsza, szarawa kora
    if (peel > 0.82) { R = 214; G = 168; B = 136; }                       // płat odchodzi — pod spodem różowobrązowo
    const k = Math.min(1, lent * 1.2 + crack * 0.5); R = R * (1 - k) + 30 * k; G = G * (1 - k) + 28 * k; B = B * (1 - k) + 26 * k;
    h[y * W + x] = -lent * 0.5 - crack * 0.4 + peel * 0.08;
    const o = (y * W + x) * 4; d.data[o] = R; d.data[o + 1] = G; d.data[o + 2] = B; d.data[o + 3] = 255;
  }
  const old = layer(d, W, W, h, 4);
  const w = 256, hy = new Float32Array(w * w), d2 = px(w, w), m1 = tileNoise(16, 61), m2 = tileNoise(64, 62);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / w, wart = m2(u * 64, v * 64) > 0.78 ? 1 : 0, st = m1(u * 16, v * 4) - 0.5;
    hy[y * w + x] = wart * 0.4 + st * 0.05;
    const o = (y * w + x) * 4; d2.data[o] = 118 + st * 20 + wart * 60; d2.data[o + 1] = 70 + st * 12 + wart * 50; d2.data[o + 2] = 52 + st * 8 + wart * 40; d2.data[o + 3] = 255;
  }
  const young = layer(d2, w, w, hy, 3);
  // gruba kora u nasady: czarne, głęboko spękane płyty, między nimi pasma białej
  const W3 = 512, h3 = new Float32Array(W3 * W3), d3 = px(W3, W3), q1 = tileNoise(6, 71), q2 = tileNoise(24, 72);
  for (let y = 0; y < W3; y++) for (let x = 0; x < W3; x++) {
    const u = x / W3, v = y / W3, xr = u * 6 + (q1(u * 6, v * 3) - 0.5) * 1.2, fr = xr - Math.floor(xr), ridge = 1 - Math.abs(fr - 0.5) * 2;
    const white = q2(u * 24, v * 6) > 0.72 ? 1 : 0, k = Math.min(1, Math.max(0, (ridge - 0.2) / 0.6));
    h3[y * W3 + x] = k * 0.6 + (q2(u * 24, v * 24) - 0.5) * 0.1;
    let R = 34 + 40 * k, G = 32 + 36 * k, B = 30 + 32 * k; if (white && k > 0.5) { R = 196; G = 194; B = 186; }
    const o = (y * W3 + x) * 4; d3.data[o] = R; d3.data[o + 1] = G; d3.data[o + 2] = B; d3.data[o + 3] = 255;
  }
  const rough = layer(d3, W3, W3, h3, 6);
  return { old, young, rough };
}

const LAYERS = { oak: oakBarkLayers, crape: crapeBarkLayers, birch: birchBarkLayers }, _layers = {};
export function barkLayers(style) {
  if (!Object.hasOwn(LAYERS, style)) throw new Error(`barkLayers: style — one of ${Object.keys(LAYERS).join(', ')}`);
  return _layers[style] || (_layers[style] = LAYERS[style]());
}

/* ---------------- kora gatunków PlantKit ---------------- */
export const BARK_DRAW = {
  spruce: { base: [52, 30, 22], plates: true, contrast: 0.45 },
  pine: { base: [70, 52, 40], furrows: true, contrast: 0.55 },
  birch: { base: [222, 220, 210], lenticels: true, contrast: 0.12 },
  oak: { base: [72, 66, 58], furrows: true, contrast: 0.7 },
  palm: { base: [104, 84, 60], diamonds: true, contrast: 0.5 },
  acacia: { base: [70, 58, 48], furrows: true, contrast: 0.45 },
  juniper: { base: [92, 58, 40], shreds: true, contrast: 0.5 },
  hazel: { base: [112, 92, 72], lenticels: true, contrast: 0.2 },
  hawthorn: { base: [96, 88, 78], furrows: true, contrast: 0.45 },
  blackthorn: { base: [44, 36, 34], plates: true, contrast: 0.4 },
  mugo: { base: [78, 72, 66], plates: true, contrast: 0.5 },
  creosote: { base: [112, 106, 96], furrows: true, contrast: 0.3 },
  thornbush: { base: [118, 110, 98], shreds: true, contrast: 0.35 },
  saguaro: { base: [70, 100, 58], ribs: 16, contrast: 0.35 },
  opuntia: { base: [74, 108, 56], contrast: 0.2 },
  larch: { base: [96, 56, 40], furrows: true, plates: true, contrast: 0.55 },
  dwarfbirch: { base: [92, 50, 40], lenticels: true, contrast: 0.25 },
  baobab: { base: [148, 132, 120], furrows: true, contrast: 0.22 },
  coconut: { base: [128, 120, 106], rings: true, contrast: 0.3 },
  banana: { base: [104, 112, 58], streaks: true, contrast: 0.35 },
  treefern: { base: [62, 44, 32], shreds: true, diamonds: true, contrast: 0.5 },
  kapok: { base: [112, 110, 100], furrows: true, contrast: 0.2 },
};

const _plant = {};
export function plantBark(kind) {
  kind = kind || 'juniper';   // plants without woody stems (ferns, dwarf shrubs, grass): their few stems take juniper bark
  if (_plant[kind]) return _plant[kind];
  const W = 256, H = 512, d = px(W, H), r = lcg(kind.length * 131 + 7), B = BARK_DRAW[kind];
  const N = 64, n1 = Array.from({ length: N * N }, () => r());
  const vn = (x, y, s) => { x = x / s; y = y / s; const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, a = (i, j) => n1[(((j % N) + N) % N) * N + (((i % N) + N) % N)];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (a(xi, yi) * (1 - sx) + a(xi + 1, yi) * sx) * (1 - sy) + (a(xi, yi + 1) * (1 - sx) + a(xi + 1, yi + 1) * sx) * sy; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0.5 + (vn(x, y, 16) - 0.5) * 0.5 + (vn(x, y, 5) - 0.5) * 0.3;
    if (B.furrows) { const f = Math.abs(Math.sin((x + vn(x, y, 40) * 60) / W * Math.PI * 7)); v *= 0.45 + 0.75 * Math.pow(f, 0.6); }
    if (B.plates) { const f = vn(x * 1.4, y * 0.8, 9); v *= 0.6 + 0.6 * f; }
    if (B.shreds) { const f = Math.abs(Math.sin((x + vn(x, y, 60) * 40) / W * Math.PI * 14)); v *= 0.6 + 0.5 * f; }
    if (B.rings) { const f = (y % 26) / 26; v *= 0.72 + 0.35 * Math.min(1, Math.abs(f - 0.5) * 4); }   // coconut: leaf scars ringing the trunk
    if (B.streaks) { const f = vn(x * 3, y * 0.15, 8); v *= 0.6 + 0.6 * f; if (vn(x, y, 30) > 0.68) v *= 0.55; }   // banana: lengthwise streaks, brown blotches
    if (B.ribs) { const f = Math.cos(x / W * Math.PI * 2 * B.ribs); v *= 0.62 + 0.38 * (0.5 + 0.5 * f); if (f > 0.85 && (y % 22) < 3) v = 1.6; }   // ribs, the areoles on their crests
    if (B.diamonds) { const u = ((x / W * 6 + y / H * 4) % 1 + 1) % 1, w = ((x / W * 6 - y / H * 4) % 1 + 1) % 1; v *= 0.45 + 0.9 * Math.min(1, Math.min(u, 1 - u, w, 1 - w) * 5); }
    let [R, G, Bc] = B.base, k = 1 + (v - 0.5) * 2 * B.contrast;
    if (B.lenticels && kind === 'birch') {                              // birch: black horizontal lenticels and dark patches
      const l = vn(x * 0.25, y * 3, 6), p = vn(x, y, 50);
      if (l > 0.72) k *= 0.25; if (p > 0.7) k *= 0.35 + (1 - p) * 1.5;
    } else if (B.lenticels) { if (vn(x * 0.3, y * 2.5, 5) > 0.78) k *= 1.5; }   // hazel: pale lenticels on smooth bark
    const i = (y * W + x) * 4; d.data[i] = Math.min(255, R * k); d.data[i + 1] = Math.min(255, G * k); d.data[i + 2] = Math.min(255, Bc * k); d.data[i + 3] = 255;
  }
  return (_plant[kind] = { W, H, rgba: d.data });
}

// style kory dla rodzaju „bark” MatKit: warstwy GrowKit i kora gatunków PlantKit
export const BARK_STYLES = [
  ...['oak', 'crape', 'birch'].flatMap((s) => ['old', 'young', ...(s === 'birch' ? ['rough'] : [])].map((l) => s + '.' + l)),
  ...Object.keys(BARK_DRAW).map((k) => 'plant.' + k),
];
// mapy stylu: { W, H, rgba, height } (kora PlantKit — wysokość z jasności, bo kit rysuje samą barwą)
export function barkStyle(style) {
  const [a, b] = String(style).split('.');
  if (a === 'plant') {
    if (!Object.hasOwn(BARK_DRAW, b)) throw new Error('barkStyle: unknown plant bark ' + b);
    const p = plantBark(b), h = new Float32Array(p.W * p.H);
    for (let i = 0; i < h.length; i++) h[i] = (p.rgba[i * 4] * 0.3 + p.rgba[i * 4 + 1] * 0.59 + p.rgba[i * 4 + 2] * 0.11) / 255;
    return { W: p.W, H: p.H, rgba: p.rgba, height: h };
  }
  const L = barkLayers(a);
  if (!Object.hasOwn(L, b)) throw new Error('barkStyle: unknown layer ' + style);
  return L[b];
}
