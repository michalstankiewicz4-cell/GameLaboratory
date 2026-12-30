// Zajęcia z muzyki (właściciel, 2026-12-30): prowadząca siedzi przy fortepianie w auli i po każdym zdaniu gra to, o czym mówi. Na koniec ktoś z sali gra
// początek „Ody do radości”: gracz, jeśli podejdzie, a jak nie, to ktoś z grupy.
import { S, by, busy, cel, setT, nastroj } from './ludnosc.js';
import { P } from './stan.js';
import { WYK } from './wyklady.js';
import * as D from './dzwiek.js';
import * as U from './okna.js';
export const STOLEK = { x: 1.3, z: 14.2, y: 0, yaw: 0 };
const przy = (a) => a.step?.jest && Math.hypot(a.p.x - STOLEK.x, a.p.z - STOLEK.z) < .5, graj = (N) => { let k = 0; for (const [n, at, d, v = .5] of N) { D.note(D.HZ(n), at, d, STOLEK.x, 1, 14.7, v); k = Math.max(k, at + d); } return k; };
const klawisze = (T, z) => cel(T, 'zajecia', ['prowadzi zajęcia', 'is teaching'], [{ ...STOLEK, pose: 'siedzi', dur: 1e9 }], { do: z.a, zaj: z });
/** po każdym zdaniu wykładu */
export function zdanie(z, i) {
  if (z.subj !== 'muz') return; const s = WYK.muz.z[i], T = by[z.w], L = s[0].length; setT(.1, () => { if (przy(T) && T.p.pose !== 'gra') T.p.pose = 'siedzi'; });
  if (s[2]) { const N = s[2], dl = Math.max(...N.map((n) => n[1] + n[2])); z.nast += dl + 1; setT(2.4 + L * .105, () => { if (z.st !== 'trwa' || busy(T) || !przy(T) || z.zapr) return; T.p.talk = false; T.p.pose = 'gra'; graj(N); setT(dl + .3, () => { if (T.p.pose === 'gra') T.p.pose = 'siedzi'; }); }); }
  if (i === WYK.muz.z.length - 1 && !z.bylZapr) { z.bylZapr = true; z.nast += 34; const pros = (n, po) => setT(po, () => { if (z.st !== 'trwa') return; if (busy(T) || T.held > 0 || z.stop) { if (n < 9) pros(n + 1, 2); return; } z.zapr = { ja: false }; cel(T, 'zajecia', ['słucha, jak ktoś gra', 'is listening to someone play'], [{ x: 2.35, z: 12.4, y: 0, yaw: Math.PI / 2, pose: 'gada', dur: 1e9 }], { do: z.a, zaj: z }); if (P.room === z.r) U.info(['Możesz zagrać: podejdź do fortepianu [E].', 'You can play: go to the piano [E].']); setT(13, () => { if (z.zapr && !z.zapr.ja) ochotnik(z, T); }); }); pros(0, 3 + L * .08); }
}
function ochotnik(z, T) { const L = [...z.kto].filter((a) => a.seat && a.step?.jest && !busy(a) && a.cel?.zaj === z), a = L[Math.floor(Math.random() * L.length)]; if (!a) { dosc(z, T, null); return; } const s = a.seat; S.say(T, [`${a.first}, proszę.`, `${a.first}, please.`], 1.6, z);
  cel(a, 'zajecia', ['gra „Odę do radości”', 'is playing the “Ode to Joy”'], [{ ...STOLEK, pose: 'gra', dur: 50, f: () => { D.ode(STOLEK.x, 1, 14.7); setT(8, () => dosc(z, T, a)); } }, s && { seat: s, x: s.x, z: s.z, y: 0, yaw: s.yaw, pose: 'slucha', dur: 1e9 }].filter(Boolean), { do: z.a, zaj: z }); }
function dosc(z, T, a) { if (!z.zapr) return; z.zapr = null; if (z.st !== 'trwa' || busy(T)) return; S.say(T, a ? ['Brawo. Dziękuję, proszę usiąść.', 'Bravo. Thank you, please sit down.'] : ['Trudno, zagram sama.', 'Never mind, I’ll play it myself.'], 2, z); if (a) for (const b of z.kto) if (!busy(b)) nastroj(b, { r: .12, n: -.05 }); setT(3, () => { if (z.st === 'trwa' && !busy(T)) { klawisze(T, z); if (!a) setT(6, () => { if (przy(T)) { T.p.pose = 'gra'; D.ode(STOLEK.x, 1, 14.7); setT(7.5, () => { if (T.p.pose === 'gra') T.p.pose = 'siedzi'; }); } }); } }); }
/** zajęcia, na których gracz może teraz zagrać */
export const zaprasza = () => Object.values(S.zajecia).find((z) => z.zapr && z.st === 'trwa' && z.r === P.room) || null;
/** czy ktoś siedzi przy fortepianie */
export const zajety = () => Object.values(S.zajecia).some((z) => z.subj === 'muz' && z.st === 'trwa' && !z.zapr) || [...Object.values(by)].some((a) => a.p?.pose === 'gra' && przy(a));
/** gracz siada do klawiszy: ochotnika już nie trzeba */
export const siada = (z) => { z.zapr.ja = true; z.nast = Math.max(z.nast, 60); };
export const koniecGry = (z, ok) => { if (!z.zapr) return; dosc(z, by[z.w], ok ? { ja: true } : null); };
