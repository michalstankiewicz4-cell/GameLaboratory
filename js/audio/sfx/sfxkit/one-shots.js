// SfxKit: dźwięki jednorazowe — (ctx, out, t, p)
import { burst, far, filt, gainN, noiseHit, partials, src, tone } from './synth.js';

/* ---------------- jednorazowe ---------------- */
const ONE = {
  explosion(ctx, out, t, p) {
    const o = far(ctx, out, p.distance), sz = p.size;
    burst(ctx, o, t, { freq: 3500, type: 'highpass', dur: 0.12, gain: 0.5 * (1 - p.distance * 0.8), attack: 0.002 });   // trzask
    burst(ctx, o, t, { kind: 'brown', freq: 900 - sz * 600, dur: 1.2 + sz * 3, gain: 0.9, attack: 0.01, sweep: 0.25, rate: 1 });   // kula ognia
    tone(ctx, o, t, 70 - sz * 25, 0.8 + sz, 0.8, 'sine', 25);   // uderzenie w powietrzu
    burst(ctx, o, t + 0.15, { kind: 'brown', freq: 160, dur: 2.5 + sz * 4, gain: 0.35 + sz * 0.3, attack: 0.4, rate: 0.5 });   // grzmot po wybuchu
    const n = Math.round(p.debris * (8 + sz * 22));   // odłamki opadające
    for (let i = 0; i < n; i++) noiseHit(ctx, o, t + 0.3 + Math.random() * (1 + sz * 2), 1500 + Math.random() * 3500, 3, 0.03 + Math.random() * 0.05, 0.08 + Math.random() * 0.12);
    return 3 + sz * 4;
  },
  // fajerwerk: wystrzał z moździerza (głuche „bum”), wybuch z echem, trzaski, gwizd
  firework(ctx, out, t, p) {
    const o = far(ctx, out, p.distance), s = p.size; if (p.kind < 0.5) { burst(ctx, o, t, { kind: 'brown', freq: 260 - s * 110, dur: 0.35 + s * 0.3, gain: 0.8, attack: 0.004, sweep: 0.4 }); tone(ctx, o, t, 95 - s * 35, 0.3 + s * 0.2, 0.6, 'sine', 38); return 1.2; }
    if (p.kind < 1.5) { burst(ctx, o, t, { freq: 2600, type: 'highpass', dur: 0.06, gain: 0.45 * (1 - p.distance * 0.7), attack: 0.001 }); burst(ctx, o, t, { kind: 'brown', freq: 520 - s * 300, dur: 0.6 + s * 0.8, gain: 1, attack: 0.003, sweep: 0.3 }); tone(ctx, o, t, 82 - s * 34, 0.5 + s * 0.5, 0.75, 'sine', 24); for (const [d, g] of [[0.38, 0.22], [0.83, 0.13], [1.5, 0.07]]) burst(ctx, o, t + d, { kind: 'brown', freq: 170, dur: 1.1 + s, gain: g * (0.6 + s), attack: 0.12, rate: 0.6 }); return 4 + s; }
    if (p.kind < 2.5) { const n = Math.round(26 + s * 60); for (let i = 0; i < n; i++) noiseHit(ctx, o, t + Math.random() ** 0.8 * (0.9 + s), 1800 + Math.random() * 4200, 2.5, 0.012 + Math.random() * 0.03, 0.10 + Math.random() * 0.2); return 2.5; }
    tone(ctx, o, t, 1500 + s * 900, 1.1, 0.10, 'sine', 3400 + s * 600); return 1.6;
  },
  gunshot(ctx, out, t, p) {   // Battle: gun(cal) — szum z opadającym filtrem i niskie uderzenie; trzask i pogłos
    const o = far(ctx, out, p.distance), c = p.calibre;
    burst(ctx, o, t, { freq: 6000, type: 'highpass', dur: 0.05 + c * 0.04, gain: 0.5, attack: 0.001 });
    burst(ctx, o, t, { freq: 900 - c * 800, dur: 0.5 + c * 1.2, gain: 0.55, sweep: 0.2 });
    burst(ctx, o, t, { freq: 90, dur: 0.6 + c, gain: 0.5, attack: 0.01 });
    if (p.room > 0) burst(ctx, o, t + 0.06, { kind: 'pink', freq: 1200 - c * 600, dur: 0.8 + p.room * 2.5, gain: 0.18 * p.room, attack: 0.04, sweep: 0.3, rate: 1 });
    return 1 + c + p.room * 2.5;
  },
  thunder(ctx, out, t, p) {   // RainKit / aTrain: szum brązowy z falującą obwiednią, przytłumiony z odległością
    const dist = 300 + p.distance * 4000, len = 4 + Math.min(4, dist / 1500), sr = ctx.sampleRate, buf = ctx.createBuffer(1, Math.floor(len * sr), sr), d = buf.getChannelData(0);
    let b = 0; for (let i = 0; i < d.length; i++) { b = b * 0.985 + (Math.random() * 2 - 1) * 0.015; const tt = i / sr; d[i] = b * 9 * (Math.exp(-tt * 0.9) * (0.6 + 0.4 * Math.sin(tt * 7 + Math.sin(tt * 2.3) * 3))); }
    const s = ctx.createBufferSource(), lp = filt(ctx, 'lowpass', 900 - Math.min(700, dist / 10)), g = gainN(ctx, Math.min(1, 2500 / dist) * 0.9);
    s.buffer = buf; s.connect(lp); lp.connect(g); g.connect(out); s.start(t);
    if (p.distance < 0.25) burst(ctx, out, t, { freq: 2500, type: 'highpass', dur: 0.25, gain: 0.4 * (1 - p.distance * 4), attack: 0.003 });   // blisko: trzask
    return len;
  },
  splash(ctx, out, t, p) {   // Battle: splash — szum w paśmie z opadającym filtrem; krople
    burst(ctx, out, t, { freq: 1800, type: 'bandpass', q: 0.6, dur: 0.6 + p.size, gain: 0.3 + p.size * 0.3, sweep: 0.4 });
    burst(ctx, out, t, { kind: 'brown', freq: 300, dur: 0.3 + p.size * 0.6, gain: 0.3 * p.size, attack: 0.01 });
    for (let i = 0; i < 4 + p.size * 14; i++) { const f = 900 + Math.random() * 2200, tt = t + 0.1 + Math.random() * (0.4 + p.size); tone(ctx, out, tt, f, 0.05, 0.05 + Math.random() * 0.06, 'sine', f * 1.6); }
    return 1.5 + p.size;
  },
  impact(ctx, out, t, p) {   // aTrain: stuk sprzęgu (metal), podkładu (drewno), zderzaka (ciężki), łańcucha
    const s = p.strength, d = out;
    switch (Math.round(p.material)) {
      case 1: partials(ctx, d, t, [[72, 1, 0.12], [148, 0.8, 0.07], [263, 0.6, 0.05], [417, 0.35, 0.035], [690, 0.2, 0.025]], 0.9 * s, 0.15, s); noiseHit(ctx, d, t, 700 + 900 * s, 1.1, 0.05, 0.55 * s ** 1.2); noiseHit(ctx, d, t + 0.004, 180, 0.9, 0.08, 0.4 * s, 'lowpass'); return 0.4;
      case 2: partials(ctx, d, t, [[55, 1, 0.28], [118, 0.6, 0.16], [390, 0.35, 0.18], [910, 0.15, 0.1]], 0.8 * s, 0.08, s); noiseHit(ctx, d, t, 220 + 600 * s, 0.7, 0.06, 0.5 * s ** 1.4, 'lowpass'); return 0.6;
      case 3: partials(ctx, d, t, [[1900, 1, 0.14], [3150, 0.8, 0.12], [4700, 0.6, 0.09], [6300, 0.4, 0.07]], 0.18 * s, 0.25, s); noiseHit(ctx, d, t, 4000 + 2500 * s, 3, 0.02, 0.25 * s ** 1.4); return 0.3;
      default: partials(ctx, d, t, [[180, 1, 0.55], [431, 0.7, 0.42], [812, 0.5, 0.3], [1490, 0.35, 0.22], [2630, 0.2, 0.12]], 0.55 * s, 0.06, s); noiseHit(ctx, d, t, 800 + 1500 * s, 0.8, 0.035, 0.6 * s ** 1.4); return 1;
    }
  },
  crunch(ctx, out, t, p) {   // nowy: zgniatanie — trzaski blachy (krótkie szumy w paśmie), niski jęk i stuk końcowy; papier — szelest
    const f = p.strength, m = Math.round(p.material), n = m === 2 ? 26 : 12 + Math.round(f * 12), len = 0.5 + f * 0.6;
    for (let i = 0; i < n; i++) {
      const tt = t + Math.pow(Math.random(), 0.7) * len;
      if (m === 2) noiseHit(ctx, out, tt, 2500 + Math.random() * 4000, 1.5, 0.03 + Math.random() * 0.05, 0.08 + Math.random() * 0.1);
      else noiseHit(ctx, out, tt, (m === 0 ? 2600 : 1400) + Math.random() * 2500, 3 + Math.random() * 4, 0.02 + Math.random() * 0.04, (0.15 + Math.random() * 0.3) * f);
    }
    if (m !== 2) {
      tone(ctx, out, t, m === 0 ? 210 : 95, len, 0.12 * f, 'sawtooth', m === 0 ? 150 : 70);   // jęk blachy
      partials(ctx, out, t + len, m === 0 ? [[780, 1, 0.1], [1530, 0.6, 0.07]] : [[55, 1, 0.28], [118, 0.6, 0.16], [390, 0.35, 0.18]], 0.6 * f, 0.1, f);   // dobicie
    }
    return len + 0.4;
  },
  hit(ctx, out, t, p) {   // Battle: hit — trafienie w pancerz (wyżej) albo w nadbudówkę (niżej)
    const k = 0.3 + p.strength * 0.5;
    burst(ctx, out, t, { freq: 500 + p.armour * 900, type: 'bandpass', q: 1.2, dur: 0.35, gain: 0.35 * k });
    burst(ctx, out, t, { freq: 160, dur: 0.5, gain: 0.3 * k });
    partials(ctx, out, t, [[310, 1, 0.5], [770, 0.6, 0.35], [1390, 0.4, 0.25]], 0.25 * k * p.armour, 0.05, p.strength);
    return 0.8;
  },
  wings(ctx, out, t, p) {   // klaśnięcia skrzydeł przy starcie: krótki szum piór w dół pasma i miękkie uderzenie powietrza
    for (let i = 0; i < p.beats; i++) {
      const tt = t + i / p.rate, d = 0.07, s = src(ctx), b = filt(ctx, 'bandpass', 900, 0.8), g = ctx.createGain(), v = 0.22 * (0.75 + 0.25 * Math.cos(i * 2.1)) * Math.min(1, (p.beats - i) / 3 + 0.4);
      b.frequency.setValueAtTime(1500, tt); b.frequency.exponentialRampToValueAtTime(420, tt + d); g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(v, tt + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, tt + d);
      s.connect(b); b.connect(g); g.connect(out); s.start(tt, (i * 0.137) % 0.8); s.stop(tt + d + 0.02); tone(ctx, out, tt, 130, 0.06, v * 0.6, 'sine', 70);
    }
    return p.beats / p.rate + 0.15;
  },
  bird(ctx, out, t, p) {
    const k = p.pitch, sp = Math.round(p.species);
    const chirp = (tt, f0, f1, dur, g = 0.12, type = 'sine') => tone(ctx, out, tt, f0 * k, dur, g, type, f1 * k);
    if (sp === 0) { const n = 3 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) chirp(t + i * 0.13, 3800 + Math.random() * 600, 5600 + Math.random() * 800, 0.06); return n * 0.13 + 0.2; }   // wróbel: ćwierkanie
    if (sp === 1) { for (let i = 0; i < 3; i++) { chirp(t + i * 0.32, 5600, 5400, 0.11); chirp(t + i * 0.32 + 0.15, 3900, 3700, 0.12); } return 1.1; }   // bogatka: ci-ca
    if (sp === 2) {   // kos: melodia z poślizgami i drżeniem
      let tt = t; const n = 5 + Math.floor(Math.random() * 5);
      for (let i = 0; i < n; i++) {
        const f = 1400 + Math.random() * 1600, d = 0.08 + Math.random() * 0.18, o = ctx.createOscillator(), g = ctx.createGain(), v = ctx.createOscillator(), vg = gainN(ctx, f * 0.03 * k);
        o.frequency.setValueAtTime(f * k, tt); o.frequency.exponentialRampToValueAtTime(f * k * (0.85 + Math.random() * 0.4), tt + d); v.frequency.value = 18 + Math.random() * 10; v.connect(vg); vg.connect(o.frequency);
        g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.1, tt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, tt + d);
        o.connect(g); g.connect(out); o.start(tt); v.start(tt); o.stop(tt + d + 0.02); v.stop(tt + d + 0.02); tt += d + 0.03 + Math.random() * 0.06;
      }
      return tt - t + 0.2;
    }
    if (sp === 3 || sp === 4) {   // mewa (kiau, wyżej, opadająco) albo wrona (kraa, szorstko)
      const gull = sp === 3, n = gull ? 3 : 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) {
        const tt = t + i * (gull ? 0.42 : 0.55), d = gull ? 0.32 : 0.38, o = ctx.createOscillator(), bp = filt(ctx, 'bandpass', (gull ? 1700 : 1200) * k, gull ? 5 : 3), g = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime((gull ? 1300 : 600) * k, tt); o.frequency.exponentialRampToValueAtTime((gull ? 850 : 520) * k, tt + d);
        if (!gull) { const am = ctx.createOscillator(), ag = gainN(ctx, 0.5); am.frequency.value = 55; am.connect(ag); ag.connect(g.gain); am.start(tt); am.stop(tt + d + 0.05); }
        g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.18, tt + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, tt + d);
        o.connect(bp); bp.connect(g); g.connect(out); o.start(tt); o.stop(tt + d + 0.05);
      }
      return n * 0.55;
    }
    if (sp === 6) {   // gołąb: gruchanie — niski, zaokrąglony ton z drżeniem gardła, który w środku sylaby idzie w górę
      let tt = t; for (const [d, f0, f1, r] of [[0.32, 290, 330, 24], [0.62, 320, 385, 27], [0.4, 350, 280, 22]]) {
        const o = ctx.createOscillator(), o2 = ctx.createOscillator(), h = gainN(ctx, 0.16), g = ctx.createGain(), am = ctx.createOscillator(), ag = gainN(ctx, 0.42), tr = gainN(ctx, 0.58);
        for (const [q, m] of [[o, 1], [o2, 2]]) { q.frequency.setValueAtTime(f0 * k * m, tt); q.frequency.linearRampToValueAtTime(f1 * k * m, tt + d * 0.55); q.frequency.linearRampToValueAtTime(f0 * 0.93 * k * m, tt + d); q.start(tt); q.stop(tt + d + 0.05); }
        am.frequency.setValueAtTime(r, tt); am.frequency.linearRampToValueAtTime(r * 0.8, tt + d); am.connect(ag); ag.connect(tr.gain); am.start(tt); am.stop(tt + d + 0.05);
        g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.2, tt + d * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, tt + d); o.connect(tr); o2.connect(h); h.connect(tr); tr.connect(g); g.connect(out); tt += d + 0.07;
      }
      return tt - t + 0.1;
    }
    // sowa: hu… huu
    for (const [dt, d] of [[0, 0.35], [0.6, 0.9]]) { const o = ctx.createOscillator(), g = ctx.createGain(), tt = t + dt; o.frequency.setValueAtTime(390 * k, tt); o.frequency.linearRampToValueAtTime(360 * k, tt + d);
      g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.2, tt + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, tt + d); o.connect(g); g.connect(out); o.start(tt); o.stop(tt + d + 0.05); }
    return 1.7;
  },
  door(ctx, out, t, p) {   // nowy: zamek i zawiasy; zamknięcie — uderzenie skrzydła o ramę (rezonans blachy / drewna)
    const f = p.force, k = Math.round(p.kind), shut = p.action >= 0.5;
    if (k === 2) {   // autobus: drzwi pneumatyczne — syk powietrza, przesuw, gumowe dobicie
      burst(ctx, out, t, { freq: 5200, type: 'bandpass', q: 0.8, dur: 0.9, gain: 0.4 * (0.5 + f), attack: 0.02, sweep: 0.7 });
      burst(ctx, out, t + 0.15, { kind: 'brown', freq: 260, dur: 0.9, gain: 0.25, attack: 0.15 });
      if (shut) { noiseHit(ctx, out, t + 1, 160, 0.8, 0.12, 0.45 * f, 'lowpass'); partials(ctx, out, t + 1, [[95, 1, 0.12], [210, 0.5, 0.08]], 0.4 * f, 0.05, f); }
      return 1.4;
    }
    if (k === 3) {   // drewniane: skrzypienie zawiasu (piła przez rezonans, falujący ton), stuk drewna
      const len = shut ? 0.5 : 0.9, o = ctx.createOscillator(), bp = filt(ctx, 'bandpass', 1400, 9), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(38, t); for (let i = 1; i <= 8; i++) o.frequency.linearRampToValueAtTime(30 + Math.random() * 30, t + len * i / 8);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(bp); bp.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.05);
      if (shut) { partials(ctx, out, t + len, [[72, 1, 0.12], [148, 0.8, 0.07], [263, 0.6, 0.05], [417, 0.35, 0.035]], 0.9 * f, 0.15, f); noiseHit(ctx, out, t + len, 600, 1, 0.05, 0.5 * f); }
      return len + 0.4;
    }
    // samochód (0) i właz (1): klamka i zamek, przy zamknięciu uderzenie blachy (właz — cięższy, niżej, dłużej)
    const heavy = k === 1, lat = heavy ? [[620, 1, 0.08], [1480, 0.6, 0.05], [2900, 0.3, 0.03]] : [[1250, 1, 0.04], [2600, 0.7, 0.03], [4300, 0.4, 0.02]];
    if (!shut) { partials(ctx, out, t, lat, 0.25, 0.1, 0.7); noiseHit(ctx, out, t + 0.03, heavy ? 1800 : 3200, 2, 0.04, 0.2);
      if (heavy) burst(ctx, out, t + 0.1, { freq: 900, type: 'bandpass', q: 2, dur: 0.7, gain: 0.08, attack: 0.1 });   // zawias włazu
      return 0.6; }
    burst(ctx, out, t, { kind: 'brown', freq: heavy ? 180 : 320, dur: heavy ? 0.6 : 0.35, gain: 0.7 * f, attack: 0.003, rate: 1 });   // powietrze i uderzenie
    partials(ctx, out, t, heavy ? [[48, 1, 0.5], [97, 0.7, 0.35], [233, 0.4, 0.25], [520, 0.2, 0.15]] : [[95, 1, 0.18], [190, 0.6, 0.12], [410, 0.4, 0.08], [880, 0.2, 0.05]], 0.7 * f, 0.06, f);
    partials(ctx, out, t + 0.012, lat, 0.3 * f, 0.1, f);   // zatrzask
    return heavy ? 1 : 0.6;
  },
  hydraulic(ctx, out, t, p) {   // nowy: pompa (piła przez filtr, ton rośnie przy ruszeniu i opada na końcu), przepływ, blokada
    const T = p.time, f0 = 140 * p.pitch, o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = filt(ctx, 'lowpass', 900 * p.pitch, 2), g = ctx.createGain();
    o.type = 'sawtooth'; o2.type = 'square';
    o.frequency.setValueAtTime(f0 * 0.6, t); o.frequency.linearRampToValueAtTime(f0, t + 0.25); o.frequency.setValueAtTime(f0, t + T - 0.2); o.frequency.linearRampToValueAtTime(f0 * 0.7, t + T);
    o2.frequency.setValueAtTime(f0 * 0.6 * 2.01, t); o2.frequency.linearRampToValueAtTime(f0 * 2.01, t + 0.25); o2.frequency.setValueAtTime(f0 * 2.01, t + T - 0.2); o2.frequency.linearRampToValueAtTime(f0 * 1.4, t + T);
    const g2 = gainN(ctx, 0.25); o2.connect(g2); g2.connect(lp); o.connect(lp); lp.connect(g); g.connect(out);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.15); g.gain.setValueAtTime(0.16, t + T - 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + T);
    o.start(t); o2.start(t); o.stop(t + T + 0.05); o2.stop(t + T + 0.05);
    burst(ctx, out, t, { kind: 'pink', freq: 2200, type: 'bandpass', q: 1.2, dur: T, gain: 0.07, attack: 0.2, rate: 1 });   // olej w przewodach
    if (p.lock > 0) { partials(ctx, out, t + T, [[55, 1, 0.28], [118, 0.6, 0.16], [390, 0.35, 0.18], [910, 0.15, 0.1]], 0.8 * p.lock, 0.08, p.lock); noiseHit(ctx, out, t + T, 420, 0.8, 0.06, 0.4 * p.lock, 'lowpass'); }   // blokada (aTrain: zderzak)
    return T + 0.5;
  },
  degauss(ctx, out, t, p) {   // ProtoPort (Michał): niskie, gasnące buczenie cewki rozmagnesowującej — sinus 120 → 46 Hz
    // modulowany dudnieniem 30 → 5 Hz; na początku łup przekaźnika (prawdziwy kineskop przy włączeniu)
    const T = p.time, g = ctx.createGain(), am = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(), o = ctx.createOscillator();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3 * p.level, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + T);
    am.gain.value = 0.6; lfo.frequency.setValueAtTime(30, t); lfo.frequency.exponentialRampToValueAtTime(5, t + T * 0.9); lg.gain.value = 0.4;
    o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(46, t + T * 0.9);
    lfo.connect(lg); lg.connect(am.gain); o.connect(am); am.connect(g); g.connect(out);
    o.start(t); lfo.start(t); o.stop(t + T + 0.1); lfo.stop(t + T + 0.1);
    if (p.thunk > 0) { partials(ctx, out, t, [[70, 1, 0.12], [150, 0.5, 0.08], [620, 0.25, 0.04]], 0.6 * p.thunk * p.level, 0.01, p.thunk); noiseHit(ctx, out, t, 900, 0.7, 0.03, 0.25 * p.thunk * p.level, 'lowpass'); }
    return T + 0.2;
  },
  ui(ctx, out, t, p) {   // Battle: click, bell, repair; reszta nowa — dźwięki interfejsu gry (skórki UI, js/gameui/skins.js)
    const k = p.pitch, o = p.level === 1 ? out : (() => { const g = gainN(ctx, p.level); g.connect(out); return g; })();
    switch (Math.round(p.kind)) {
      case 1: tone(ctx, o, t, 988 * k, 0.5, 0.12); tone(ctx, o, t + 0.35, 988 * k, 0.5, 0.12); return 1;
      case 2: tone(ctx, o, t, 660 * k, 0.15, 0.12); tone(ctx, o, t + 0.12, 880 * k, 0.2, 0.12); return 0.4;
      case 3: for (let i = 0; i < 4; i++) tone(ctx, o, t + i * 0.5, 880 * k, 0.4, 0.12, 'square', 660 * k); return 2;
      case 4: tone(ctx, o, t, 1500 * k, 0.07, 0.07, 'sine', 1900 * k); return 0.1;   // pik (elektronika)
      case 5: noiseHit(ctx, o, t, 5200 * k, 2.5, 0.015, 0.6); return 0.05;   // tyk (cichy klik)
      case 6: partials(ctx, o, t, [[1900 * k, 1, 0.05], [3150 * k, 0.8, 0.04], [4700 * k, 0.5, 0.03]], 0.12, 0.25, 0.6); noiseHit(ctx, o, t, 3000 * k, 2, 0.015, 0.15); return 0.1;   // przekaźnik (metal)
      case 7: burst(ctx, o, t, { kind: 'pink', freq: 700 * k, type: 'bandpass', q: 1.4, dur: 0.28, gain: 0.4, attack: 0.12, sweep: 3, rate: 1 }); return 0.3;   // otwarcie (szum w górę)
      case 8: burst(ctx, o, t, { kind: 'pink', freq: 2100 * k, type: 'bandpass', q: 1.4, dur: 0.25, gain: 0.35, attack: 0.03, sweep: 0.33, rate: 1 }); return 0.3;   // zamknięcie (szum w dół)
      case 9: noiseHit(ctx, o, t, (2600 + Math.random() * 900) * k, 3, 0.025, 0.3); tone(ctx, o, t, (420 + Math.random() * 60) * k, 0.03, 0.06, 'square'); return 0.05;   // klawisz (pisanie)
      case 10: tone(ctx, o, t, 880 * k, 0.1, 0.09, 'sine'); tone(ctx, o, t + 0.08, 1320 * k, 0.16, 0.09, 'sine'); return 0.3;   // potwierdzenie
      case 11: tone(ctx, o, t, 150 * k, 0.22, 0.12, 'sawtooth', 120 * k); tone(ctx, o, t + 0.02, 157 * k, 0.2, 0.08, 'square', 125 * k); return 0.3;   // odmowa (brzęczyk)
      default: tone(ctx, o, t, 1200 * k, 0.05, 0.05); return 0.1;
    }
  },
};

export { ONE };
