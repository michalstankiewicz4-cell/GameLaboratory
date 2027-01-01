// WebGL i WebGPU obok siebie (tools/webgpu.html, docs/tools/webgpu.md): ten sam kamień z laboratorium minerałów w dwóch
// ramkach (view.html), wspólne ustawienia i kamera, pomiar czasu klatki. Pomiar nie czeka na odświeżanie ekranu: rysuje
// serię klatek i czeka, aż karta skończy (MineralsApi.bench); w tym czasie druga połówka stoi.
// Dla AI: GpuCompare — ready, sides, measure({ rounds, ms }) → wynik, result.
const PL = (window.LabMenu && window.LabMenu.LANG) === 'pl', T = (pl, en) => (PL ? pl : en), $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); e.append(...kids); return e; };
const KINDS = [['brazil', 'Geoda agatowa', 'Agate geode'], ['amethyst', 'Geoda ametystowa', 'Amethyst geode'], ['botswana', 'Agat z Botswany', 'Botswana agate'], ['superior', 'Agat znad Jeziora Górnego', 'Lake Superior agate'], ['uruguay', 'Agat onyksowy', 'Onyx agate'], ['tigereye', 'Tygrysie oko', "Tiger's eye"]];
const LIGHTS = [['studio', 'Studio', 'Studio'], ['window', 'Okno, dzień', 'Window, daylight'], ['spot', 'Reflektor', 'Spotlight']];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

if (!PL) { document.documentElement.lang = 'en'; document.title = 'WebGL and WebGPU side by side | GameLaboratory'; }
$('gpuTitle').textContent = T('WebGL i WebGPU obok siebie', 'WebGL and WebGPU side by side');
$('gpuIntro').textContent = T('Próba przejścia silnika na WebGPU: po lewej obecny renderer, po prawej nowy — ten sam kamień, światła i kamera. Obrót jednego obraca oba. „Zmierz szybkość” liczy, ile czasu Twoja karta potrzebuje na jedną klatkę.',
  'A trial of the move to WebGPU: the present renderer on the left, the new one on the right — the same stone, lights and camera. Turning one turns both. “Measure the speed” counts how long your graphics card needs for one frame.');

const sides = [['webgl', T('WebGL — teraz', 'WebGL — now'), 'webgpu/view.html'], ['webgpu', T('WebGPU — próba', 'WebGPU — the trial'), 'webgpu/view.html?renderer=webgpu' + (new URLSearchParams(location.search).get('backend') === 'webgl2' ? '&backend=webgl2' : '')]].map(([id, title, src]) => {
  const frame = el('iframe', { title, src }), note = el('span', { className: 'dimtxt', textContent: T('wczytywanie…', 'loading…') });
  $('gpuPair').append(el('figure', {}, el('figcaption', {}, el('b', { textContent: title }), note), frame));
  return { id, title, frame, note, get api() { return frame.contentWindow.MineralsApi; } };
});
const pick = (list, value) => { const s = el('select', {}); for (const [v, pl, en] of list) s.append(new Option(T(pl, en), v)); s.value = value; return s; };
const kind = pick(KINDS, 'brazil'), light = pick(LIGHTS, 'studio'), halves = pick([['1', 'Połówka', 'One half'], ['2', 'Obie połówki', 'Both halves']], '1'), seed = el('input', { type: 'number', min: 1, max: 99999, value: 7 });
const lab = el('a', { href: '../labs/minerals.html?renderer=webgpu', textContent: T('Całe laboratorium na WebGPU', 'The whole lab on WebGPU') });
const near = el('button', { type: 'button', textContent: T('Z bliska', 'Close up') }), whole = el('button', { type: 'button', textContent: T('Cały kamień', 'The whole stone') }), go = el('button', { type: 'button', textContent: T('Zmierz szybkość', 'Measure the speed') });
const field = (pl, en, c) => el('label', {}, el('span', { textContent: T(pl, en) }), c);
$('gpuSet').append(field('Kamień', 'Stone', kind), field('Nr', 'No.', seed), field('Światło', 'Light', light), halves, whole, near, go, lab);
const controls = [kind, light, halves, seed, near, whole, go]; for (const c of controls) c.disabled = true;

const both = (f) => { for (const s of sides) if (s.up) f(s.api, s); };
const apply = (fit = true) => both((a) => a.set({ kind: kind.value, light: light.value, halves: +halves.value, seed: Math.max(1, Math.min(99999, Math.round(+seed.value || 1))), fit }));
for (const c of [kind, light, halves, seed]) c.onchange = () => apply(c !== light);
whole.onclick = () => apply(true); near.onclick = () => both((a) => a.view([0, 0.1, 0], 0.14, 0.25, 0.25));

