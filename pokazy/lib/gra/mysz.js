// Rozglądanie się myszą, wspólne dla gier z widokiem z oczu („Szkoła”, „Ostatni termin”); sposób z „Billboard: 365 dni zimy”.
// Surowy ruch bez przyspieszenia systemu (gdy przeglądarka go nie ma, zwykły), wszystkie połączone próbki z klatki i filtr
// pojedynczych fałszywych skoków, które część przeglądarek zgłasza przy przechwyconym kursorze.
export function zlap(c) { const zw = () => { try { c.requestPointerLock?.()?.catch?.(() => {}); } catch { /* bez przechwycenia: przeciąganie */ } }; try { const p = c.requestPointerLock?.({ unadjustedMovement: true }); p?.catch?.((e) => { if (e.name === 'NotSupportedError') zw(); }); } catch { zw(); } }
const m = { sr: 0, t: 0, pom: 0 };
/** czy ruch jest prawdziwy: skok dużo większy od ostatnich próbek odpada, ale nigdy więcej niż dwa z rzędu */
export function filtr(dx, dy, ts) { const d = Math.hypot(dx, dy), dt = ts - m.t; m.t = ts; if (dt > 120) m.sr *= .3; if (d > 45 + m.sr * 4 && m.pom < 2) { m.pom++; m.sr = m.sr * .8 + Math.min(d, 60) * .2; return false; } m.pom = 0; m.sr = m.sr * .7 + d * .3; return true; }
/** ruch przy przechwyconym kursorze: obr(dx, dy) dostaje piksele; czynne() — czy gra teraz słucha myszy */
export function patrz(c, czynne, obr) { c.addEventListener('pointermove', (e) => { if (document.pointerLockElement !== c || !czynne()) return; const l = e.getCoalescedEvents?.() || []; for (const q of l.length ? l : [e]) if (filtr(q.movementX, q.movementY, q.timeStamp)) obr(q.movementX, q.movementY); }); document.addEventListener('pointerlockchange', () => { m.sr = 0; m.pom = 0; m.t = performance.now(); }); }
