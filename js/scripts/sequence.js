// Skrypt „sekwencja” (inne): jeden przełącznik prowadzi kilka kanałów po kolei — włączony: każdy krok od 0 do swojego
// końca z własną prędkością, następny po poprzednim; wyłączony: z powrotem w odwrotnej kolejności. Np. „Wywrót”:
// klapa, skrzynia, płyta. Zachowanie z fizyką (hydraulika) wyłącza go i samo ustawia kanały.
// cfg: { trigger: 'work', steps: [[kanał, koniec, prędkość w górę /s, prędkość w dół /s], …] }
export const script = {
  id: 'sequence', kind: 'other', icon: '≡', file: 'js/scripts/sequence.js',
  name: 'Sequence', namePl: 'Sekwencja',
  desc: 'One switch drives several channels in turn (e.g. tailgate, body, plate) and back in reverse order.',
  descPl: 'Jeden przełącznik prowadzi kilka kanałów po kolei (np. klapa, skrzynia, płyta) i z powrotem w odwrotnej kolejności.',
  create(ctx, cfg) {
    // kroki sprawdzone przy tworzeniu: zerowa albo ujemna prędkość zatrzymałaby sekwencję albo pchała kanał w złą stronę
    const okStep = (s) => Array.isArray(s) && s.length >= 4 && typeof s[0] === 'string' && s[0] && Number.isFinite(s[1]) && s[1] > 0 && Number.isFinite(s[2]) && s[2] > 0 && Number.isFinite(s[3]) && s[3] > 0;
    if (typeof cfg.trigger !== 'string' || !cfg.trigger) throw new Error('script sequence: trigger — the name of a channel');
    if (!Array.isArray(cfg.steps) || !cfg.steps.length) throw new Error('script sequence: steps — a list of [channel, end, speed up, speed down]');
    cfg.steps.forEach((s, i) => { if (!okStep(s)) throw new Error(`script sequence: steps[${i}] must be [channel, end > 0, speed up > 0, speed down > 0]`); });
    let step = '–';
    return {
      targets: [],
      update(ch, dt) {
        const on = !!ch[cfg.trigger], S = cfg.steps;
        if (on) { for (const [c, end, up] of S) { const v = +ch[c] || 0; if (v < end - 1e-4) { ch[c] = Math.min(end, v + up * dt); step = c; return; } } step = '✓'; }
        else { for (let i = S.length - 1; i >= 0; i--) { const [c, , , down] = S[i], v = +ch[c] || 0; if (v > 1e-4) { ch[c] = Math.max(0, v - down * dt); step = c; return; } } step = '–'; }
      },
      info: () => [['Switch', 'Przełącznik', cfg.trigger], ['Steps', 'Kroki', cfg.steps.map((s) => s[0]).join(' → ')], ['Now', 'Teraz', step]],
    };
  },
};
