// Pixel Studio: one place for every way of making pixel art here.
//  3D model   → a model rendered small and lit in hard, hue-shifted steps, then palette, majority downsampling,
//               inner lines, outline, clean-up (render3d.js)
//  Generate   → sprites drawn straight in pixels by rules: planet, gem, potion, coin, tree, rock, fire, slime, tiles
//  Draw       → a pixel editor (pencil, eraser, fill, line, rectangle, picker, mirror, frames, onion skin, undo),
//               with sprites as text in and out — and "Edit in Draw" takes any result there for retouching (the hybrid)
//  Pixel Doctor checks whatever is shown and fixes what it can; export PNG (frame or sheet, any scale) and GIF.
import { PixelImage, PALETTES, paletteRGB, autoPalette, quantize, outline, removeOrphans, pixelPerfect, modeDownsample, toCanvas, sheet, fit, hex, toHex, colorsOf, oklab } from '../../render/pixel/core.js';
import { GENERATORS, GENERATOR_IDS } from '../../render/pixel/generators.js';
import { SUBJECTS, SUBJECT_IDS, render3d, innerLines } from '../../render/pixel/render3d.js';
import { examine } from '../../render/pixel/doctor.js';
import { encodeGIF } from '../../render/pixel/gif.js';
import { SPRITES } from '../../render/pixel/sprites.js';
import { loadState, pick, rangeChoices, ownKey, wholeOf } from '../shared/saved.js';
import { onGestureEnd } from '../../core/gesture.js';
import { savePNG } from '../shared/png.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'gameLab.pixel.v1';
// saved and pasted settings: only known keys, of the default's type, numbers inside the page's own slider and field
// ranges, choices from their lists (js/labs/shared/saved.js) — a broken value stays the default
const S_DEF = {
  mode: '3d', w: 48, h: 48, palette: 'auto', autoN: 14, dither: 'none', ditherK: 0.5, outline: 'selout', corners: false, orphans: true, perfect: true, zoom: 8, fps: 8,
  sub: 'adventurer', option: '', seed: 1, frames: 8, anim: 'walk', yaw: 35, pitch: 20, zoom3d: 1, lightAz: -45, lightEl: 45, steps: 4, contrast: 1, hueShift: 0.7, ambient: 0.25, ss: 3, inner: 0.015,
  gen: 'planet', gSeed: 3, gFrames: 16, gp: {},
};
const INT = ['w', 'h', 'autoN', 'zoom', 'fps', 'seed', 'frames', 'steps', 'ss', 'gSeed', 'gFrames'];
const CHOICES = {
  ...rangeChoices(['w', 'h', 'autoN', 'ditherK', 'zoom', 'fps', 'seed', 'frames', 'yaw', 'pitch', 'zoom3d', 'lightAz', 'lightEl', 'steps', 'contrast', 'hueShift', 'ambient', 'ss', 'inner', 'gSeed', 'gFrames'], (k) => (k === 'fps' ? 'animFps' : k)),   // „fps” na stronie to licznik klatek w dolnym pasku
  mode: ['3d', 'gen', 'draw'], palette: ownKey(PALETTES), dither: ['none', 'bayer2', 'bayer4'], outline: ['none', 'dark', 'selout'],
  sub: (v) => SUBJECT_IDS.includes(v), gen: (v) => GENERATOR_IDS.includes(v),
  gp: (v) => Object.values(v).every((x) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 6.29),
};
for (const k of INT) { const c = CHOICES[k]; CHOICES[k] = (v) => Number.isInteger(v) && (!c || c(v)); }
const S = loadState(KEY, S_DEF, CHOICES);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode */ } };

let frames = [new PixelImage(S.w, S.h)], shown = 0, raw = null, doctorView = null;

