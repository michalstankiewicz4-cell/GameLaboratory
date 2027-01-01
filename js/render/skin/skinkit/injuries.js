// SkinKit: rany i krew — nakładka na całe ciało
import { mulberry32nz as rng } from '../../../core/rng.js';
import { clamp, normalize } from './defs.js';
import { afterChunk } from './maps.js';
import { fbm, mix3, wrapS } from './generate.js';

// rany i krew raz na całe ciało (nie powtarzane z kafelkiem): nakładka w UV bryły 0…1, odległości w metrach ciała
// (body — metry na całe UV [u, v]); stemplowane w prostokątach ran i plam. → { res, col (RGBA sRGB, A — pokrycie),
// nrm (RGB — normalne z wysokości ran, A — 1 włosy / 0 wygolone), rgh (R — szorstkość, G — waga) }
export function injuries(d0, { res = 1024, body = [1.9, 0.95] } = {}) {
  const d = normalize(d0);
  if (!(Array.isArray(body) && body.length === 2 && body.every((x) => Number.isFinite(x) && x > 0))) throw new Error('SkinKit.injuries: body must be [u metres, v metres]');
  if (!(d.wounds > 0 || d.blood > 0)) return null;
  const [BU, BV] = body, N = res * res, S = d.seed * 157 + 11, r = rng(S), rough = fbm(S + 1, 16, 3), edgeN = fbm(S + 2, 48, 3);
  const core = new Float32Array(N), rimA = new Float32Array(N), bl = new Float32Array(N), Hd = new Float32Array(N);
  const area = BU * BV, many = (k) => Math.max(k > 0 ? 1 : 0, Math.round(k * clamp(area / 0.6, 0.5, 5)));
  // stempel: przejście po pikselach prostokąta wokół (cx, cy) o półwymiarach (hx, hy) metrów; fn(i, dx, dy) w metrach
  const stamp = (cx, cy, hx, hy, fn) => {
    const x0 = Math.floor((cx - hx / BU) * res), x1 = Math.ceil((cx + hx / BU) * res), y0 = Math.floor((cy - hy / BV) * res), y1 = Math.ceil((cy + hy / BV) * res);
    for (let y = y0; y <= y1; y++) { if (y < 0 || y >= res) continue; for (let x = x0; x <= x1; x++) { const px = ((x % res) + res) % res, i = y * res + px; fn(i, wrapS((px + 0.5) / res - cx) * BU, ((y + 0.5) / res - cy) * BV, (px + 0.5) / res, (y + 0.5) / res); } }
  };
  const cuts = [];
  for (let k = 0, n = many(d.wounds * 5); k < n; k++) { const a = r() * Math.PI, L = 0.03 + r() * 0.1; cuts.push({ x: r(), y: 0.12 + r() * 0.76, a, L, w: 0.002 + r() * 0.004 }); }
  if (d.wounds > 0.3) for (let k = 0, n = many(1); k < n; k++) {   // ślady pazurów: trzy równoległe rysy
    const x = r(), y = 0.15 + r() * 0.7, a = r() * Math.PI, L = 0.07 + r() * 0.06, sp = 0.011;
    for (let j = -1; j <= 1; j++) cuts.push({ x: x - Math.sin(a) * sp * j / BU, y: y + Math.cos(a) * sp * j / BV, a, L, w: 0.0018 });
  }
  for (const c of cuts) {
    const ca = Math.cos(c.a), sa = Math.sin(c.a), half = c.L / 2 + c.w * 3;
    stamp(c.x, c.y, half, half, (i, dx, dy, u, v) => {
      const along = dx * ca + dy * sa, across = -dx * sa + dy * ca, t = along / c.L + 0.5;
      if (t < 0 || t > 1) return;
      const w = c.w * (0.5 + 0.9 * Math.sin(Math.PI * t)) * (0.8 + 0.4 * edgeN(u, v)), dd = Math.abs(across);
      if (dd < w) { const q = 1 - dd / w; core[i] = Math.max(core[i], 0.4 + 0.6 * q); Hd[i] = Math.min(Hd[i], -q); }
      else if (dd < w * 2.8) { const q = 1 - (dd - w) / (w * 1.8); rimA[i] = Math.max(rimA[i], q); Hd[i] = Math.max(Hd[i], Hd[i] < 0 ? Hd[i] : 0.15 * q); }
    });
  }
  // krew: rozbryzgi (plama i krople wokół), zacieki w dół (malejące v), także z ran
  const drips = [];
  for (let k = 0, n = many(d.blood * 7); k < n; k++) {
    const x = r(), y = 0.1 + r() * 0.8, rad = 0.01 + r() * 0.035;
    const blob = (bx, by, rr) => stamp(bx, by, rr * 1.3, rr * 1.3, (i, dx, dy, u, v) => { const q = Math.hypot(dx, dy) / (rr * (0.75 + 0.5 * edgeN(u + bx, v))); if (q < 1) bl[i] = Math.max(bl[i], clamp((1 - q) * 6)); });
    blob(x, y, rad);
    for (let j = 0, nd = 3 + Math.floor(r() * 9); j < nd; j++) { const g = r() * 6.283, dist = rad * (1.3 + r() * 1.8); blob(x + Math.cos(g) * dist / BU, y + Math.sin(g) * dist / BV, rad * (0.06 + r() * 0.15)); }
    if (r() < 0.7) drips.push({ x: x + (r() - 0.5) * rad / BU, y, len: (0.02 + r() * 0.08) * (0.5 + d.blood), w: rad * (0.12 + r() * 0.1) });
  }
  if (d.blood > 0) for (const c of cuts) if (r() < 0.8) drips.push({ x: c.x, y: c.y, len: (0.015 + r() * 0.05) * (0.4 + d.blood), w: c.w * 1.3 });
  for (const o of drips) {
    stamp(o.x, o.y - o.len / BV / 2, o.w * 2.5, o.len / 2 + o.w, (i, dx, dy) => {
      const dv = -(dy - o.len / 2); if (dv < 0 || dv > o.len) return;   // w dół od początku
      const tt = dv / o.len, half = o.w * (1 - 0.6 * tt) * (tt > 0.9 ? 1.7 : 1), du = Math.abs(dx - 0.3 * o.w * Math.sin(dv * 300));
      if (du < half) bl[i] = Math.max(bl[i], clamp((1 - du / half) * 4));
    });
  }
  const fresh = d.bloodAge === 'fresh', bloodC = fresh ? [0.3, 0.01, 0.01] : [0.22, 0.07, 0.04], flesh = [0.42, 0.05, 0.05], clot = [0.18, 0.02, 0.02], rimC = [0.72, 0.33, 0.3];
  const col = new Uint8Array(N * 4), nrm = new Uint8Array(N * 4), rgh = new Uint8Array(N * 4);
  for (let y = 0, i = 0; y < res; y++) for (let x = 0; x < res; x++, i++) {
    const u = (x + 0.5) / res, v = (y + 0.5) / res;
    let c = [0, 0, 0], a = 0, rr = 0.5, rw = 0, hair = 1;
    if (rimA[i] > 0) { c = rimC; a = 0.5 * rimA[i]; rr = 0.45; rw = 0.5 * rimA[i]; hair = 0; }
    if (core[i] > 0) { c = mix3(flesh, clot, rough(u, v)); a = core[i]; rr = 0.2; rw = 1; hair = 0; }
    if (bl[i] > 0) {
      const b = Math.min(1, bl[i]), ring = fresh ? 0 : clamp(1 - Math.abs(b - 0.25) * 6) * 0.5;
      c = a > 0 ? mix3(c, bloodC, b * 0.6) : bloodC.map((ch) => ch * (1 - ring)); a = Math.max(a, b * 0.92);
      rr = rr + ((fresh ? 0.12 : 0.75) - rr) * b; rw = Math.max(rw, b);
    }
    col[i * 4] = clamp(c[0]) * 255; col[i * 4 + 1] = clamp(c[1]) * 255; col[i * 4 + 2] = clamp(c[2]) * 255; col[i * 4 + 3] = clamp(a) * 255;
    rgh[i * 4] = clamp(rr) * 255; rgh[i * 4 + 1] = clamp(rw) * 255; rgh[i * 4 + 3] = 255;
    // normalne z wysokości ran (zawinięte w u), siła z metrów na piksel
    const hl = Hd[y * res + (x - 1 + res) % res], hr = Hd[y * res + (x + 1) % res], hd = Hd[Math.max(0, y - 1) * res + x], hu = Hd[Math.min(res - 1, y + 1) * res + x];
    const k = 0.0012 * res / BU, nx = (hl - hr) * k, ny = (hd - hu) * k, l = Math.hypot(nx, ny, 1);
    nrm[i * 4] = (nx / l * 0.5 + 0.5) * 255; nrm[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255; nrm[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[i * 4 + 3] = hair * 255;
  }
  return { res, col, nrm, rgh };
}
// wstrzyknięcie nakładki ran i krwi do shadera materiału (UV bryły; po mapach rodzaju): barwa z pokryciem, szorstkość,
// metaliczność gaśnie, normalne ran (gdy materiał ma mapę normalnych); vInjUv — UV bryły (włosy: UV nasady)
function addInjuries(m, U, { uvFrom = 'uv' } = {}) {
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey, normal = !!m.normalMap;
  m.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vInjUv;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n  vInjUv = ${uvFrom};`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tInj, tInjN, tInjR; varying vec2 vInjUv;');
    sh.fragmentShader = afterChunk(sh.fragmentShader, 'roughnessmap_fragment', '\n  vec4 injR = texture2D(tInjR, vInjUv); roughnessFactor = mix(roughnessFactor, injR.r, injR.g);');
    sh.fragmentShader = afterChunk(sh.fragmentShader, 'metalnessmap_fragment', '\n  metalnessFactor *= 1.0 - texture2D(tInj, vInjUv).a;');
    // barwa po mapie (i po zmianach rodzaju w miejscu mapy — dlatego przed lights)
    sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', '  { vec4 inj = texture2D(tInj, vInjUv); diffuseColor.rgb = mix(diffuseColor.rgb, inj.rgb, inj.a); }\n#include <alphamap_fragment>');
    if (normal) sh.fragmentShader = afterChunk(sh.fragmentShader, 'normal_fragment_maps', '\n  { vec3 injN = texture2D(tInjN, vInjUv).xyz * 2.0 - 1.0; normal = normalize(normal + tbn * vec3(injN.xy, 0.0)); }');
  };
  m.customProgramCacheKey = function () { return (prevKey ? prevKey.call(this) : '') + '|inj'; };
}

export { addInjuries };
