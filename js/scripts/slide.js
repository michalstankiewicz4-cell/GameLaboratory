// Skrypt „przesuw” (animacja): część jedzie wzdłuż osi od położenia „from” do „to” z kanałem 0…1.
// cfg: { part: 'płyta wypychająca', axis: 'x' | 'y' | 'z', from, to, channel: 'eject' }
export const script = {
  id: 'slide', kind: 'animation', icon: '⇆', file: 'js/scripts/slide.js', joint: true,
  name: 'Slide', namePl: 'Przesuw',
  desc: 'A part travels along an axis between two positions with a channel from 0 to 1.',
  descPl: 'Część jedzie wzdłuż osi między dwoma położeniami z kanałem od 0 do 1.',
  create(ctx, cfg) {
    if (cfg.axis != null && !['x', 'y', 'z'].includes(cfg.axis)) throw new Error(`script ${cfg.id || this.id}: axis must be 'x', 'y' or 'z' (got "${cfg.axis}")`);
    if (typeof cfg.channel !== 'string' || !cfg.channel) throw new Error(`script ${cfg.id || this.id}: channel — the name of a channel`);
    for (const k of ['from', 'to']) if (!Number.isFinite(cfg[k])) throw new Error(`script ${cfg.id || this.id}: ${k} — a position on the axis (a finite number)`);
    const part = ctx.part(cfg.part), axis = cfg.axis ?? 'z';
    let v = 0;
    return {
      targets: [cfg.part],
      update(ch) { v = Math.min(1, Math.max(0, +ch[cfg.channel] || 0)); part.position[axis] = cfg.from + (cfg.to - cfg.from) * v; },
      info: () => [['Channel', 'Kanał', cfg.channel], ['Axis', 'Oś', axis], ['Position', 'Położenie', Math.round(v * 100) + ' %'], ['Travel', 'Skok', Math.abs(cfg.to - cfg.from).toFixed(2) + ' m']],
    };
  },
};