/* ---------------- the pipeline (3D and generators) ---------------- */
function palFor(src) {
  if (S.palette === 'free') return null;
  if (S.palette === 'auto') return autoPalette(src, S.autoN);
  return paletteRGB(S.palette);
}
function finish(src, { ss = 1, depths = null } = {}) {
  const pal = palFor(src);
  let out = src.map((f) => (pal ? quantize(f, pal, { dither: S.dither, strength: S.ditherK }) : f));
  out = out.map((f, k) => {
    let g = ss > 1 ? modeDownsample(f, ss) : f;
    if (depths && S.inner > 0) g = innerLines(g, depths[k], ss, S.inner);
    g = outline(g, { mode: S.outline, corners: S.corners });
    if (pal && (S.outline === 'selout' || (depths && S.inner > 0))) g = quantize(g, S.outline === 'dark' ? pal : pal.concat(S.palette === 'auto' ? [] : []));
    if (S.orphans) g = removeOrphans(g);
    if (S.perfect) { const dk = darkKeys(g); g = pixelPerfect(g, (k) => dk.has(k)); }
    return g;
  });
  return out;
}
// the outline-like colours: the darkest colour(s) that touch the empty background
function darkKeys(img) {
  const ks = new Map();
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) { const k = img.key(x, y); if (k < 0) continue; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => img.alpha(x + a, y + b) < 128)) ks.set(k, (ks.get(k) || 0) + 1); }
  const arr = [...ks.keys()].map((k) => [k, oklab([k >> 16, (k >> 8) & 255, k & 255])[0]]).sort((a, b) => a[1] - b[1]);
  return new Set(arr.slice(0, 1).map((a) => a[0]));
}
let busy = 0;
function run() {
  if (S.mode === 'draw') { frames = doc.frames; shown = Math.min(shown, frames.length - 1); afterFrames(); return; }
  clearTimeout(busy); $('status').textContent = 'rendering…'; const mode = S.mode;
  busy = setTimeout(() => {
    if (S.mode !== mode) return;   // w międzyczasie inny tryb: ten obraz już niepotrzebny
    const t0 = performance.now();
    try {
      if (S.mode === '3d') {
        const r = render3d({ subject: S.sub, option: S.option, seed: S.seed, frames: S.frames, anim: S.anim, yaw: S.yaw, pitch: S.pitch, zoom: S.zoom3d, lightAz: S.lightAz, lightEl: S.lightEl, steps: S.steps, contrast: S.contrast, hueShift: S.hueShift, ambient: S.ambient, ss: S.ss, w: S.w, h: S.h });
        raw = r.frames; frames = finish(r.frames, { ss: S.ss, depths: r.depths });
      } else {
        const G = GENERATORS[S.gen], par = { ...Object.fromEntries(Object.entries(G.params).map(([k, v]) => [k, S.gp[S.gen + '.' + k] ?? v])), seed: S.gSeed, frames: S.gFrames };
        raw = G.draw(S.w, S.h, par); frames = finish(raw);
      }
      $('status').textContent = `${frames.length} frame${frames.length > 1 ? 's' : ''} · ${frames[0].w}×${frames[0].h} · ${colorsOf(frames).length} colours · ${Math.round(performance.now() - t0)} ms`;
    } catch (e) { $('status').textContent = 'error: ' + e.message; console.error(e); }
    shown = 0; afterFrames();
  }, 60);
}
function afterFrames() { doctorView = null; if (S.mode === 'draw') drawStatus(); doctor(); draw(); }
let notSaved = '';   // dlaczego ostatnia zmiana rysunku nie jest zapisana
function drawStatus() { $('status').textContent = `drawing · ${frames.length} frame${frames.length > 1 ? 's' : ''} · ${frames[0].w}×${frames[0].h} · ${colorsOf(frames).length} colours${notSaved ? ' · ' + notSaved : ''}`; }

/* ---------------- preview ---------------- */
const view = $('stage'), vg = view.getContext('2d');
function draw() {
  const f = frames[shown % frames.length]; if (!f) return;
  const z = S.zoom; view.width = f.w * z; view.height = f.h * z;
  vg.imageSmoothingEnabled = false; vg.clearRect(0, 0, view.width, view.height);
  if (S.mode === 'draw' && $('onion').checked && frames.length > 1) { vg.globalAlpha = 0.25; vg.drawImage(toCanvas(frames[(shown + frames.length - 1) % frames.length]), 0, 0, view.width, view.height); vg.globalAlpha = 1; }
  vg.drawImage(toCanvas(f), 0, 0, view.width, view.height);
  if (S.mode === 'draw' && z >= 6) { vg.strokeStyle = 'rgba(255,255,255,.07)'; vg.lineWidth = 1; vg.beginPath(); for (let x = 0; x <= f.w; x++) { vg.moveTo(x * z + 0.5, 0); vg.lineTo(x * z + 0.5, view.height); } for (let y = 0; y <= f.h; y++) { vg.moveTo(0, y * z + 0.5); vg.lineTo(view.width, y * z + 0.5); } vg.stroke(); }
  if (doctorView) { vg.strokeStyle = '#ff4fa3'; vg.lineWidth = Math.max(1, z / 6); for (const [x, y] of doctorView) vg.strokeRect(x * z + 1, y * z + 1, z - 2, z - 2); }
  $('frameNo').textContent = `${(shown % frames.length) + 1} / ${frames.length}`;
  // the 1× and 2× true-size previews
  for (const [id, sc] of [['true1', 1], ['true2', 2]]) toCanvas(f, sc, $(id));
}
let playT = 0, playing = true, last = performance.now();
function loop(now) {
  const dt = Math.max(0, now - last); last = now;
  if (playing && frames.length > 1 && !(S.mode === 'draw' && painting)) { playT += dt; const step = 1000 / S.fps, n = Math.floor(playT / step); if (n) { playT -= n * step; shown = (shown + n) % frames.length; draw(); } }   // reszta czasu przechodzi na następną klatkę
  requestAnimationFrame(loop);
}

