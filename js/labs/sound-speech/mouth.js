// Okno Usta w laboratorium mowy (decyzja 7 planu docs/guides/poligon.md, pomysł właściciela 2026-12-18): głowa LifeKit
// (Human I, js/models/human/) w zbliżeniu, a jej usta prowadzi skrypt silnika „ruch ust” (js/scripts/lipsync.js,
// attachScripts) z tego samego planu wypowiedzi co dźwięk — SpeechKit speak().plan albo VoiceKit say().plan.
// Głowa ładuje się przy pierwszym pokazaniu okna; rysuje się tylko, gdy okno widać.
//   mouth.speak(plan, now) — plan wypowiedzi i funkcja „ile sekund od początku wypowiedzi”; plan null — usta w spoczynku
//   mouth.state() → { ready, speaking, jawOpen, mouthPucker, mouthSmile }
import { THREE } from '../../core/three-global.js';
import { attachScripts } from '../../scripts/runtime.js';

let box = null, renderer = null, scene = null, camera = null, cre = null, scripts = null, loading = null, raf = 0, last = 0, err = '';
let cur = { plan: null, now: null };
const ready = () => !!(cre && scripts);

async function load() {
  for (const f of ['life/lifekit', 'human/walk', 'human/face', 'human/data/bust-head', 'human/human']) await import(`../../models/${f}.js`);
  const LK = window.LifeKit;
  cre = LK.build('humanBust', {}, { detail: 1 });
  scripts = attachScripts(cre.group, [{ script: 'lipsync', id: 'mouth', part: 'face', channel: 'speech' }]);
  scene = new THREE.Scene();
  scene.add(cre.group);
  const key = new THREE.DirectionalLight(0xfff0dc, 2.3 * THREE.LIGHT_SCALE); key.position.set(1.2, 2.2, 2.4);
  const rim = new THREE.DirectionalLight(0x9fb8ff, 1.1 * THREE.LIGHT_SCALE); rim.position.set(-1.6, 1.8, -1.4);
  scene.add(key, rim, new THREE.HemisphereLight(0xc9d4ff, 0x3a3128, 0.7 * THREE.LIGHT_SCALE));
  // kamera na twarz: środek grupy twarzy, z przodu (+z)
  cre.group.updateMatrixWorld(true);
  const fb = new THREE.Box3().setFromObject(cre.face.group), c = fb.getCenter(new THREE.Vector3()), s = fb.getSize(new THREE.Vector3());
  camera = new THREE.PerspectiveCamera(28, 1, 0.01, 20);
  camera.position.set(c.x, c.y - s.y * 0.12, c.z + Math.max(s.x, s.y) * 1.9); camera.lookAt(c.x, c.y - s.y * 0.14, c.z);   // twarz od nosa w dół — usta w środku
}

function frame(t) {
  raf = 0;
  if (!box || !box.isConnected || !ready()) return;
  const cv = renderer.domElement, w = Math.max(1, cv.clientWidth), h = Math.max(1, cv.clientHeight);
  if (cv.width !== Math.round(w * renderer.getPixelRatio()) || cv.height !== Math.round(h * renderer.getPixelRatio())) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const dt = Math.min(0.1, (t - (last || t)) / 1000); last = t;
  const at = cur.plan && cur.now ? cur.now() : NaN;
  const on = cur.plan && Number.isFinite(at) && at <= cur.plan.end + 0.3;
  if (cur.plan && Number.isFinite(at) && !on) cur = { plan: null, now: null };   // po wypowiedzi
  scripts.set({ speech: on ? { plan: cur.plan, at } : null });
  cre.animate(t / 1000, dt, { gait: 'idle', speed: 0, lively: true, layers: {} });   // mruganie, spojrzenia
  scripts.update(dt);
  if (box.offsetParent !== null) renderer.render(scene, camera);   // okno zwinięte albo w innej zakładce — bez rysowania
  raf = requestAnimationFrame(frame);
}

function start(el) {
  if (box) return;
  box = el;
  const cv = document.createElement('canvas'); cv.className = 'mouthView'; box.append(cv);
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const note = document.createElement('p'); note.className = 'note'; box.append(note);
  note.textContent = 'Loading the head…';
  loading = load().then(() => { note.textContent = 'The mouth follows the same speech plan as the sound — the engine script “lip sync” (js/scripts/lipsync.js) on a LifeKit face.'; if (!raf) raf = requestAnimationFrame(frame); })
    .catch((e) => { err = String(e && e.message || e); note.textContent = 'The head did not load: ' + err; if (window.LabLog) window.LabLog.add('error', 'Mouth window: ' + err); });
}

export const mouth = {
  start,
  speak(plan, now) {
    if (plan != null && !(typeof plan === 'object' && Array.isArray(plan.ev) && Number.isFinite(plan.end))) throw new Error('mouth.speak: a speech plan { ev, end } or null');
    if (plan != null && typeof now !== 'function') throw new Error('mouth.speak: now — a function giving the seconds from the start of the speech');
    cur = plan ? { plan, now } : { plan: null, now: null };
    if (ready() && !raf) raf = requestAnimationFrame(frame);
  },
  get loaded() { return loading; },
  state() {
    const s = scripts && scripts.list[0] ? Object.fromEntries(scripts.list[0].run.info().slice(2).map(([en, , v]) => [en, +v])) : {};
    return { ready: ready(), speaking: !!cur.plan, error: err || null, jawOpen: s.Jaw ?? null, mouthPucker: s.Rounding ?? null, mouthSmile: s.Spread ?? null };
  },
};
