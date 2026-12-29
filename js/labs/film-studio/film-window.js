// Studio filmowe (film-studio.js) — okna Napisy, Film i Podgląd.
import { WEATHER } from '../shared/lab-stage.js';
import { SENSORS, ASPECTS, exposureTime, shutterText } from '../../render/film/lens.js';
import { normalizeTitle, SAMPLES, TITLE_KINDS, tracksOf, isProject } from '../../render/film/edit.js';
import { T as tx, tk, weatherName } from '../film-camera/lang.js';
import { $, el, FPS, S, saveUI, saveP, F } from './state.js';
import { applyWorld } from './view.js';
import { buildTimeline, snap } from './timeline.js';
import { changedProject, load } from './project.js';
import { opt, row, slider } from './controls.js';

// okno Napisy
export function showTitles() {
  const list = F.P.titles.map((t, i) => { const b = el('button', { type: 'button', className: i === F.selTitle ? 'on' : '', textContent: `${t.at.toFixed(1)} s · ${t.text.split('\n')[0].slice(0, 28)}` }); b.onclick = () => { F.selTitle = i; F.T = t.at + Math.min(1, t.dur / 2); F.playing = false; F.dirty = true; showTitles(); buildTimeline(); }; return b; });
  const add = el('button', { type: 'button', textContent: tx('+ Napis', '+ Title') }); add.onclick = () => { F.P.titles.push(normalizeTitle({ text: tx('Nowy napis', 'New title'), at: snap(F.T), dur: 3, kind: 'subtitle' })); F.selTitle = F.P.titles.length - 1; changedProject(); };
  const kids = [el('div', { className: 'tlList' }, ...list), el('div', { className: 'btns' }, add)];
  if (F.selTitle >= 0) {
    const t = F.P.titles[F.selTitle], cur = () => F.P.titles[F.selTitle], up = () => changedProject(false);
    const text = el('textarea', { value: t.text, rows: 2, maxLength: 400 }); text.oninput = () => { cur().text = text.value; F.dirty = true; }; text.onchange = up;
    const kind = el('select'); opt(kind, Object.entries(TITLE_KINDS)); kind.value = t.kind; kind.onchange = () => { cur().kind = kind.value; up(); };
    const atI = el('input', { type: 'number', min: 0, max: 36000, step: 0.25, value: t.at }); atI.onchange = () => { cur().at = +atI.value; up(); };
    const durI = el('input', { type: 'number', min: 0.25, max: 600, step: 0.25, value: t.dur }); durI.onchange = () => { cur().dur = +durI.value; up(); };
    const del = el('button', { type: 'button', textContent: tx('Usuń napis', 'Remove the title') }); del.onclick = () => { F.P.titles.splice(F.selTitle, 1); F.selTitle = -1; changedProject(); };
    kids.push(el('h3', { textContent: tx('Napis', 'Title') }), text, row(tx('Rodzaj', 'Kind'), kind), row(tx('Od', 'From'), atI, el('output', { textContent: 's' })), row(tx('Przez', 'For'), durI, el('output', { textContent: 's' })), el('div', { className: 'btns' }, del));
  }
  $('titleBox').replaceChildren(...kids);
}
// okno Film: projekt, kadr, migawka, świat
export function showFilm() {
  $('pTitle').value = F.P.title; $('pFps').value = String(F.P.fps); $('pAspect').value = F.P.aspect; $('pSensor').value = F.P.sensor;
  $('pAngle').value = F.P.angle; $('pAngleV').textContent = `${F.P.angle}° (${shutterText(exposureTime(F.P.angle, F.P.fps))})`;
  $('weather').value = F.P.world.weather; for (const k of ['sunEl', 'sunAz']) { $(k).value = F.P.world[k]; $(k + 'V').textContent = F.P.world[k] + '°'; }
  $('pLen').textContent = tx(`${F.P.shots.length} ujęć · ${F.total.toFixed(2)} s · ${Math.round(F.total * F.P.fps)} klatek`, `${F.P.shots.length} shots · ${F.total.toFixed(2)} s · ${Math.round(F.total * F.P.fps)} frames`);
  $('audioBox').replaceChildren(...Object.entries(tracksOf(F.P.world.set)).map(([k, label]) => row(label, ...slider(0, 2, 0.05, F.P.audio[k], (v) => (v > 0 ? `${Math.round(v * 100)} %` : tx('wył.', 'off')), (v) => { F.P.audio[k] = v; saveP(); }))));
}
opt($('pFps'), FPS.map((f) => [String(f), `${f} ${tx('kl./s', 'fps')}`])); opt($('pAspect'), Object.entries(ASPECTS).map(([k, a]) => [k, a.label])); opt($('pSensor'), Object.entries(SENSORS).map(([k, s]) => [k, s.label]));
opt($('pSample'), Object.entries(SAMPLES).map(([k, [l]]) => [k, l])); opt($('weather'), Object.entries(WEATHER).map(([k, w]) => [k, weatherName(k, w)]));
$('pTitle').onchange = () => { F.P.title = $('pTitle').value; changedProject(false); };
$('pFps').onchange = () => { F.P.fps = +$('pFps').value; changedProject(); };
$('pAspect').onchange = () => { F.P.aspect = $('pAspect').value; changedProject(); };
$('pSensor').onchange = () => { F.P.sensor = $('pSensor').value; changedProject(); };
$('pAngle').oninput = () => { F.P.angle = +$('pAngle').value; changedProject(); };
$('weather').onchange = () => { F.P.world.weather = $('weather').value; applyWorld(); changedProject(); };
for (const k of ['sunEl', 'sunAz']) $(k).oninput = () => { F.P.world[k] = +$(k).value; applyWorld(); changedProject(); };
// projekt jako plik JSON
$('pSave').onclick = () => { const b = new Blob([JSON.stringify(F.P, null, 2)], { type: 'application/json' }), a = el('a', { href: URL.createObjectURL(b), download: (F.P.title || 'film').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().replace(/\s+/g, '-') + '.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('pLoad').onclick = () => $('pFile').click();
$('pFile').onchange = async () => { const f = $('pFile').files[0]; if (!f) return; try { const p = JSON.parse(await f.text()); if (!isProject(p)) throw new Error(tx('brak listy ujęć (shots)', 'no list of shots')); load(p); $('pMsg').textContent = tx(`Wczytano „${F.P.title}”.`, `Loaded “${F.P.title}”.`); } catch (e) { $('pMsg').textContent = tx('To nie jest projekt filmu (JSON): ', 'This is not a film project (JSON): ') + e.message; } $('pFile').value = ''; };
$('pSampleGo').onclick = () => { const [l, p] = SAMPLES[$('pSample').value]; load(p); $('pMsg').textContent = tx(`Wczytano przykład „${l}”.`, `Loaded the example “${tk(l)}”.`); };

// okno Podgląd
for (const [k, f] of [['samples', (v) => String(v)], ['res', (v) => Math.round(v * 100) + ' %']]) { $(k).value = S[k]; $(k + 'V').textContent = f(S[k]); $(k).oninput = () => { S[k] = +$(k).value; $(k + 'V').textContent = f(S[k]); F.dirty = true; saveUI(); }; }
for (const k of ['refine', 'guides']) { $(k).checked = S[k]; $(k).onchange = () => { S[k] = $(k).checked; F.dirty = true; saveUI(); }; }
