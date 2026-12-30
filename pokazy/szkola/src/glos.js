// Głosy postaci: te same co we vlogu (Piper, „gosia” i „darkman”) i drugi męski, „mc_speech”, liczone na bieżąco w przeglądarce, więc osoby mówią wszystko, także nazwiska
// i godziny. Każda osoba ma własną wysokość głosu. Zdania powstają po kolei w osobnym wątku (glos-watek.js); spóźnione są pomijane.
import { gloski } from './wymowa.js';
const PLIK = { k: 'gosia', m: 'darkman', m2: 'mc_speech' }, WOLNO = 1.12, CZEKA = 6, PAUZA = .22, NARAZ = 3; // WOLNO: spokojne tempo; CZEKA: po tylu sekundach nikt już nie zaczyna spóźnionej kwestii
export const glos = { stan: 'brak', jest: {}, blad: null, ile: 0 }; let W = null, SL = null, nr = 0, zajety = null, C = null, out = null, wet = null, glosno = () => 1;
const kolej = [], gra = new Set(), pam = new Map();
/** pobiera i uruchamia głosy; wolno wołać wiele razy */
export async function wczytaj(ac, o, w, f) { C = ac; out = o; wet = w; glosno = f; if (glos.stan !== 'brak') return; glos.stan = 'pobieram';
  try { const r = await fetch(new URL('../dane/glosy/slownik.json', import.meta.url)); if (!r.ok) throw new Error(`slownik.json: ${r.status}`); SL = await r.json(); W = new Worker(new URL('./glos-watek.js', import.meta.url), { type: 'module' }); W.onmessage = odbierz; W.onerror = (e) => padl(e.message || 'wątek głosów'); for (const g of Object.values(PLIK)) W.postMessage({ k: 'wczytaj', g }); } catch (e) { padl(e.message); } }
