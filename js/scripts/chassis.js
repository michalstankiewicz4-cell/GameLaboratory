// Skrypt „podwozie” (animacja): koła toczą się z prędkości i skręcają (Ackermann), każde podąża za podłożem, nadwozie
// siada na płaszczyźnie kół na sprężynach, przechyla się w zakrętach — RoadKit makeRig (js/models/road/chassis.js).
// Kanały: speed [m/s], steer (−1…1), contact (x, z) → wysokość podłoża pod kołem. Zachowanie z prawdziwym zawieszeniem
// (np. wywrotka) wyłącza ten skrypt i samo ustawia koła i nadwozie.
// cfg: { body: 'nadwozie', wheelbase, track, steerMax }; koła przychodzą z modelu — attachScripts(…, { wheels }) (ctx.wheels),
// nie z cfg
import { makeRig } from '../models/road/chassis.js';
export const script = {
  id: 'chassis', kind: 'animation', icon: '◎', file: 'js/scripts/chassis.js',
  name: 'Wheels and springs', namePl: 'Koła i resory',
  desc: 'Wheels roll and steer (Ackermann), each follows the ground, the body sits on them on springs and leans in turns.',
  descPl: 'Koła toczą się i skręcają (Ackermann), każde podąża za podłożem, nadwozie siada na nich na sprężynach i przechyla się w zakrętach.',
  create(ctx, cfg) {
    if (!Array.isArray(ctx.wheels) || !ctx.wheels.length) throw new Error('script chassis: no wheels — the model passes them to attachScripts(…, { wheels })');
    const wheels = ctx.wheels, rig = makeRig({ wheels, body: ctx.part(cfg.body), wheelbase: cfg.wheelbase, track: cfg.track, steerMax: cfg.steerMax ?? 0.6 });
    let last = {};
    return {
      targets: [cfg.body, ...new Set(wheels.map((w) => w.group.name))],
      update(ch, dt) { last = ch; rig.update(0, dt, { speed: ch.speed || 0, steer: ch.steer || 0, contact: ch.contact }); },
      info: () => [['Wheels', 'Koła', String(wheels.length)], ['Speed', 'Prędkość', ((last.speed || 0) * 3.6).toFixed(1) + ' km/h'], ['Steer', 'Skręt', ((last.steer || 0) * 100).toFixed(0) + ' %'], ['Pitch', 'Pochylenie', (rig.state.pitch * 57.2958).toFixed(1) + '°']],
    };
  },
};
