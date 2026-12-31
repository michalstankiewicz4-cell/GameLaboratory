// Art Lab (labs/art.html): ArtKit (js/render/art/artkit.js) with a viewer — zoom up to 32× (wheel around the cursor,
// drag to pan, double click to fit) so brush strokes and the support can be seen — controls bound to the spec,
// an ordered list of conversions, PNG export and the spec as JSON. For an AI: window.ArtApi and a console tab.
import { num, isObj } from '../shared/args.js';
import { SUBJECTS, TECHNIQUES, SURFACES, CONVERSIONS, FORMATS, PALETTES, VIEWS, DEFAULTS, normalize, render, MAX_CONVERT } from '../../render/art/artkit.js';
import { listAssets, getAsset, saveAsset, removeAsset, onAssetsChange } from '../../scene/assets.js';
import { onGestureEnd } from '../../core/gesture.js';
import { savePNG } from '../shared/png.js';
// Examine: objects from the art examination engine (js/render/art/exam/, classic scripts, loaded on first use) —
// a painting by a fictional artist or a stamp, coin, banknote, manuscript; original or forgery; views under the lamps

const $ = (id) => document.getElementById(id);
const ctl = (f) => $(f === 'view' ? 'lamp' : f);   // pole specu „view” → lista #lamp (#view to obszar podglądu)
const KEY = 'gameLab.art.v1';
// one main number per conversion: [field, min, max, step, default, label]
const CV_PARAM = {
  posterize: ['levels', 2, 12, 1, 5, 'Levels'], halftone: ['size', 3, 32, 1, 8, 'Dot size'], pixelate: ['size', 2, 64, 1, 8, 'Pixel size'],
  blur: ['radius', 0.5, 16, 0.5, 2, 'Radius'], sharpen: ['amount', 0, 2, 0.05, 0.6, 'Amount'], contrast: ['contrast', 0.3, 2.5, 0.05, 1.2, 'Contrast'],
  edges: ['strength', 0.5, 4, 0.1, 1.5, 'Strength'], quantize: null, gray: null, sepia: null, duotone: null, invert: null,
};
let spec = (() => { try { return normalize(JSON.parse(localStorage.getItem(KEY) || 'null') || DEFAULTS); } catch { return normalize(DEFAULTS); } })();
let image = null, pic = null, picSpec = null;   // picSpec — ustawienia, z których namalowano pic
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(spec)); } catch { /* private mode */ } };

/* ---------------- controls ---------------- */
const fill = (sel, map) => { for (const [k, v] of Object.entries(map)) sel.append(new Option(v, k)); };
fill($('subject'), SUBJECTS); fill($('lamp'), VIEWS); fill($('technique'), TECHNIQUES); fill($('surface'), SURFACES); fill($('format'), FORMATS); fill($('cvKind'), CONVERSIONS);
fill($('palette'), Object.fromEntries(Object.keys(PALETTES).map((k) => [k, k[0].toUpperCase() + k.slice(1)])));
const FIELDS = ['subject', 'palette', 'seed', 'technique', 'stroke', 'detail', 'size', 'aspect', 'surface', 'relief', 'light', 'view', 'varnish', 'cracks', 'age', 'format', 'text'];
const NUM = new Set(['seed', 'stroke', 'detail', 'size', 'aspect', 'relief', 'light', 'varnish', 'cracks', 'age']);
const fmt = { light: (v) => v + '°', stroke: (v) => (+v).toFixed(2) + '×', detail: (v) => (+v).toFixed(2) + '×' };
function show() {
  for (const f of FIELDS) {
    const e = ctl(f); e.value = String(spec[f]);
    if (e.tagName === 'SELECT' && e.value !== String(spec[f])) { e.append(new Option(String(spec[f]), String(spec[f]))); e.value = String(spec[f]); }
    const o = $(f + 'V'); if (o) o.textContent = (fmt[f] || ((v) => (+v).toFixed(2)))(spec[f]);
  }
  $('imgRow').hidden = $('imgNote').hidden = spec.subject !== 'image';
  showConversions();
}
for (const f of FIELDS) {
  const e = ctl(f), ev = e.type === 'range' ? 'input' : 'change';
  e.addEventListener(ev, () => {
    spec[f] = NUM.has(f) ? +e.value : e.value; const o = $(f + 'V'); if (o) o.textContent = (fmt[f] || ((v) => (+v).toFixed(2)))(spec[f]);
    if (f === 'subject') { takeNo++; show(); }   // obraz, który jeszcze się czyta, nie cofnie tego wyboru
    paintSoon(e.type === 'range' ? 350 : 0);
  });
}
$('newSeed').onclick = () => { spec.seed = 1 + Math.floor(Math.random() * 99998); show(); paintSoon(0); };
$('redraw').onclick = () => (mode === 'exam' ? exMake() : paintSoon(0));

