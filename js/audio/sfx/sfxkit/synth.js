// SfxKit: składniki syntezy — szum, filtry, wybuch szumu, tony, składowe nieharmoniczne, odległość
/* ---------------- pomocnicze ---------------- */
const bufs = new WeakMap();
function buffers(ctx) {
  let b = bufs.get(ctx); if (b) return b;
  const mk = (sec, f) => { const x = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = x.getChannelData(0); f(d); return x; };
  b = {
    white: mk(3, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }),
    brown: mk(6, (d) => { let v = 0; for (let i = 0; i < d.length; i++) { v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.5; } }),
    pink: mk(6, (d) => { let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; } }),
  };
  bufs.set(ctx, b); return b;
}
const gainN = (ctx, v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
const filt = (ctx, type, f, q) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; return b; };
function src(ctx, kind = 'white', loop = false) { const s = ctx.createBufferSource(); s.buffer = buffers(ctx)[kind]; s.loop = loop; return s; }
// wybuch szumu przez filtr z obwiednią (Battle: burst)
function burst(ctx, out, t, { freq = 400, q = 0.7, dur = 0.5, gain = 0.5, type = 'lowpass', attack = 0.005, sweep = 0, kind = 'white', rate = null }) {
  const s = src(ctx, kind); s.playbackRate.value = rate ?? 0.6 + Math.random() * 0.3;
  const f = filt(ctx, type, freq, q); f.frequency.setValueAtTime(freq, t);
  if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(30, freq * sweep), t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
}
function tone(ctx, out, t, freq, dur, gain, type = 'triangle', to = null) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
// składowe nieharmoniczne uderzenia (aTrain: partials) — s = siła 0…1 odsłania wyższe składowe i podnosi ton
function partials(ctx, out, t, list, amp, det, s) {
  list.forEach(([f, a0, dec], i) => {
    const a = a0 * Math.pow(s, 0.45 * i), dd = dec * (0.7 + 0.6 * s);
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * (1 + 0.04 * s) * (1 + (Math.random() - 0.5) * det);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp * a + 1e-5, t + 0.004 - 0.003 * s); g.gain.exponentialRampToValueAtTime(1e-4, t + dd);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dd + 0.02);
  });
}
function noiseHit(ctx, out, t, f, q, dur, amp, type = 'bandpass') {
  const s = src(ctx), fl = filt(ctx, type, f, q), g = ctx.createGain();
  g.gain.setValueAtTime(Math.max(1e-4, amp), t); g.gain.exponentialRampToValueAtTime(1e-4, t + dur);
  s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.02);
}
// odległość: przytłumienie wysokich i ciszej (wspólne dla wybuchu, strzału, grzmotu)
function far(ctx, out, d) { const lp = filt(ctx, 'lowpass', 16000 * Math.pow(0.06, d)), g = gainN(ctx, 1 - d * 0.6); lp.connect(g); g.connect(out); return lp; }

export { burst, far, filt, gainN, noiseHit, partials, src, tone };
