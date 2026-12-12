// Skrypt „kogut” (światła): migające światło ostrzegawcze (świecenie materiału), gdy któryś z kanałów jest włączony.
// cfg: { material: 'beacon', when: ['busy', 'reversing'], period: 0.7 } — kanał „reversing”: prędkość < −0,2 m/s
export const script = {
  id: 'beacon', kind: 'lights', icon: '✺', file: 'js/scripts/beacon.js',
  name: 'Warning beacon', namePl: 'Kogut',
  desc: 'A flashing warning light while one of its channels is on (work, reversing).',
  descPl: 'Migające światło ostrzegawcze, gdy któryś z jego kanałów jest włączony (praca, cofanie).',
  create(ctx, cfg) {
    const m = ctx.materials[cfg.material], T = cfg.period ?? 0.7;
    if (!(Number.isFinite(T) && T > 0)) throw new Error(`script beacon: period must be a number of seconds > 0 (got ${cfg.period})`);
    let t = 0, on = false;
    return {
      targets: [],
      update(ch, dt) {
        on = (cfg.when || []).some((c) => (c === 'reversing' ? (ch.speed || 0) < -0.2 : !!ch[c]));
        t = (t + dt) % T;
        if (m) m.emissiveIntensity = on ? 0.5 + 2.5 * Math.max(0, Math.sin((t / T) * Math.PI * 2)) : 0.1;
      },
      info: () => [['On while', 'Świeci, gdy', (cfg.when || []).join(', ')], ['Now', 'Teraz', on ? 'flashing' : 'off', on ? 'miga' : 'wyłączony'], ['Period', 'Okres', T + ' s']],
    };
  },
};
