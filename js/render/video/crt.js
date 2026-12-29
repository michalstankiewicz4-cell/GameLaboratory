// Ekran kineskopowy (CRT): obraz rysowany na płótnie 2D (tekst, wykresy, tablica) i wyświetlany jak na kineskopie —
// luminofor (zielony P1, bursztynowy P3, biały P4 albo kolor RGB), linie skanowania, maska kolorów, poświata wokół jasnych
// miejsc, przyciemnione rogi, lekkie migotanie i szum, powidok (luminofor gaśnie powoli). Krzywiznę daje geometria
// ekranu (model monitora), tu — tylko obraz. Świeci sam (emisja), więc jasność nie zależy od światła w scenie.
//   const crt = createCrt({ w = 512, h = 384, phosphor = 'green' | 'amber' | 'white' | 'rgb', fps = 15 })
//   crt.draw((ctx, w, h, t) => { … }) — rysowanie treści (kolor treści: crt.ink, crt.dim; tło czarne); wołane co klatkę ekranu
//   crt.texture (tekstura do emissiveMap / map), crt.tick(t, dt), crt.setOn(b), crt.dispose()
//   crt.degauss(sekundy = 2.2) — rozmagnesowanie (jak w ProtoPort Michała): gasnące drgania i skos obrazu, rozjechane
//     kanały R i B, obrót barw, kolorowe plamy wirujące na ekranie; amplituda gaśnie jak (1 − postęp)^2,2.
//     Dźwięk gra model (zdarzenie 'degauss' — SfxKit)
//   PHOSPHORS — barwy luminoforów (do treści w kolorze: crt.ink)
import * as THREE from '../../../vendor/three/three.module.js';

export const PHOSPHORS = {
  green: { ink: '#7dff9a', dim: '#2f9a4c', glow: 'rgba(90,255,140,', name: 'P1 green', namePl: 'P1 zielony' },
  amber: { ink: '#ffc65a', dim: '#a8701e', glow: 'rgba(255,180,70,', name: 'P3 amber', namePl: 'P3 bursztynowy' },
  white: { ink: '#e8f0ff', dim: '#8a93a6', glow: 'rgba(220,230,255,', name: 'P4 white', namePl: 'P4 biały' },
  rgb: { ink: '#e8f0ff', dim: '#7f8aa0', glow: 'rgba(200,220,255,', name: 'colour', namePl: 'kolorowy' },
};

