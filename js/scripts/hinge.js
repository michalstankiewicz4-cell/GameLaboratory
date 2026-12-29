// Skrypt „zawias” (animacja): część obraca się wokół swojej osi (początek części to oś obrotu) o wartość kanału.
// cfg: { part: 'skrzynia', axis: 'x' | 'y' | 'z', sign: ±1, channel: 'tip', min, max } — kąt [rad] = clamp(kanał) · sign
export const script = {
  id: 'hinge', kind: 'animation', icon: '⟲', file: 'js/scripts/hinge.js', joint: true,
  name: 'Hinge', namePl: 'Zawias',
  desc: 'A part turns about its own axis by the value of a channel (an angle), within its limits.',
  descPl: 'Część obraca się wokół swojej osi o wartość kanału (kąt), w swoich granicach.',
  create(ctx, cfg) {
    if (cfg.axis != null && !['x', 'y', 'z'].includes(cfg.axis)) throw new Error(`script ${cfg.id || this.id}: axis must be 'x', 'y' or 'z' (got "${cfg.axis}")`);
    if (typeof cfg.channel !== 'string' || !cfg.channel) throw new Error(`script ${cfg.id || this.id}: channel — the name of a channel`);
    const part = ctx.part(cfg.part), axis = cfg.axis ?? 'x', sign = cfg.sign ?? 1, lo = cfg.min ?? -Infinity, hi = cfg.max ?? Infinity;
    if (!Number.isFinite(sign) || sign === 0 || typeof lo !== 'number' || typeof hi !== 'number' || !(lo <= hi)) throw new Error(`script ${cfg.id || this.id}: sign — a number other than 0; min ≤ max — numbers`);
    let v = 0;
    return {
      targets: [cfg.part],
      update(ch) { const x = Math.min(hi, Math.max(lo, +ch[cfg.channel] || 0)); if (Number.isFinite(x)) v = x; part.rotation[axis] = sign * v; },
      info: () => [['Channel', 'Kanał', cfg.channel], ['Axis', 'Oś', axis], ['Angle', 'Kąt', (v * 57.2958).toFixed(1) + '°'], ['Range', 'Zakres', `${(lo * 57.2958).toFixed(0)}…${(hi * 57.2958).toFixed(0)}°`]],
    };
  },
};
