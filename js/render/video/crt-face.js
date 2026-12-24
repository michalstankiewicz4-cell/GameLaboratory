// Twarz na ekranie kineskopu: oczy, brwi i usta z linii i plam luminoforu — treść ekranu CRT (js/render/video/crt.js).
// Te same nazwy min co twarz LifeKit (js/models/human/face.js), więc skrypt ruchu ust (js/scripts/lipsync.js) i dialogi
// filmu sterują nią bez zmian: jawOpen, mouthPucker, mouthSmileLeft/Right, mouthFrownLeft/Right, eyeBlinkLeft/Right,
// eyeWideLeft/Right, browInnerUp, browDownLeft/Right. Left / Right — strony postaci (jej lewe oko jest po prawej stronie ekranu).
// createCrtFace({ color, seed }) → { names, set(nazwa, 0…1), get(nazwa), mood(id), gaze(yaw, pitch) (rad), lively, glow (jasność 0…1),
//   draw(ctx, w, h, t) } — draw podaje się do crt.draw(…); wszystko z czasu t (mrugnięcia z ziarna), bez pamięci klatek
// MOODS — gotowe miny (nazwa → wartości)
import { crtFont } from './crt.js';

const NAMES = ['jawOpen', 'mouthPucker', 'mouthSmileLeft', 'mouthSmileRight', 'mouthFrownLeft', 'mouthFrownRight', 'eyeBlinkLeft', 'eyeBlinkRight', 'eyeWideLeft', 'eyeWideRight', 'browInnerUp', 'browDownLeft', 'browDownRight'];
export const MOODS = {
  calm: { mouthSmileLeft: 0.2, mouthSmileRight: 0.2 },
  happy: { mouthSmileLeft: 1, mouthSmileRight: 1, eyeWideLeft: 0.15, eyeWideRight: 0.15 },
  surprised: { browInnerUp: 1, eyeWideLeft: 1, eyeWideRight: 1, jawOpen: 0.45, mouthPucker: 0.6 },
  sad: { browInnerUp: 0.9, mouthFrownLeft: 0.8, mouthFrownRight: 0.8, eyeBlinkLeft: 0.25, eyeBlinkRight: 0.25 },
  angry: { browDownLeft: 1, browDownRight: 1, mouthFrownLeft: 0.5, mouthFrownRight: 0.5, eyeBlinkLeft: 0.15, eyeBlinkRight: 0.15 },
  doubt: { browDownLeft: 0.7, browInnerUp: 0.5, eyeWideRight: 0.5, eyeBlinkLeft: 0.3, mouthFrownRight: 0.5 },
};
const c01 = (x) => Math.max(0, Math.min(1, x)), hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// mrugnięcia: jedno w każdym przedziale 3,4 s, w chwili z ziarna; zamykanie 0,07 s, otwieranie 0,11 s
export function blinkAt(t, seed = 1) {
  const P = 3.4; let b = 0;
  for (const k of [Math.floor(t / P) - 1, Math.floor(t / P)]) { const d = t - (k + 0.15 + 0.7 * hash(k + seed * 31)) * P; if (d > -0.07 && d < 0.11) b = Math.max(b, d < 0 ? 1 + d / 0.07 : 1 - d / 0.11); }
  return b;
}

