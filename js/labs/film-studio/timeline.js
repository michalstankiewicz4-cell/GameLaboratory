// Studio filmowe (film-studio.js) — oś czasu: ujęcia, klucze, kwestie i napisy, przeciąganie krawędzi i kluczy.
import { RIGS } from '../../render/film/rigs.js';
import { layout, at, duration, TRANSITIONS_IN, TRANSITIONS_OUT, TITLE_KINDS, rolesOf, inDur, SHOT_DUR } from '../../render/film/edit.js';
import { onGestureEnd } from '../../core/gesture.js';
import { listed } from '../../models/characters/list.js';
import { normalizeTrack } from '../../render/film/anim.js';
import { T as tx, tk } from '../film-camera/lang.js';
import { $, el, F } from './state.js';
import { E } from './view.js';
import { changedProject } from './project.js';
import { showShot } from './shot-window.js';
import { showLines } from './cast-window.js';
import { showTitles } from './film-window.js';

/* ---------------- oś czasu ---------------- */
let hold = 0;   // skala osi zatrzymana na czas przeciągania krawędzi ujęcia (px na s)
const pps = () => { if (hold) return hold; const w = $('tlTracks').clientWidth - 8; return w / Math.max(1, F.total); };
export function buildTimeline() {
  const k = pps(), ruler = $('tlRuler'), shots = $('tlShots'), titles = $('tlTitles'), keys = $('tlKeys');
  const step = [0.5, 1, 2, 5, 10, 30, 60].find((s) => s * k >= 48) || 60;
  ruler.replaceChildren(...Array.from({ length: Math.floor(F.total / step) + 1 }, (_, i) => { const m = el('span', { className: 'tlTick', textContent: `${i * step} s` }); m.style.insetInlineStart = i * step * k + 'px'; return m; }));
  shots.replaceChildren(...F.L.map((x) => {
    const s = x.shot, b = el('div', { className: 'tlShot' + (x.k === F.sel ? ' sel' : ''), title: `${s.name} — ${tk(RIGS[s.rig].label)}, ${s.lens.focal} mm, ${s.dur} s` });
    b.style.insetInlineStart = x.start * k + 'px'; b.style.inlineSize = Math.max(4, s.dur * k) + 'px';
    b.append(el('b', { textContent: `${x.k + 1}. ${s.name}` }), el('span', { textContent: `${tk(RIGS[s.rig].label)} · ${s.lens.focal} mm · ${s.dur} s` }));
    if (s.in.type !== 'cut') { const tIn = el('i', { className: 'tlIn ' + s.in.type, title: tk(TRANSITIONS_IN[s.in.type]) }); tIn.style.inlineSize = Math.min(s.dur, s.in.dur) * k + 'px'; b.append(tIn); }
    if (s.out.type !== 'cut') { const tOut = el('i', { className: 'tlOut fade', title: tk(TRANSITIONS_OUT[s.out.type]) }); tOut.style.inlineSize = Math.min(s.dur, s.out.dur) * k + 'px'; b.append(tOut); }
    const edge = el('i', { className: 'tlEdge', title: tx('Przeciągnij — długość ujęcia', 'Drag — the shot length') }); b.append(edge);
    b.onpointerdown = (e) => {
      if (e.target === edge) { dragEdge(e, x); return; }
      F.sel = x.k; F.selTitle = -1; F.T = Math.min(x.end - 1e-3, x.start + (s.in.type === 'dissolve' ? inDur(s) : 0) + 0.001); F.playing = false; F.dirty = true; buildTimeline(); showShot(); showTitles();
    };
    return b;
  }));
  // klucze: zaznaczone ujęcie (przeciąganie — inna chwila klucza) i akcja (prędkość, trąba — w czasie filmu, gdzie akcja jest w kadrze)
  const ks = [], x0 = F.L[F.sel];
  for (const [path, tr] of Object.entries(x0.shot.anim)) tr.keys.forEach((key, i) => {
    if (key.t > x0.shot.dur) return;   // klucz za końcem skróconego ujęcia: zostaje (okno Klucze), ale nie leży na sąsiednim ujęciu
    const d = el('i', { className: 'tlKey', textContent: '◆', title: `${path}: ${+key.v.toFixed(2)} (${key.t.toFixed(2)} ${tx('s ujęcia', 's into the shot')})` });
    d.style.insetInlineStart = (x0.start + key.t) * k + 'px'; d.onpointerdown = (e) => dragKey(e, path, i); ks.push(d);
  });
  for (const [name, tr] of [[tx('prędkość', 'speed'), F.P.world.speedKeys], [tx('trąba', 'tornado'), F.P.world.tornadoKeys], [tx('trąba od drogi', 'tornado from the road'), F.P.world.tornadoXKeys], [tx('trąba wzdłuż drogi', 'tornado along the road'), F.P.world.tornadoZKeys]]) if (tr) for (const key of tr.keys) for (const y of F.L) if (key.t >= y.world && key.t < y.world + y.shot.dur) {
    const d = el('i', { className: 'tlKey world', textContent: '◆', title: `${name}: ${+key.v.toFixed(2)} (${tx('akcja', 'action')} ${key.t.toFixed(2)} s)` });
    d.style.insetInlineStart = (y.start + key.t - y.world) * k + 'px'; d.onpointerdown = () => { F.T = y.start + key.t - y.world; F.playing = false; F.dirty = true; }; ks.push(d);
  }
  keys.replaceChildren(...ks);
  $('tlLines').replaceChildren(...(F.set ? F.set.lines : []).flatMap((l, i) => E.spans(l.at, l.at + l.plan.end).map((s) => {   // tam, gdzie film ją pokazuje
    const at0 = s.start;
    const b = el('div', { className: 'tlLine ' + l.who + (i === F.selLine ? ' sel' : ''), textContent: `${roleMark(l.who)}: ${l.text}`, title: `${roleName(l.who)} (${tx('akcja', 'action')} ${l.at.toFixed(2)} s): ${l.text}` });
    b.style.insetInlineStart = at0 * k + 'px'; b.style.inlineSize = Math.max(4, s.dur * k) + 'px';
    b.onpointerdown = () => { F.selLine = i; F.T = at0 + Math.min(0.5, s.dur / 2); F.playing = false; F.dirty = true; showLines(); buildTimeline(); };
    return b;
  })));
  titles.replaceChildren(...F.P.titles.map((t, i) => {
    const b = el('div', { className: 'tlTitle ' + t.kind + (i === F.selTitle ? ' sel' : ''), textContent: t.text.split('\n')[0], title: `${tk(TITLE_KINDS[t.kind])}: ${t.text}` });
    b.style.insetInlineStart = t.at * k + 'px'; b.style.inlineSize = Math.max(4, t.dur * k) + 'px';
    b.onpointerdown = (e) => dragTitle(e, i);
    return b;
  }));
  playhead();
}
export const roleName = (who) => { const h = who === 'hostA' || who === 'hostB' ? listed(F.P.world.studio[who]) : null; return h ? tx(h.namePl, h.name) : tk(rolesOf(F.P.world.set)[who]); };
export const roleMark = (who) => (who === 'hostA' ? 'A' : who === 'hostB' ? 'B' : roleName(who)[0]);
export function playhead() { const k = pps(); $('tlHead').style.insetInlineStart = (4 + F.T * k) + 'px'; }
export const snap = (x) => Math.round(x * F.P.fps) / F.P.fps;
// krawędź ujęcia: w czasie przeciągania klocki tylko zmieniają miejsce i szerokość (uchwyt trzyma wskaźnik, więc musi zostać na
// osi), a oś buduje się od nowa po puszczeniu
function dragEdge(e, x) {
  e.stopPropagation(); const k = pps(), x0 = e.clientX, d0 = x.shot.dur, tgt = e.target; tgt.setPointerCapture(e.pointerId); hold = k;
  tgt.onpointermove = (m) => {
    F.P.shots[x.k].dur = Math.max(SHOT_DUR[0], Math.min(SHOT_DUR[1], snap(d0 + (m.clientX - x0) / k))); F.L = layout(F.P); F.total = duration(F.P); E.relayout(); F.T = Math.min(F.T, F.total - 1e-3); F.dirty = true;
    [...$('tlShots').children].forEach((b, i) => { b.style.insetInlineStart = F.L[i].start * k + 'px'; b.style.inlineSize = Math.max(4, F.L[i].shot.dur * k) + 'px'; });
  };
  const off = onGestureEnd(tgt, () => { off(); tgt.onpointermove = null; hold = 0; changedProject(); });
}
function dragKey(e, path, i) {
  e.stopPropagation(); const k = pps(), x0 = e.clientX, tgt = e.currentTarget, tr = F.P.shots[F.sel].anim[path], key = tr.keys[i], t0 = key.t; tgt.setPointerCapture(e.pointerId); let moved = false;
  tgt.onpointermove = (m) => { if (Math.abs(m.clientX - x0) > 2) moved = true; key.t = Math.max(0, Math.min(F.P.shots[F.sel].dur, snap(t0 + (m.clientX - x0) / k))); tgt.style.insetInlineStart = (F.L[F.sel].start + key.t) * k + 'px'; F.dirty = true; };
  tgt.onpointerup = () => { tgt.onpointermove = tgt.onpointerup = null; if (!moved) { F.T = F.L[F.sel].start + key.t; F.playing = false; } F.P.shots[F.sel].anim[path] = normalizeTrack(tr) || undefined; changedProject(false); };
}
function dragTitle(e, i) {
  const k = pps(), x0 = e.clientX, a0 = F.P.titles[i].at, tgt = e.currentTarget; tgt.setPointerCapture(e.pointerId);
  F.selTitle = i; showTitles(); let moved = false;
  tgt.onpointermove = (m) => { if (Math.abs(m.clientX - x0) > 2) moved = true; F.P.titles[i].at = Math.max(0, snap(a0 + (m.clientX - x0) / k)); tgt.style.insetInlineStart = F.P.titles[i].at * k + 'px'; F.dirty = true; };
  tgt.onpointerup = () => { tgt.onpointermove = tgt.onpointerup = null; if (!moved) { F.T = F.P.titles[i].at + Math.min(1, F.P.titles[i].dur / 2); F.playing = false; } changedProject(); };
}
// przewijanie: kliknięcie i przeciąganie po linijce
$('tlRuler').onpointerdown = (e) => {
  const r = $('tlRuler'), go = (ev) => { F.T = Math.max(0, Math.min(F.total - 1e-3, (ev.clientX - r.getBoundingClientRect().left - 4) / pps())); F.playing = false; F.dirty = true; };
  r.setPointerCapture(e.pointerId); go(e); r.onpointermove = go;
  r.onpointerup = () => { r.onpointermove = r.onpointerup = null; const k = at(F.P, F.T, F.L).k; if (k !== F.sel) { F.sel = k; buildTimeline(); showShot(); } };   // zaznaczone — ujęcie pod głowicą
};
