// Elektronika i sprzęt (kategoria 6): kamera przemysłowa na statywie, monitor LCD 24", monitor kineskopowy (CRT). Obraz z kamery na monitorze —
// w trybach Maszyna i Fizyka (kamera filmuje zegar, video-station.js); tu sam sprzęt z danymi.
import * as VK from '../../../models/mech/video/index.js';
import * as OK from '../../../models/mech/optics/index.js';
import { num, kg, portsOf } from './util.js';
import { crtMonitor } from '../../../models/mech/video/crt.js';
import { crtText } from '../../../render/video/crt.js';
import { createCrtFace } from '../../../render/video/crt-face.js';
import { speak } from '../../../audio/speech/speechkit.js';
import { mouthAt } from '../../../scripts/lipsync.js';
import { T } from '../lang.js';

// treść ekranu CRT w laboratorium: tekst terminala, wykres i migający kursor
function crtDemo(m) {
  const crt = m.userData.crt; if (!crt) return;
  crt.draw((c, w, h, t) => {
    crtText(c, ['GAMELAB TERMINAL 1.0', T('> TEST OBRAZU', '> PICTURE TEST'), T('> LUMINOFOR: ', '> PHOSPHOR: ') + crt.phosphor.toUpperCase(), (Math.floor(t * 2) % 2 ? '_' : ' ')], { color: crt.ink, px: 26 });
    c.strokeStyle = crt.ink; c.lineWidth = 2; c.beginPath();
    for (let x = 0; x <= w; x += 3) { const y = h * 0.72 + 34 * Math.sin(x * 0.045 + t * 3) * Math.cos(x * 0.011); x ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
  });
}

// twarz na ekranie: mina, spojrzenie i — z włączoną mową — usta z planu wypowiedzi (SpeechKit; próba bez dźwięku)
const FACE_LINE = 'Dzień dobry. Jestem twarzą na kineskopie i potrafię mówić po polsku.';
let facePlan = null;
function crtFaceDemo(m, p) {
  const crt = m.userData.crt; if (!crt) return;
  const face = createCrtFace({ color: crt.ink }).mood(p.mood), rest = Object.fromEntries(['jawOpen', 'mouthPucker', 'mouthSmileLeft', 'mouthSmileRight'].map((k) => [k, face.get(k)]));
  if (p.talk === 'on' && !facePlan) facePlan = speak(FACE_LINE).plan;
  crt.draw((c, w, h, t) => {
    if (p.talk === 'on') {   // w kółko, z przerwą 1,2 s
      const a = mouthAt(facePlan, t % (facePlan.end + 1.2));
      face.set('jawOpen', Math.max(rest.jawOpen, a.jawOpen)).set('mouthPucker', a.mouthPucker);
      for (const s of ['Left', 'Right']) face.set('mouthSmile' + s, Math.min(1, rest['mouthSmile' + s] + a.mouthSmile));
    }
    face.gaze(0.25 * Math.sin(t * 0.5), 0.08 * Math.sin(t * 0.37)).draw(c, w, h, t);
  });
}

export const VIDEO = [
  {
    id: 'crt', name: 'Monitor kineskopowy (CRT)', group: 'Wideo',
    params: [
      { key: 'inch', label: 'Przekątna', type: 'select', options: [[12, '12"'], [14, '14"'], [17, '17"'], [21, '21"']], def: 14 },
      { key: 'phosphor', label: 'Luminofor', type: 'select', options: [['green', 'P1 zielony'], ['amber', 'P3 bursztynowy'], ['white', 'P4 biały'], ['rgb', 'kolorowy']], def: 'green' },
      { key: 'shell', label: 'Obudowa', type: 'select', options: [['beige', 'beżowa'], ['grey', 'szara'], ['black', 'czarna']], def: 'beige' },
      { key: 'show', label: 'Na ekranie', type: 'select', options: [['terminal', 'terminal'], ['face', 'twarz']], def: 'terminal' },
      { key: 'mood', label: 'Mina', type: 'select', options: [['calm', 'spokojna'], ['happy', 'wesoła'], ['surprised', 'zdziwiona'], ['sad', 'smutna'], ['angry', 'zła'], ['doubt', 'powątpiewająca']], def: 'happy' },
      { key: 'talk', label: 'Mówi', type: 'select', options: [['off', 'nie'], ['on', 'tak']], def: 'off' },
    ],
    build(p) {
      const g = crtMonitor({ inch: +p.inch, phosphor: p.phosphor, shell: p.shell, fps: p.show === 'face' ? 30 : 15 }), u = g.userData; if (p.show === 'face') crtFaceDemo(g, p); else crtDemo(g);
      let t = 0; u.setOn(false); u.setOn(true);   // włączenie — rozmagnesowanie kineskopu
      return { group: g, rest: true, update() {}, tick(dt) { t += dt; u.tick(t, dt); }, view: { yaw: 0.35, pitch: 0.12 },
        info: [['Przekątna', `${p.inch}" (obraz 4 : 3, ${num(u.W * 1000, 0)} × ${num(u.H * 1000, 0)} mm)`], ['Luminofor', p.phosphor], ['Obraz', 'linie skanowania, poświata, powidok; rozmagnesowanie przy włączeniu'], ['Dźwięk', 'rozmagnesowanie — zdarzenie modelu (SfxKit)']],
        ports: portsOf(g) };
    },
  },
  {
    id: 'standingMirror', name: 'Lustro stojące obrotowe', group: 'Optyka',
    params: [{ key: 'deg', label: 'Obrót w poziomie', type: 'range', min: -180, max: 180, step: 1, unit: '°', def: 25 }],
    build(p) {
      const g = OK.standingMirror({ H: 1.5 }), u = g.userData; u.setAngle(p.deg * Math.PI / 180);
      return { group: g, rest: true, controls: true, api: u.api, update() {}, view: { yaw: 0.5, pitch: 0.15 }, live: () => [['Obrót', `${num(u.angle * 180 / Math.PI, 1)}°`]],
        info: [['Tafla', '500 × 1500 mm, szkło float 4 mm srebrzone'], ['Odbicie', 'ok. 95 % (srebro), obraz na żywo'], ['Obrót', 'w poziomie — przeciągnij lustro w bok'], ['Podstawa', 'żeliwna Ø 450 mm, łożysko z blokadą'], ['Masa', kg(u.mass)]],
        ports: portsOf(g) };
    },
  },
  {
    id: 'camera', name: 'Kamera przemysłowa na statywie', group: 'Wideo',
    params: [
      { key: 'f', label: 'Ogniskowa obiektywu', type: 'select', options: [[0.004, '4 mm (szeroki)'], [0.008, '8 mm'], [0.012, '12 mm'], [0.025, '25 mm (wąski)']], def: 0.012 },
      { key: 'H', label: 'Wysokość statywu', type: 'range', min: 1.0, max: 1.7, step: 0.05, unit: 'mm', def: 1.4 },
    ],
    build(p) {
      const g = VK.camera({ f: +p.f, H: p.H }), u = g.userData; u.setOn(true); u.tilt.rotation.x = 0.08;
      const w1 = 2 * Math.tan(u.fovH * Math.PI / 360);   // szerokość kadru na metr odległości
      return { group: g, rest: true, update() {}, view: { yaw: 0.9, pitch: 0.2 },
        info: [['Przetwornik', VK.SENSOR.name], ['Rozmiar przetwornika', '5,37 × 3,02 mm'], ['Kąt widzenia (poziomo × pionowo)', `${num(u.fovH, 1)}° × ${num(u.fovV, 1)}°`], ['Szerokość kadru z 1 m', `${num(w1 * 1000, 0)} mm`], ['Wysokość obiektywu', `${num(u.H * 1000, 0)} mm`], ['Masa (kamera + statyw)', kg(u.mass)]],
        ports: portsOf(g) };
    },
  },
  {
    id: 'monitor', name: 'Monitor LCD 24"', group: 'Wideo',
    params: [{ key: 'stand', label: 'Podstawa', type: 'select', options: [['floor', 'stojak podłogowy'], ['desk', 'nóżka biurkowa']], def: 'floor' }],
    build(p) {
      const g = VK.monitor({ stand: p.stand, Hc: 1.2 }), u = g.userData;
      return { group: g, rest: true, update() {}, view: { yaw: 0.35, pitch: 0.1 },
        info: [['Przekątna', '24" (610 mm)'], ['Obszar aktywny', '531 × 299 mm (16 : 9)'], ['Rozdzielczość', '1920 × 1080'], ['Wejście', 'brak sygnału — obraz z kamery w trybach Maszyna i Fizyka'], ['Masa', kg(u.mass)]],
        ports: portsOf(g) };
    },
  },
];
