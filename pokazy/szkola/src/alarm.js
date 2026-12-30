// Alarm pożarowy i ewakuacja: szybka przy gaśnicy, ogień albo próbny alarm. Wszyscy wychodzą na boisko i wracają, gdy alarm się skończy.
import { rng } from './rdzen.js';
import { S, A, busy, cel, setT } from './ludnosc.js';
import { COURT, BY } from './plan.js';
import * as D from './dzwiek.js';
const q = rng(Date.now() & 0xffffff); export const on = { start: () => {}, koniec: () => {} };
/** jak: 'ogien', 'szybka' albo 'proba' */
export function start(jak) { if (S.alarm > 0) return; S.alarm = 1; S.zbiorka = undefined; S.alarmJak = jak; S.alarmT = S.t; D.alarm(true); let k = 0; for (const a of A) { if (busy(a) || a.pol || a.ster || a.cel?.k === 'zglasza') continue; const i = k++, x = COURT.x0 + 2 + (i % 18) * 1.4, z = COURT.z0 + 2 + Math.floor(i / 18) * 1.5; setT(1 + q() * (a.role === 'student' ? 6 : 3), () => { if (busy(a) || !(S.alarm > 0) || a.ster) return; if (a.cel?.zaj) a.cel.zaj.przerwa = true; a.held = 0; cel(a, 'alarm', ['wychodzi, bo jest alarm', 'is leaving because of the alarm'], [{ x, z, y: 0, yaw: 0, pose: 'gada', dur: 1e9 }], { do: S.t + 240 }); }); } on.start(jak); }
/** kończy się, gdy nic się nie pali i minęło dość czasu */
export function krok(dt, pali) { if (!(S.alarm > 0)) return; S.alarm += dt; const L = A.filter((a) => a.cel?.k === 'alarm'), na = L.filter((a) => a.step?.jest).length; if (pali || S.alarm < 25 || S.alarm < 170 && na < L.length * .88) { S.zbiorka = undefined; return; } if ((S.zbiorka ??= S.alarm) + 12 > S.alarm) return; S.zbiorka = undefined; S.alarm = 0; D.alarm(false); for (const a of A) if (a.cel?.k === 'alarm') { a.cel = null; a.steps = null; a.step = null; a.path = null; a.opoz = q() * 7; a.zm = ['alarm odwołany', 'the alarm is over']; } on.koniec(); }
void BY;
