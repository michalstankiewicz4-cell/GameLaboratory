// Studio filmowe (film-studio.js) — świat i klatka (silnik filmu, wspólny z playerem) oraz nakładka: pasy, ramka kadru, dane ujęcia.
import { createFilmEngine } from './engine.js';
import { RIGS } from '../../render/film/rigs.js';
import { normalizeProject, normalizeLine, normalizeSlide } from '../../render/film/edit.js';
import { T as tx, tk } from '../film-camera/lang.js';
import { $, el, S, F } from './state.js';
import { buildTimeline, playhead } from './timeline.js';
import { refreshAnimated } from './controls.js';

/* ---------------- świat i klatka (silnik filmu, wspólny z playerem) ---------------- */
if (window.LabLoad) window.LabLoad.step(tx('Plan zdjęciowy', 'Film set'), 0.3);
const TLH = () => ($('timeline') ? $('timeline').offsetHeight : 0);
export const E = createFilmEngine($('view'), { project: () => F.P, inset: TLH });
export const { stage, scene, camera, renderer, shootA, shootB, comp } = E;
F.set = null;   // plan zdjęciowy projektu (droga albo studio)
export const applyWorld = () => { tidy(); E.load(); F.set = E.set; E.ready().then(() => { F.set = E.set; F.dirty = true; if (F.ready0) buildTimeline(); }); };
// projekt w poprawnej postaci — zanim trafi do świata i do zapisu, więc oba mają to samo; zaznaczona kwestia i slajd zostają te
// same, gdy lista porządkuje się po czasie
export function tidy() {
  const follow = (list, i, norm) => (i < 0 ? i : list.map((x, k) => ({ k, at: norm(x).at })).sort((a, b) => a.at - b.at).findIndex((x) => x.k === i));
  F.selLine = follow(F.P.lines, F.selLine, (l) => normalizeLine(l, F.P.world.set)); F.selSlide = follow(F.P.world.studio.slides, F.selSlide, normalizeSlide);
  F.P = normalizeProject(F.P);
}
F.ready0 = false;   // okna i oś czasu zbudowane
export const inStudio = () => F.P.world.set === 'studio';
export const filmOf = (w) => E.filmOf(w);
F.lastInfo = null;
export function renderAt(Tf, { add = false } = {}) {
  F.lastInfo = E.renderAt(Tf, { add, samples: S.samples, res: S.res });
  hud();
  return F.lastInfo;
}

/* ---------------- nakładka: pasy, dane, oś czasu ---------------- */
const ui = el('div', { id: 'studioUI' });
const bars = [0, 1, 2, 3].map(() => el('div', { className: 'fcBar' }));
const box = el('div', { className: 'fcFrame' }, ...[0, 1, 2, 3].map((i) => el('i', { className: 'fcLine l' + i })));
const tag = el('div', { className: 'fcTag' });
export const prog = el('div', { className: 'fcProgress', hidden: true }, el('b', { textContent: tx('Nagrywanie filmu', 'Recording the film') }), el('progress', { max: 1, value: 0 }), el('span'));
box.append(tag); ui.append(...bars, box, prog); $('view').append(ui);
const tl = $('timeline'); $('view').append(tl);
function hud() {
  if (!F.lastInfo) return;
  const { R, r, A } = F.lastInfo, H = R.vh - TLH();
  const rects = [[0, 0, R.vw, R.y], [0, R.y + R.h, R.vw, H - R.y - R.h], [0, R.y, R.x, R.h], [R.x + R.w, R.y, R.vw - R.x - R.w, R.h]];
  bars.forEach((b, i) => { const [x, y, w, h] = rects[i]; Object.assign(b.style, { insetInlineStart: x + 'px', insetBlockStart: y + 'px', inlineSize: Math.max(0, w) + 'px', blockSize: Math.max(0, h) + 'px' }); });
  Object.assign(box.style, { insetInlineStart: R.x + 'px', insetBlockStart: R.y + 'px', inlineSize: R.w + 'px', blockSize: R.h + 'px' });
  box.classList.toggle('guides', S.guides);
  const s = A.shot;
  tag.textContent = `${r.k + 1}. ${s.name} · ${tk(RIGS[s.rig].label)} · ${Math.round(s.lens.focal)} mm · f/${+s.lens.stop.toFixed(1)} · ${tx('ostrość', 'focus')} ${A.focus.toFixed(1)} m${r.b ? ' · ' + tx('przenikanie', 'dissolve') : ''}${r.fade > 0.001 ? ' · ' + tx('czerń', 'black') + ' ' + Math.round(r.fade * 100) + ' %' : ''}`;
  $('tc').textContent = `${tc(F.T)} / ${tc(F.total)}`;
  $('status').textContent = `${shootA.count} ${tx('podkl.', 'sub-fr.')} · ${Math.round(S.res * 100)} %`;
  playhead(); refreshAnimated();
}
export const tc = (s) => { const f = Math.floor(s * F.P.fps + 1e-6), fr = f % F.P.fps, sec = Math.floor(f / F.P.fps); return [Math.floor(sec / 60), sec % 60, fr].map((x) => String(x).padStart(2, '0')).join(':'); };