const padl = (e) => { glos.stan = 'blad'; glos.blad = String(e); console.warn('Głosy postaci:', glos.blad); W?.terminate(); W = null; kolej.length = 0; zajety = null; glos.jest = {}; };
/** który głos ma ta osoba: co drugi mężczyzna mówi drugim, a zanim ten się pobierze, pierwszym */
export const czyj = (fem, seed) => fem ? PLIK.k : Math.abs(seed) * .754877 % 1 < .5 && glos.jest[PLIK.m2] ? PLIK.m2 : PLIK.m;
export const gotowy = (fem) => !!glos.jest[PLIK[fem ? 'k' : 'm']];
const barwa = (fem, seed) => (fem ? .94 : .9) + (Math.abs(seed) * .618034 % 1) * .17;
function odbierz({ data: d }) { if (d.k === 'jest') { glos.jest[d.g] = true; if (Object.values(PLIK).every((g) => glos.jest[g])) glos.stan = 'gotowe'; return; } if (d.k === 'blad' && d.g) { padl(d.e); return; } const z = zajety; zajety = null; if (z && z.nr === d.nr) { if (d.k === 'mowa') { const b = C.createBuffer(1, d.x.length, d.hz); b.copyToChannel(d.x, 0); pam.set(z.klucz, b); if (pam.size > 60) pam.delete(pam.keys().next().value); glos.ile++; } else z.m && (z.m.koniec = true); } licz(); }
const klucz = (m, i) => `${m.g}|${m.k.toFixed(3)}|${m.z[i]}`;
/** wątek liczy naraz jedno zdanie: najpierw to, na które ktoś czeka, potem zapowiedziane */
function licz() { if (!W || zajety) return; kolej.sort((a, b) => b.w - a.w); for (const m of kolej) { const i = m.z.findIndex((_, i) => i >= m.i && !pam.has(klucz(m, i))); if (i < 0 || m.koniec || !glos.jest[m.g]) continue; zajety = { nr: ++nr, klucz: klucz(m, i), m }; W.postMessage({ k: 'mow', nr, g: m.g, z: m.z[i], wolno: WOLNO * m.k }); return; } }
const nowa = (txt, fem, seed, w) => ({ g: czyj(fem, seed), k: barwa(fem, seed), z: gloski(txt, SL).slice(0, 14), i: 0, w, od: performance.now() });
/** zapowiedź: zdania policzą się wcześniej, a mowa ruszy bez czekania */
export function przygotuj(txt, fem, seed) { if (!gotowy(fem)) return; for (let i = kolej.length - 1; i >= 0; i--) if (kolej[i].w < 0) kolej.splice(i, 1); kolej.push(nowa(txt, fem, seed, -1)); licz(); }
/** kto: osoba (jeden głos naraz), gdzie(): [x, y, z], w: ważność (2 — mówi do gracza, 1 — zajęcia, 0 — obok); start(s) i stop() ruszają ustami */
export function mow(txt, fem, seed, { kto, gdzie, w = 0, start, stop }) { if (!gotowy(fem) || !C) return false; const m = Object.assign(nowa(txt, fem, seed, w), { kto, gdzie, start, stop }); if (!m.z.length) return true; const swoje = kolej.filter((x) => x.kto === kto && x.w >= 0); if (swoje.length > 1) return true; if (kolej.filter((x) => x.w >= 0).length > 5) { const j = kolej.findIndex((x) => x.w >= 0 && x.w < w && !gra.has(x)); if (j < 0) return true; kolej.splice(j, 1); } kolej.push(m); licz(); return true; }
function zagraj(m) { const b = pam.get(klucz(m, m.i)), s = C.createBufferSource(); s.buffer = b; s.playbackRate.value = m.k; if (!m.gain) { m.gain = C.createGain(); m.gain.gain.value = glosno(...m.gdzie()); m.gain.connect(out); m.pog = C.createGain(); m.pog.gain.value = .16; m.gain.connect(m.pog); m.pog.connect(wet); } s.connect(m.gain); s.start(); m.src = s; m.do = C.currentTime + b.duration / m.k; m.i++; m.start?.(b.duration / m.k); }
/** co klatkę: zaczyna następne zdania, ścisza z odległością, kończy */
export function krok() { if (!C || !kolej.length) return; const t = C.currentTime, teraz = performance.now(); let zm = false;
  for (let j = kolej.length - 1; j >= 0; j--) { const m = kolej[j]; if (m.w < 0) { if (!m.koniec && m.z.some((_, i) => !pam.has(klucz(m, i)))) continue; kolej.splice(j, 1); continue; } if (gra.has(m)) { m.gain.gain.setTargetAtTime(glosno(...m.gdzie()), t, .08); if (t < m.do) continue; if (m.usta !== m.i) { m.usta = m.i; m.stop?.(); } if (!m.koniec && m.i < m.z.length) { if (t > m.do + PAUZA && pam.has(klucz(m, m.i))) zagraj(m); else if (t > m.do + CZEKA) m.koniec = true; continue; } cisza(m); kolej.splice(j, 1); zm = true; } else if (m.koniec || teraz - m.od > (m.w === 2 ? 2 : 1) * CZEKA * 1000 && !kolej.some((x) => x !== m && x.kto === m.kto && gra.has(x))) { kolej.splice(j, 1); zm = true; } }
  for (const m of kolej) if (m.w >= 0 && !gra.has(m) && pam.has(klucz(m, 0)) && ![...gra].some((x) => x.kto === m.kto) && (gra.size < NARAZ || m.w === 2)) { gra.add(m); zagraj(m); } if (zm) licz(); }
const cisza = (m) => { gra.delete(m); m.stop?.(); try { m.src?.stop(); } catch { /* już cicho */ } const g = m.gain, p = m.pog; setTimeout(() => { g?.disconnect(); p?.disconnect(); }, 100); };
/** wszyscy milkną (albo tylko ta osoba) */
export function hush(kto) { for (let j = kolej.length - 1; j >= 0; j--) { const m = kolej[j]; if (kto && m.kto !== kto) continue; if (gra.has(m)) cisza(m); kolej.splice(j, 1); } licz(); }
export const mowi = () => gra.size;
