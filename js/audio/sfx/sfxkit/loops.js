// SfxKit: dźwięki ciągłe
import { filt, gainN, noiseHit, partials, src, tone } from './synth.js';

/* ---------------- ciągłe ---------------- */
// każdy: (ctx, out, p) → { set(p), tick(t), stop(t) }; tick co 0,1 s planuje zdarzenia losowe (krople, trzaski, auta)
const LOOP = {
  wind(ctx, out, p) {
    const s = src(ctx, 'pink', true), bp = filt(ctx, 'bandpass', 500, 0.7), lp = filt(ctx, 'lowpass', 1800), g = gainN(ctx, 0);
    s.connect(bp); bp.connect(lp); lp.connect(g); g.connect(out); s.start();
    let next = 0;
    return { set(q) { p = q; }, tick(t) { if (t < next) return; const gust = 1 + (Math.random() - 0.3) * p.gusts * 1.4, d = 1 + Math.random() * 3;
      g.gain.setTargetAtTime(Math.max(0, p.strength * 0.9 * gust), t, d * 0.4); bp.frequency.setTargetAtTime((250 + p.strength * 650) * (0.8 + Math.random() * 0.5 * (0.5 + p.gusts)), t, d * 0.5); next = t + d; },
    nodes: [s] };
  },
  rain(ctx, out, p) {
    const s = src(ctx, 'white', true), hp = filt(ctx, 'highpass', 1200), lp = filt(ctx, 'lowpass', 9000), g = gainN(ctx, 0);
    s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(out); s.start();
    const r = src(ctx, 'brown', true), rg = gainN(ctx, 0); r.connect(rg); rg.connect(out); r.start();
    return { set(q) { p = q; g.gain.setTargetAtTime(p.intensity * 0.22, ctx.currentTime, 0.4); rg.gain.setTargetAtTime(p.intensity * 0.25, ctx.currentTime, 0.4); },
      tick(t) { const n = Math.round(p.intensity * 12 * Math.random()); for (let i = 0; i < n; i++) { const f = 1400 + Math.random() * 3000, tt = t + Math.random() * 0.1; tone(ctx, out, tt, f, 0.035, 0.03 * Math.random() + 0.01, 'sine', f * 0.45); } },
      nodes: [s, r] };
  },
  sea(ctx, out, p) {
    const s = src(ctx, 'brown', true), lp = filt(ctx, 'lowpass', 500), g = gainN(ctx, 0);
    const h = src(ctx, 'white', true), hp = filt(ctx, 'bandpass', 2500, 0.5), hg = gainN(ctx, 0);
    s.connect(lp); lp.connect(g); g.connect(out); h.connect(hp); hp.connect(hg); hg.connect(out); s.start(); h.start();
    let next = 0;
    return { set(q) { p = q; }, tick(t) { if (t < next) return; const T = p.period * (0.8 + Math.random() * 0.4), k = p.strength * (0.7 + Math.random() * 0.6);
      g.gain.setTargetAtTime(0.15 + 0.6 * k, t, T * 0.15); g.gain.setTargetAtTime(0.1, t + T * 0.45, T * 0.2); lp.frequency.setTargetAtTime(300 + 900 * k, t, T * 0.15); lp.frequency.setTargetAtTime(250, t + T * 0.45, T * 0.2);
      hg.gain.setTargetAtTime(0.12 * k, t + T * 0.3, 0.2); hg.gain.setTargetAtTime(0, t + T * 0.55, T * 0.15); next = t + T; },
    nodes: [s, h] };
  },
  stream(ctx, out, p) {   // szemranie: szum przez rezonatory przeskakujące po częstotliwościach (bąble)
    const s = src(ctx, 'white', true), base = gainN(ctx, 0), lp = filt(ctx, 'lowpass', 1500); s.connect(lp); lp.connect(base); base.connect(out); s.start();
    const res = [0, 1, 2, 3].map(() => { const b = filt(ctx, 'bandpass', 800, 18), g = gainN(ctx, 0); s.connect(b); b.connect(g); g.connect(out); return { b, g }; });
    return { set(q) { p = q; base.gain.setTargetAtTime(0.05 + p.flow * 0.12, ctx.currentTime, 0.3); },
      tick(t) { for (const r of res) if (Math.random() < 0.3 + p.flow * 0.5) { const f = 500 + Math.random() * 1800, tt = t + Math.random() * 0.1; r.b.frequency.setValueAtTime(f, tt); r.b.frequency.exponentialRampToValueAtTime(f * 1.5, tt + 0.06);
        r.g.gain.setValueAtTime(0.0001, tt); r.g.gain.exponentialRampToValueAtTime(0.9 * (0.3 + p.flow), tt + 0.01); r.g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.08); } },
      nodes: [s] };
  },
  fire(ctx, out, p) {
    const s = src(ctx, 'brown', true), lp = filt(ctx, 'lowpass', 400), g = gainN(ctx, 0); s.connect(lp); lp.connect(g); g.connect(out); s.start();
    return { set(q) { p = q; g.gain.setTargetAtTime(0.15 + p.size * 0.5, ctx.currentTime, 0.4); lp.frequency.setTargetAtTime(250 + p.size * 400, ctx.currentTime, 0.4); },
      tick(t) { const n = Math.random() < 0.6 ? Math.round(Math.random() * (1 + p.size * 5)) : 0;
        for (let i = 0; i < n; i++) noiseHit(ctx, out, t + Math.random() * 0.1, 2000 + Math.random() * 5000, 2, 0.008 + Math.random() * 0.03, 0.1 + Math.random() * 0.4); },
      nodes: [s] };
  },
  crickets(ctx, out, p) {
    const o = ctx.createOscillator(), am = gainN(ctx, 0), g = gainN(ctx, 0.0); o.frequency.value = 4600; o.connect(am); am.connect(g); g.connect(out); o.start();
    let next = 0;
    return { set(q) { p = q; g.gain.setTargetAtTime(0.06 + p.density * 0.06, ctx.currentTime, 0.3); },
      tick(t) { if (t < next) return; const n = 3 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) { const tt = t + i * 0.045; am.gain.setValueAtTime(0, tt); am.gain.linearRampToValueAtTime(1, tt + 0.01); am.gain.linearRampToValueAtTime(0, tt + 0.03); }
        next = t + 0.4 + (1 - p.density) * 1.6 * Math.random(); },
      nodes: [o] };
  },
  city(ctx, out, p) {   // szum miasta i przejeżdżające auta, czasem klakson
    const s = src(ctx, 'brown', true), lp = filt(ctx, 'lowpass', 350), g = gainN(ctx, 0); s.connect(lp); lp.connect(g); g.connect(out); s.start();
    let next = 0;
    return { set(q) { p = q; g.gain.setTargetAtTime(0.15 + p.traffic * 0.4, ctx.currentTime, 0.5); },
      tick(t) {
        if (t < next) return; next = t + (0.6 + Math.random() * 4) * (1.4 - p.traffic);
        const d = 2 + Math.random() * 3, n = src(ctx, 'pink'), bp = filt(ctx, 'bandpass', 600, 0.8), cg = ctx.createGain(), pan = ctx.createStereoPanner(), dir = Math.random() < 0.5 ? -1 : 1;
        n.playbackRate.value = 1; bp.frequency.setValueAtTime(500, t); bp.frequency.linearRampToValueAtTime(900, t + d / 2); bp.frequency.linearRampToValueAtTime(420, t + d);
        cg.gain.setValueAtTime(0.0001, t); cg.gain.exponentialRampToValueAtTime(0.25 + p.traffic * 0.3, t + d / 2); cg.gain.exponentialRampToValueAtTime(0.0001, t + d);
        pan.pan.setValueAtTime(-0.9 * dir, t); pan.pan.linearRampToValueAtTime(0.9 * dir, t + d);
        n.connect(bp); bp.connect(cg); cg.connect(pan); pan.connect(out); n.start(t, Math.random() * 3); n.stop(t + d + 0.1);
        if (Math.random() < 0.05 * p.traffic) { tone(ctx, out, t + 0.5, 420, 0.4, 0.05, 'square'); tone(ctx, out, t + 0.5, 520, 0.4, 0.04, 'square'); }
      },
      nodes: [s] };
  },
  engine(ctx, out, p) {   // zapłony: piła na częstotliwości zapłonów (obroty / 60 × cylindry / 2) przez przester i filtr
    const o = ctx.createOscillator(), sub = ctx.createOscillator(), sh = ctx.createWaveShaper(), lp = filt(ctx, 'lowpass', 600, 2), g = gainN(ctx, 0.35), sg = gainN(ctx, 0.25);
    o.type = 'sawtooth'; sub.type = 'sine'; const c = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 255.5 - 1; c[i] = Math.tanh(x * 3); } sh.curve = c;
    const n = src(ctx, 'brown', true), ng = gainN(ctx, 0.1); n.connect(ng); ng.connect(lp);
    o.connect(sh); sh.connect(lp); sub.connect(sg); sg.connect(g); lp.connect(g); g.connect(out); o.start(); sub.start(); n.start();
    const apply = (tc = 0.08) => { const f = p.rpm / 60 * p.cylinders / 2, t = ctx.currentTime; o.frequency.setTargetAtTime(f, t, tc); sub.frequency.setTargetAtTime(f / 2, t, tc);
      lp.frequency.setTargetAtTime(300 + p.load * 1800 + f * 2, t, tc); ng.gain.setTargetAtTime(0.05 + p.load * 0.2, t, tc); g.gain.setTargetAtTime(0.1 + p.load * 0.14, t, tc); };
    apply(0.001);
    return { set(q) { p = q; apply(); }, tick() {}, nodes: [o, sub, n] };
  },
  pump(ctx, out, p) {   // nowy: agregat hydrauliczny — silnik (piła ~ 25 Hz × 4 bieguny przez filtr), pompa łopatkowa (wyższy ton), szum oleju
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = filt(ctx, 'lowpass', 500, 1.5), g = gainN(ctx, 0), g2 = gainN(ctx, 0.12);
    o.type = 'sawtooth'; o2.type = 'triangle'; o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g);
    const n = src(ctx, 'pink', true), bp = filt(ctx, 'bandpass', 1800, 1), ng = gainN(ctx, 0); n.connect(bp); bp.connect(ng); ng.connect(g); g.connect(out); o.start(); o2.start(); n.start();
    const apply = (tc = 0.1) => { const t = ctx.currentTime, f = 96 - p.load * 10;
      o.frequency.setTargetAtTime(f, t, tc); o2.frequency.setTargetAtTime(f * 9, t, tc); lp.frequency.setTargetAtTime(380 + p.load * 900, t, tc);
      ng.gain.setTargetAtTime(0.04 + p.load * 0.18, t, tc); g.gain.setTargetAtTime(0.12 + p.load * 0.12, t, tc); };
    apply(0.001);
    return { set(q) { p = q; apply(); }, tick() {}, nodes: [o, o2, n] };
  },
  turbine(ctx, out, p) {   // nowy: turbina — gwizd łopatek (sinusy wysoko, rosną z obrotami), szum przepływu, niski huk spalania / pary
    const w1 = ctx.createOscillator(), w2 = ctx.createOscillator(), wg = gainN(ctx, 0), n = src(ctx, 'pink', true), bp = filt(ctx, 'bandpass', 1200, 0.7), ng = gainN(ctx, 0);
    const r = src(ctx, 'brown', true), lp = filt(ctx, 'lowpass', 220), rg = gainN(ctx, 0), g = gainN(ctx, 1);
    w1.type = 'sine'; w2.type = 'sine'; w1.connect(wg); w2.connect(wg); wg.connect(g); n.connect(bp); bp.connect(ng); ng.connect(g); r.connect(lp); lp.connect(rg); rg.connect(g); g.connect(out);
    w1.start(); w2.start(); n.start(); r.start();
    const apply = (tc = 0.4) => { const t = ctx.currentTime, k = 1 - p.size * 0.6, f = (900 + p.spool * 2600) * k;
      w1.frequency.setTargetAtTime(f, t, tc); w2.frequency.setTargetAtTime(f * 1.5 + 37, t, tc); wg.gain.setTargetAtTime(0.012 + p.spool * 0.03, t, tc);
      bp.frequency.setTargetAtTime((500 + p.spool * 2200) * k, t, tc); ng.gain.setTargetAtTime(0.06 + p.spool * 0.2 + p.load * 0.1, t, tc);
      rg.gain.setTargetAtTime(0.1 + p.load * 0.35 + p.size * 0.15, t, tc); };
    apply(0.001);
    return { set(q) { p = q; apply(0.4); }, tick() {}, nodes: [w1, w2, n, r] };
  },
  rail(ctx, out, p) {   // aTrain: toczenie (szum brązowy rośnie z prędkością) i stuki na stykach szyn — para kół wózka, potem drugi wózek
    const n = src(ctx, 'brown', true), lp = filt(ctx, 'lowpass', 300), ng = gainN(ctx, 0), hum = src(ctx, 'pink', true), bp = filt(ctx, 'bandpass', 900, 2), hg = gainN(ctx, 0);
    n.connect(lp); lp.connect(ng); ng.connect(out); hum.connect(bp); bp.connect(hg); hg.connect(out); n.start(); hum.start();
    let next = 0;
    const apply = (tc = 0.2) => { const t = ctx.currentTime, v = p.speed; ng.gain.setTargetAtTime(Math.min(0.5, v * 0.02), t, tc); lp.frequency.setTargetAtTime(160 + v * 12, t, tc);
      hg.gain.setTargetAtTime(Math.min(0.12, v * 0.004), t, tc); bp.frequency.setTargetAtTime(500 + v * 25, t, tc); };
    apply(0.001);
    const clack = (t, s) => { partials(ctx, out, t, [[180, 1, 0.08], [431, 0.7, 0.06], [812, 0.4, 0.04]], 0.5 * s, 0.08, s); noiseHit(ctx, out, t, 1200, 1, 0.025, 0.35 * s); };
    return {
      set(q) { p = q; apply(); },
      tick(t) {   // styk co joint / speed s: dwa koła wózka (rozstaw bogie) — stuk-stuk
        const v = p.speed; if (v < 0.5 || !p.clacks) { next = 0; return; }
        if (!next) next = t + 0.05;
        const step = p.joint / v; if (!(Number.isFinite(step) && step > 0.01)) { next = 0; return; }   // stuk co szynę: skończony, dodatni odstęp
        for (let i = 0; i < 40 && next < t + 0.15; i++) { const s = Math.min(1, 0.3 + v / 30), dt = p.bogie / v; clack(next, s); clack(next + dt, s * 0.9); next += step; }
      },
      nodes: [n, hum],
    };
  },
  squeal(ctx, out, p) {   // aTrain: pisk obrzeża koła — szum w paśmie i piła 2600–4000 Hz z drżeniem przez wąskie pasmo
    const s = src(ctx, 'white', true), bp = filt(ctx, 'bandpass', 900, 1.2), g1 = gainN(ctx, 0); s.connect(bp); bp.connect(g1); g1.connect(out); s.start();
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 2600 + Math.random() * 1400;
    const lfo = ctx.createOscillator(), lg = gainN(ctx, 40); lfo.frequency.value = 5 + Math.random() * 4; lfo.connect(lg); lg.connect(o.frequency);
    const sq = filt(ctx, 'bandpass', o.frequency.value, 8), g2 = gainN(ctx, 0); o.connect(sq); sq.connect(g2); g2.connect(out); o.start(); lfo.start();
    return { set(q) { p = q; const t = ctx.currentTime; g1.gain.setTargetAtTime(p.strength * 0.25, t, 0.1); g2.gain.setTargetAtTime(p.strength * p.strength * 0.12, t, 0.1); }, tick() {}, nodes: [s, o, lfo] };
  },
  // silnik na czarny proch: szeroki syk gazów z dyszy i niższy, nierówny huk spalania
  rocketmotor(ctx, out, p) {
    const g = gainN(ctx, 1); g.connect(out); const w = src(ctx, 'white', true), hp = filt(ctx, 'highpass', 900, 0.5), hg = gainN(ctx, 0), b = src(ctx, 'brown', true), bp = filt(ctx, 'bandpass', 180, 0.6), bg = gainN(ctx, 0), m = src(ctx, 'pink', true), mp = filt(ctx, 'bandpass', 1100, 0.5), mg = gainN(ctx, 0);
    w.connect(hp); hp.connect(hg); hg.connect(g); b.connect(bp); bp.connect(bg); bg.connect(g); m.connect(mp); mp.connect(mg); mg.connect(g); for (const n of [w, b, m]) n.start();
    const apply = (tc = 0.03) => { const t = ctx.currentTime, k = Math.sqrt(p.thrust); hg.gain.setTargetAtTime(0.22 * k, t, tc); hp.frequency.setTargetAtTime(700 + 1500 * k, t, tc); bg.gain.setTargetAtTime(1.1 * k, t, tc); bp.frequency.setTargetAtTime(110 + 160 * k, t, tc); mg.gain.setTargetAtTime(0.5 * k, t, tc); };
    apply(0.001); return { set(q) { p = q; apply(); }, tick() {}, nodes: [w, b, m] };
  },
  // duża rakieta: niski huk mieszania się strumienia z powietrzem i trzaski (strome fronty ciśnienia); z daleka zostają niskie tony
  bigrocket(ctx, out, p) {
    const g = gainN(ctx, 1); g.connect(out); const b = src(ctx, 'brown', true), lp = filt(ctx, 'lowpass', 160, 0.7), bg = gainN(ctx, 0), m = src(ctx, 'pink', true), mp = filt(ctx, 'lowpass', 900, 0.4), mg = gainN(ctx, 0), N = Math.floor(ctx.sampleRate * 3), buf = ctx.createBuffer(1, N, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < 260; i++) { const o = Math.floor(Math.random() * (N - 900)), a = 0.25 + Math.random() ** 3 * 0.75, n = 120 + Math.random() * 700; for (let k = 0; k < n; k++) d[o + k] += a * (1 - 2.2 * k / n) * Math.exp(-3 * k / n); } const c = ctx.createBufferSource(); c.buffer = buf; c.loop = true; const cp = filt(ctx, 'lowpass', 2600, 0.5), cg = gainN(ctx, 0);
    b.connect(lp); lp.connect(bg); bg.connect(g); m.connect(mp); mp.connect(mg); mg.connect(g); c.connect(cp); cp.connect(cg); cg.connect(g); for (const n of [b, m, c]) n.start(); const apply = (tc = 0.08) => { const t = ctx.currentTime, k = Math.sqrt(p.thrust), q = p.near; bg.gain.setTargetAtTime(1.5 * k, t, tc); lp.frequency.setTargetAtTime(90 + 170 * q, t, tc); mg.gain.setTargetAtTime(0.55 * k * (0.15 + 0.85 * q), t, tc); mp.frequency.setTargetAtTime(250 + 2200 * q, t, tc); cg.gain.setTargetAtTime(0.5 * k * (0.2 + 0.8 * q), t, tc); cp.frequency.setTargetAtTime(500 + 5000 * q, t, tc); };
    apply(0.001); return { set(q) { p = q; apply(); }, tick() {}, nodes: [b, m, c] };
  },
  // piła do kamienia na mokro — silnik indukcyjny (buczenie
  // 100 Hz z sieci 50 Hz i składowa obrotowa n/60 z harmonicznymi), szum wentylatora silnika, „śpiew” tarczy (wysoki
  // ton rośnie z obrotami), szlifowanie kamienia ziarnem diamentowym (szum w paśmie 2,5–6 kHz, chropowaty — modulacja
  // nieregularna; obroty spadają lekko pod obciążeniem), syk i chlupot wody z dysz i z tarczy
  stonesaw(ctx, out, p) {
    const g = gainN(ctx, 1); g.connect(out);
    const hum = ctx.createOscillator(), hg = gainN(ctx, 0); hum.type = 'sawtooth'; hum.frequency.value = 100; const hlp = filt(ctx, 'lowpass', 420); hum.connect(hlp); hlp.connect(hg); hg.connect(g);
    const rot = ctx.createOscillator(), rot2 = ctx.createOscillator(), rg = gainN(ctx, 0); rot.type = 'triangle'; rot2.type = 'sine'; rot.connect(rg); rot2.connect(rg); rg.connect(g);
    const fan = src(ctx, 'pink', true), fbp = filt(ctx, 'bandpass', 700, 0.6), fg = gainN(ctx, 0); fan.connect(fbp); fbp.connect(fg); fg.connect(g);
    const sing = ctx.createOscillator(), sg = gainN(ctx, 0); sing.type = 'sine'; sing.connect(sg); sg.connect(g);
    const grind = src(ctx, 'white', true), gbp = filt(ctx, 'bandpass', 3800, 0.9), gbp2 = filt(ctx, 'peaking', 1600, 1.5), gg = gainN(ctx, 0), gmod = gainN(ctx, 0.6);
    grind.connect(gbp); gbp.connect(gbp2); gbp2.connect(gmod); gmod.connect(gg); gg.connect(g); gbp2.gain.value = 6;
    const lfo = ctx.createOscillator(), lg = gainN(ctx, 0.4); lfo.type = 'sawtooth'; lfo.frequency.value = 23; lfo.connect(lg); lg.connect(gmod.gain);
    const water = src(ctx, 'white', true), whp = filt(ctx, 'highpass', 2200, 0.5), wg = gainN(ctx, 0); water.connect(whp); whp.connect(wg); wg.connect(g);
    const slosh = src(ctx, 'brown', true), slp = filt(ctx, 'lowpass', 500), sl = gainN(ctx, 0); slosh.connect(slp); slp.connect(sl); sl.connect(g);
    for (const n of [hum, rot, rot2, fan, sing, grind, lfo, water, slosh]) n.start();
    const apply = (tc = 0.15) => {
      const t = ctx.currentTime, on = Math.min(1, p.rpm / 300), f = p.rpm / 60 * (1 - 0.06 * p.load);   // pod obciążeniem obroty spadają (poślizg)
      hg.gain.setTargetAtTime(p.rpm > 2000 ? 0.05 + 0.03 * p.load : 0, t, 0.05);   // buczenie tylko przy zasilaniu (pełne obroty)
      rot.frequency.setTargetAtTime(Math.max(1, f), t, tc); rot2.frequency.setTargetAtTime(Math.max(1, f * 3), t, tc); rg.gain.setTargetAtTime(0.06 * on, t, tc);
      fbp.frequency.setTargetAtTime(200 + f * 14, t, tc); fg.gain.setTargetAtTime(0.09 * on * on, t, tc);
      sing.frequency.setTargetAtTime(600 + f * 52, t, tc); sg.gain.setTargetAtTime(0.008 * on * (1 - 0.5 * p.load), t, tc);
      gg.gain.setTargetAtTime(0.32 * p.load * on, t, 0.05); gbp.frequency.setTargetAtTime(2500 + 3500 * (f / 48), t, tc); lfo.frequency.setTargetAtTime(9 + f * 0.6, t, tc);
      wg.gain.setTargetAtTime(0.05 * p.water * (0.3 + 0.7 * on), t, tc); sl.gain.setTargetAtTime(0.12 * p.water * on, t, tc);
    };
    apply(0.001);
    return { set(q) { p = q; apply(); }, tick() {}, nodes: [hum, rot, rot2, fan, sing, grind, lfo, water, slosh] };
  },
  hum(ctx, out, p) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = gainN(ctx, 0), g2 = gainN(ctx, 0.3); o.type = 'sawtooth'; o2.type = 'sine';
    const lp = filt(ctx, 'lowpass', 500); o.connect(lp); lp.connect(g); o2.connect(g2); g2.connect(g); g.connect(out); o.start(); o2.start();
    return { set(q) { p = q; const t = ctx.currentTime; o.frequency.setTargetAtTime(p.freq * 2, t, 0.05); o2.frequency.setTargetAtTime(p.freq, t, 0.05); g.gain.setTargetAtTime(p.level * 0.12, t, 0.2); }, tick() {}, nodes: [o, o2] };
  },
};

export { LOOP };
