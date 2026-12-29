// Studio filmowe (film-studio.js) — okna Akcja i Klucze: plan zdjęciowy, slajdy ekranu, klatki kluczowe.
import { HOST_SUBJECTS } from '../../render/film/script.js';
import { POLONEZ } from '../film-camera/set.js';
import { ROUTES, routeOf, animPaths, normalizeSlide, SETS, PLACES, BIRD_DO, BIRD_SPOTS, normalizeStudio, WORLD_RANGE } from '../../render/film/edit.js';
import { EASES } from '../../render/film/anim.js';
import { T as tx, tk } from '../film-camera/lang.js';
import { $, el, F } from './state.js';
import { applyWorld, inStudio, filmOf } from './view.js';
import { snap } from './timeline.js';
import { changedProject, load } from './project.js';
import { opt, row, worldNow, keyed } from './controls.js';

// okno Akcja: trasa auta, prędkość i trąba (klucze w czasie świata), lakier, światła
export function showAction() {
  F.animated = F.animated.filter((f) => !f.world);
  const W = () => F.P.world, plan = el('select'); opt(plan, Object.entries(SETS)); plan.value = F.P.world.set; plan.onchange = () => changeSet(plan.value);
  const planRow = row(tx('Plan', 'Set'), plan); for (const id of ['weather', 'sunEl', 'sunAz']) $(id).disabled = inStudio();
  if (inStudio()) { $('actionBox').replaceChildren(planRow, ...slidesUI()); return; }
  const route = el('select'); opt(route, Object.entries(ROUTES).map(([k, r]) => [k, r.label])); route.value = F.P.world.route;
  route.onchange = () => { W().route = route.value; W().start = null; applyWorld(); changedProject(); showAction(); };
  const kids = [planRow, row(tx('Trasa', 'Route'), route)];
  if (F.P.world.route === 'custom') {
    const ta = el('textarea', { rows: 5, value: F.P.world.points.map((p) => p.join(' ')).join('\n'), title: tx('Punkt w wierszu: x z (m)', 'A point per line: x z (m)') });
    ta.onchange = () => { W().points = ta.value.split('\n').map((l) => l.trim().split(/[\s,;]+/).map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite)); applyWorld(); changedProject(false); };
    kids.push(ta, el('p', { className: 'note', textContent: tx('Punkt w wierszu: x z w metrach (tor środka auta). Oś drogi to x = 0, prawy pas przy jeździe w +z: x = −1,45. Najciaśniejszy łuk Poloneza ok. 5 m.', 'A point per line: x z in metres (the path of the car centre). The road axis is x = 0, the right lane when driving towards +z: x = −1.45. The tightest turn of the Polonez is about 5 m.') }));
  }
  const start = el('input', { type: 'number', min: -800, max: 5000, step: 1, value: F.P.world.start ?? '', placeholder: tx('domyślnie', 'default') }); start.onchange = () => { W().start = start.value === '' ? null : +start.value; applyWorld(); changedProject(false); };
  kids.push(row(tx('Start (m trasy)', 'Start (m of the route)'), start));
  const sp = keyed({ label: tx('Prędkość', 'Speed'), lo: -40, hi: 150, step: 1, fmt: (v) => `${Math.round(v)} km/h`, now: () => snap(worldNow()), base: () => W().speed, setBase: (v) => { W().speed = v; F.dirty = true; },
    range: WORLD_RANGE.speedKeys, track: () => W().speedKeys, put: (tr) => { W().speedKeys = tr; F.set.drive({ route: routeOf(W()), speedKeys: tr, start: W().start }); F.dirty = true; } });
  const tw = keyed({ label: tx('Trąba', 'Tornado'), lo: 0, hi: 1, step: 0.05, fmt: (v) => (v > 0 ? `${Math.round(v * 100)} %` : tx('brak', 'none')), now: () => snap(worldNow()), base: () => W().tornado, setBase: (v) => { W().tornado = v; F.dirty = true; },
    range: WORLD_RANGE.tornadoKeys, track: () => W().tornadoKeys, put: (tr) => { W().tornadoKeys = tr; F.dirty = true; } });
  // położenie trąby: od osi drogi (x, ujemne — po lewej przy jeździe w +z) i wzdłuż drogi (z)
  const twPath = () => F.set.tornadoPath({ x: W().tornadoX, z: W().tornadoZ, xKeys: W().tornadoXKeys, zKeys: W().tornadoZKeys });
  const twX = keyed({ label: tx('Trąba od drogi', 'Tornado from the road'), lo: -1100, hi: 1100, step: 5, fmt: (v) => `${Math.round(v)} m`, now: () => snap(worldNow()), base: () => W().tornadoX, setBase: (v) => { W().tornadoX = v; twPath(); F.dirty = true; },
    range: WORLD_RANGE.tornadoXKeys, track: () => W().tornadoXKeys, put: (tr) => { W().tornadoXKeys = tr; twPath(); F.dirty = true; } });
  const twZ = keyed({ label: tx('Trąba wzdłuż drogi', 'Tornado along the road'), lo: -1100, hi: 1100, step: 5, fmt: (v) => `${Math.round(v)} m`, now: () => snap(worldNow()), base: () => W().tornadoZ, setBase: (v) => { W().tornadoZ = v; twPath(); F.dirty = true; },
    range: WORLD_RANGE.tornadoZKeys, track: () => W().tornadoZKeys, put: (tr) => { W().tornadoZKeys = tr; twPath(); F.dirty = true; } });
  F.animated.slice(-4).forEach((f) => { f.world = true; });
  const paint = el('select'); opt(paint, POLONEZ.paints.map(([n], i) => [String(i), n])); paint.value = String(F.P.world.paint); paint.onchange = () => { W().paint = +paint.value; if (F.rec) applyWorld(); else F.set.setPaint(W().paint); changedProject(false); };
  const lights = el('input', { type: 'checkbox', checked: F.P.world.lights }); lights.onchange = () => { W().lights = lights.checked; changedProject(false); };
  kids.push(sp, tw, twX, twZ, row(tx('Lakier', 'Paint'), paint), el('label', { className: 'chk' }, lights, document.createTextNode(' ' + tx('Światła mijania', 'Dipped headlights'))),
    el('p', { className: 'note', textContent: tx('Prędkość, trąba i jej miejsce (od osi drogi: ujemne — po lewej przy jeździe w +z; wzdłuż drogi: z w metrach): ◇ — klatka kluczowa w czasie akcji pod głowicą. Kierowca jedzie po trasie z prędkością z kluczy (ujemna — cofanie); skręt kół z krzywizny trasy, światła stopu przy hamowaniu.', 'Speed, the tornado and its place (from the road axis: negative — on the left when driving towards +z; along the road: z in metres): ◇ — a keyframe in action time under the playhead. The driver drives along the route at the speed from the keys (negative — reversing); the wheels steer from the curvature of the route, brake lights when braking.') }));
  $('actionBox').replaceChildren(...kids);
}
// zmiana planu: film z drugiego planu wraca taki, jaki był (do zamknięcia strony), a bez niego — te same ujęcia w nowym planie
const parked = {};
function changeSet(id) {
  if (id === F.P.world.set) return;
  parked[F.P.world.set] = F.P; load(parked[id] || { ...F.P, world: { ...F.P.world, set: id } });
}
// slajdy na ekranie studia: kiedy (czas akcji), tytuł, tekst, obrazek z assets/
function slidesUI() {
  const W = F.P.world.studio, list = W.slides; if (F.selSlide >= list.length) F.selSlide = -1;
  const up = () => { applyWorld(); changedProject(false); showAction(); };
  const add = el('button', { type: 'button', textContent: tx('+ Slajd', '+ Slide') }); add.onclick = () => { const s = normalizeSlide({ at: snap(worldNow()), title: tx('Nowy slajd', 'New slide') }), l = F.P.world.studio.slides; l.push(s); l.sort((a, b) => a.at - b.at); F.selSlide = l.indexOf(s); up(); };
  const kids = [el('h3', { textContent: tx('Ekran na ścianie', 'The screen on the wall') }), el('div', { className: 'tlList' }, ...list.map((s, i) => { const b = el('button', { type: 'button', className: i === F.selSlide ? 'on' : '', textContent: `${s.at.toFixed(1)} s · ${(s.title || s.text || s.image || '—').split('\n')[0].slice(0, 28)}` });
    b.onclick = () => { F.selSlide = i; const f = filmOf(s.at); if (f != null) { F.T = f + 0.5; F.playing = false; F.dirty = true; } showAction(); }; return b; })), el('div', { className: 'btns' }, add)];
  if (F.selSlide >= 0) {
    const s = list[F.selSlide], cur = () => F.P.world.studio.slides[F.selSlide];
    const at0 = el('input', { type: 'number', min: 0, max: 36000, step: 0.1, value: s.at }); at0.onchange = () => { const x = cur(), l = F.P.world.studio.slides; x.at = normalizeSlide({ ...x, at: +at0.value }).at; l.sort((a, b) => a.at - b.at); F.selSlide = l.indexOf(x); up(); };   // ekran szuka slajdu po kolei czasów
    const title = el('input', { type: 'text', value: s.title, maxLength: 80 }); title.onchange = () => { cur().title = title.value; up(); };
    const text = el('textarea', { rows: 3, value: s.text, maxLength: 400 }); text.onchange = () => { cur().text = text.value; up(); };
    const image = el('input', { type: 'text', value: s.image, maxLength: 200, placeholder: 'assets/…' }); image.onchange = () => { cur().image = image.value.trim(); up(); };
    const del = el('button', { type: 'button', textContent: tx('Usuń slajd', 'Remove the slide') }); del.onclick = () => { F.P.world.studio.slides.splice(F.selSlide, 1); F.selSlide = -1; up(); };
    kids.push(row(tx('Akcja (s)', 'Action (s)'), at0), row(tx('Tytuł', 'Title'), title), text, row(tx('Obrazek', 'Picture'), image), el('div', { className: 'btns' }, del));
  }
  // co się dzieje w studiu: chwila akcji i wybór; lista porządkuje się sama
  const events = (title, key, fresh, fields) => {
    const put = (l) => { F.P.world.studio = normalizeStudio({ ...F.P.world.studio, [key]: l }); up(); }, all = F.P.world.studio[key], b = el('button', { type: 'button', textContent: tx('+ Dodaj w tej chwili', '+ Add at this moment') }); b.onclick = () => put([...all, { at: snap(worldNow()), ...fresh }]);
    kids.push(el('h3', { textContent: title }), ...all.map((e, i) => {
      const at0 = el('input', { type: 'number', min: 0, max: 36000, step: 0.1, value: e.at }); at0.onchange = () => put(all.map((q, j) => (j === i ? { ...q, at: +at0.value } : q)));
      const sels = fields.map(([f, names]) => { const s0 = el('select'); opt(s0, Object.entries(names)); s0.value = e[f]; s0.onchange = () => put(all.map((q, j) => (j === i ? { ...q, [f]: s0.value } : q))); return s0; }), x = el('button', { type: 'button', className: 'x', textContent: '×', title: tx('Usuń', 'Remove') }); x.onclick = () => put(all.filter((_, j) => j !== i));
      return el('div', { className: 'event' }, at0, ...sels, x);
    }), el('div', { className: 'btns' }, b));
  };
  events(tx('Gdzie jest prowadzący', 'Where the host is'), 'places', { who: 'hostA', to: 'front' }, [['who', HOST_SUBJECTS], ['to', PLACES]]);
  events(tx('Gołąb', 'The pigeon'), 'pigeon', { do: 'fly', to: 'table' }, [['do', BIRD_DO], ['to', { '': '—', ...BIRD_SPOTS }]]);
  const sh = el('input', { type: 'checkbox', checked: W.sheet }); sh.onchange = () => { F.P.world.studio.sheet = sh.checked; up(); };
  const vo = el('input', { type: 'text', value: W.voice, maxLength: 60, placeholder: tx('głos liczony', 'computed voice') }); vo.onchange = () => { F.P.world.studio.voice = vo.value.trim(); up(); };
  kids.push(el('h3', { textContent: tx('Rekwizyty i głos', 'Props and voice') }), el('label', { className: 'chk' }, sh, document.createTextNode(' ' + tx('Kartka z rysunkiem na stole', 'The sheet with a drawing on the table'))), row(tx('Nagrany głos', 'Recorded voice'), vo),
    el('p', { className: 'note', textContent: tx('Prowadzący przechodzi pieszo między miejscami stojącymi; z fotela i na fotel przenosi go cięcie. Kartkę bierze do ręki gest „Pokazuje kartkę”. Nagrany głos: folder w assets/voices/ (robi go tools/voice/build.mjs); kwestie bez nagrania mówi głos liczony w przeglądarce.', 'The host walks between standing places; a cut takes him from the chair and back. The “Showing a sheet” gesture picks up the sheet. Recorded voice: a folder in assets/voices/ (made by tools/voice/build.mjs); lines without a recording use the voice computed in the browser.') }));
  kids.push(el('p', { className: 'note', textContent: tx('Slajd jest na ekranie od swojej chwili akcji do następnego; przed pierwszym — tytuł filmu. Obrazek: ścieżka pliku z GameLaboratory (assets/…).', 'A slide stays on the screen from its action time to the next one; before the first — the film title. Picture: the path of a GameLaboratory file (assets/…).') }));
  return kids;
}
// okno Klucze: ścieżki zaznaczonego ujęcia i akcji — krzywa, klucze (kliknięcie — przewinięcie, × — usunięcie; klucz za
// końcem skróconego ujęcia jest opisany i nie przewija do sąsiedniego)
export function showKeys() {
  const s = F.P.shots[F.sel], labels = Object.fromEntries(animPaths(s).map(([k, l, , , , u]) => [k, [l, u]]));
  const block = (title, tr, toFilm, put, fmt) => {
    const ease = el('select'); opt(ease, Object.entries(EASES)); ease.value = tr.ease; ease.onchange = () => { tr.ease = ease.value; put(tr); changedProject(false); };
    const chips = tr.keys.map((k, i) => {
      const go = el('button', { type: 'button', textContent: `${k.t.toFixed(2)} s: ${fmt(k.v)}${toFilm(k.t) == null ? tx(' (poza ujęciem)', ' (outside the shot)') : ''}` }); go.onclick = () => { const f = toFilm(k.t); if (f != null) { F.T = f; F.playing = false; F.dirty = true; } };
      const x = el('button', { type: 'button', className: 'x', textContent: '×', title: tx('Usuń klucz', 'Remove the key') }); x.onclick = () => { tr.keys.splice(i, 1); put(tr.keys.length ? tr : null); changedProject(); };
      return el('span', { className: 'chip' }, go, x);
    });
    const del = el('button', { type: 'button', className: 'x', textContent: tx('Usuń ścieżkę', 'Remove the track') }); del.onclick = () => { put(null); changedProject(); };
    return el('div', { className: 'kTrack' }, el('div', { className: 'row' }, el('b', { textContent: tk(title) }), ease, del), el('div', { className: 'chips' }, ...chips));
  };
  const out = [el('h3', { textContent: `${tx('Ujęcie', 'Shot')} ${F.sel + 1}: ${s.name}` })];
  const ent = Object.entries(s.anim);
  if (!ent.length) out.push(el('p', { className: 'note', textContent: tx('Bez kluczy — ◇ przy suwaku w oknie Ujęcie.', 'No keys — ◇ by a slider in the Shot window.') }));
  for (const [k, tr] of ent) out.push(block(labels[k] ? labels[k][0] : k, tr, (t) => (t <= s.dur ? F.L[F.sel].start + t : null), (x) => { if (x) F.P.shots[F.sel].anim[k] = x; else delete F.P.shots[F.sel].anim[k]; F.dirty = true; }, (v) => `${+v.toFixed(2)} ${labels[k] ? labels[k][1] : ''}`));
  out.push(el('h3', { textContent: tx('Akcja (czas świata)', 'Action (world time)') }));
  const W = F.P.world, toFilmW = (w) => { const x = F.L.find((y) => w >= y.world && w < y.world + y.shot.dur); return x ? x.start + (w - x.world) : null; };
  if (inStudio()) { $('keysBox').replaceChildren(...out.slice(0, -1)); return; }
  if (W.speedKeys) out.push(block(tx('Prędkość auta', 'Car speed'), W.speedKeys, toFilmW, (x) => { W.speedKeys = x; applyWorld(); }, (v) => `${Math.round(v)} km/h`));
  if (W.tornadoKeys) out.push(block(tx('Trąba', 'Tornado'), W.tornadoKeys, toFilmW, (x) => { W.tornadoKeys = x; }, (v) => `${Math.round(v * 100)} %`));
  const twPath = () => F.set.tornadoPath({ x: W.tornadoX, z: W.tornadoZ, xKeys: W.tornadoXKeys, zKeys: W.tornadoZKeys });
  if (W.tornadoXKeys) out.push(block(tx('Trąba od drogi', 'Tornado from the road'), W.tornadoXKeys, toFilmW, (x) => { W.tornadoXKeys = x; twPath(); }, (v) => `${Math.round(v)} m`));
  if (W.tornadoZKeys) out.push(block(tx('Trąba wzdłuż drogi', 'Tornado along the road'), W.tornadoZKeys, toFilmW, (x) => { W.tornadoZKeys = x; twPath(); }, (v) => `${Math.round(v)} m`));
  if (!W.speedKeys && !W.tornadoKeys && !W.tornadoXKeys && !W.tornadoZKeys) out.push(el('p', { className: 'note', textContent: tx('Bez kluczy — ◇ przy prędkości i trąbie w oknie Akcja.', 'No keys — ◇ by the speed and the tornado in the Action window.') }));
  $('keysBox').replaceChildren(...out);
}