/* ---------------- Pixel Doctor ---------------- */
// the findings belong to the frame that was examined (at): Show goes to it and stops the animation, Fix mends it
function doctor() {
  const at = shown % frames.length, f = frames[at]; if (!f) return;
  const r = examine(f, { light: [-1, -1] });
  $('score').textContent = r.score; $('score').className = 'score ' + (r.score >= 85 ? 'good' : r.score >= 60 ? 'mid' : 'bad');
  $('findings').replaceChildren(...(r.findings.length ? r.findings.map((x) => {
    const row = el('div', { className: 'find sev' + x.sev }, el('span', { textContent: x.msg }));
    const b = el('div', { className: 'btns' });
    if (x.px && x.px.length) b.append(el('button', { type: 'button', textContent: 'Show', onclick: () => { const on = doctorView !== x.px; shown = at; setPlay(false, false); doctorView = on ? x.px : null; draw(); } }));
    if (x.fix) b.append(el('button', { type: 'button', textContent: 'Fix', onclick: () => {   // poprawka tej klatki, którą Doktor zbadał (inne klatki mają własne diagnozy)
      if (S.mode === 'draw') pushUndo();
      shown = at; frames = frames.map((fr, i) => (i === at ? x.fix(fr) : fr)); if (S.mode === 'draw') { doc.frames = frames; saveDoc(); } afterFrames(); } }));
    if (b.children.length) row.append(b);
    return row;
  }) : [el('div', { className: 'find ok', textContent: 'No problems found.' })]));
  window.__pixelDoctor = r;
}

