// Rozglądanie się myszą z przechwyconym kursorem — wspólne dla gier na silniku (▶ Graj, play.html).
// Przeglądarki, głównie Chrome i Edge na Windowsie, zgłaszają czasem przy przechwyconym kursorze pojedynczy fałszywy ruch
// o setki pikseli: obraz przeskakuje wtedy o kilkadziesiąt stopni. Sposób z pokazu „Billboard: 365 dni zimy”.
//   grabPointer(el) — łapie kursor: najpierw surowy ruch, bez przyspieszenia systemu; gdy przeglądarka go nie ma, zwykły
//   jumpFilter() → { real(dx, dy, ms), reset() } — real() mówi, czy próbka to ruch ręki. Prawdziwy szybki ruch rozpędza się przez
//     kilka próbek; taka, która nagle odstaje od poprzednich, odpada, ale najwyżej dwie z rzędu (dłuższy szybki ruch przechodzi)
//   samples(e) — wszystkie próbki ruchu połączone przez przeglądarkę w jedno zdarzenie (przy małej liczbie klatek jest ich wiele)
export function grabPointer(el) {
  if (!el.requestPointerLock) return;
  const plain = () => { try { const p = el.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* bez przechwycenia: przeciąganie */ } };
  try { const p = el.requestPointerLock({ unadjustedMovement: true }); if (p && p.catch) p.catch((e) => { if (e && e.name === 'NotSupportedError') plain(); }); } catch { plain(); }
}

const FREE = 45, TIMES = 4, MAX_DROPPED = 2, PAUSE = 120;   // px — tyle przechodzi zawsze; ile razy więcej niż średnia ostatnich próbek; z rzędu; ms
export function jumpFilter() {
  let mean = 0, last = 0, dropped = 0;
  return {
    real(dx, dy, ms) {
      const d = Math.hypot(dx, dy); if (ms - last > PAUSE) mean *= 0.3; last = ms;
      if (d > FREE + mean * TIMES && dropped < MAX_DROPPED) { dropped++; mean = mean * 0.8 + Math.min(d, 60) * 0.2; return false; }
      dropped = 0; mean = mean * 0.7 + d * 0.3; return true;
    },
    reset() { mean = dropped = 0; last = performance.now(); },
  };
}

export function samples(e) { const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; return l.length ? l : [e]; }