// conversions: an ordered list, each with ↑ (earlier) and ✕, and its main number
function showConversions() {
  const box = $('cvList'); box.replaceChildren();
  spec.convert.forEach((cv, i) => {
    const item = document.createElement('div'); item.className = 'cvItem';
    const head = document.createElement('div'); head.className = 'cvHead';
    const name = document.createElement('span'); name.textContent = `${i + 1}. ${CONVERSIONS[cv.kind]}`;
    const up = document.createElement('button'); up.type = 'button'; up.textContent = '↑'; up.title = 'Earlier'; up.disabled = i === 0;
    up.onclick = () => { [spec.convert[i - 1], spec.convert[i]] = [spec.convert[i], spec.convert[i - 1]]; showConversions(); paintSoon(0); };
    const del = document.createElement('button'); del.type = 'button'; del.textContent = '✕'; del.title = 'Remove';
    del.onclick = () => { spec.convert.splice(i, 1); showConversions(); paintSoon(0); };
    head.append(name, up, del); item.append(head);
    const P = CV_PARAM[cv.kind];
    if (P) {
      const [field, min, max, step, def, label] = P, row = document.createElement('div'); row.className = 'row';
      const l = document.createElement('span'), inp = document.createElement('input'), out = document.createElement('output');
      l.textContent = label; Object.assign(inp, { type: 'range', min, max, step, value: cv[field] ?? def }); out.textContent = inp.value;
      inp.oninput = () => { cv[field] = +inp.value; out.textContent = inp.value; paintSoon(350); };
      row.append(l, inp, out); item.append(row);
    }
    if (cv.kind === 'quantize') {
      const row = document.createElement('div'); row.className = 'row';
      const l = document.createElement('span'), sel = document.createElement('select'); l.textContent = 'Dither';
      for (const [k, v] of [['floyd', 'Error diffusion'], ['bayer', 'Ordered 4×4'], ['none', 'None']]) sel.append(new Option(v, k));
      sel.value = cv.dither || 'floyd'; sel.onchange = () => { cv.dither = sel.value; paintSoon(0); };
      row.append(l, sel, document.createElement('output')); item.append(row);
    }
    box.append(item);
  });
}
$('cvAdd').onclick = () => { if (spec.convert.length >= MAX_CONVERT) { if (window.LabLog) window.LabLog.add('warn', `At most ${MAX_CONVERT} conversions`); return; } const kind = $('cvKind').value, P = CV_PARAM[kind], cv = { kind }; if (P) cv[P[0]] = P[4]; if (kind === 'quantize') cv.paletteName = spec.palette; spec.convert.push(cv); showConversions(); paintSoon(0); };
$('cvClear').onclick = () => { spec.convert = []; showConversions(); paintSoon(0); };

