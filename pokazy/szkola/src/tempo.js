// Tempo: własny chód każdej osoby (szybkość, długość kroku, praca rąk), szybki krok, bieg, schody, tłum i znajomi idący obok siebie.
// Pierwszeństwo ma powód: kto biegnie albo panikuje, nie dopasowuje się do nikogo.
import { rng, clamp, hyp } from './rdzen.js';
import { PRIO, waznosc } from './priorytety.js';
/** chód wynika z osoby, więc jest co dzień taki sam: wzrost, wiek i to, jak bardzo się jej w życiu spieszy */
export function chod(o, p) { const q = rng(Math.floor(p.seed * 1e6) + 77), stary = clamp(((o.age || 22) - 45) / 30), m = 1.29 * Math.sqrt(p.sc) * (.88 + q() * .24) * (1 - .16 * stary); p.chod = { krok: (.95 + q() * .1) * (1 - .07 * stary), rece: (.65 + q() * .6) * (1 - .25 * stary), pochyl: -.015 + q() * .05 + .05 * stary, biodra: (p.fem ? 1.05 : .75) + q() * .45 }; return m; }
export const szybko = (a) => clamp(a.v * 1.46, 1.6, 2.15), biegiem = (a) => clamp(a.v * 2.7, 3, 3.9);
/** na schodach każdy zwalnia, pod górę bardziej */
export const schody = (v, wGore) => v > 2.3 ? v * .85 : v * (wGore ? .78 : .88);
/* ---------- znajomi idą razem ---------- */
const moze = (a) => a.path && !a.ster && !a.plynie && !a.bieg && !(a.held > 0) && a.v0 < 2.4 && !a.p.rag && !(a.nas?.s > .6) && waznosc(a) < PRIO.bije;
const razem = (a, b) => moze(a) && moze(b) && Math.abs(a.p.y - b.p.y) < .8 && a.goal && b.goal && Math.abs(a.goal[2] - b.goal[2]) < 1 && hyp(a.goal[0] - b.goal[0], a.goal[1] - b.goal[1]) < 9;
const rozlacz = (a) => { const b = a.para; a.para = null; if (b?.para === a) b.para = null; };
let t = 0; export function pary(A, dt, S, GAD, q) {
  for (const a of A) { const b = a.para; if (!b) continue; if (!razem(a, b) || hyp(a.p.x - b.p.x, a.p.z - b.p.z) > 4.5) { if (a.p.look === a.paraV) a.p.look = null; rozlacz(a); continue; } if (a.paraS < 0) continue; /* rozmowa w drodze: jedno patrzy na drugie, czasem coś powie */ a.paraT = (a.paraT ?? 2 + q() * 5) - dt; if (a.paraT < 0) { const m = q() < .5 ? a : b, o = m === a ? b : a, V = { x: 0, y: 0, z: 0 }; a.paraT = 7 + q() * 9; m.patrzyNa = 2.2; o.patrzyNa = 1.6; m.paraV = V; if (q() < .45 && hyp(S.player.x - a.p.x, S.player.z - a.p.z) < 9) S.say(m, q.pick(q() < .5 ? GAD.mila : GAD.odp), 2); } }
  for (const a of A) { if (!(a.patrzyNa > 0)) continue; a.patrzyNa -= dt; const b = a.para; if (b && a.patrzyNa > 0) { const V = a.paraV ||= {}; V.x = b.p.x; V.y = b.p.y + 1.5; V.z = b.p.z; if (!a.p.look || a.p.look === V) a.p.look = V; } else { if (a.p.look === a.paraV) a.p.look = null; a.patrzyNa = 0; } }
  if ((t -= dt) > 0) return; t = .8; const I = A.filter((a) => !a.para && !a.away && !a.dead && moze(a));
  for (let i = 0; i < I.length; i++) for (let j = i + 1; j < I.length; j++) { const a = I[i], b = I[j]; if (a.para || b.para || (a.rel[b.id] || 0) < 20 || (b.rel[a.id] || 0) < 20 || hyp(a.p.x - b.p.x, a.p.z - b.p.z) > 3.2 || !razem(a, b)) continue; a.para = b; b.para = a; const h = a.c.head || 0, s = (b.p.x - a.p.x) * Math.cos(h) - (b.p.z - a.p.z) * Math.sin(h); a.paraS = s > 0 ? -1 : 1; b.paraS = -a.paraS; if (a.paraS < 0) { b.paraT = 1 + q() * 4; } else a.paraT = 1 + q() * 4; }
}
/** tempo w parze: wspólne, a kto wyszedł przed drugą osobę, czeka na nią; o — przesunięcie w bok */
export function wParze(a, v, o) { const b = a.para; o.x = o.z = 0; if (!b || v > 2.3) return v; const h = a.c.head || 0, s = Math.sin(h), c = Math.cos(h), g = (b.p.x - a.p.x) * s + (b.p.z - a.p.z) * c, w = (v + Math.min(b.v0, 2.3)) / 2; o.x = c * .3 * a.paraS; o.z = -s * .3 * a.paraS; return w * (g < -.2 ? 1 - Math.min(.45, (-g - .2) * .5) : g > .2 ? 1 + Math.min(.28, (g - .2) * .4) : 1); }