export function createCrtFace({ color = '#7dff9a', seed = 1 } = {}) {
  const V = Object.fromEntries(NAMES.map((n) => [n, 0])), look = [0, 0];
  const own = (n) => { if (typeof n !== 'string' || !Object.hasOwn(V, n)) throw new Error(`crt face: no expression "${String(n)}" (there are: ${NAMES.join(', ')})`); };
  const api = {
    names: NAMES, lively: true, color, glow: 0.4,   // jasność plam: duże pola świecą mocniej niż cienki tekst i pełna wybieliłaby barwę luminoforu
    set(n, v) { own(n); if (!Number.isFinite(v)) throw new Error(`crt face: ${n} — a number 0…1`); V[n] = c01(v); return api; },
    get(n) { own(n); return V[n]; },
    mood(id) { if (typeof id !== 'string' || !Object.hasOwn(MOODS, id)) throw new Error(`crt face: no mood "${String(id)}" (there are: ${Object.keys(MOODS).join(', ')})`); for (const n of NAMES) V[n] = MOODS[id][n] || 0; return api; },
    gaze(yaw, pitch) { if (!Number.isFinite(yaw) || !Number.isFinite(pitch)) throw new Error('crt face: gaze(yaw, pitch) in radians'); look[0] = Math.max(-0.6, Math.min(0.6, yaw)); look[1] = Math.max(-0.5, Math.min(0.5, pitch)); return api; },
    draw(c, w, h, t) {
      const u = h / 100, cx = w / 2, bl = api.lively ? blinkAt(t, seed) : 0;
      // spojrzenie: krótkie, drobne przeskoki oczu (co ok. 1,3 s), jak przy patrzeniu na rozmówcę
      const k = Math.floor(t / 1.3), jx = api.lively ? (hash(k + seed) - 0.5) * 1.6 : 0, jy = api.lively ? (hash(k + seed + 9) - 0.5) * 1 : 0;
      const gx = (look[0] * 14 + jx) * u, gy = (-look[1] * 12 + jy) * u;
      c.save(); c.fillStyle = c.strokeStyle = api.color; c.globalAlpha = api.glow; c.lineCap = 'round'; c.lineJoin = 'round';
      for (const sx of [-1, 1]) {
        const s = sx > 0 ? 'Left' : 'Right', x = cx + sx * 27 * u + gx, y = 38 * u + gy;
        const open = c01((1 + 0.3 * V['eyeWide' + s]) * (1 - V['eyeBlink' + s]) * (1 - bl) / 1.3) * 1.3, smile = V['mouthSmile' + s];
        const rx = 8.2 * u, ry = Math.max(0.9 * u, 12.5 * u * open);
        c.save(); c.beginPath(); c.roundRect(x - rx, y - ry, rx * 2, ry * 2, Math.min(rx, ry)); c.fill();
        if (smile > 0.45 && open > 0.4) {   // uśmiech podnosi dolną powiekę: wycięty łuk od dołu
          c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1; c.beginPath(); c.ellipse(x, y + ry * (2.05 - smile * 0.75), rx * 1.7, ry * 1.15, 0, 0, 7); c.fill();
        }
        c.restore();
        // brew: wewnętrzny koniec w górę (browInnerUp) albo w dół (browDown)
        const up = V.browInnerUp, dn = V['browDown' + s], by = 17.5 * u + gy * 0.6 - (V['eyeWide' + s] * 4 + up * 2.5) * u;
        c.lineWidth = 3.2 * u; c.beginPath(); c.moveTo(x - sx * 9.5 * u, by + (dn * 8 - up * 5) * u); c.quadraticCurveTo(x, by - (2.2 - dn * 2) * u, x + sx * 9.5 * u, by + (up * 4 - dn * 2.5) * u); c.stroke();
      }
      // usta: kąciki osobno (uśmiech, grymas), otwarcie szczęką, zwężenie przy zaokrągleniu
      const jaw = V.jawOpen, pk = V.mouthPucker, mx = cx + gx * 0.4, my = 74 * u + gy * 0.3 + jaw * 2 * u;
      const corner = (s) => (V['mouthFrown' + s] * 7 - V['mouthSmile' + s] * 8) * u, half = (17 + 5 * Math.max(V.mouthSmileLeft, V.mouthSmileRight)) * (1 - 0.55 * pk) * u;
      const L = [mx + half, my + corner('Left')], R = [mx - half, my + corner('Right')], mid = my - (corner('Left') + corner('Right')) * 0.3, gap = (jaw * 17 + pk * 2) * u;
      c.lineWidth = 3.2 * u; c.beginPath(); c.moveTo(...R); c.quadraticCurveTo(mx, mid - gap * 0.55, ...L);
      if (gap > 1.2 * u) { c.quadraticCurveTo(mx, mid + gap * 1.6, ...R); c.closePath(); c.globalAlpha = api.glow * 0.35; c.fill(); c.globalAlpha = api.glow; }
      c.stroke(); c.restore();
    },
    // podpis pod twarzą (np. imię) — osobno, żeby twarz mogła być czysta
    label(c, w, h, text) { c.save(); c.fillStyle = api.color; c.font = crtFont(h * 0.055); c.textAlign = 'center'; c.fillText(String(text), w / 2, h * 0.97); c.restore(); },
  };
  return api.mood('calm');
}