/* ---------------- Draw mode: the editor ---------------- */
const doc = { frames: [new PixelImage(32, 32)], palette: ['#1a1420', '#f4f4ee', '#c8283a', '#ef7a2a', '#f7b84a', '#4f7a3a', '#8fb45a', '#3f78a8', '#8b97a8', '#5d687a'], color: '#c8283a' };
const undo = [], redo = [];
const pushUndo = () => { undo.push(doc.frames.map((f) => f.clone())); if (undo.length > 60) undo.shift(); redo.length = 0; };
let tool = 'pencil', painting = null, startPx = null, preStroke = null;   // painting — trwająca kreska: { f — jej klatka, tool }
const TOOLS = [['pencil', 'Pencil (B)'], ['eraser', 'Eraser (E)'], ['fill', 'Fill (G)'], ['line', 'Line (L)'], ['rect', 'Rectangle (R)'], ['picker', 'Picker (I)']];
function swatches() {
  $('swatches').replaceChildren(...doc.palette.map((c) => { const b = el('button', { type: 'button', className: 'sw' + (c === doc.color ? ' on' : ''), title: c, onclick: () => { doc.color = c; $('color').value = c; swatches(); } }); b.style.background = c; return b; }));
}
function pxAt(e) { const r = view.getBoundingClientRect(), f = frames[shown]; return [Math.floor((e.clientX - r.left) / r.width * f.w), Math.floor((e.clientY - r.top) / r.height * f.h)]; }
function plot(f, x, y, erase) {
  const c = erase ? null : [...hex(doc.color), 255];
  const put = (xx, yy) => { if (xx < 0 || yy < 0 || xx >= f.w || yy >= f.h) return; if (erase) f.data[f.i(xx, yy) + 3] = 0; else f.set(xx, yy, c); };
  put(x, y); if ($('mirror').checked) put(f.w - 1 - x, y);
}
function lineTo(f, x0, y0, x1, y1, erase) {                    // Bresenham: a pixel-perfect line
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { plot(f, x0, y0, erase); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
function flood(f, x, y) {
  const k = f.key(x, y), c = hex(doc.color), target = (c[0] << 16) | (c[1] << 8) | c[2]; if (k === target) return;
  const st = [[x, y]];
  while (st.length) { const [a, b] = st.pop(); if (a < 0 || b < 0 || a >= f.w || b >= f.h || f.key(a, b) !== k) continue; f.set(a, b, [...c, 255]); st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
}
view.addEventListener('pointerdown', (e) => {
  if (S.mode !== 'draw') return;
  view.setPointerCapture(e.pointerId); const [x, y] = pxAt(e), f = frames[shown], erase = tool === 'eraser' || e.button === 2;
  if (tool === 'picker') { const c = f.get(x, y); if (c && c[3]) { doc.color = toHex(c); if (!doc.palette.includes(doc.color)) doc.palette.push(doc.color); $('color').value = doc.color; swatches(); } return; }
  pushUndo(); painting = { f, tool }; startPx = [x, y]; preStroke = f.clone();
  if (tool === 'fill') { flood(f, x, y); if ($('mirror').checked) flood(f, f.w - 1 - x, y); painting = null; afterEdit(); return; }
  if (tool === 'pencil' || tool === 'eraser') plot(f, x, y, erase);
  draw();
});
view.addEventListener('pointermove', (e) => {
  if (!painting) return;
  // kreska zostaje na klatce i przy narzędziu, od których się zaczęła — także gdy w trakcie zmieni się klatka
  const { f, tool } = painting, [x, y] = pxAt(e), erase = tool === 'eraser' || e.buttons === 2;
  if (tool === 'pencil' || tool === 'eraser') { lineTo(f, startPx[0], startPx[1], x, y, erase); startPx = [x, y]; }
  else { f.data.set(preStroke.data); if (tool === 'line') lineTo(f, startPx[0], startPx[1], x, y, false); else { const [x0, y0] = startPx; for (let xx = Math.min(x0, x); xx <= Math.max(x0, x); xx++) { plot(f, xx, y0); plot(f, xx, y); } for (let yy = Math.min(y0, y); yy <= Math.max(y0, y); yy++) { plot(f, x0, yy); plot(f, x, yy); } } }
  draw();
});
onGestureEnd(view, () => { if (painting) { painting = null; afterEdit(); } });
view.addEventListener('contextmenu', (e) => { if (S.mode === 'draw') e.preventDefault(); });
function afterEdit() { doc.frames = frames; saveDoc(); drawStatus(); doctor(); draw(); }
// a drawing with more colours than the text format holds is not saved over the last good one (a warning in the console)
function saveDoc() {
  let t; try { t = toText(); } catch (e) { const m = 'Drawing not saved: ' + e.message + ' (the last saved version stays)'; if (window.LabLog) window.LabLog.add('warn', m); notSaved = m; return; }
  try { localStorage.setItem(KEY + '.doc', JSON.stringify(t)); notSaved = ''; } catch { notSaved = 'Drawing not saved: the browser did not let me save (storage full or blocked)'; if (window.LabLog) window.LabLog.add('warn', notSaved); }
}
// text format: { w, h, palette: { char: '#hex' }, frames: [[row strings]] } — '.' is empty
// one character per colour: at most CHARS.length colours — more is an error, not pixels silently left empty
const TEXT_FRAMES = 64;
const CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%&*+=?!';
function toText() {
  const cols = colorsOf(doc.frames).map(toHex), chars = CHARS;
  if (cols.length > chars.length) throw new Error(`${cols.length} colours — sprite text holds at most ${chars.length}; reduce the palette first`);
  if (doc.frames.length > TEXT_FRAMES) throw new Error(`${doc.frames.length} frames — sprite text holds at most ${TEXT_FRAMES}`);
  const pal = {}, idx = new Map(); cols.forEach((c, i) => { pal[chars[i]] = c; idx.set(c, chars[i]); });
  return { w: doc.frames[0].w, h: doc.frames[0].h, palette: pal, frames: doc.frames.map((f) => Array.from({ length: f.h }, (_, y) => Array.from({ length: f.w }, (_, x) => { const c = f.get(x, y); return c[3] < 128 ? '.' : idx.get(toHex(c)) || '.'; }).join(''))) };
}
// the sprite text is checked whole before anything changes: 4–256 px a side, 1–64 frames, each frame h rows of w
// characters, a palette of at most CHARS.length '#rrggbb' colours under single characters
function checkText(t) {
  if (!t || typeof t !== 'object' || Array.isArray(t)) throw new Error('not an object');
  if (!Number.isInteger(t.w) || !Number.isInteger(t.h) || t.w < 4 || t.h < 4 || t.w > 256 || t.h > 256) throw new Error('w and h must be whole numbers from 4 to 256');
  if (!t.palette || typeof t.palette !== 'object' || Array.isArray(t.palette)) throw new Error('no palette');
  const pal = Object.entries(t.palette);
  if (pal.length > CHARS.length) throw new Error(`more than ${CHARS.length} colours`);
  for (const [ch, c] of pal) if ([...ch].length !== 1 || ch === '.' || typeof c !== 'string' || !/^#[0-9a-f]{6}$/i.test(c)) throw new Error(`bad palette entry "${ch}"`);
  if (!Array.isArray(t.frames) || !t.frames.length || t.frames.length > TEXT_FRAMES) throw new Error(`frames must be a list of 1–${TEXT_FRAMES} frames`);
  t.frames.forEach((rows, i) => {
    if (!Array.isArray(rows) || rows.length !== t.h) throw new Error(`frame ${i + 1}: needs ${t.h} rows`);
    rows.forEach((row, y) => {
      if (typeof row !== 'string' || [...row].length !== t.w) throw new Error(`frame ${i + 1}, row ${y + 1}: needs ${t.w} characters`);
      // znak spoza palety to błąd (nie przezroczysty piksel — literówka po cichu gubiła rysunek)
      const bad = [...row].find((ch) => ch !== '.' && !Object.hasOwn(t.palette, ch));
      if (bad !== undefined) throw new Error(`frame ${i + 1}, row ${y + 1}: "${bad}" is not in the palette (or "." for empty)`);
    });
  });
  return t;
}
function framesOf(t) {
  checkText(t);
  return t.frames.map((rows) => { const f = new PixelImage(t.w, t.h); rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && Object.hasOwn(t.palette, ch)) f.set(x, y, [...hex(t.palette[ch]), 255]); })); return f; });
}
function fromText(t) {
  const fr = framesOf(t);
  pushUndo();
  doc.frames = fr; for (const c of Object.values(t.palette)) if (!doc.palette.includes(c.toLowerCase())) doc.palette.push(c.toLowerCase());
  S.w = t.w; S.h = t.h; syncRes(); frames = doc.frames; shown = 0; swatches(); afterFrames(); saveDoc(); save();   // wczytany tekst i próbka zostają po odświeżeniu
}

