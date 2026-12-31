// Laboratorium grafiki: opcje grafiki gry z katalogu silnika (js/core/graphics-options.js) na żywej scenie gry — gotowa
// scena edytora grana przez silnik (js/engine/game.js, ten sam świat i potok co w grze), wszystkie opcje w oknie,
// Wydajność na żywo, pomiar kosztu każdej opcji na tym komputerze i zestaw opcji dla gry zapisany pod nazwą (zasób
// „graphics”: które opcje gra pokazuje graczowi; w UI gry — screens.graphics = { standard: true, asset: nazwa }).
//
// Pomiar: klatki rysowane jedna za drugą (bez czekania na odświeżenie ekranu), każda zakończona odczytem jednego
// piksela — karta musi skończyć rysowanie, więc czas to praca karty i procesora, nie limit 60 kl./s ekranu. Dla każdej
// opcji: obecne ustawienia, potem opcja w najtańszej wartości (albo najdroższej, gdy już jest najtańsza) — różnica w ms.
// Wynik zostaje w przeglądarce (gameLab.graphics.costs.v1) — pokazuje go też narzędzie z tabelą (tools/graphics-options.html).
//
// API (konsola): GraphicsApi.options(), set({ id: wartość }), preset(nazwa), measure() → wyniki, save(nazwa, ids?),
//   saved(), scene(id)
import { createGame } from '../../engine/game.js';
import { SCENES } from '../../scene/ready/scenes.js';
import { installAssets, saveAsset, listAssets, getAsset } from '../../scene/assets.js';
import { GRAPHICS_OPTIONS, GRAPHICS_GROUPS, GFX_PRESETS, OPTION, sceneHas, optionsFor } from '../../core/graphics-options.js';
import { createSettings, sanitize, DEFAULTS } from '../../core/settings.js';
import { applyGraphics } from '../../render/game-graphics.js';
import { createAutoGraphics } from '../../render/auto-graphics.js';
import { runMeasure } from '../shared/measure.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => k != null && e.append(k)); return e; };
const PL = () => window.LabMenu && window.LabMenu.LANG === 'pl';
const L = (x) => (PL() && x.labelPl) || x.label;
const KEY = 'gameLab.graphics.v1', COSTS = 'gameLab.graphics.costs.v1';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* bez zapisu */ } };

// ustawienia: własne (laboratorium nie zmienia ustawień gracza gier); scena i wybór opcji dla gry
const settings = createSettings('gameLab.graphics.settings.v1');
const S = { scene: 'harbour', pick: null, ...read(KEY, {}) };
if (!SCENES.some((s) => s.id === S.scene)) S.scene = 'harbour';
S.pick = Array.isArray(S.pick) ? S.pick.filter((x) => typeof x === 'string' && Object.hasOwn(OPTION, x)) : null;   // popsuty wybór — jak brak wyboru
const save = () => write(KEY, { scene: S.scene, pick: S.pick });
// pomiary: tylko pełne wpisy (data i liczby) — popsuty zapis znika i można zmierzyć od nowa
const nums = (o) => (o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([, v]) => Number.isFinite(v))) : {});
const costOk = (c) => c && typeof c === 'object' && typeof c.at === 'string' && Number.isFinite(c.base) && c.base > 0;
let costs = Object.fromEntries(Object.entries(read(COSTS, {})).filter(([, c]) => costOk(c)).map(([k, c]) => [k, { at: c.at, base: c.base, items: nums(c.items), presets: nums(c.presets), gpu: typeof c.gpu === 'string' ? c.gpu : '' }]));

