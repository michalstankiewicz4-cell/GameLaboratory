// Skrypt „dźwięk ruchu” (inne): ruch części 0…1 jako zdarzenia dźwiękowe modelu (js/models/shared/sound-events.js —
// motion): '<name>-open' / '<name>-close', gdy kanał wyzwalający się włącza / wyłącza, '<name>-opened' / '<name>-shut',
// gdy ruch dojdzie do końca. Które z nich mają dźwięk, model mówi w danych (info.sounds); gra słucha (onSound).
// cfg: { name: 'work', part: 'skrzynia' (skąd dźwięk), trigger: 'work' (kanał 0/1), value: 'tip' (kanał położenia),
//        max: kąt / droga odpowiadające 1, rest: 0 (stan spoczynku) }
export const script = {
  id: 'sound-motion', kind: 'other', icon: '♪', file: 'js/scripts/sound-motion.js',
  name: 'Motion sound', namePl: 'Dźwięk ruchu',
  desc: 'Sound events from a moving part: start of opening or closing, reaching the end (hydraulics, doors, hatches).',
  descPl: 'Zdarzenia dźwiękowe z ruchu części: początek otwierania i zamykania, dojście do końca (hydraulika, drzwi, włazy).',
  create(ctx, cfg) {
    const part = cfg.part ? ctx.part(cfg.part) : ctx.root, max = cfg.max || 1;
    const m = ctx.sound ? ctx.sound.motion(cfg.name, part, cfg.rest || 0) : null;
    let on = false, v = 0;
    return {
      targets: cfg.part ? [cfg.part] : [],
      update(ch) {
        on = !!ch[cfg.trigger]; v = Math.max(0, Math.min(1, (ch[cfg.value] || 0) / max));
        if (m) m.step(on ? 1 : 0, v);
      },
      info: () => [['Events', 'Zdarzenia', `${cfg.name}-open, -close, -opened, -shut`], ['Trigger', 'Wyzwala', cfg.trigger + ': ' + (on ? 'on' : 'off'), cfg.trigger + ': ' + (on ? 'wł.' : 'wył.')], ['Position', 'Położenie', Math.round(v * 100) + ' %'], ...(m ? [] : [['Sound', 'Dźwięk', 'model has no sound channel', 'model bez kanału dźwięku']])],
    };
  },
};