/* ---------------- export ---------------- */
function download(blob, name) { const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
const baseName = () => (S.mode === '3d' ? S.sub + (S.option ? '-' + S.option : '') : S.mode === 'gen' ? S.gen : 'drawing') + `-${frames[0].w}x${frames[0].h}`;
function exportPNG(which) {
  const sc = +$('exScale').value, k = shown % frames.length, img = which === 'sheet' ? sheet(frames) : frames[k], name = `${baseName()}${which === 'sheet' ? '-sheet' : '-f' + (k + 1)}@${sc}x.png`;   // nazwa z chwili kliknięcia, razem z obrazem
  savePNG(toCanvas(img, sc), name, (t) => { $('status').textContent = t; });
}
function exportGIF() { const sc = +$('exScale').value; download(new Blob([encodeGIF(frames, { delay: 1000 / S.fps, scale: sc })], { type: 'image/gif' }), `${baseName()}@${sc}x.gif`); }

/* ---------------- UI ---------------- */
function syncRes() { $('w').value = S.w; $('h').value = S.h; }
let work = null;   // rozmiar obrazu generatora i 3D na czas rysowania: rysunek ma swój
function setMode(m) {
  clearTimeout(busy);
  if (m === 'draw' && S.mode !== 'draw') work = [S.w, S.h]; else if (m !== 'draw' && work) { [S.w, S.h] = work; work = null; syncRes(); }
  S.mode = m; save();
  [...$('modes').children].forEach((b) => b.classList.toggle('on', b.dataset.m === m));
  for (const [id, k] of [['p3d', '3d'], ['pgen', 'gen'], ['pdraw', 'draw']]) $(id).hidden = m !== k;
  for (const id of ['p3dCam', 'p3dLight']) $(id).classList.toggle('hidden-panel', m !== '3d');   // the 3D model's Camera and Light windows
  $('pipe').hidden = m === 'draw';
  view.classList.toggle('drawing', m === 'draw');
  if (m === 'draw') { setPlay(false); frames = doc.frames; sizeOfDoc(); shown = 0; afterFrames(); }   // pola rozmiaru biorą wymiary rysunku; zmienia je dopiero gracz (z cofaniem)
  else run();
}
$('modes').replaceChildren(...[['3d', '3D model'], ['gen', 'Generate'], ['draw', 'Draw']].map(([m, t]) => { const b = el('button', { type: 'button', textContent: t, onclick: () => setMode(m) }); b.dataset.m = m; return b; }));
for (const [k, p] of Object.entries(PALETTES)) $('palette').append(el('option', { value: k, textContent: p.label }));
for (const id of SUBJECT_IDS) $('sub').append(el('option', { value: id, textContent: SUBJECTS[id].label }));
for (const id of GENERATOR_IDS) $('gen').append(el('option', { value: id, textContent: GENERATORS[id].label }));
for (const [k, s] of Object.entries(SPRITES)) $('sample').append(el('option', { value: k, textContent: s.label }));
function subjectUI() {
  const Sb = SUBJECTS[S.sub];
  $('anim').replaceChildren(...Sb.anims.map((a) => el('option', { value: a, textContent: { turn: 'Turntable (rotate)', walk: 'Walk cycle', idle: 'Idle', wind: 'Wind', roll: 'Rolling on a swell', bob: 'Bob', open: 'Open the lid' }[a] })));
  if (!Sb.anims.includes(S.anim)) S.anim = Sb.anims[0]; $('anim').value = S.anim;
  const opts = Sb.options ? Sb.options() : null; $('optRow').hidden = !opts;
  if (opts) { $('option').replaceChildren(...opts.map(([v, t]) => el('option', { value: v, textContent: t }))); if (!opts.some(([v]) => v === S.option)) S.option = opts[0][0]; $('option').value = S.option; } else S.option = '';
}
function genUI() {
  const G = GENERATORS[S.gen];
  $('gparams').replaceChildren(...Object.entries(G.params).map(([k, v]) => {
    const key = S.gen + '.' + k, cur = S.gp[key] ?? v, isHue = k === 'hue';
    const i = el('input', { type: 'range', min: 0, max: isHue ? 6.28 : 1, step: 0.01, value: cur }), o = el('output', { textContent: isHue ? Math.round(cur / 6.283 * 360) + '°' : Math.round(cur * 100) + ' %' });
    i.oninput = () => { S.gp[key] = +i.value; o.textContent = isHue ? Math.round(+i.value / 6.283 * 360) + '°' : Math.round(+i.value * 100) + ' %'; save(); run(); };
    return el('div', { className: 'row' }, el('span', { textContent: { hue: 'Colour', land: 'Land', clouds: 'Clouds', level: 'Fill level' }[k] || k }), i, o);
  }));
}
const bind = (id, key, fmt = (v) => v, num = true, after = run) => {
  const i = $(id), o = $(id + 'V'); if (!i) return;
  if (i.type === 'checkbox') { i.checked = !!S[key]; i.onchange = () => { S[key] = i.checked; save(); after(); }; return; }
  i.value = S[key]; if (o) o.textContent = fmt(S[key]);
  const ev = i.tagName === 'SELECT' || i.type === 'number' ? 'change' : 'input';
  i.addEventListener(ev, () => { const v = num ? +i.value : i.value; if (num && (i.value === '' || (typeof CHOICES[key] === 'function' && !CHOICES[key](v)))) { i.value = S[key]; return; } S[key] = v; if (o) o.textContent = fmt(S[key]); save(); after(); });
};
bind('palette', 'palette', undefined, false); bind('autoN', 'autoN', (v) => v); bind('dither', 'dither', undefined, false); bind('ditherK', 'ditherK', (v) => Math.round(v * 100) + ' %');
bind('outline', 'outline', undefined, false); bind('corners', 'corners'); bind('orphans', 'orphans'); bind('perfect', 'perfect');
bind('zoom', 'zoom', (v) => v + '×', true, draw); bind('animFps', 'fps', (v) => v + ' fps', true, () => {});
bind('sub', 'sub', undefined, false, () => { subjectUI(); run(); }); bind('option', 'option', undefined, false); bind('seed', 'seed'); bind('frames', 'frames'); bind('anim', 'anim', undefined, false);
bind('yaw', 'yaw', (v) => v + '°'); bind('pitch', 'pitch', (v) => v + '°'); bind('zoom3d', 'zoom3d', (v) => v.toFixed(2) + '×'); bind('lightAz', 'lightAz', (v) => v + '°'); bind('lightEl', 'lightEl', (v) => v + '°');
bind('steps', 'steps', (v) => v); bind('contrast', 'contrast', (v) => v.toFixed(2)); bind('hueShift', 'hueShift', (v) => v.toFixed(2)); bind('ambient', 'ambient', (v) => Math.round(v * 100) + ' %'); bind('ss', 'ss', (v) => v + '×'); bind('inner', 'inner', (v) => (v ? v.toFixed(3) : 'off'));
bind('gen', 'gen', undefined, false, () => { S.gFrames = GENERATORS[S.gen].frames; $('gFrames').value = S.gFrames; genUI(); run(); }); bind('gSeed', 'gSeed'); bind('gFrames', 'gFrames');
for (const id of ['w', 'h']) $(id).addEventListener('change', () => { S[id] = wholeOf($(id), S[id]); syncRes(); save(); if (S.mode === 'draw') { pushUndo(); doc.frames = doc.frames.map((f) => fit(f, S.w, S.h)); frames = doc.frames; saveDoc(); afterFrames(); } else run(); });
$('sizes').replaceChildren(...[16, 24, 32, 48, 64, 96, 128].map((n) => el('button', { type: 'button', textContent: n, onclick: () => { S.w = S.h = n; syncRes(); save(); $('w').dispatchEvent(new Event('change')); } })));
$('views').replaceChildren(...[['Front', 0, 0], ['¾', 35, 20], ['Side', 90, 0], ['Isometric', 45, 30], ['Top-down ¾', 0, 55], ['Top', 0, 89]].map(([t, y, p]) => el('button', { type: 'button', textContent: t, onclick: () => { S.yaw = y; S.pitch = p; $('yaw').value = y; $('pitch').value = p; $('yawV').textContent = y + '°'; $('pitchV').textContent = p + '°'; save(); run(); } })));
$('newSeed').onclick = () => { S.seed = 1 + Math.floor(Math.random() * 9999); $('seed').value = S.seed; save(); run(); };
$('gNew').onclick = () => { S.gSeed = 1 + Math.floor(Math.random() * 9999); $('gSeed').value = S.gSeed; save(); run(); };
$('toDraw').onclick = () => { pushUndo(); doc.frames = frames.map((f) => f.clone()); for (const c of colorsOf(frames).map(toHex)) if (!doc.palette.includes(c)) doc.palette.push(c); swatches(); setMode('draw'); saveDoc(); drawStatus(); };
$('png').onclick = () => exportPNG('frame'); $('sheet').onclick = () => exportPNG('sheet'); $('gif').onclick = exportGIF;
function setPlay(on, check = true) { if (playing === on) return; playing = on; playT = 0; $('play').textContent = playing ? 'Pause' : 'Play'; doctorView = null; if (!on && check) doctor(); }   // zatrzymana klatka dostaje swoją diagnozę
$('play').onclick = () => { setPlay(!playing); draw(); };
$('prev').onclick = () => { shown = (shown + frames.length - 1) % frames.length; afterFrames(); };
$('next').onclick = () => { shown = (shown + 1) % frames.length; afterFrames(); };
// draw tools
$('tools').replaceChildren(...TOOLS.map(([t, label]) => el('button', { type: 'button', textContent: label, onclick: () => { tool = t; [...$('tools').children].forEach((b, i) => b.classList.toggle('on', TOOLS[i][0] === t)); } })));
$('tools').children[0].classList.add('on');
$('color').value = doc.color; $('color').oninput = () => { doc.color = $('color').value; if (!doc.palette.includes(doc.color)) doc.palette.push(doc.color); swatches(); };
const full = () => { if (doc.frames.length < TEXT_FRAMES) return false; $('status').textContent = `a drawing holds at most ${TEXT_FRAMES} frames`; return true; };   // więcej nie zmieści zapis
$('fAdd').onclick = () => { if (full()) return; pushUndo(); doc.frames.splice(shown + 1, 0, new PixelImage(frames[0].w, frames[0].h)); frames = doc.frames; shown++; afterEdit(); };
$('fDup').onclick = () => { if (full()) return; pushUndo(); doc.frames.splice(shown + 1, 0, frames[shown].clone()); frames = doc.frames; shown++; afterEdit(); };
$('fDel').onclick = () => { if (doc.frames.length < 2) return; pushUndo(); doc.frames.splice(shown, 1); frames = doc.frames; shown = Math.max(0, shown - 1); afterEdit(); };
$('clear').onclick = () => { pushUndo(); frames[shown] = new PixelImage(frames[0].w, frames[0].h); doc.frames = frames; afterEdit(); };
// po cofnięciu zmiany rozmiaru wymiary w oknie są znów wymiarami rysunku
function sizeOfDoc() { if (S.w === frames[0].w && S.h === frames[0].h) return; S.w = frames[0].w; S.h = frames[0].h; syncRes(); save(); }
// cofnij i ponów jedną drogą: rysunek, jego wymiary i klatka, która w nim jest
const swap = (from, to) => { if (!from.length) return; to.push(doc.frames.map((f) => f.clone())); doc.frames = from.pop(); frames = doc.frames; sizeOfDoc(); shown = Math.min(shown, frames.length - 1); afterEdit(); };
$('undo').onclick = () => swap(undo, redo);
$('redo').onclick = () => swap(redo, undo);
$('onion').onchange = draw;
$('loadSample').onclick = () => { fromText(SPRITES[$('sample').value]); };
$('textOut').onclick = () => { try { $('text').value = JSON.stringify(toText(), null, 1); $('textMsg').textContent = ''; } catch (e) { $('textMsg').textContent = 'Not exported: ' + e.message; } };
$('textIn').onclick = () => { try { fromText(JSON.parse($('text').value)); $('textMsg').textContent = 'Loaded.'; } catch (e) { $('textMsg').textContent = 'Not valid sprite text: ' + e.message; } };
addEventListener('keydown', (e) => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  if (S.mode === 'draw') {
    const map = { KeyB: 'pencil', KeyE: 'eraser', KeyG: 'fill', KeyL: 'line', KeyR: 'rect', KeyI: 'picker' };
    if (map[e.code]) { tool = map[e.code]; [...$('tools').children].forEach((b, i) => b.classList.toggle('on', TOOLS[i][0] === tool)); }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); (e.shiftKey ? $('redo') : $('undo')).click(); }
  }
  if (e.code === 'Space') { e.preventDefault(); $('play').click(); }
});

