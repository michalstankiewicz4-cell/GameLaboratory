// Studio filmowe (film-studio.js) — stan strony: F — wszystko, co się zmienia (projekt P, czas T, zaznaczenie, układ ujęć L…), S — ustawienia okien; drobne pomocniki DOM.
import { SUBJECTS, HOST_SUBJECTS } from '../../render/film/script.js';
import { loadState } from '../shared/saved.js';
import { normalizeProject, layout, duration, SAMPLE } from '../../render/film/edit.js';
import { RESOLUTIONS, BITRATES } from '../../render/film/record.js';
import { translateDom } from '../film-camera/lang.js';

export const F = {};   // stan wspólny dla okien; pola niżej i w view.js, timeline.js, record.js
translateDom();
export const $ = (id) => document.getElementById(id);
export const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const KEY = 'gameLab.filmStudio.v1', PKEY = 'gameLab.filmStudio.project.v1';
export const FPS = [24, 25, 30, 48, 60];
export const DEFAULTS = { samples: 4, res: 0.6, refine: true, guides: false, recW: 1920, recRate: 16, recSamples: 16, recAudio: true, frameSize: 'MS', frameOn: 'car' };
export const CHOICES = { samples: (v) => Number.isInteger(v) && v >= 1 && v <= 64, res: (v) => v >= 0.25 && v <= 1, refine: (v) => typeof v === 'boolean', guides: (v) => typeof v === 'boolean',
  recW: (v) => Object.hasOwn(RESOLUTIONS, String(v)), recRate: (v) => Object.hasOwn(BITRATES, String(v)), recSamples: (v) => Number.isInteger(v) && v >= 1 && v <= 256, recAudio: (v) => typeof v === 'boolean',
  frameSize: ['ECU', 'CU', 'MCU', 'MS', 'MLS', 'WS', 'EWS'], frameOn: [...Object.keys(SUBJECTS), ...Object.keys(HOST_SUBJECTS)] };
export const S = loadState(KEY, DEFAULTS, CHOICES);
export const saveUI = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* prywatny tryb */ } };
F.building = 0;   // numer ostatniego otwarcia filmu albo składania scenariusza
F.P = (() => { try { const raw = localStorage.getItem(PKEY); return normalizeProject(raw ? JSON.parse(raw) : SAMPLE); } catch { return normalizeProject(SAMPLE); } })();
export const saveP = () => { try { localStorage.setItem(PKEY, JSON.stringify(F.P)); } catch { /* prywatny tryb */ } };
F.selLine = -1; F.selSlide = -1; F.sel = 0; F.selTitle = -1; F.T = 0; F.playing = false; F.dirty = true; F.L = layout(F.P); F.total = duration(F.P);
