// Pomiar kosztu w laboratorium (wody, wyglądu, filtrów, opcji grafiki) — rodzina błędów z przeglądu GPT (2026-12-04):
// jeden pomiar naraz; okna i pasek narzędzi zamrożone na czas pomiaru (inert — zmiana gracza nie trafia do części próbek
// i nie jest potem cofana przywracaniem); sprzątanie zawsze, także po wyjątku: przywrócenie ustawień, odmrożenie,
// przycisk z powrotem.
//   runMeasure({ button, undo }, async () => wynik) → wynik
//     button — przycisk pomiaru (wyłączony w trakcie); undo() — przywrócenie stanu sprzed pomiaru (wołane w finally)
//   measuring() → true w trakcie pomiaru
let busy = false;
export const measuring = () => busy;

export async function runMeasure({ button = null, undo = null } = {}, fn) {
  if (busy) throw new Error('a measurement is already running');
  busy = true;
  const frozen = [...document.querySelectorAll('[data-window], .bar, .labDrawer')].filter((e) => !e.inert);
  frozen.forEach((e) => { e.inert = true; });
  document.body.classList.add('labMeasuring');
  if (button) button.disabled = true;
  try { return await fn(); } finally {
    try { if (undo) undo(); } finally {
      frozen.forEach((e) => { e.inert = false; });
      document.body.classList.remove('labMeasuring');
      if (button) button.disabled = false;
      busy = false;
    }
  }
}