// settings in and out: every slider as JSON, to share a picture exactly (the drawing is not included — use the text)
$('setCopy').onclick = async () => {
  const t = JSON.stringify(S); $('setText').value = t; $('setText').select();
  try { await navigator.clipboard.writeText(t); $('setMsg').textContent = 'Copied to the clipboard.'; } catch { $('setMsg').textContent = 'Selected — copy it with Ctrl+C.'; }
};
$('setApply').onclick = () => {
  try { const v = JSON.parse($('setText').value); if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('not an object'); const bad = pick(S, S_DEF, v, CHOICES); save(); if (bad.length) { $('setMsg').textContent = 'Applied; left out (unknown or out of range): ' + bad.join(', '); setTimeout(() => location.reload(), 1500); } else location.reload(); }
  catch (e) { $('setMsg').textContent = 'Not valid settings: ' + e.message; }
};
$('setReset').onclick = () => { try { localStorage.removeItem(KEY); } catch { /* private mode */ } location.reload(); };

// start
try { const t = JSON.parse(localStorage.getItem(KEY + '.doc') || 'null'); if (t) doc.frames = framesOf(t); } catch { /* nothing saved, or a broken save — an empty drawing */ }
syncRes(); subjectUI(); genUI(); swatches(); $('gFrames').value = S.gFrames;
setMode(S.mode);
requestAnimationFrame(loop);
window.__pixel = { S, get frames() { return frames; }, get shown() { return shown % frames.length; }, setMode, run, doc, fromText, encodeGIF, examine, toText };
