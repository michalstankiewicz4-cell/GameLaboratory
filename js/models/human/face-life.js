// Życie twarzy — wspólne dla każdej twarzy LifeKit (js/models/human/face.js, real-face.js): mruganie, spojrzenia, miny z nastroju
// ciała i mówienie. Twarz daje tylko sposób, w jaki mina trafia na siatkę, a oczy się obracają.
//   liveFace({ names, apply(value), turn(yaw, pitch) }) → { base, set, over, gaze, update }
//     names — nazwy min; apply(value) — ustaw siatkę, value(nazwa) → 0…1; turn — obróć oczy (radiany; + w lewo postaci, + w górę)
//     base — miny na stałe (suwaki); set(nazwa, v); over({ nazwa: v } | null) — warstwa na wierzchu miny (mowa);
//     gaze(yaw, pitch) — wzrok trzymany do gaze(null); update(t, dt, { lively, talk, gait, layers }) — raz na klatkę
export function liveFace({ names, apply: put, turn }) {
  const base = {}, auto = {}; for (const k of names) base[k] = auto[k] = 0;
  const look = { yaw: 0, pitch: 0, ty: 0, tp: 0, next: 1 }, blink = { next: 2, t: -1 };
  let over = null, held = null;
  const value = (k) => Math.max(0, Math.min(1, ((over && over[k] != null ? over[k] : base[k]) || 0) + (auto[k] || 0))), apply = () => put(value);
  return {
    base, set(k, v) { base[k] = v; apply(); }, over(v) { over = v; apply(); },
    // a set gaze stays until gaze(null): only then do the glances (or looking straight ahead) take the eyes again
    gaze(yaw, pitch = 0) { held = yaw == null ? null : [yaw, pitch]; if (held) turn(yaw, pitch); },
    update(t, dt, st) {
      for (const k of names) auto[k] = 0;
      if (st.lively) {
        // a blink every 2–6 s (0.16 s down and up), both eyes
        if (blink.t < 0 && t > blink.next) blink.t = 0;
        if (blink.t >= 0) {
          blink.t += dt; const k = blink.t < 0.08 ? blink.t / 0.08 : Math.max(0, 1 - (blink.t - 0.08) / 0.1);
          auto.eyeBlinkLeft = auto.eyeBlinkRight = k;
          if (blink.t > 0.18) { blink.t = -1; blink.next = t + 2 + Math.random() * 4; }
        }
        // glances: a new spot every 1–3 s, reached quickly (a saccade)
        if (t > look.next) { look.ty = (Math.random() - 0.5) * 0.5; look.tp = (Math.random() - 0.5) * 0.25; look.next = t + 1 + Math.random() * 2; }
        look.yaw += (look.ty - look.yaw) * Math.min(1, dt * 18); look.pitch += (look.tp - look.pitch) * Math.min(1, dt * 18);
        if (!held) turn(look.yaw, look.pitch);
        // running: breathing through the mouth; the brows a little alive
        if (st.gait === 'run') auto.jawOpen = 0.18 + 0.08 * Math.sin(t * 6);
        auto.browInnerUp = 0.08 * Math.max(0, Math.sin(t * 0.37));
      } else if (!held) turn(0, 0);
      if (held) turn(...held);
      // the body's mood layers show on the face too (walk.js LAYERS)
      const Ly = st.layers || {};
      if (Ly.sad) { auto.browInnerUp += 0.7 * Ly.sad; auto.mouthFrownLeft += 0.6 * Ly.sad; auto.mouthFrownRight += 0.6 * Ly.sad; }
      if (Ly.angry) { auto.browDownLeft += 0.85 * Ly.angry; auto.browDownRight += 0.85 * Ly.angry; auto.mouthFrownLeft += 0.3 * Ly.angry; auto.mouthFrownRight += 0.3 * Ly.angry; }
      if (Ly.sneak) { auto.eyeWideLeft += 0.3 * Ly.sneak; auto.eyeWideRight += 0.3 * Ly.sneak; auto.browDownLeft += 0.2 * Ly.sneak; auto.browDownRight += 0.2 * Ly.sneak; }
      if (Ly.wave) { auto.mouthSmileLeft += 0.5 * Ly.wave; auto.mouthSmileRight += 0.5 * Ly.wave; }
      if (st.talk) {
        const s = Math.abs(Math.sin(t * 9.3) * Math.sin(t * 3.1 + 1));
        auto.jawOpen = Math.max(auto.jawOpen, 0.08 + 0.35 * s);
        auto.mouthPucker = 0.25 * Math.max(0, Math.sin(t * 5.2));
      }
      apply();
    },
  };
}
