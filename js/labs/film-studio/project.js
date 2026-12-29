// Studio filmowe (film-studio.js) — zmiana i wczytanie projektu: poprawna postać, zapis, odświeżenie okien.
import { normalizeProject, layout, duration } from '../../render/film/edit.js';
import { retryPack } from '../../audio/voice/voice-pack.js';
import { T as tx } from '../film-camera/lang.js';
import { saveP, F } from './state.js';
import { E, applyWorld, tidy } from './view.js';
import { buildTimeline } from './timeline.js';
import { showShot } from './shot-window.js';
import { showAction, showKeys } from './action-window.js';
import { showCast, showLines } from './cast-window.js';
import { showTitles, showFilm } from './film-window.js';
import { recInfo } from './record.js';

/* ---------------- zmiany projektu ---------------- */
export function changedProject(rebuild = true) {
  tidy(); F.L = layout(F.P); F.total = duration(F.P); E.relayout();
  F.sel = Math.min(F.sel, F.P.shots.length - 1); if (F.selTitle >= F.P.titles.length) F.selTitle = -1;
  F.T = Math.min(F.T, F.total - 1e-3); F.dirty = true; saveP();
  buildTimeline(); if (rebuild) { showShot(); showTitles(); showFilm(); showAction(); showCast(); showLines(); } else showKeys();
  recInfo();
}

// w czasie nagrania: bez podmiany projektu i bez narzędzi, które rysują tym samym silnikiem
export function notRecording() { if (F.rec) throw new Error(tx('Trwa nagrywanie — przerwij je albo poczekaj do końca.', 'Recording is in progress — stop it or wait until it ends.')); }
export function load(p) { notRecording(); F.building++; F.P = normalizeProject(p); retryPack(F.P.world.studio.voice); F.sel = 0; F.selTitle = -1; F.selLine = -1; F.selSlide = -1; F.T = 0; applyWorld(); changedProject(); }
