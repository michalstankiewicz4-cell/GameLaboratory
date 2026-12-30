// Rdzeń: język, liczby, losowość z ziarnem, zapis w przeglądarce.
import * as THREE from 'three';
export { THREE };
export const PI = Math.PI, TAU = PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, hyp = Math.hypot;
/** kąt najkrótszą drogą */
export const turnTo = (a, b, k) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return a + clamp(d, -k, k); }, angle = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
export function rng(s) { let a = s >>> 0; const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.pick = (L) => L[Math.floor(f() * L.length)]; f.in = (a_, b) => a_ + (b - a_) * f(); f.mix = (L) => { const o = [...L]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }; return f; }
export const R = rng(20261013);

/* ---------- język: teksty to pary [polski, angielski] ---------- */
const KEY = 'gameLab.pokazy.studia.';
/** zapis w przeglądarce; false, gdy się nie zmieścił albo pamięci nie ma */
export const save = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; } }, load = (k) => { try { return JSON.parse(localStorage.getItem(KEY + k)); } catch { return null; } };
const found = () => { for (const l of navigator.languages?.length ? navigator.languages : [navigator.language || 'en']) { const k = l.slice(0, 2).toLowerCase(); if (k === 'pl' || k === 'en') return k; } return 'en'; };
export const lang = { now: ['pl', 'en'].includes(load('jezyk')) ? load('jezyk') : found(), on: [] };
export const t = (x) => Array.isArray(x) ? x[lang.now === 'pl' ? 0 : 1] ?? x[0] : x ?? '';
export function setLang(l) { if (l === lang.now) return; lang.now = l; save('jezyk', l); for (const f of lang.on) f(); }
export const $ = (id) => document.getElementById(id);
export const clock = (s) => { const m = Math.floor(s / 60 + 1e-6); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