/* ---------------- gra: scena edytora w silniku ---------------- */
const game = createGame($('view'), { status: () => {} });
window.game = game;
const world = game.world, auto = createAutoGraphics({ look: world.look, settings });
const target = () => ({ renderer: world.renderer, look: world.look, scene: world.scene, sun: world.stage.sun, stage: world.stage, camera: world.camera });
let has = null;
function apply() { world.gameGfx = settings.data.gfx; applyGraphics(target(), settings.data.gfx); world.syncEnv(); }
let openNo = 0, setNo = 0;   // ostatnia prośba o scenę; ile razy zmieniły się ustawienia (pomiar)
settings.onChange(() => { setNo++; apply(); drawOptions(); });
// → true, gdy ta scena stoi; false — wybrano już inną (starsza prośba nie dotyka świata, nazwy ani zapisu)
async function openScene(id) {
  const sc = SCENES.find((s) => s.id === id) || SCENES[0], no = ++openNo;
  await window.LabLoad.run(PL() ? 'Wczytywanie sceny…' : 'Loading the scene…', async (step) => {
    await step(sc.id, 0.2); if (no !== openNo) return;
    installAssets(sc.assets);
    await game.load(sc.build(sc.id)).catch((e) => { if (!e.superseded) throw e; });
  });
  if (no !== openNo) return false;
  S.scene = sc.id; save();
  const st = world.stage, surface = game.scene.env.surface;
  has = sceneHas({ surface, space: !!st.space, sea: !!(st.water && st.water.visible), shadows: surface !== 'underground', cameraChoice: game.scene.env.cameraChoice === true });
  apply(); drawOptions(); drawCosts(); return true;
}
const sceneFail = (e) => { $('scene').value = S.scene; if (window.LabLog) window.LabLog.add('error', 'Scene: ' + e.message); };

/* ---------------- okno Opcje: z katalogu, grupami ---------------- */
function control(o) {
  const v = settings.data.gfx[o.id], set = (x) => settings.update((d) => { d.gfx[o.id] = x; });
  if (o.kind === 'toggle') { const i = el('input', { type: 'checkbox', checked: !!v }); i.onchange = () => set(i.checked); return i; }
  if (o.kind === 'slider') {
    const i = el('input', { type: 'range', min: o.min, max: o.max, step: o.step, value: v });
    i.oninput = () => { i.nextSibling && (i.nextSibling.textContent = (+i.value).toFixed(2)); };
    i.onchange = () => set(+i.value); return i;
  }
  const s = el('select'); o.options.forEach((x) => s.append(el('option', { value: String(x.value), textContent: L(x), selected: x.value === v })));
  s.onchange = () => { const x = o.options.find((y) => String(y.value) === s.value); set(x ? x.value : o.def); }; return s;
}
const costText = (id) => { const c = costs[S.scene] && costs[S.scene].items && costs[S.scene].items[id]; return c == null ? '' : `${c >= 0 ? '+' : ''}${c.toFixed(1)} ms`; };
function drawOptions() {
  const box = $('options'); if (!box) return;
  const g = settings.data.gfx, fits = new Set(optionsFor(has).map((o) => o.id)), pick = new Set(S.pick || optionsFor(has).map((o) => o.id));
  const presets = el('div', { className: 'btns' }, ...Object.entries(GFX_PRESETS).map(([id, p]) => {
    const b = el('button', { type: 'button', textContent: L(p), className: g.preset === id ? 'on' : '' });
    b.onclick = () => settings.update((d) => { for (const [k, x] of Object.entries(p)) if (k !== 'label' && k !== 'labelPl') d.gfx[k] = x; });
    return b;
  }));
  const rows = [el('div', { className: 'row' }, el('span', { textContent: PL() ? 'Zestaw' : 'Preset' }), el('b', { textContent: g.preset === 'auto' ? `${g.preset} · ${g.autoTier}` : g.preset }), el('output')), presets];
  for (const gr of GRAPHICS_GROUPS.slice(1)) {
    rows.push(el('h3', { textContent: L(gr) }));
    for (const o of GRAPHICS_OPTIONS.filter((x) => x.group === gr.id)) {
      const show = el('input', { type: 'checkbox', checked: pick.has(o.id), title: PL() ? 'Pokaż graczowi w grze' : 'Show to the player in the game' });
      show.onchange = () => { const p = new Set(S.pick || [...fits]); if (show.checked) p.add(o.id); else p.delete(o.id); S.pick = [...p]; save(); drawPick(); };
      const c = control(o), out = el('output', { textContent: o.kind === 'slider' ? (+g[o.id]).toFixed(2) : costText(o.id) });
      const r = el('div', { className: 'row gOpt' + (fits.has(o.id) ? '' : ' gNo') }, show, el('span', { textContent: L(o), title: `${PL() ? 'koszt' : 'cost'}: ${o.cost}${o.needs ? ' · ' + (PL() ? 'tylko: ' : 'only: ') + o.needs : ''}${costText(o.id) ? ' · ' + costText(o.id) : ''}` }), c, out);
      rows.push(r);
    }
  }
  box.replaceChildren(...rows);
  drawPick();
}
function drawPick() {
  const ids = S.pick || optionsFor(has).map((o) => o.id);
  $('pickJson').textContent = JSON.stringify({ graphics: { standard: true, options: ['preset', ...ids] } });
  $('names').replaceChildren(el('option', { value: '', textContent: PL() ? '— zapisane zestawy —' : '— saved sets —' }), ...listAssets('graphics').map((n) => el('option', { value: n, textContent: n })));
}

