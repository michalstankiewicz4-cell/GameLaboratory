// Skrypt „zawias” (animacja): część obraca się wokół swojej osi (początek części to oś obrotu) o wartość kanału.
// cfg: { part: 'skrzynia', axis: 'x' | 'y' | 'z', sign: ±1, channel: 'tip', min, max } — kąt [rad] = clamp(kanał) · sign
export const script = {
  id: 'hinge', kind: 'animation', icon: '⟲', file: 'js/scripts/hinge.js', joint: true,
  name: 'Hinge', namePl: 'Zawias',
  desc: 'A part turns about its own axis by the value of a channel (an angle), within its limits.',
  descPl: 'Część obraca się wokół swojej osi o wartość kanału (kąt), w swoich granicach.',
  create(ctx, cfg) {
    const part = ctx.part(cfg.part), axis = cfg.axis || 'x', sign = cfg.sign ?? 1, lo = cfg.min ?? -Infinity, hi = cfg.max ?? Infinity;
    let v = 0;
    return {
      targets: [cfg.part],
      update(ch) { v = Math.min(hi, Math.max(lo, +ch[cfg.channel] || 0)); part.rotation[axis] = sign * v; },
      info: () => [['Channel', 'Kanał', cfg.channel], ['Axis', 'Oś', axis], ['Angle', 'Kąt', (v * 57.2958).toFixed(1) + '°'], ['Range', 'Zakres', `${(lo * 57.2958).toFixed(0)}…${(hi * 57.2958).toFixed(0)}°`]],
    };
  },
};
