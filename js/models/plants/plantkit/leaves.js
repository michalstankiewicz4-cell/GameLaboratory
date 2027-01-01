// PlantKit: foliage cards drawn on canvases, one drawing per kind of leaf
import { lcg as rng } from '../../../core/rng.js';
import { cnv, hsl, stroke, tex } from './canvas.js';

// Foliage cards: v (the canvas y, top = 0) runs along the twig from its base (bottom of the canvas) to its tip (top).
const LEAF_DRAW = {
  spruce(g, W, H, r) {                                                  // a hanging spray: twig, side twigs, dense short needles
    const twig = (x0, y0, x1, y1, n) => {
      stroke(g, x0, y0, x1, y1, 3, '#3b2a1c');
      for (let i = 0; i < n; i++) {
        const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, a = Math.atan2(y1 - y0, x1 - x0);
        for (const s of [-1, 1]) for (let q = 0; q < 2; q++) {
          const b = a + s * (0.8 + r() * 0.9), L = 14 + r() * 12;
          stroke(g, x, y, x + Math.cos(b) * L, y + Math.sin(b) * L, 4, hsl(105 + r() * 25, 30 + r() * 15, 12 + r() * 12));
        }
      }
    };
    for (let k = 0; k < 3; k++) {
      const x = W * (0.3 + 0.2 * k), sway = (r() - 0.5) * 60;
      twig(x, H * 0.98, x + sway, H * 0.05, 120);
      for (let j = 1; j < 12; j++) { const y = H * (0.97 - j * 0.075), s = j % 2 ? 1 : -1, wd = (60 + r() * 50) * (1 - j / 14); twig(x + sway * (1 - y / H), y, x + sway * (1 - y / H) + s * wd, y - 50 - r() * 40, 30); }
    }
  },
  pine(g, W, H, r) {                                                    // tufts of long needles in pairs at the twig ends
    for (let k = 0; k < 14; k++) {
      const x = W * (0.15 + r() * 0.7), y = H * (0.12 + r() * 0.72);
      stroke(g, W / 2, H, x, y, 5, '#4a3524');
      for (let i = 0; i < 90; i++) {
        const a = -Math.PI / 2 + (r() - 0.5) * 3.0, L = 36 + r() * 46;
        stroke(g, x, y, x + Math.cos(a) * L, y + Math.sin(a) * L * 0.9, 3.2, hsl(110 + r() * 25, 26 + r() * 12, 16 + r() * 14));
      }
    }
  },
  birch(g, W, H, r) {                                                   // hanging twigs with small ovate leaves
    for (let k = 0; k < 11; k++) {
      let x = W * (0.06 + k * 0.088 + (r() - 0.5) * 0.04), y = H * (0.02 + r() * 0.1);
      const n = 24 - Math.floor(r() * 8);
      for (let s = 0; s < n; s++) {
        const nx = x + (r() - 0.5) * 12, ny = y + H / 26;
        stroke(g, x, y, nx, ny, 1.6, '#3a3128'); x = nx; y = ny;
        for (const side of [-1, 1]) for (let q = 0; q < 2; q++) {
          g.save(); g.translate(x + side * (8 + q * 7), y + 4 + q * 6); g.rotate(side * 0.6 + (r() - 0.5) * 0.8);
          g.fillStyle = hsl(78 + r() * 22, 40 + r() * 20, 24 + r() * 18); g.beginPath(); g.ellipse(0, 0, 8, 12, 0, 0, 7); g.fill(); g.restore();
        }
      }
    }
  },
  oak(g, W, H, r) {                                                     // clusters of lobed leaves
    for (let i = 0; i < 420; i++) {
      const x = W * (0.06 + r() * 0.88), y = H * (0.06 + r() * 0.88), a = r() * 6.28, L = 26 + r() * 16;
      const dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.46) ** 2) continue;
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = hsl(80 + r() * 20, 30 + r() * 18, 18 + r() * 14);
      for (let l = 0; l < 4; l++) { g.beginPath(); g.ellipse(0, -L * 0.45 + l * L * 0.3, L * (0.22 + 0.06 * (l % 2)), L * 0.2, 0, 0, 7); g.fill(); }
      g.beginPath(); g.ellipse(0, 0, L * 0.18, L * 0.62, 0, 0, 7); g.fill(); g.restore();
    }
  },
  acacia(g, W, H, r) {                                                  // feathery twigs of tiny leaflets
    for (let k = 0; k < 34; k++) {
      const x0 = W * (0.1 + r() * 0.8), y0 = H * (0.1 + r() * 0.8), a = r() * 6.28, L = 70 + r() * 70;
      for (let i = 0; i < 24; i++) {
        const t = i / 24, x = x0 + Math.cos(a) * L * t, y = y0 + Math.sin(a) * L * t;
        for (const s of [-1, 1]) for (let q = 1; q <= 2; q++) { g.fillStyle = hsl(70 + r() * 20, 25 + r() * 15, 22 + r() * 14); g.beginPath(); g.ellipse(x + Math.cos(a + s * 1.57) * 6 * q, y + Math.sin(a + s * 1.57) * 6 * q, 5, 3.5, a, 0, 7); g.fill(); }
      }
    }
  },
  juniper(g, W, H, r) {
    for (let i = 0; i < 2600; i++) {
      const x = W * (0.05 + r() * 0.9), y = H * (0.05 + r() * 0.9), dx = x - W / 2, dy = y - H / 2;
      if (dx * dx + dy * dy > (W * 0.47) ** 2) continue;
      const a = r() * 6.28, L = 10 + r() * 10;
      stroke(g, x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, 3.4, hsl(130 + r() * 30, 14 + r() * 14, 22 + r() * 14));
    }
  },
  saltbush(g, W, H, r) {
    for (let i = 0; i < 1500; i++) {
      const x = W * (0.05 + r() * 0.9), y = H * (0.05 + r() * 0.9), dx = x - W / 2, dy = y - H / 2;
      if (dx * dx + dy * dy > (W * 0.46) ** 2) continue;
      g.fillStyle = hsl(85 + r() * 25, 10 + r() * 10, 42 + r() * 16); g.beginPath(); g.ellipse(x, y, 4 + r() * 3, 3 + r() * 2, r() * 3, 0, 7); g.fill();
    }
  },
  hazel(g, W, H, r) {                                                   // sprays of round, toothed leaves
    for (let i = 0; i < 230; i++) {
      const x = W * (0.08 + r() * 0.84), y = H * (0.08 + r() * 0.84), L = 22 + r() * 14, dx = W / 2 - x, dy = H / 2 - y;
      if (dx * dx + dy * dy > (W * 0.45) ** 2) continue;
      g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = hsl(82 + r() * 18, 36 + r() * 16, 20 + r() * 16);
      g.beginPath(); for (let a = 0; a <= 6.3; a += 0.25) { const rr = L * (0.5 + 0.06 * (Math.round(a * 4) % 2)) * (1 - 0.25 * Math.max(0, Math.sin(a))); g.lineTo(Math.cos(a) * rr * 0.9, Math.sin(a) * rr); } g.fill();
      g.strokeStyle = hsl(80, 30, 32, 0.6); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, L * 0.5); g.lineTo(0, -L * 0.45); g.stroke(); g.restore();
    }
  },
  hawthorn(g, W, H, r) {                                                // small lobed leaves, twigs with thorns, a few dark red haws
    for (let k = 0; k < 18; k++) { const x = W * (0.1 + r() * 0.8), y = H * (0.1 + r() * 0.8), a = r() * 6.28; stroke(g, x, y, x + Math.cos(a) * 60, y + Math.sin(a) * 60, 2.4, '#3b3029'); }
    for (let i = 0; i < 520; i++) {
      const x = W * (0.06 + r() * 0.88), y = H * (0.06 + r() * 0.88), dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.46) ** 2) continue;
      const L = 11 + r() * 7; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = hsl(90 + r() * 25, 32 + r() * 18, 18 + r() * 14);
      for (const [ox, oy, s] of [[0, -L * 0.45, 0.32], [-L * 0.3, -L * 0.1, 0.28], [L * 0.3, -L * 0.1, 0.28], [-L * 0.22, L * 0.25, 0.24], [L * 0.22, L * 0.25, 0.24]]) { g.beginPath(); g.ellipse(ox, oy, L * s, L * s * 0.8, 0, 0, 7); g.fill(); }
      g.restore();
    }
    for (let i = 0; i < 46; i++) { const x = W * (0.15 + r() * 0.7), y = H * (0.15 + r() * 0.7); g.fillStyle = hsl(355 + r() * 8, 65, 26 + r() * 10); g.beginPath(); g.arc(x, y, 4 + r() * 2, 0, 7); g.fill(); }
  },
  blackthorn(g, W, H, r) {                                              // dark spiny twigs, small oval leaves, blue-black sloes
    for (let k = 0; k < 26; k++) { let x = W * (0.1 + r() * 0.8), y = H * (0.1 + r() * 0.8); for (let s = 0; s < 4; s++) { const a = r() * 6.28, nx = x + Math.cos(a) * 34, ny = y + Math.sin(a) * 34; stroke(g, x, y, nx, ny, 2.6, '#241c1a'); stroke(g, nx, ny, nx + Math.cos(a + 0.9) * 12, ny + Math.sin(a + 0.9) * 12, 1.4, '#241c1a'); x = nx; y = ny; } }
    for (let i = 0; i < 700; i++) {
      const x = W * (0.06 + r() * 0.88), y = H * (0.06 + r() * 0.88), dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.46) ** 2) continue;
      g.fillStyle = hsl(85 + r() * 25, 28 + r() * 16, 17 + r() * 12); g.beginPath(); g.ellipse(x, y, 4 + r() * 3, 8 + r() * 4, r() * 6.28, 0, 7); g.fill();
    }
    for (let i = 0; i < 40; i++) { const x = W * (0.15 + r() * 0.7), y = H * (0.15 + r() * 0.7); g.fillStyle = hsl(235 + r() * 15, 25, 22 + r() * 8); g.beginPath(); g.arc(x, y, 5 + r() * 2, 0, 7); g.fill(); g.fillStyle = 'rgba(190,200,220,0.35)'; g.beginPath(); g.arc(x - 1.5, y - 1.5, 2.5, 0, 7); g.fill(); }
  },
  blueberry(g, W, H, r) {                                               // green angled stems, small bright oval leaves, a few dark blue berries
    for (let k = 0; k < 40; k++) { const x = W * (0.1 + r() * 0.8), y = H * (0.1 + r() * 0.8), a = r() * 6.28; stroke(g, x, y, x + Math.cos(a) * 40, y + Math.sin(a) * 40, 2, hsl(100, 40, 28)); }
    for (let i = 0; i < 900; i++) {
      const x = W * (0.06 + r() * 0.88), y = H * (0.06 + r() * 0.88), dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.46) ** 2) continue;
      g.fillStyle = hsl(95 + r() * 20, 45 + r() * 15, 26 + r() * 14); g.beginPath(); g.ellipse(x, y, 4 + r() * 2, 7 + r() * 3, r() * 6.28, 0, 7); g.fill();
    }
    for (let i = 0; i < 60; i++) { const x = W * (0.12 + r() * 0.76), y = H * (0.12 + r() * 0.76); g.fillStyle = hsl(232 + r() * 12, 35, 18 + r() * 8); g.beginPath(); g.arc(x, y, 3.5 + r() * 1.5, 0, 7); g.fill(); }
  },
  heather(g, W, H, r) {                                                 // fine scale-leaved shoots, pale purple flower spikes at the tips
    for (let k = 0; k < 120; k++) {
      const x = W * (0.08 + r() * 0.84), y0 = H * (0.95 - r() * 0.15), y1 = H * (0.1 + r() * 0.4), sway = (r() - 0.5) * 40;
      for (let i = 0; i < 26; i++) { const t = i / 26, xx = x + sway * t, yy = y0 + (y1 - y0) * t; stroke(g, xx, yy, xx + (r() - 0.5) * 10, yy - 6, 2.4, hsl(110 + r() * 30, 22 + r() * 14, 16 + r() * 12)); }
      for (let i = 0; i < 9; i++) { const t = 0.75 + i / 36, xx = x + sway * t, yy = y0 + (y1 - y0) * t; g.fillStyle = hsl(300 + r() * 20, 30 + r() * 20, 48 + r() * 14); g.beginPath(); g.arc(xx + (r() - 0.5) * 6, yy, 2.6, 0, 7); g.fill(); }
    }
  },
  fern(g, W, H, r) {                                                    // one bipinnate frond: rachis up the middle, pinnae with pinnules
    const cx = W / 2; stroke(g, cx, H, cx, H * 0.02, 4, '#5b6b30');
    for (let y = H * 0.9; y > H * 0.04; y -= 18) {
      const t = 1 - y / H, L = W * 0.46 * Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.92) + 6;
      for (const s of [-1, 1]) {
        const ex = cx + s * L, ey = y - L * 0.35; stroke(g, cx, y, ex, ey, 2.2, '#56682e');
        for (let q = 0.12; q < 1; q += 0.09) { const px = cx + (ex - cx) * q, py = y + (ey - y) * q, pl = (1 - q) * 14 + 4; for (const s2 of [-1, 1]) { g.fillStyle = hsl(85 + r() * 20, 40 + r() * 15, 24 + r() * 12); g.beginPath(); g.ellipse(px, py + s2 * pl * 0.5, 3, pl * 0.55, s * 0.4, 0, 7); g.fill(); } }
      }
    }
  },
  creosote(g, W, H, r) {                                                // thin grey twigs, tiny dark olive leaflets, small yellow flowers
    for (let k = 0; k < 30; k++) { const x = W * (0.1 + r() * 0.8), y = H * (0.1 + r() * 0.8), a = -1.57 + (r() - 0.5) * 1.6; stroke(g, x, y, x + Math.cos(a) * 70, y + Math.sin(a) * 70, 1.6, '#5e5a52'); }
    for (let i = 0; i < 1100; i++) {
      const x = W * (0.06 + r() * 0.88), y = H * (0.06 + r() * 0.88), dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.46) ** 2) continue;
      g.fillStyle = hsl(70 + r() * 20, 30 + r() * 15, 18 + r() * 10); g.beginPath(); g.ellipse(x, y, 2.4, 4.2, r() * 6.28, 0, 7); g.fill();
    }
    for (let i = 0; i < 50; i++) { g.fillStyle = hsl(50 + r() * 8, 85, 55); g.beginPath(); g.arc(W * (0.12 + r() * 0.76), H * (0.12 + r() * 0.76), 3, 0, 7); g.fill(); }
  },
  thornbush(g, W, H, r) {                                               // zigzag grey stems with thorns, sparse fleshy leaves
    for (let k = 0; k < 22; k++) { let x = W * (0.1 + r() * 0.8), y = H * (0.1 + r() * 0.8), a = r() * 6.28; for (let s = 0; s < 6; s++) { a += (s % 2 ? 0.7 : -0.7); const nx = x + Math.cos(a) * 26, ny = y + Math.sin(a) * 26; stroke(g, x, y, nx, ny, 2.2, '#6d665c'); stroke(g, nx, ny, nx + Math.cos(a + 1.5) * 9, ny + Math.sin(a + 1.5) * 9, 1.2, '#8a8070'); x = nx; y = ny; } }
    for (let i = 0; i < 300; i++) { const x = W * (0.08 + r() * 0.84), y = H * (0.08 + r() * 0.84), dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.45) ** 2) continue; g.fillStyle = hsl(90 + r() * 25, 22 + r() * 12, 30 + r() * 12); g.beginPath(); g.ellipse(x, y, 2.5, 6, r() * 6.28, 0, 7); g.fill(); }
  },
  spinifex(g, W, H, r) {                                                // a fan of rolled, needle-sharp blades from the base
    for (let i = 0; i < 260; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 2.4, L = H * (0.55 + r() * 0.4), x0 = W / 2 + (r() - 0.5) * W * 0.25;
      stroke(g, x0, H, x0 + Math.cos(a) * L, H + Math.sin(a) * L, 3, hsl(55 + r() * 30, 25 + r() * 20, 36 + r() * 18));
    }
  },
  saguaro(g, W, H, r) {                                                 // a crown of white flowers with yellow centres
    for (let i = 0; i < 9; i++) {
      const x = W * (0.2 + r() * 0.6), y = H * (0.2 + r() * 0.6);
      for (let p = 0; p < 7; p++) { const a = p / 7 * 6.28; g.fillStyle = hsl(50, 30, 90 + r() * 6); g.beginPath(); g.ellipse(x + Math.cos(a) * 13, y + Math.sin(a) * 13, 10, 6, a, 0, 7); g.fill(); }
      g.fillStyle = hsl(48, 80, 55); g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill();
    }
  },
  opuntia(g, W, H, r) {                                                 // one oval pad: green, areoles with spines; a few red fruits on the rim
    g.fillStyle = hsl(95, 32, 34); g.beginPath(); g.ellipse(W / 2, H / 2, W * 0.42, H * 0.47, 0, 0, 7); g.fill();
    const gr = g.createRadialGradient(W * 0.45, H * 0.4, 10, W / 2, H / 2, W * 0.48); gr.addColorStop(0, 'rgba(170,200,110,0.25)'); gr.addColorStop(1, 'rgba(20,40,10,0.35)'); g.fillStyle = gr; g.beginPath(); g.ellipse(W / 2, H / 2, W * 0.42, H * 0.47, 0, 0, 7); g.fill();
    for (let j = 0; j < 9; j++) for (let i = 0; i < 7; i++) {
      const x = W * (0.2 + i * 0.1 + (j % 2) * 0.05), y = H * (0.1 + j * 0.1), dx = (x - W / 2) / (W * 0.4), dy = (y - H / 2) / (H * 0.45); if (dx * dx + dy * dy > 1) continue;
      g.fillStyle = hsl(45, 40, 70); g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
      for (let s = 0; s < 3; s++) { const a = r() * 6.28; stroke(g, x, y, x + Math.cos(a) * 14, y + Math.sin(a) * 14, 1.2, 'rgba(235,225,190,0.9)'); }
    }
    for (let i = 0; i < 3; i++) { const a = -1.2 + i * 0.6; g.fillStyle = hsl(345, 65, 38); g.beginPath(); g.ellipse(W / 2 + Math.cos(a - 1.57) * W * 0.4, H / 2 + Math.sin(a - 1.57) * H * 0.44, 16, 22, a, 0, 7); g.fill(); }
  },
  frond(g, W, H, r) {                                                   // two pinnate fronds side by side: live (left half), dry (right half)
    for (const [x0, dead] of [[0, false], [W / 2, true]]) {
      const cx = x0 + W / 4;
      stroke(g, cx, H, cx, 0, 5, dead ? '#6b5233' : '#5d6b3a');
      for (let y = H * 0.97; y > H * 0.02; y -= 7) {
        const t = 1 - y / H, L = W * 0.24 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.95) + 4;
        for (const s of [-1, 1]) {
          const col = dead ? hsl(30 + r() * 10, 30 + r() * 15, 26 + r() * 14) : hsl(85 + r() * 20, 20 + r() * 14, 30 + r() * 12);
          stroke(g, cx, y, cx + s * L, y - L * 0.55, 3, col);
        }
      }
    }
  },
  larch(g, W, H, r) {                                                   // a twig with short shoots: rosettes of soft, light green needles
    for (let k = 0; k < 6; k++) {
      const x0 = W * (0.14 + 0.145 * k + (r() - 0.5) * 0.05), sway = (r() - 0.5) * 70;
      stroke(g, x0, H * 0.98, x0 + sway, H * 0.04, 3, '#5a3a26');
      for (let i = 0; i < 18; i++) {
        const t = 0.06 + i / 18 * 0.9, x = x0 + sway * t + (r() - 0.5) * 30, y = H * (0.98 - t * 0.94);
        g.fillStyle = '#4a3020'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
        for (let q = 0; q < 34; q++) { const a = r() * 6.28, L = 14 + r() * 16; stroke(g, x, y, x + Math.cos(a) * L, y + Math.sin(a) * L * 0.8, 2.4, hsl(88 + r() * 22, 42 + r() * 18, 34 + r() * 16)); }
      }
    }
  },
  dwarfbirch(g, W, H, r) {                                              // thin red-brown twigs, small round scalloped glossy leaves
    for (let k = 0; k < 30; k++) { const x = W * (0.1 + r() * 0.8), y = H * (0.1 + r() * 0.8), a = r() * 6.28; stroke(g, x, y, x + Math.cos(a) * 50, y + Math.sin(a) * 50, 2, '#5c2e22'); }
    for (let i = 0; i < 620; i++) {
      const x = W * (0.06 + r() * 0.88), y = H * (0.06 + r() * 0.88), dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.46) ** 2) continue;
      const L = 7 + r() * 4; g.fillStyle = hsl(95 + r() * 25, 38 + r() * 18, 18 + r() * 14);
      g.beginPath(); for (let a = 0; a <= 6.3; a += 0.4) { const rr = L * (0.92 + 0.12 * (Math.round(a * 2.5) % 2)); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill();
      g.fillStyle = 'rgba(255,255,240,0.18)'; g.beginPath(); g.arc(x - L * 0.3, y - L * 0.3, L * 0.3, 0, 7); g.fill();   // the glossy surface
    }
  },
  stipa(g, W, H, r) {                                                   // a tussock: narrow grey-green blades below, long feathery silvery awns arching over
    for (let i = 0; i < 160; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 1.4, L = H * (0.25 + r() * 0.2), x0 = W / 2 + (r() - 0.5) * W * 0.16;
      stroke(g, x0, H, x0 + Math.cos(a) * L, H + Math.sin(a) * L, 2.6, hsl(70 + r() * 25, 18 + r() * 12, 34 + r() * 14));
    }
    for (let k = 0; k < 34; k++) {
      const x0 = W / 2 + (r() - 0.5) * W * 0.12, side = r() < 0.5 ? -1 : 1, lean = side * (0.2 + r() * 0.9), L = H * (0.62 + r() * 0.34);
      let x = x0, y = H * 0.82, a = -Math.PI / 2 + lean * 0.35;
      stroke(g, x0, H, x, y, 2, hsl(60, 20, 40));
      for (let s = 0; s < 40; s++) {
        a += lean * 0.018; const nx = x + Math.cos(a) * L / 40, ny = y + Math.sin(a) * L / 40;
        if (nx < 4 || nx > W - 4 || ny < 4) break;
        const hw = 3 + 9 * Math.sin(Math.min(1, s / 34) * Math.PI);   // the feathery plume: fine silky hairs on both sides of the awn
        for (const q of [-1, 1]) stroke(g, nx, ny, nx + Math.cos(a + q * 1.3) * hw, ny + Math.sin(a + q * 1.3) * hw, 1.1, `rgba(${228 + r() * 20},${226 + r() * 20},${214 + r() * 20},0.55)`);
        stroke(g, x, y, nx, ny, 1.2, 'rgba(210,205,180,0.9)'); x = nx; y = ny;
      }
    }
  },
  baobab(g, W, H, r) {                                                  // palmate leaves: 5–7 leaflets from one point
    for (let k = 0; k < 16; k++) { const x = W * (0.12 + r() * 0.76), y = H * (0.12 + r() * 0.76), a = r() * 6.28; stroke(g, x, y, x + Math.cos(a) * 46, y + Math.sin(a) * 46, 2.6, '#6e5a4a'); }
    for (let i = 0; i < 70; i++) {
      const x = W * (0.1 + r() * 0.8), y = H * (0.1 + r() * 0.8), dx = W / 2 - x, dy = H / 2 - y; if (dx * dx + dy * dy > (W * 0.44) ** 2) continue;
      const n = 5 + Math.floor(r() * 3), rot = r() * 6.28, L = 18 + r() * 10;
      for (let q = 0; q < n; q++) {
        const a = rot + (q - (n - 1) / 2) * 0.55; g.save(); g.translate(x + Math.cos(a) * L * 0.55, y + Math.sin(a) * L * 0.55); g.rotate(a + Math.PI / 2);
        g.fillStyle = hsl(85 + r() * 20, 36 + r() * 16, 22 + r() * 14); g.beginPath(); g.ellipse(0, 0, L * 0.18, L * 0.55, 0, 0, 7); g.fill(); g.restore();
      }
    }
  },
  reed(g, W, H, r) {                                                    // a few stems: long flat leaves angled out, a silky purplish-brown plume on top
    for (let k = 0; k < 5; k++) {
      const x0 = W * (0.14 + 0.18 * k + (r() - 0.5) * 0.06), lean = (r() - 0.5) * 50, top = H * (0.03 + r() * 0.12), px = (t) => x0 + lean * t * t;
      stroke(g, x0, H, px(1), top + H * 0.2, 4, hsl(65 + r() * 15, 28, 46));
      for (let j = 0; j < 7; j++) {
        const t = 0.18 + j * 0.1, y = H - (H - top) * t, side = j % 2 ? 1 : -1, L = 90 + r() * 70, a = -Math.PI / 2 + side * (0.5 + r() * 0.5), col = hsl(80 + r() * 25, 22 + r() * 12, 36 + r() * 12);
        g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = 9 + r() * 4; g.beginPath(); g.moveTo(px(t), y);
        g.quadraticCurveTo(px(t) + Math.cos(a) * L * 0.6, y + Math.sin(a) * L * 0.6, px(t) + Math.cos(a) * L + side * 30, y + Math.sin(a) * L * 0.5 + 40); g.stroke();
      }
      for (let i = 0; i < 140; i++) {                                   // the panicle: fine branches with silky spikelets, nodding
        const t = r(), y = top + H * 0.2 * t, x = px(1) + (r() - 0.5) * 34 * Math.sin(t * Math.PI) + lean * 0.15 * (1 - t);
        stroke(g, px(1), y + 6, x, y, 1.6, hsl(10 + r() * 25, 22 + r() * 18, 30 + r() * 18, 0.85));
      }
    }
  },
};
// tropiki (0.152.0)
Object.assign(LEAF_DRAW, {
  coconut(g, W, H, r) {                                                 // left half: a feather leaf with hanging leaflets; right half: a cluster of coconuts
    const cx = W / 4; stroke(g, cx, H, cx, 0, 5, '#7a7a3a');
    for (let y = H * 0.97; y > H * 0.02; y -= 9) {
      const t = 1 - y / H, L = W * 0.23 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.95) + 4;
      for (const s of [-1, 1]) stroke(g, cx, y, cx + s * L, y + L * 0.35, 3.2, hsl(75 + r() * 18, 45 + r() * 15, 32 + r() * 12));   // leaflets hang down from the rachis
    }
    for (let i = 0; i < 9; i++) {
      const x = W * (0.62 + r() * 0.26), y = H * (0.3 + r() * 0.4), rr = W * 0.05;
      g.fillStyle = hsl(60 + r() * 30, 40, 28 + r() * 10); g.beginPath(); g.ellipse(x, y, rr, rr * 1.15, r(), 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,220,0.15)'; g.beginPath(); g.arc(x - rr * 0.3, y - rr * 0.3, rr * 0.4, 0, 7); g.fill();
    }
  },
  banana(g, W, H, r) {                                                  // one paddle leaf: a pale midrib, fine parallel veins, torn into strips at the edges
    const cx = W / 2;
    for (let y = H * 0.99; y > H * 0.01; y -= 3) {
      const t = 1 - y / H, w = W * 0.47 * Math.sin(Math.min(1, t * 1.02) * Math.PI * 0.97) + 2;
      const tear = Math.floor(y / 20) % 7 === 0 && r() < 0.6;          // splits between the veins, from the edge in
      g.fillStyle = hsl(95 + r() * 8, 48, 30 + 4 * Math.sin(y * 0.6)); g.fillRect(cx - w, y, w * (tear ? 0.55 : 1), 3); g.fillRect(cx + (tear && r() < 0.5 ? w * 0.45 : 0), y, w * (tear ? 0.55 : 1), 3);
    }
    stroke(g, cx, H, cx, 0, 9, hsl(80, 30, 62));
  },
});
const LEAF_SIZE = { frond: [512, 1024], coconut: [512, 1024], banana: [256, 1024], fern: [512, 1024], spinifex: [512, 512], stipa: [512, 1024], reed: [512, 1024] };
const LEAF_OWN_OUTLINE = new Set(['frond', 'fern', 'spinifex', 'opuntia', 'saguaro', 'stipa', 'reed', 'coconut', 'banana']);   // drawn with their own outline: no round cut
const _leafTex = {};
export function leafTexture(kind) {
  if (_leafTex[kind]) return _leafTex[kind];
  const [W, H] = LEAF_SIZE[kind] || [512, 512], [c, g] = cnv(W, H);
  LEAF_DRAW[kind](g, W, H, rng(kind.length * 977));
  if (!LEAF_OWN_OUTLINE.has(kind)) {                                    // an irregular, rounded outline: no card edges in the silhouette
    const d = g.getImageData(0, 0, W, H), r = rng(kind.length * 31), N = 16, nz = Array.from({ length: N * N }, () => r());
    const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, a = (i, j) => nz[((j % N + N) % N) * N + ((i % N + N) % N)];
      return (a(xi, yi) * (1 - fx) + a(xi + 1, yi) * fx) * (1 - fy) + (a(xi, yi + 1) * (1 - fx) + a(xi + 1, yi + 1) * fx) * fy; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W - 0.5, v = y / H - 0.5, rr = Math.hypot(u, v * (kind === 'spruce' || kind === 'birch' ? 0.75 : 1)) + (vn(x / W * 7, y / H * 7) - 0.5) * 0.22;
      const k = Math.min(1, Math.max(0, (0.47 - rr) / 0.07)), i = (y * W + x) * 4 + 3; d.data[i] = d.data[i] * k;
    }
    g.putImageData(d, 0, 0);
  }
  const t = tex(c, false); t.generateMipmaps = true;
  return (_leafTex[kind] = t);
}