// own image: a file or a paste
// the picture chosen last wins, however long the others take to decode; a replaced one is let go once no painting uses it
let takeNo = 0;
async function takeImage(blob) {
  const no = ++takeNo; if (!blob) { $('status').textContent = 'That image cannot be read'; return; }
  try {
    const bmp = await createImageBitmap(blob); if (no !== takeNo) { bmp.close(); return; }
    const old = image; image = bmp; if (old && old.close) Promise.resolve(painting).catch(() => {}).then(() => old.close());
    spec.subject = 'image'; show(); paintSoon(0);
  } catch (e) { if (no === takeNo) $('status').textContent = 'That image cannot be read: ' + e.message; }
}
$('file').onchange = () => { const f = $('file').files[0]; if (f) takeImage(f); };
// a picture pasted in the examination is not taken
addEventListener('paste', (e) => { if (mode !== 'paint' || (e.target.closest && e.target.closest('textarea, input'))) return; const it = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/')); if (it) { e.preventDefault(); takeImage(it.getAsFile()); } });

/* ---------------- painting ---------------- */
let timer = 0, painting = null, again = null, picKey = '', paintErr = null;   // picKey — opis (JSON), z którego namalowano pic
     // paintErr — błąd ostatniego malowania (ArtApi.render go zgłasza)
function paintSoon(ms) { clearTimeout(timer); timer = setTimeout(paint, ms); }
// the status line belongs to the paint mode (in the examination it shows the examination's own)
const say = (t) => { if (mode === 'paint') $('status').textContent = t; };
// a call while a picture is being painted: one more painting after it, with the newest spec — every call that comes in
// meanwhile waits for that one (not one painting per call)
async function paint() {
  if (painting) { if (!again) again = painting.catch(() => {}).then(() => { again = null; return paint(); }); return again; }
  paintErr = null;
  painting = (async () => {
    let s; try { s = normalize(spec); } catch (e) { paintErr = e; say(e.message); return; }
    if (s.subject === 'image' && !image) { paintErr = new Error('choose or paste an image first'); say('Choose or paste an image first'); return; }
    say('painting…');
    const t0 = performance.now(), work = async () => render(s, { image });
    const out = window.LabLoad && s.size >= 2048 ? await window.LabLoad.run('Painting the picture…', work) : await work();
    pic = out.canvas; picSpec = { ...out.spec }; picKey = JSON.stringify(s); if (JSON.stringify(normalize(spec)) === JSON.stringify(s)) spec = out.spec;   // zmiana w trakcie malowania zostaje i czeka na swoje malowanie
    save(); $('specText').value = JSON.stringify(spec, null, 1);
    if (mode !== 'paint') return;
    showCanvas(pic, `${pic.width} × ${pic.height} px · painted in ${((performance.now() - t0) / 1000).toFixed(2)} s`);
  })();
  try { await painting; } catch (e) { paintErr = e; say('Error: ' + e.message); if (window.LabLog) window.LabLog.add('error', e.stack || e.message); } finally { painting = null; }
}

function showCanvas(src, status) {
  const c = $('pic'), same = c.width === src.width && c.height === src.height;
  c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); $('status').textContent = status;
  if (!fitted || !same) { fit(); fitted = true; } else place();
}

/* ---------------- viewer: zoom and pan ---------------- */
const view = $('view'), cv = $('pic'), MAXZ = 32;
let zoom = 1, ox = 0, oy = 0, fitted = false, autoFit = true;   // autoFit: fitted and not zoomed or moved by hand since — the view's new size fits it again
function place() {
  cv.style.transform = `translate(${ox}px, ${oy}px) scale(${zoom})`;
  cv.classList.toggle('px', $('sharp').checked && zoom >= 3);
  $('zoomV').textContent = `zoom ${zoom >= 10 ? zoom.toFixed(0) : zoom.toFixed(2)}×`;
}
function zoomAt(z, px, py) { autoFit = false; z = Math.max(0.05, Math.min(MAXZ, z)); ox = px - (px - ox) * z / zoom; oy = py - (py - oy) * z / zoom; zoom = z; place(); }
function fit() {
  const r = view.getBoundingClientRect(); if (!cv.width || !(r.width > 0 && r.height > 0)) return;
  const m = Math.min(24, r.width * 0.2, r.height * 0.2);   // w bardzo małym podglądzie margines nie może zjeść całego miejsca
  zoom = Math.min((r.width - m) / cv.width, (r.height - m) / cv.height); ox = (r.width - cv.width * zoom) / 2; oy = (r.height - cv.height * zoom) / 2; autoFit = true; place();
}
view.addEventListener('wheel', (e) => { e.preventDefault(); if (is3d()) { window.ArtExam.orbit(0, 0, Math.exp(e.deltaY * 0.0012)); exShow(); return; } const r = view.getBoundingClientRect(); zoomAt(zoom * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
let drag = null;
let down = null;
view.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; down = [e.clientX, e.clientY]; drag = [e.clientX - ox, e.clientY - oy]; view.setPointerCapture(e.pointerId); view.classList.add('grab'); });
view.addEventListener('pointermove', (e) => { if (!drag) return; if (is3d()) { const dx = e.clientX - ox - drag[0], dy = e.clientY - oy - drag[1]; drag = [e.clientX - ox, e.clientY - oy]; window.ArtExam.orbit(-dx * 0.008, dy * 0.006, 1); show3dSoon(); return; } ox = e.clientX - drag[0]; oy = e.clientY - drag[1]; autoFit = false; place(); });
onGestureEnd(view, () => { drag = null; down = null; view.classList.remove('grab'); }, { up: false });   // gest przerwany: bez kliknięcia
view.addEventListener('pointerup', (e) => {
  drag = null; view.classList.remove('grab');
  if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 4) { const r = view.getBoundingClientRect(); clickAt((e.clientX - r.left - ox) / zoom, (e.clientY - r.top - oy) / zoom); }
  down = null;
});
view.addEventListener('dblclick', fit);
$('zooms').addEventListener('click', (e) => {
  const z = e.target.dataset && e.target.dataset.zoom; if (!z) return;
  if (z === 'fit') { fit(); return; }
  const r = view.getBoundingClientRect(); zoomAt(+z, r.width / 2, r.height / 2);
});
$('sharp').onchange = place;
addEventListener('resize', () => { if (fitted) { if (autoFit) fit(); else place(); } });

/* ---------------- export and spec ---------------- */
$('png').onclick = () => {
  const c = mode === 'exam' ? exObj && $('pic') : pic; if (!c || !c.width) return;   // obraz razem ze swoimi ustawieniami, nie z tymi, które dopiero czekają
  const name = mode === 'exam' ? `exam-${ex.kind}-${ex.profile || 'original'}-${ex.seed}-${ex.view}.png` : `art-${picSpec.subject}-${picSpec.technique}-${picSpec.seed}.png`;
  savePNG(c, name, (t) => { $('status').textContent = t; });
};
$('specCopy').onclick = async () => { $('specText').value = JSON.stringify(spec, null, 1); try { await navigator.clipboard.writeText($('specText').value); $('specMsg').textContent = 'Copied.'; } catch { $('specMsg').textContent = 'Copy it from the box.'; } };
$('specApply').onclick = () => { try { spec = normalize(JSON.parse($('specText').value)); show(); paintSoon(0); $('specMsg').textContent = 'Applied.'; } catch (e) { $('specMsg').textContent = 'Not a valid spec: ' + e.message; } };
$('specReset').onclick = () => { spec = normalize(DEFAULTS); show(); paintSoon(0); };

/* ---------------- saved under a name (asset „image”: the spec) ---------------- */
const IMAGE_KEYS = ['size', 'aspect', 'seed', 'subject', 'palette', 'technique', 'stroke', 'detail', 'surface', 'relief', 'light', 'varnish', 'cracks', 'age', 'view', 'convert', 'format', 'text'];
function fillSaved(sel) {
  const s = $('savedSel'), names = listAssets('image'); s.replaceChildren(new Option(names.length ? '—' : '(none yet)', ''));
  names.forEach((n) => s.append(new Option(n, n))); s.value = sel && names.includes(sel) ? sel : '';
}
function saveImage(name) {
  if (name != null && typeof name !== 'string') throw new Error('the image name is a text');
  const n = String(name || '').trim(); if (!n) throw new Error('give the image a name');
  if (spec.subject === 'image') throw new Error('an uploaded picture is not saved: pick a painted subject');
  const s = normalize(spec); if (!saveAsset('image', n, JSON.parse(JSON.stringify(Object.fromEntries(IMAGE_KEYS.map((k) => [k, s[k]])))))) throw new Error('the browser did not let me save'); fillSaved(n); $('saveName').value = n; return n;
}
function loadImage(n) { if (typeof n !== 'string') throw new Error('load: the image name is a text'); const d = getAsset('image', n); if (!d) throw new Error(`no image "${n}"`); const next = normalize({ ...DEFAULTS, ...d }); takeNo++; setMode('paint'); spec = next; show(); paintSoon(0); $('saveName').value = n; return n; }
$('saveImg').onclick = () => { try { $('saveMsg').textContent = `Saved: ${saveImage($('saveName').value)}.`; } catch (e) { $('saveMsg').textContent = e.message; } };
$('delImg').onclick = () => { const n = $('savedSel').value; if (!n) { $('saveMsg').textContent = 'Pick a saved image first.'; return; } if (!removeAsset('image', n)) { $('saveMsg').textContent = 'Not deleted: the browser did not let me save (storage full or blocked).'; return; } fillSaved(); $('saveMsg').textContent = `Deleted: ${n}.`; };
$('savedSel').onchange = () => { if ($('savedSel').value) try { loadImage($('savedSel').value); } catch (e) { $('saveMsg').textContent = e.message; } };
onAssetsChange(() => fillSaved($('savedSel').value)); fillSaved();

/* ---------------- for an AI ---------------- */
// ArtApi.render(spec) → PNG as a data URL (and shows it); ArtApi.spec() — the current spec; ArtApi.lists — what can be chosen
window.ArtApi = {
  lists: { subjects: Object.keys(SUBJECTS), techniques: Object.keys(TECHNIQUES), surfaces: Object.keys(SURFACES), conversions: Object.keys(CONVERSIONS), formats: Object.keys(FORMATS), palettes: Object.keys(PALETTES) },
  defaults: { ...DEFAULTS },
  spec: () => JSON.parse(JSON.stringify(spec)),
  // opis sprawdzony przed zmianą trybu; wynik — obraz z tego opisu (gdy przed malowaniem zastąpił go nowszy — błąd, a nie cudzy obraz)
  async render(s = {}) {
    const want = normalize({ ...DEFAULTS, ...s }), key = JSON.stringify(want); takeNo++; setMode('paint'); spec = want; show();
    await paint(); if (paintErr) throw paintErr; if (picKey !== key) throw new Error('render: replaced by a newer picture before it was painted');
    return pic.toDataURL('image/png');
  },
  // exam({ kind, seed, artist, profile, tells, views, tilt }) → { object, views: { view: PNG data URL } } — all views unless listed
  async exam(s = {}) {
    if (s == null) s = {}; if (!isObj(s)) throw new Error('exam: an object { kind, seed, artist, profile, tells, views, tilt }');
    if (s.views != null && !(Array.isArray(s.views) && s.views.length && s.views.every((v) => typeof v === 'string'))) throw new Error('exam views: a list of view names');
    const tilt = s.tilt != null ? num(s.tilt, 'exam tilt', 0, 90) : 0;   // bez kąta — 0, nie kąt z poprzedniego wywołania
    await loadExam();
    const can = window.ArtExam.info(s.kind || 'painting').views, bad = (s.views || []).filter((v) => !can.includes(v)); if (bad.length) throw new Error(`exam views: no ${bad.map((v) => `"${v}"`).join(', ')} for ${s.kind || 'painting'} (there are: ${can.join(', ')})`);
    await setMode('exam'); ex = { ...EX0, ...s, view: (s.views && s.views[0]) || 'normal' }; delete ex.views; delete ex.tilt; window.ArtExam.tilt = tilt; $('exTilt').value = tilt; $('exTiltV').textContent = tilt + '°';
    const o = exMake(), out = {};
    for (const v of s.views || o.views) out[v] = window.ArtExam.view(v).toDataURL('image/png');
    exShow(); return { object: o, views: out };
  },
  examInfo: async (kind) => { await loadExam(); if (kind == null || kind === '') return window.ArtExam.kinds(); const ids = window.ArtExam.kinds().map((k) => k.id); if (!ids.includes(kind)) throw new Error(`examInfo: kind — one of ${ids.join(', ')}`); return window.ArtExam.info(kind); },
  // save('name') — the current spec as the named asset „image”; load('name'); saved()
  save: (n) => ({ saved: saveImage(n) }), load: (n) => loadImage(n), saved: () => listAssets('image'),
};
function apiTab() {
  if (!window.LabConsole) return;
  const el = document.createElement('div'); el.className = 'artApi';
  const ta = document.createElement('textarea'); ta.className = 'mono'; ta.rows = 6; ta.spellcheck = false;
  ta.value = JSON.stringify({ subject: 'stampmotif', technique: 'engraving', surface: 'paper', format: 'stamp', text: '50', seed: 3 });
  const go = document.createElement('button'); go.type = 'button'; go.textContent = 'Paint (ArtApi.render)';
  const msg = document.createElement('p'); msg.className = 'note';
  msg.textContent = 'A spec as JSON; missing fields take the defaults. Lists: ' + Object.entries(window.ArtApi.lists).map(([k, v]) => `${k}: ${v.join(', ')}`).join(' · ');
  go.onclick = async () => { try { await window.ArtApi.render(JSON.parse(ta.value)); } catch (e) { msg.textContent = e.message; } };
  el.append(ta, go, msg);
  window.LabConsole.addTab({ id: 'artapi', title: 'API', titlePl: 'API', el });
}
if (window.LabConsole) apiTab(); else addEventListener('load', apiTab);

/* ---------------- Examine (js/render/art/exam/) ---------------- */
// rzeźby 3D: przeciąganie obraca kamerę wokół popiersia, kółko — odległość (widok rysuje ArtExam, tu tylko obraz)
const is3d = () => mode === 'exam' && exObj && exObj.three;
let raf3 = 0; function show3dSoon() { if (!raf3) raf3 = requestAnimationFrame(() => { raf3 = 0; if (mode === 'exam') exShow(); }); }
const EX0 = { kind: 'painting', seed: 1, artist: '', profile: '', tells: null, view: 'normal' };
let mode = 'paint', ex = (() => { try { return { ...EX0, ...JSON.parse(localStorage.getItem(KEY + '.exam') || 'null') }; } catch { return { ...EX0 }; } })(), exObj = null, examReady = null;
if (Array.isArray(ex.tells) && !ex.tells.length) ex.tells = null;   // starszy zapis: pusta lista znaczyła losowanie
const exSave = () => { try { localStorage.setItem(KEY + '.exam', JSON.stringify(ex)); localStorage.setItem(KEY + '.mode', mode); } catch { /* private mode */ } };
const examDone = new Set();   // wczytane skrypty: po błędzie następna próba bierze tylko brakujące (klasycznych nie wolno wykonać drugi raz)
function loadExam() {
  if (examReady) return examReady;
  const base = new URL('../js/render/art/exam/', location.href).href;
  const one = (f) => (examDone.has(f) ? null : new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = base + f; sc.onload = () => { examDone.add(f); ok(); }; sc.onerror = () => { sc.remove(); no(new Error('cannot load ' + f)); }; document.body.append(sc); }));
  examReady = (async () => { await import('../../core/three-global.js'); window.GameLabRng = await import('../../core/rng.js'); await one('exam.js');   // skrypty klasyczne ekspertyzy: generatory z ziarnem przez window.GameLabRng (import w nich nie działa)
 for (const f of window.ArtExam.SCRIPTS) if (f !== 'exam.js') await one(f); })().catch((e) => { examReady = null; throw e; });
  return examReady;
}
const VIEW_NAMES = { normal: 'Normal', raking: 'Raking light', uv: 'UV', ir: 'Infrared', xray: 'X-ray', crackview: 'Craquelure', back: 'Back', trans: 'Transmitted light', edge: 'Edge', wmbath: 'Watermark bath' };
function exMake() {
  const A = window.ArtExam, info = A.info(ex.kind);
  exObj = A.make({ kind: ex.kind, seed: ex.seed, artist: ex.artist || undefined, profile: ex.profile || undefined, tells: ex.tells || undefined });
  if (!exObj.views.includes(ex.view)) ex.view = 'normal';
  // controls
  const paintLike = ex.kind === 'painting' || ex.kind === 'fragment'; $('exArtistRow').hidden = !paintLike; $('exMicroRow').hidden = !paintLike; $('exMicro').hidden = true; $('exTiltRow').hidden = ex.kind !== 'notes';
  $('exProfile').replaceChildren(new Option('Original (authentic)', ''), ...Object.entries(info.profiles).map(([k, v]) => new Option('Forgery: ' + v, k))); $('exProfile').value = ex.profile || '';
  const box = $('exTells'); box.replaceChildren();
  if (ex.profile) for (const t of info.tells) {
    const l = document.createElement('label'), c = document.createElement('input'); l.className = 'chk'; c.type = 'checkbox'; c.checked = exObj.tells.includes(t.id);
    c.onchange = () => { if (![...box.querySelectorAll('input')].some((q) => q.checked)) { c.checked = true; $('status').textContent = 'A forgery needs at least one tell — tick another one first.'; return; } ex.tells = [...box.querySelectorAll('input')].map((q, i) => (q.checked ? info.tells[i].id : null)).filter(Boolean); exMake(); };
    l.append(c, ' ' + t.name); box.append(l);
  }
  $('exAbout').textContent = (exObj.three ? 'Drag to walk around the bust, wheel to come closer. ' : '') + (exObj.measure ? `Measured: ${exObj.measure.hcm} cm, ${exObj.measure.kg} kg. ` : '') + (exObj.title ? `${exObj.artistName}, “${exObj.title}”, ${exObj.year}. ` : '') + (exObj.orig ? 'Authentic — every examination agrees.' : `Forgery: ${exObj.profileName}. Gives itself away in: ${exObj.tells.length} examination(s) ticked above.`);
  $('exViews').replaceChildren(...exObj.views.map((v) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = VIEW_NAMES[v] || v; b.dataset.v = v; b.onclick = () => { ex.view = v; exShow(); }; return b; }));
  exSave(); exShow(); return exObj;
}
function exShow() {
  for (const b of $('exViews').children) b.classList.toggle('on', b.dataset.v === ex.view);
  const c = window.ArtExam.view(ex.view);
  showCanvas(c, `${exObj.title || ex.kind} · ${exObj.orig ? 'original' : 'forgery'} · ${VIEW_NAMES[ex.view] || ex.view} · ${c.width} × ${c.height} px`);
  exSave();
}
async function examInit() {
  await loadExam(); if (mode !== 'exam') return;   // w czasie wczytywania wybrano malowanie
  const A = window.ArtExam;
  if (!$('exKind').options.length) {
    $('exKind').replaceChildren(...A.kinds().map((k) => new Option(k.label, k.id)));
    $('exArtist').replaceChildren(new Option('Random', ''), ...A.info('painting').artists.map((a) => new Option(`${a.name} — ${a.title}`, a.id)));
    $('exKind').onchange = () => { ex.kind = $('exKind').value; ex.profile = ''; ex.tells = null; ex.view = 'normal'; exMake(); };
    $('exArtist').onchange = () => { ex.artist = $('exArtist').value; exMake(); };
    $('exSeed').onchange = () => { ex.seed = Math.max(1, +$('exSeed').value || 1); exMake(); };
    $('exNew').onclick = () => { ex.seed = 1 + Math.floor(Math.random() * 999999); $('exSeed').value = ex.seed; ex.tells = null; exMake(); };
    $('exTilt').oninput = () => { window.ArtExam.tilt = +$('exTilt').value; $('exTiltV').textContent = $('exTilt').value + '°'; show3dSoon(); };
    $('exProfile').onchange = () => { ex.profile = $('exProfile').value; ex.tells = null; exMake(); };
  }
  $('exKind').value = ex.kind; $('exArtist').value = ex.artist || ''; $('exSeed').value = ex.seed;
  exMake();
}
function clickAt(px, py) {
  if (mode !== 'exam' || !$('exMicroOn').checked || !(ex.kind === 'painting' || ex.kind === 'fragment') || !exObj) return;
  const k = exObj.W / $('pic').width, x = px * k, y = py * k; if (x < 0 || y < 0 || x > exObj.W || y > exObj.H) return;
  const m = window.ArtExam.micro(x, y), c = $('exMicro'); c.width = m.width; c.height = m.height; c.getContext('2d').drawImage(m, 0, 0); c.hidden = false;
}
async function setMode(m) {
  mode = m; for (const b of $('modes').children) b.classList.toggle('on', b.dataset.mode === m);
  try { localStorage.setItem(KEY + '.mode', m); } catch { /* private mode */ }
  if (m === 'exam') { try { await examInit(); } catch (e) { if (mode === 'exam') $('status').textContent = 'Examination: ' + e.message; if (window.LabLog) window.LabLog.add('error', e.stack || e.message); } }
  else if (pic) showCanvas(pic, `${pic.width} × ${pic.height} px`); else paintSoon(0);
}
$('modes').addEventListener('click', (e) => { const m = e.target.dataset && e.target.dataset.mode; if (m) setMode(m); });

show();
let startMode = 'paint'; try { startMode = localStorage.getItem(KEY + '.mode') || 'paint'; } catch { /* private mode */ }
if (startMode === 'exam') { paint(); setMode('exam'); } else { setMode('paint'); paint(); }