export function createCrt({ w = 512, h = 384, phosphor = 'green', fps = 15 } = {}) {
  const P = PHOSPHORS[phosphor] || PHOSPHORS.green;
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  const content = document.createElement('canvas'); content.width = w; content.height = h;
  const cx = content.getContext('2d');
  // nakładka: linie skanowania, maska i winieta — raz
  const over = document.createElement('canvas'); over.width = w; over.height = h;
  { const o = over.getContext('2d');
    for (let y = 0; y < h; y += 2) { o.fillStyle = 'rgba(0,0,0,0.38)'; o.fillRect(0, y + 1, w, 1); }
    if (phosphor === 'rgb') for (let x = 0; x < w; x += 3) { o.fillStyle = 'rgba(255,0,0,0.05)'; o.fillRect(x, 0, 1, h); o.fillStyle = 'rgba(0,255,0,0.05)'; o.fillRect(x + 1, 0, 1, h); o.fillStyle = 'rgba(0,0,255,0.05)'; o.fillRect(x + 2, 0, 1, h); }
    const v = o.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.56);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.75)'); o.fillStyle = v; o.fillRect(0, 0, w, h); }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  let drawFn = null, on = true, acc = 1, time = 0, warm = 1, dg = null;
  const tint = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; });
  function tinted(i, color) {   // jeden kanał treści (R albo B) — do rozjechania kolorów
    const c = tint[i], x = c.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); x.drawImage(content, 0, 0);
    x.globalCompositeOperation = 'multiply'; x.fillStyle = color; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(content, 0, 0);
    return c;
  }
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  function frame() {
    // powidok: poprzednia klatka gaśnie, nowa treść na wierzch z poświatą
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h);
    if (on && drawFn) {
      cx.clearRect(0, 0, w, h); cx.save(); try { drawFn(cx, w, h, time); } finally { cx.restore(); }
      let amp = 0, ds = 0;
      if (dg) { const pr = Math.min(1, (time - dg.t0) / dg.dur); amp = Math.pow(1 - pr, 2.2); ds = time - dg.t0; if (pr >= 1) dg = null; }
      ctx.save();
      if (amp > 0) {   // drgania, skos i rozciągnięcie obrazu (skala jak w ProtoPort, w pikselach płótna 512 szer.)
        const k = w / 512;
        ctx.translate(w / 2 + amp * 16 * k * Math.sin(ds * 38), h / 2 + amp * 7 * k * Math.sin(ds * 47 + 1));
        ctx.transform(1 + amp * 0.035 * Math.sin(ds * 23), 0, Math.tan(amp * 2.4 * Math.sin(ds * 29) * Math.PI / 180), 1, 0, 0);
        ctx.translate(-w / 2, -h / 2);
        ctx.filter = `hue-rotate(${amp * 200 * Math.sin(ds * 14)}deg) saturate(${1 + amp * 1.6}) brightness(${1 + amp * 0.25 * Math.sin(ds * 57)})`;
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.55 * warm; if (amp === 0) ctx.filter = 'blur(3px)'; ctx.drawImage(content, 0, 0);
      if (amp === 0) ctx.filter = 'none';
      ctx.globalAlpha = (0.92 + 0.08 * Math.sin(time * 61)) * warm;
      if (amp > 0) {   // kanały rozjeżdżają się: czerwony w jedną, niebieski w drugą stronę, zielony na miejscu
        const split = amp * 12 * (w / 512) * Math.sin(ds * 33);
        ctx.drawImage(tinted(0, '#ff0000'), split, amp * 3 * Math.sin(ds * 41));
        ctx.drawImage(tinted(1, '#0000ff'), -split, 0);
        ctx.drawImage(tinted(0, '#00ff00'), 0, 0);   // R + G + B z 'lighter' składają się z powrotem w obraz
      } else ctx.drawImage(content, 0, 0);
      ctx.restore();
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (amp > 0) {   // kolorowe plamy magnesowania, wirujące
        ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = amp * 0.85;
        ctx.translate(w / 2, h / 2); ctx.rotate(ds * 35 * Math.PI / 180); ctx.scale(1.3, 1.3); ctx.translate(-w / 2, -h / 2);
        for (const [x, y, r, c] of [[0.2, 0.3, 0.4, '255,0,80,0.75'], [0.8, 0.25, 0.38, '0,255,120,0.65'], [0.6, 0.8, 0.45, '40,80,255,0.75'], [0.15, 0.85, 0.3, '255,230,0,0.55']]) {
          const g = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w); g.addColorStop(0, `rgba(${c})`); g.addColorStop(0.7, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        }
        ctx.restore();
      }
      // szum i przesuwający się jaśniejszy pas (odświeżanie)
      const band = ((time * 0.35) % 1.3 - 0.15) * h;
      const g = ctx.createLinearGradient(0, band - 30, 0, band + 30); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, P.glow + '0.05)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, band - 30, w, 60);
      for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1); }
    }
    ctx.drawImage(over, 0, 0);
    texture.needsUpdate = true;
  }
  return {
    texture, canvas, ink: P.ink, dim: P.dim, phosphor,
    draw(fn) { drawFn = fn; acc = 1; },
    degauss(dur = 2.2) { if (!(Number.isFinite(dur) && dur > 0 && dur <= 10)) dur = 2.2; dg = { t0: time, dur }; acc = 1; },
    get degaussing() { return !!dg; },
    setOn(b) { on = !!b; warm = on ? 0.2 : 0; acc = 1; },
    get on() { return on; },
    tick(t, dt = 0.016) {
      time = t; acc += dt;
      if (dg && time - dg.t0 >= dg.dur) { dg = null; acc = 1; }   // koniec rozmagnesowania także bez treści i przy wyłączonym
      if (on && warm < 1) warm = Math.min(1, warm + dt * 0.6);   // kineskop rozgrzewa się ok. 1,5 s
      if (acc >= 1 / (dg ? Math.max(fps, 30) : fps)) { acc = 0; frame(); }
    },
    redraw() { acc = 1; },
    dispose() { texture.dispose(); },
  };
}

// pomocniki rysowania treści na ekranie: tekst o stałej szerokości, ramka, wykres
export const crtFont = (px) => `${px}px "IBM Plex Mono", "Courier New", monospace`;
export function crtText(ctx, lines, { x = 16, y = 24, px = 18, color = '#7dff9a', lh = 1.3 } = {}) {
  ctx.font = crtFont(px); ctx.fillStyle = color; ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * px * lh));
}
