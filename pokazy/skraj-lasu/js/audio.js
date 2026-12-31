// Dźwięk syntezowany na żywo. Każdy odgłos ma swoje miejsce w lesie (HRTF): ptak siedzi na konkretnym drzewie,
// świerszcz w konkretnej kępie, a to, co skrada się w liściach, naprawdę idzie po ściółce.
// Dzień: ptaki. Wieczór: ptaki milkną po kolei, grają świerszcze, potem i one cichną. Noc: głucha cisza i sowy.
import { rng, lerp, clamp, smooth } from './util.js';
export function makeAudio() {
  let C, out, noiseBuf, hum, rainG, crowns = [], bugs = [], brook = null, fly = null, r = rng(Date.now() & 65535), breathT = 0, muted = false, birds = [], owlT = 6, owlBack = null, stirT = 14, sneak = null, dripT = 0, now = null;
  const src = (loop = true) => { const s = C.createBufferSource(); s.buffer = noiseBuf; s.loop = loop; return s; };
  const filt = (type, f, q = 0.7) => { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const gain = v => { const g = C.createGain(); g.gain.value = v; return g; };
  // miejsce w świecie: ref = odległość, od której dźwięk zaczyna cichnąć
  const spot = (x, y, z, ref = 3, roll = 1) => { const p = C.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = roll; p.maxDistance = 400; p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; p.connect(out); return p; };
  const live = () => C && C.state === 'running';
  function start() {
    if (C) return C.resume(); C = new (window.AudioContext || window.webkitAudioContext)(); out = gain(muted ? 0 : 0.8);
    const comp = C.createDynamicsCompressor(), lo = filt('highpass', 110), hi = filt('lowpass', 7600); out.connect(lo).connect(hi).connect(comp).connect(C.destination); // wąskie pasmo mikrofonu kamery
    noiseBuf = C.createBuffer(1, C.sampleRate * 3, C.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const hs = src(); hum = gain(0.004); hs.connect(filt('highpass', 3000)).connect(hum).connect(out); hs.start();
    const rs = src(); rainG = gain(0); rs.connect(filt('highpass', 900)).connect(filt('lowpass', 6000)).connect(rainG).connect(out); rs.start();
    // szum czterech koron wokół gracza
    for (let i = 0; i < 4; i++) { const s = src(), f = filt('bandpass', 700, 0.4), g = gain(0), p = spot(0, 12, 0, 9, 0.7); s.connect(f).connect(g).connect(p); s.start(0, i * 0.7); crowns.push({ f, g, p, ph: r() * 6, x: 1e6, z: 0 }); }
    { const s = src(), g = gain(0), p = spot(0, 0, 0, 2.2, 1.1), a = filt('bandpass', 900, 0.5), b = filt('bandpass', 2300, 1.2); s.connect(a).connect(g); s.connect(b).connect(g); g.connect(p); s.start(); brook = { g, p, wait: 0 }; } // rzeczka: szmer z najbliższego miejsca nurtu
    // świerszcze: każdy ma swój ton, tempo i godzinę, o której milknie
    for (let i = 0; i < 7; i++) { const o = C.createOscillator(), g = gain(0), p = spot(0, 0, 0, 1.6, 1.05); o.frequency.value = r.range(4150, 5100); o.connect(g).connect(p); o.start(); bugs.push({ o, g, p, x: 1e6, z: 0, next: 0, rate: r.range(0.42, 0.72), n: 2 + (r() * 3 | 0), from: r.range(17.2, 19.6), to: r.range(21.2, 23.3), v: r.range(0.6, 1) }); }
  }
  const burst = (type, f, q, len, vol, when = 0, to = out) => { const s = src(false), b = filt(type, f, q), g = C.createGain(), t = C.currentTime + when; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b).connect(g).connect(to); s.start(t, r() * 2, len + 0.05); };
  const tone = (to, t, len, f0, f1, vol, type = 'sine', att = 0.25) => { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * att); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(to); o.start(t); o.stop(t + len + 0.03); return o; };
  const tree = (e, a, b) => { let best = null; for (let i = 0; i < 14; i++) { const t = r.pick(e.trees); if (!t) return null; const d = Math.hypot(t.x - e.x, t.z - e.z); if (d > a && d < b && t.hit) { best = t; break; } } return best; };

  // --- ptaki: gatunek milknie o swojej porze ---
  const SONG = [[3900, 4, 0.12, 1.7, 1.25, 18.4], [5200, 9, 0.05, 1.5, 0.72, 17.6], [1050, 2, 0.32, 2.1, 0.97, 19.0], [2900, 6, 0.09, 1.35, 1.4, 19.6]]; // ton, sylaby, długość, odstęp, zjazd, pora milknięcia
  function sing(b) {
    const [f0, n, L, gap, slide] = SONG[b.k], p = spot(b.x, b.y, b.z, 5, 0.9), t0 = C.currentTime + 0.05, del = C.createDelay(1), fb = gain(0.22), g0 = gain(b.v); del.delayTime.value = 0.13; g0.connect(p); g0.connect(del).connect(fb).connect(p);
    for (let i = 0; i < n; i++) { const f = f0 * b.f * (b.k === 2 ? (i ? 0.8 : 1) : r.range(0.86, 1.16)); tone(g0, t0 + i * L * gap, L, f, f * slide, 1); }
  }
  // --- puszczyk: długie „huu”, przerwa, urywane „hu” i drżące „huuuu”; samica odpowiada „ku-wit” ---
  function owl(e, x, y, z, reply) {
    const p = spot(x, y, z, 9, 0.75), t = C.currentTime + 0.05, h = (a, len, f, v, trem) => { const g = gain(1); if (trem) { const l = C.createOscillator(), lg = gain(0.35); l.frequency.value = 7.5; l.connect(lg).connect(g.gain); l.start(t + a); l.stop(t + a + len); } g.connect(p); tone(g, t + a, len, f, f * 0.94, v, 'sine', 0.18); tone(g, t + a, len, f * 2, f * 1.88, v * 0.09, 'sine', 0.2); burst('bandpass', f * 1.1, 3, len, v * 0.12, 0.05 + a, p); };
    if (reply) { tone(p, t, 0.13, 900, 1250, 0.22, 'triangle'); tone(p, t + 0.17, 0.26, 1500, 1050, 0.26, 'triangle'); } else { h(0, 0.85, 400, 0.42); h(3.1, 0.16, 385, 0.24); h(3.5, 0.14, 385, 0.22); h(3.8, 1.35, 415, 0.44, true); }
  }
  // trzepot: skrzydła zrywają się z gałęzi i lecą na inne drzewo
  function flutter(a, b) {
    const p = spot(a.x, a.y + 5, a.z, 3.5, 0.9), t = C.currentTime + 0.05, L = clamp(Math.hypot(a.x - b.x, a.z - b.z) / 7, 0.9, 2.6), n = Math.round(L * 11); for (const [k, u, v] of [['positionX', a.x, b.x], ['positionY', a.y + 5, b.y + 7], ['positionZ', a.z, b.z]]) { p[k].setValueAtTime(u, t); p[k].linearRampToValueAtTime(v, t + L); }
    for (let i = 0; i < n; i++) { const u = i / n; burst('bandpass', r.range(500, 900), 0.8, 0.075, 0.55 * (1 - u * 0.5), 0.05 + u * L * (0.85 + u * 0.15), p); burst('highpass', 2600, 0.6, 0.03, 0.10 * (1 - u), 0.05 + u * L, p); } for (let i = 0; i < 6; i++) burst('bandpass', r.range(1800, 4200), 1.5, 0.05, 0.16, r() * 0.25, p);
  }
  // jeden ostrożny krok w suchych liściach
  function pad(x, y, z, v) { const p = spot(x, y, z, 2.2, 0.95); burst('lowpass', 170, 1, 0.12, 0.24 * v, 0, p); for (let i = 0; i < 5; i++) burst('bandpass', r.range(1500, 4600), 1.3, r.range(0.03, 0.11), r.range(0.12, 0.34) * v, i * 0.05 + r() * 0.06, p); if (r() < 0.12) burst('bandpass', 1500, 6, 0.03, 0.9 * v, 0.1, p); }

  return {
    start, toggle() { muted = !muted; if (out) out.gain.value = muted ? 0 : 0.8; return muted; },
    step(k, forest, wear, kind) {
      if (!C) return; if (kind === 'deski') { burst('lowpass', 210, 4, 0.16, 1.1 * k); burst('bandpass', r.range(380, 620), 5, 0.09, 0.45 * k); if (r() < 0.3) burst('bandpass', r.range(700, 1000), 14, 0.22, 0.28 * k, 0.05); return; }
      if (kind === 'woda') { burst('bandpass', r.range(500, 800), 0.8, 0.28, 0.55 * k); burst('highpass', 2200, 0.6, 0.2, 0.16 * k, 0.03); for (let i = 0; i < 4; i++) tone(out, C.currentTime + 0.08 + r() * 0.2, 0.05, r.range(350, 700), r.range(800, 1500), 0.05 * k); return; }
      const wet = now?.wet || 0; burst('lowpass', 150, 1, 0.13, 0.55 * k); // ciężar ciała
      const dirt = Math.min(1, wear * 1.4);
      if (forest > 0.4) for (let i = 0; i < 5 - dirt * 3; i++) burst('bandpass', r.range(1500, 4200) * (1 - wet * 0.4), 1.2, r.range(0.03, 0.09), r.range(0.06, 0.2) * k * (1 - dirt * 0.6), r() * 0.12); else burst('bandpass', r.range(1900, 2600), 0.6, 0.24, 0.12 * k * (1 - dirt * 0.7));
      if (dirt > 0.3) burst('bandpass', r.range(700, 1100), 0.9, 0.11, 0.22 * k * dirt); if (wet > 0.4) burst('bandpass', 520, 2.5, 0.14, 0.3 * k * wet, 0.03); burst('bandpass', 2600, 0.8, 0.16, 0.022 + 0.03 * k, 0.05); // szelest odzieży
    },
    shutter() { if (!live()) return; burst('highpass', 3200, 0.8, 0.03, 0.5); burst('bandpass', 1500, 3, 0.05, 0.45, 0.055); }, // migawka
    // silniki drona: cztery rozstrojone tony i szum
    drone(x, y, z, p) { if (!C) return; if (x == null) { if (fly) fly.g.gain.value *= 0.8; return; } if (!fly) { const g = gain(0), q = spot(x, y, z, 4, 1), f = filt('lowpass', 1500, 0.8); for (const k of [176, 183, 201, 208]) { const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = k; o.connect(f); o.start(); } const n = src(), nf = filt('bandpass', 2100, 0.7), ng = gain(0.35); n.connect(nf).connect(ng).connect(g); n.start(); f.connect(g).connect(q); fly = { g, q }; } fly.q.positionX.value = x; fly.q.positionY.value = y; fly.q.positionZ.value = z; fly.g.gain.value += (0.085 * p - fly.g.gain.value) * 0.1; },
    rustle(x, y, z, v) { if (live() && now && Math.hypot(x - now.x, z - now.z) < 45) pad(x, y, z, v); }, // łapy lisa w liściach
    bark(kind, x, y, z) { // skrzypienie napinanej kory
      if (!live()) return; const t = C.currentTime, p = spot(x, y, z, 3, 1);
      const crack = (a, f, v) => { const s = src(false), b = filt('bandpass', f, 9), g = C.createGain(); g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(0.0001, a + 0.035); s.connect(b).connect(g).connect(p); s.start(a, r() * 2, 0.05); };
      const creak = (len, f0, f1, v) => { let a = 0; while (a < len) { const u = a / len; crack(t + a, lerp(f0, f1, u) * r.range(0.8, 1.25), v * Math.sin(u * 3) * r.range(0.5, 1.2)); a += r.range(0.011, 0.05) * (1.4 - Math.sin(u * 3)); } };
      if (kind === 'in') creak(3.4, 240, 620, 1.3); else if (kind === 'out') creak(1.8, 600, 220, 1.2); else if (kind === 'creak') creak(0.7, 380, 700, 0.8);
    },
    slime(kind, x, y, z) { // mokre plaśnięcie, cmoknięcie przy odbiciu, bulgot przy dotknięciu
      if (!live()) return; const t = C.currentTime, p = spot(x, y, z, 3, 1);
      const wet = (type, f0, f1, q, len, v, d = 0) => { const s = src(false), b = filt(type, f0, q), g = C.createGain(); b.frequency.setValueAtTime(f0, t + d); b.frequency.exponentialRampToValueAtTime(f1, t + d + len); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(v, t + d + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d + len); s.connect(b).connect(g).connect(p); s.start(t + d, r() * 2, len + 0.05); };
      const blob = (f0, f1, len, v, d = 0) => { const o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(f0, t + d); o.frequency.exponentialRampToValueAtTime(f1, t + d + len); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(v, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d + len); o.connect(g).connect(p); o.start(t + d); o.stop(t + d + len + 0.03); };
      if (kind === 'land') { wet('lowpass', 900, 180, 1, 0.24, 1.0); wet('bandpass', 1900, 420, 3, 0.17, 0.7, 0.015); blob(150, 52, 0.26, 0.6); for (let i = 0; i < 4; i++) blob(r.range(240, 420), r.range(480, 900), 0.05, 0.10, 0.12 + i * r.range(0.05, 0.09)); }
      else if (kind === 'jump') { wet('bandpass', 380, 2100, 5, 0.15, 0.55); blob(110, 330, 0.16, 0.28); }
      else for (let i = 0; i < 3; i++) blob(r.range(180, 260), r.range(420, 640), 0.08, 0.22, i * 0.07);
    },
    // e = gdzie jest i dokąd patrzy słuchacz, która godzina, pogoda i drzewa wokół
    update(dt, e) {
      now = e; if (!C) return; const L = C.listener, fx = -Math.sin(e.yaw) * Math.cos(e.pitch), fz = -Math.cos(e.yaw) * Math.cos(e.pitch), t = C.currentTime, H = e.hour;
      if (L.positionX) { L.positionX.value = e.x; L.positionY.value = e.y; L.positionZ.value = e.z; L.forwardX.value = fx; L.forwardY.value = Math.sin(e.pitch); L.forwardZ.value = fz; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; } else { L.setPosition(e.x, e.y, e.z); L.setOrientation(fx, Math.sin(e.pitch), fz, 0, 1, 0); }
      const late = H < 12 ? H + 24 : H, night = smooth(21.4, 23.2, late) * smooth(28.3, 27.2, late), calm = lerp(1, 0.07, night * (1 - smooth(0.9, 1.4, e.wind))); // nocą powietrze stoi
      hum.gain.value = 0.004 * lerp(1, 0.15, night); rainG.gain.value = 0.11 * e.rain * lerp(1, 0.75, e.forest);
      for (const c of crowns) {
        if (Math.hypot(c.x - e.x, c.z - e.z) > 26) { const q = tree(e, 5, 20) || { x: e.x + r.range(-15, 15), y: e.gy, z: e.z + r.range(-15, 15) }; c.x = q.x; c.z = q.z; c.p.positionX.value = q.x; c.p.positionY.value = q.y + 9; c.p.positionZ.value = q.z; }
        const g = 0.5 + 0.5 * Math.sin(e.t * 0.23 + c.ph) * Math.sin(e.t * 0.11 + 2 + c.ph * 2); c.g.gain.value = lerp(0.02, 0.085, g) * lerp(0.6, 1.2, e.forest) * calm * lerp(0.6, 2.2, clamp(e.wind / 1.5)); c.f.frequency.value = lerp(420, 1000, g);
      }
      brook.g.gain.value += ((e.brook ? 0.16 + 0.05 * Math.sin(e.t * 3.1) * Math.sin(e.t * 1.7) : 0) - brook.g.gain.value) * Math.min(1, dt * 3); if (e.brook) { brook.p.positionX.value = e.brook[0]; brook.p.positionY.value = e.gy - 0.3; brook.p.positionZ.value = e.brook[1]; }
      // świerszcze
      for (const b of bugs) {
        if (Math.hypot(b.x - e.x, b.z - e.z) > 24) { const a = r() * 6.283, d = r.range(5, 20); b.x = e.x + Math.cos(a) * d; b.z = e.z + Math.sin(a) * d; b.p.positionX.value = b.x; b.p.positionY.value = e.gy + 0.1; b.p.positionZ.value = b.z; }
        const on = smooth(b.from, b.from + 0.7, late) * smooth(b.to, b.to - 1.3, late) + (H > 10 && H < 17 && e.forest < 0.3 ? 0.18 : 0), near = Math.hypot(b.x - e.x, b.z - e.z) < 2.2;
        if (t > b.next && on * (1 - e.rain * 1.6) > 0.03 && !near) { const T0 = Math.max(t, b.next) + 0.02, v = 0.30 * b.v * on * (1 - e.rain); for (let i = 0; i < b.n; i++) { const a = T0 + i * 0.042; b.g.gain.setValueAtTime(0, a); b.g.gain.linearRampToValueAtTime(v, a + 0.009); b.g.gain.linearRampToValueAtTime(0, a + 0.03); } b.next = T0 + b.rate * lerp(1.7, 1, on) * r.range(0.95, 1.06); } else if (near) b.next = t + 2.5; // podejdziesz: cichnie
      }
      if (!live()) return;
      // ptaki
      const dawn = H > 3.8 && H < 12; birds = birds.filter(b => { if ((b.next -= dt) < 0) { sing(b); b.next = r.range(2.2, 6.5); b.left--; } return b.left > 0 && Math.hypot(b.x - e.x, b.z - e.z) < 70; });
      if (birds.length < 3 && H > 4 && H < 19.8 && r() < dt * 0.4 * (1 - e.rain) * (dawn ? 1.5 : 1) * lerp(1, 0.45, e.dread)) { const k = r() * 4 | 0, q = tree(e, 8, 45); if (q && (dawn || H < SONG[k][5] - r() * 0.8)) birds.push({ k, x: q.x, y: q.y + r.range(5, 13), z: q.z, f: r.range(0.92, 1.1), v: r.range(0.12, 0.3), left: 2 + (r() * 5 | 0), next: r() * 2 }); }
      // sowy, z odpowiedzią z innej strony
      if (night > 0.35 && (owlT -= dt) < 0) { owlT = r.range(13, 32); const q = tree(e, 18, 60), w = tree(e, 25, 70); if (q) owl(e, q.x, q.y + 9, q.z, false); if (w && w !== q && r() < 0.5) owlBack = [r.range(5.5, 8), w]; }
      if (owlBack && (owlBack[0] -= dt) < 0) { const w = owlBack[1]; owl(e, w.x, w.y + 8, w.z, true); owlBack = null; }
      // coś się rusza: trzepot skrzydeł albo skradanie w liściach, nocą i w głębi częściej
      if (!sneak && e.forest > 0.7 && (stirT -= dt) < 0) {
        stirT = r.range(16, 40) * lerp(1, 0.6, Math.max(night, e.dread)); const eve = Math.max(night, e.dread, smooth(18, 20, late) * 0.7);
        if (r() < 0.42) { const a = tree(e, 5, 22), b = tree(e, 12, 40); if (a && b && a !== b) flutter(a, b); }
        else if (r() < 0.25 + eve) { const a = e.yaw + Math.PI + r.range(-1.3, 1.3), d = r.range(9, 15); sneak = { x: e.x - Math.sin(a) * d, z: e.z - Math.cos(a) * d, left: 5 + (r() * 9 | 0), next: 0, side: r() < 0.5 ? 1 : -1 }; }
      }
      if (sneak && (sneak.next -= dt) < 0) { // idzie, kiedy idziesz; zamiera, kiedy na nie spojrzysz
        const dx = sneak.x - e.x, dz = sneak.z - e.z, d = Math.hypot(dx, dz) || 1, seen = (-Math.sin(e.yaw) * dx - Math.cos(e.yaw) * dz) / d > 0.45;
        if (seen) { sneak.next = 1.2; if (r() < 0.35) sneak = null; }
        else { const k = d > 9 ? 0.75 : d < 6 ? -0.5 : 0.15; sneak.x += (-dx / d * k + dz / d * sneak.side * 0.45) + r.range(-0.1, 0.1); sneak.z += (-dz / d * k - dx / d * sneak.side * 0.45) + r.range(-0.1, 0.1); pad(sneak.x, e.gy, sneak.z, r.range(0.6, 1) * (1 - e.wet * 0.45)); sneak.next = r() < 0.16 ? r.range(1.6, 3.4) : r.range(0.55, 0.95); if (--sneak.left <= 0 || d > 26) sneak = null; }
      }
      // krople z liści
      if (e.wet > 0.15 && (dripT -= dt) < 0) { dripT = r.range(0.05, 0.5) / (0.15 + e.rain + e.wet * 0.3); const a = r() * 6.283, d = r.range(1.5, 9), p = spot(e.x + Math.cos(a) * d, e.gy + r.range(0.1, 2.5), e.z + Math.sin(a) * d, 1.6, 1.1); if (r() < 0.6) burst('bandpass', r.range(1800, 4200), 5, 0.03, 0.5, 0, p); else tone(p, C.currentTime + 0.01, 0.045, r.range(700, 1100), r.range(1300, 2100), 0.16); }
      if (e.thunder) { const { a, d, delay } = e.thunder, q = clamp(700 / d, 0.4, 1.7), p = spot(e.x + Math.cos(a) * 60, e.gy + 50, e.z + Math.sin(a) * 60, 60, 0.5); if (d < 700) burst('bandpass', 1600, 0.5, 0.35, 1.2 * q, delay, p); for (let i = 0; i < 9; i++) burst('lowpass', lerp(420, 120, i / 9) * r.range(0.8, 1.2), 0.8, r.range(0.7, 1.9), 1.5 * q * (1 - i / 11), delay + i * r.range(0.18, 0.42), p); }
      if (e.breath > 0.15 && (breathT -= dt) < 0) { burst('bandpass', 1500, 1, 0.38, 0.05 * e.breath); burst('bandpass', 850, 1, 0.5, 0.06 * e.breath, 0.45); breathT = 1.3; }
    },
  };
}