/* ---------------- pomiar ---------------- */
const px = new Uint8Array(4);
function timeFrames(n = 12) {
  const r = world.renderer, gl = r.getContext();
  const one = () => { world.look.render(world.scene, world.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
  for (let i = 0; i < 3; i++) one();                                     // rozgrzewka: shadery, mapy cieni, cele
  const t0 = performance.now(); for (let i = 0; i < n; i++) one(); return (performance.now() - t0) / n;
}
// najtańsza i najdroższa wartość opcji: przełącznik — wył. / wł., suwak — min / max, wybór — wartości presetów MIN / MAX
// (albo pierwsza / ostatnia); mierzone są oba końce, a koniec równy obecnej wartości — z pomiaru wyjściowego
const cheapOf = (o) => (o.kind === 'toggle' ? false : o.kind === 'slider' ? o.min : o.tiers ? o.tiers.min : o.options[0].value);
const dearOf = (o) => (o.kind === 'toggle' ? true : o.kind === 'slider' ? o.max : o.tiers ? o.tiers.max : o.options[o.options.length - 1].value);
const MEASURABLE = (o) => o.cost !== 'none' && !['texture', 'fx', 'resMode', 'maxRes', 'targetFps', 'fpsCap'].includes(o.id) && (!has || !o.needs || has.has(o.needs));
// jeden pomiar naraz, okna zamrożone (js/labs/shared/measure.js); wynik pod sceną z chwili startu
const measure = () => runMeasure({ button: $('measure') }, measureNow);
async function measureNow() {
  const keep = JSON.parse(JSON.stringify(settings.data.gfx)), out = {}, sceneId = S.scene, at0 = [openNo, setNo];
  const same = () => at0[0] === openNo && at0[1] === setNo;   // polecenia API działają w trakcie pomiaru: inna scena albo ustawienia — pomiar przerwany
  let base = 0; measuring = true;
  const scale0 = keep.resMode === 'auto' ? world.look.scale : keep.scale;   // rozdzielczość z chwili pomiaru
  try { await window.LabLoad.run(PL() ? 'Pomiar kosztu opcji…' : 'Measuring the options…', async (step) => {
    const list = GRAPHICS_OPTIONS.filter(MEASURABLE), n = list.length + 4;
    const gfx = (o) => { const g = sanitize({ gfx: { ...keep, ...o, resMode: 'manual', scale: o.scale ?? scale0, preset: 'custom' } }).gfx; world.gameGfx = g; applyGraphics(target(), g); world.syncEnv(); };
    gfx({}); await step(PL() ? 'obecne ustawienia' : 'current settings', 0.02); base = timeFrames();
    const next = async (...a) => { await step(...a); if (!same()) throw new Error('the scene or the settings changed during the measurement — measure again'); };
    let k = 1;
    for (const o of list) {
      const cur = o.id === 'scale' ? scale0 : keep[o.id], at = async (v) => { if (cur === v) return base; gfx({ [o.id]: v }); await next(L(o), k / n); return timeFrames(); };
      const low = await at(cheapOf(o)); out[o.id] = await at(dearOf(o)) - low; k++;   // + ms: o tyle droższy jest drogi koniec od taniego
    }
    const presets = {};
    for (const p of ['min', 'normal', 'max']) { const v = { ...GFX_PRESETS[p] }; delete v.label; delete v.labelPl; gfx({ ...v, scale: v.scale ?? 1 }); await next(L(GFX_PRESETS[p]), k++ / n); presets[p] = timeFrames(); }
    costs[sceneId] = { at: new Date().toISOString(), base, items: out, presets, gpu: gpuName() };
    write(COSTS, costs);
  }); } finally {
    measuring = false; auto.reset(); if (same()) world.look.setScale(scale0);
    apply();   // ustawień gracza pomiar nie zmienia (działał na kopii) — nie ma czego cofać
  }
  drawOptions(); drawCosts();
  return costs[sceneId];
}
function gpuName() { try { const gl = world.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; } catch { return ''; } }
function drawCosts() {
  const c = costs[S.scene], box = $('costs');
  if (!c) { box.replaceChildren(el('p', { className: 'note', textContent: PL() ? 'Jeszcze nie mierzone na tej scenie.' : 'Not measured on this scene yet.' })); return; }
  const fr = (ms) => `${ms.toFixed(1)} ms · ${Math.round(1000 / ms)} ${PL() ? 'kl./s' : 'fps'}`;
  const rows = [['Current settings', 'Obecne ustawienia', fr(c.base)], ...['min', 'normal', 'max'].map((p) => [GFX_PRESETS[p].label, GFX_PRESETS[p].labelPl, c.presets && c.presets[p] ? fr(c.presets[p]) : '—'])];
  const items = Object.entries(c.items).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  box.replaceChildren(
    el('table', { className: 'gCost' }, ...rows.map(([a, b, v]) => el('tr', {}, el('td', { textContent: PL() ? b : a }), el('td', { textContent: v }))),
      ...items.map(([id, ms]) => el('tr', {}, el('td', { textContent: OPTION[id] ? L(OPTION[id]) : id }), el('td', { textContent: `${ms >= 0 ? '+' : ''}${ms.toFixed(1)} ms` })))),
    el('p', { className: 'note', textContent: `${PL() ? 'Zmierzone' : 'Measured'} ${c.at.slice(0, 16).replace('T', ' ')}${c.gpu ? ' · ' + c.gpu : ''}` }));
}

/* ---------------- zapis zestawu dla gry (zasób „graphics”) ---------------- */
function saveSet(name, ids = null) {
  if (typeof name !== 'string' || !name.trim()) throw new Error('save: a name — a text');
  if (ids != null && !(Array.isArray(ids) && ids.every((x) => typeof x === 'string'))) throw new Error('save: ids — a list of option ids');
  const list = ids || S.pick || optionsFor(has).map((o) => o.id);
  const ok = saveAsset('graphics', name, { options: ['preset', ...list.filter((x) => typeof x === 'string' && Object.hasOwn(OPTION, x))], costs: costs[S.scene] ? costs[S.scene].items : {} });
  drawPick(); return ok;
}
$('saveSet').onclick = () => { const n = $('setName').value.trim(); if (!n) return; $('saveNote').textContent = saveSet(n) ? (PL() ? 'Zapisane: ' : 'Saved: ') + n : (PL() ? 'Przeglądarka nie zapisała.' : 'The browser did not save it.'); };
$('names').onchange = () => { const a = getAsset('graphics', $('names').value); if (!a) return; if (!Array.isArray(a.options)) { $('saveNote').textContent = PL() ? 'Ten zapis jest uszkodzony (brak listy opcji).' : 'This set is damaged (no list of options).'; return; } S.pick = a.options.filter((x) => typeof x === 'string' && Object.hasOwn(OPTION, x)); $('setName').value = $('names').value; save(); drawOptions(); };
$('pickAll').onclick = () => { S.pick = null; save(); drawOptions(); };
$('measure').onclick = () => measure().catch((e) => { if (window.LabLog) window.LabLog.add('error', 'measure: ' + e.message); });
$('copyPick').onclick = () => { try { navigator.clipboard.writeText($('pickJson').textContent); } catch { /* bez schowka */ } };

/* ---------------- pasek: scena ---------------- */
const names = (id) => { const c = window.GameLabCatalog && window.GameLabCatalog.scenes.find((s) => s.id === id); return c ? (PL() ? c.namePl || c.name : c.name) : id; };
SCENES.forEach((s) => $('scene').append(el('option', { value: s.id, textContent: names(s.id) })));
$('scene').value = S.scene; $('scene').onchange = () => openScene($('scene').value).catch(sceneFail);

// rozdzielczość automatyczna i AUTO — jak w grze (gra robi to w swojej klatce: js/engine/play.js)
let measuring = false;   // pomiar ustawia rozdzielczość sam — rozdzielczość automatyczna czeka
(function tick() { if (!measuring) auto.frame(); requestAnimationFrame(tick); })();

window.GraphicsApi = {
  options: () => optionsFor(has).map((o) => o.id),
  get: () => ({ ...settings.data.gfx }),
  // zła nazwa (unknown) i zła wartość (rejected) — bez zmian, reszta wchodzi
  set(o = {}) {
    if (o == null) o = {}; if (typeof o !== 'object' || Array.isArray(o)) throw new Error('set: an object of graphics options');
    const own = (k) => Object.hasOwn(OPTION, k), good = (k) => own(k) && sanitize({ gfx: { [k]: o[k] } }).gfx[k] === o[k], bad = Object.keys(o).filter((k) => !own(k)), rejected = Object.keys(o).filter((k) => own(k) && !good(k));
    settings.update((d) => { for (const [k, v] of Object.entries(o)) if (good(k)) d.gfx[k] = v; });
    return { ok: !bad.length && !rejected.length, ...(bad.length ? { unknown: bad } : {}), ...(rejected.length ? { rejected } : {}), gfx: { ...settings.data.gfx } };
  },
  preset(p) { const v = typeof p === 'string' && Object.hasOwn(GFX_PRESETS, p) ? GFX_PRESETS[p] : null; if (!v) return { ok: false, error: `no preset "${typeof p === 'string' ? p : typeof p}" (${Object.keys(GFX_PRESETS).join(', ')})` }; settings.update((d) => { for (const [k, x] of Object.entries(v)) if (k !== 'label' && k !== 'labelPl') d.gfx[k] = x; }); return { ok: true }; },
  measure,
  save: (name, ids) => ({ saved: saveSet(name, ids) }),
  saved: () => listAssets('graphics'),
  scene: async (id) => { if (!SCENES.some((s) => s.id === id)) throw new Error(`scene: no scene "${typeof id === 'string' ? id : typeof id}" (there are: ${SCENES.map((s) => s.id).join(', ')})`); $('scene').value = id; let ok; try { ok = await openScene(id); } catch (e) { sceneFail(e); throw e; } if (!ok) throw new Error('scene: replaced by a newer choice before it was loaded'); },
  defaults: () => ({ ...DEFAULTS.gfx }),
};
openScene(S.scene).catch(sceneFail);
