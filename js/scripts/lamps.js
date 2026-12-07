// Skrypt „lampy” (światła): reflektory, światła pozycyjne i stop, cofania, snop reflektorów i lampa robocza z kanałów.
// Kanały: lights (0/1), brake (0/1), speed [m/s] (wstecz < −0,2 — cofania), busy (praca — lampa robocza).
// cfg: { head: 'headlamp', tail: 'tail', reverse: 'reverse' (klucze materiałów), beam: 'headlight beam', work: 'work light' (światła), beamI, workI }
const onOff = (v) => (v ? ['on', 'włączone'] : ['off', 'wyłączone']);
export const script = {
  id: 'lamps', kind: 'lights', icon: '◐', file: 'js/scripts/lamps.js',
  name: 'Lamps', namePl: 'Lampy',
  desc: 'Headlamps, tail and brake lamps, reversing lamps, the headlight beam and a work light, from channels.',
  descPl: 'Reflektory, światła pozycyjne i stop, cofania, snop reflektorów i lampa robocza — z kanałów.',
  create(ctx, cfg) {
    const M = ctx.materials, beam = cfg.beam && ctx.part(cfg.beam), work = cfg.work && ctx.part(cfg.work);
    let s = {};
    return {
      targets: [cfg.beam, cfg.work].filter(Boolean),
      update(ch) {
        const L = ch.lights ? 1 : 0, br = ch.brake ? 1 : 0, rev = (ch.speed || 0) < -0.2;
        s = { L, br, rev, busy: !!ch.busy };
        if (M[cfg.head]) M[cfg.head].emissiveIntensity = L ? 2.6 : 0.3;
        if (M[cfg.tail]) M[cfg.tail].emissiveIntensity = br ? 3.2 : (L ? 1.1 : 0.05);
        if (M[cfg.reverse]) M[cfg.reverse].emissiveIntensity = rev ? 2 : 0.05;
        if (beam) beam.intensity = L ? (cfg.beamI ?? 60) : 0;
        if (work) work.intensity = L || ch.busy ? (cfg.workI ?? 4) : 0;
      },
      info: () => [['Lights', 'Światła', ...onOff(s.L)], ['Brake', 'Stop', ...onOff(s.br)], ['Reversing', 'Cofanie', ...onOff(s.rev)], ['Work light', 'Lampa robocza', ...onOff(s.busy || s.L)]],
    };
  },
};