// kamera: połówka, którą ktoś obraca, prowadzi drugą
let last = '', busy = false;
const camOf = (a) => JSON.stringify(a.camera);
setInterval(() => {
  if (busy || !sides.every((s) => s.up)) return;
  const [a, b] = sides.map((s) => camOf(s.api)), lead = a !== last ? [sides[0], sides[1], a] : b !== last ? [sides[1], sides[0], b] : null; if (!lead) return;
  const c = JSON.parse(lead[2]); lead[1].api.view(c.target, c.dist, c.yaw, c.pitch); last = camOf(lead[1].api); if (last !== lead[2]) last = lead[2];
}, 50);

async function start(s) {
  for (let i = 0; i < 1200; i++) { const w = s.frame.contentWindow; if (w && w.MineralsApi) { s.up = true; s.note.textContent = s.api.renderer === 'WebGL2' && !/backend=/.test(s.frame.src) ? T('ta przeglądarka nie ma WebGPU — WebGL2', 'no WebGPU in this browser — WebGL2') : s.api.renderer; return; } await wait(100); }
  s.note.textContent = T('nie udało się uruchomić', 'did not start');
}
const card = () => { const gl = document.createElement('canvas').getContext('webgl'), x = gl && gl.getExtension('WEBGL_debug_renderer_info'); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '—'; };

// rounds rund na zmianę, każda ok. ms milisekund; z rund — mediana
async function measure({ rounds = 5, ms = 600 } = {}) {
  if (!sides.every((s) => s.up)) throw new Error('measure: both renderers must be running');
  busy = true; for (const c of controls) c.disabled = true; both((a) => a.pause(true));
  const t = { webgl: [], webgpu: [] }, n = {};
  try {
    for (const s of sides) { s.api.frame(); await s.api.bench(1); n[s.id] = Math.max(1, Math.min(600, Math.round(ms / Math.max(0.05, await s.api.bench(3))))); }
    for (let r = 0; r < rounds; r++) { $('gpuResult').textContent = T(`Mierzę… runda ${r + 1} z ${rounds}`, `Measuring… round ${r + 1} of ${rounds}`); await wait(30); for (const s of r % 2 ? [...sides].reverse() : sides) t[s.id].push(await s.api.bench(n[s.id])); }
  } finally { both((a) => a.pause(false)); busy = false; for (const c of controls) c.disabled = false; }
  const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], W = sides[0].frame;
  const out = { webgl: +med(t.webgl).toFixed(2), webgpu: +med(t.webgpu).toFixed(2), right: sides[1].api.renderer, stone: `${kind.value} ${seed.value} ${light.value} ${halves.value}`, size: `${Math.round(W.clientWidth * Math.min(devicePixelRatio, 1.5))} × ${Math.round(W.clientHeight * Math.min(devicePixelRatio, 1.5))}`, card: card(), browser: navigator.userAgent };
  api.result = out; show(out); return out;
}
function show(o) {
  const row = (...c) => el('tr', {}, ...c.map((x) => el('td', { textContent: x }))), k = o.webgl / o.webgpu, near1 = Math.abs(k - 1) < 0.05;
  const copy = el('button', { type: 'button', textContent: T('Skopiuj wynik', 'Copy the result') }); copy.onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify(o)); copy.textContent = T('Skopiowane', 'Copied'); } catch { copy.textContent = T('Nie udało się skopiować', 'Could not copy'); } };
  $('gpuResult').replaceChildren(el('table', {}, row('WebGL', `${o.webgl} ms`, `${Math.round(1000 / o.webgl)} ${T('kl./s', 'fps')}`), row(o.right, `${o.webgpu} ms`, `${Math.round(1000 / o.webgpu)} ${T('kl./s', 'fps')}`)),
    el('p', { textContent: near1 ? T('Oba tak samo szybkie.', 'Both equally fast.') : k > 1 ? T(`${o.right} szybszy ${k.toFixed(2)} raza.`, `${o.right} is ${k.toFixed(2)}× faster.`) : T(`WebGL szybszy ${(1 / k).toFixed(2)} raza.`, `WebGL is ${(1 / k).toFixed(2)}× faster.`) }),
    el('p', { className: 'note', textContent: `${o.card} · ${o.size}` }), copy);
}
go.onclick = () => measure().catch((e) => { $('gpuResult').textContent = e.message; });
const api = window.GpuCompare = { sides, measure, result: null, ready: null };
api.ready = Promise.all(sides.map(start)).then(() => { const ok = sides.every((s) => s.up); for (const c of controls) c.disabled = !ok; if (ok) apply(); return ok; });
