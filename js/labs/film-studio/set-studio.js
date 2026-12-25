// Plan zdjęciowy „studio”: studio filmowe do rozmów przy stole (js/models/interiors/film-studio.js) z tym samym
// interfejsem co plan drogi (js/labs/film-camera/set.js), żeby silnik filmu (engine.js) używał ich tak samo.
// Wszystko, co się rusza, wynika z chwili akcji (setWorld(t)): prowadzący mówią i gestykulują z kwestii projektu,
// patrzą w kamerę ujęcia, na rozmówcę, na ekran albo na stół, a na ekranie jest slajd z tej chwili.
// createStudioSet(stage) → { kind, show(on), script({ studio, lines, title, layout }), shots(layout) — ujęcia (na którą
//   kamerę patrzeć), setWorld(t), ctx ({ camera, focus } dla RigKit), subject(t), headOf('hostA' | 'hostB') → Vector3 | null,
//   lines, voices, sounds, ready() — obrazki slajdów i czcionki wczytane, prepare(kamera) — lampy z cieniem, studio (model) }
import * as THREE from '../../../vendor/three/three.module.js';
import { buildFilmStudio } from '../../models/interiors/film-studio.js';
import { listed } from '../../models/characters/list.js';
import { createLampShadows } from '../../render/lamp-shadows.js';
import { STUDIO_LOOK } from '../../render/film/studio-look.js';
import { LOOK_DEFAULTS, LOOK_PRESETS } from '../../render/sea/look.js';
import { sample } from '../../render/film/anim.js';
import { speak } from '../../audio/speech/speechkit.js';

const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const KEY = { hostA: 'A', hostB: 'B' }, CAMS = { wide: 0, closeA: 1, closeB: 2, rail: 3 };
const VOICE = { hz: 118, size: 1 };   // pusty fotel nie ma głosu postaci
// gest zaczyna się tuż przed głosem i trwa chwilę po nim; krótkiej przerwy między kwestiami nie wypełnia powrót do spoczynku
const LEAD = 0.35, TAIL = 0.3, GAP = 1.3, MOVE = 0.6, TURN = 0.5, CUT_DELAY = 0.15;

export function createStudioSet(stage) {
  const root = new THREE.Group(); root.name = 'studio set'; stage.scene.add(root);
  let studio = null, built = '', lamps = null, on = false, lines = [], slides = [], title = '', L = [], moves = { A: [], B: [] }, looks = { A: [], B: [] };
  const poses = [0, 1, 2, 3].map(() => ({ position: new THREE.Vector3(), quaternion: new THREE.Quaternion() })), S = new THREE.Vector3();

  function build(o) {
    const key = `${o.hostA}|${o.hostB}`; if (studio && key === built) return;
    if (studio) { lamps.dispose(); root.remove(studio.group); studio.dispose(); }
    built = key; studio = buildFilmStudio({ hostA: o.hostA, hostB: o.hostB }); studio.hideCameras(true); root.add(studio.group); root.updateMatrixWorld(true);
    studio.screen.draw(drawSlide, 15); studio.screen.setBright(2.2); for (let i = 0; i < 4; i++) camera(i, { track: 0 });
    lamps = createLampShadows(studio.group, { max: 4, map: 1024, still: false, renderer: stage.renderer });
  }
  // kamera i (0…3) w układzie świata; wózek ustawia się na torze
  function camera(i, P) {
    if (i === 3) studio.dolly(P && Number.isFinite(P.track) ? P.track : 0);
    studio.cameras[i].lens.matrixWorld.decompose(poses[i].position, poses[i].quaternion, S); return poses[i];
  }
  const headOf = (who) => { const h = studio && studio.hosts[KEY[who]]; return h ? studio.marks[KEY[who]].eyes.clone() : null; };
  const middle = () => { const a = headOf('hostA'), b = headOf('hostB'); return a && b ? a.add(b).multiplyScalar(0.5) : a || b || new THREE.Vector3(0, 1.2, -0.6); };
  // ostrość wzdłuż osi obiektywu: zbliżenia — na oczy swojego prowadzącego, plan ogólny i wózek — na tego, kto siedzi
  function focus(i, p) {
    const at = (i === 1 && headOf('hostA')) || (i === 2 && headOf('hostB')) || middle();
    return Math.max(0.3, at.sub(p.position).dot(new THREE.Vector3(0, 0, -1).applyQuaternion(p.quaternion)));
  }

  /* ---------- kwestie: głos, gesty i spojrzenia jako listy zmian w czasie akcji ---------- */
  const said = new Map();
  function script({ studio: o = { hostA: 'robot-watchmaker', hostB: '', slides: [] }, lines: list = [], title: name = '', layout = [] } = {}) {
    build(o); title = name; L = layout;
    lines = list.map((l) => {
      const c = listed(o[l.who]), voice = c ? c.voice : VOICE, words = l.say || l.text, k = words + '|' + JSON.stringify(voice);
      if (!said.has(k)) { if (said.size > 200) said.clear(); said.set(k, speak(words, voice)); }
      const r = said.get(k); return { ...l, voice, plan: r.plan, speech: { samples: r.samples, sr: r.sr } };
    });
    for (const [who, k] of Object.entries(KEY)) {
      const mine = lines.filter((l) => l.who === who); moves[k] = [{ t: -1e9, v: 'rest' }]; looks[k] = [{ t: -1e9, v: mine.length ? mine[0].look : 'camera' }];
      mine.forEach((l, i) => {
        moves[k].push({ t: l.at - LEAD, v: l.gesture }); const end = l.at + l.plan.end + TAIL, next = mine[i + 1];
        if (!next || next.at - LEAD - end > GAP) moves[k].push({ t: end, v: 'rest' });
      });
      // mówi — patrzy, gdzie każe kwestia; słucha — patrzy na tego, kto mówi
      for (const l of lines) looks[k].push({ t: l.at - LEAD, v: l.who === who ? l.look : 'partner' });
    }
    for (const list2 of [moves, looks]) for (const k of ['A', 'B']) list2[k].sort((a, b) => a.t - b.t);
    loadSlides(o.slides || []);
  }
  const last = (list, t) => { let i = 0; while (i + 1 < list.length && list[i + 1].t <= t) i++; return i; };

  /* ---------- spojrzenie: kąt głowy względem ustawienia fotela ---------- */
  const cameraAt = (x, t) => { const s = x.shot, tr = s.anim && s.anim['params.track']; return camera(CAMS[s.rig] ?? 0, { track: tr ? sample(tr, t - x.world) : s.params.track }).position; };
  function toward(k, p) {
    const m = studio.marks[k], x = p.x - m.eyes.x, y = p.y - m.eyes.y, z = p.z - m.eyes.z;
    let a = Math.atan2(x, z) - m.yaw; a = Math.atan2(Math.sin(a), Math.cos(a));
    return [Math.max(-1.15, Math.min(1.15, a)), Math.max(-0.5, Math.min(0.5, -Math.atan2(y, Math.hypot(x, z))))];
  }
  const blend = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  // kamera na antenie w chwili akcji; po cięciu prowadzący odwraca się do następnej z krótkim opóźnieniem, jak w telewizji
  function toLive(k, t) {
    if (!L.length) return toward(k, camera(0).position);
    let i = L.findIndex((x) => t >= x.world && t < x.world + x.shot.dur); if (i < 0) i = t < L[0].world ? 0 : L.length - 1;
    const now = toward(k, cameraAt(L[i], t)), b = L[i - 1], into = t - L[i].world - CUT_DELAY;
    if (!b || into >= TURN || Math.abs(b.world + b.shot.dur - L[i].world) > 1e-6) return now;
    return blend(toward(k, cameraAt(b, Math.min(t, b.world + b.shot.dur))), now, smooth(into / TURN));
  }
  function gaze(k, v, t) {
    if (v === 'partner') return toward(k, studio.marks[k === 'A' ? 'B' : 'A'].eyes);
    if (v === 'screen') return toward(k, studio.screen.group.getWorldPosition(new THREE.Vector3()));
    if (v === 'table') return toward(k, new THREE.Vector3(0, 0.75, studio.marks[k].eyes.z + 0.35));
    return toLive(k, t);
  }

  /* ---------- ekran na ścianie: slajdy ---------- */
  const images = new Map(); let waiting = Promise.resolve();
  function loadSlides(list) {
    slides = list; const jobs = [];
    for (const s of list) if (s.image && !images.has(s.image)) {
      const im = new Image(), job = new Promise((ok) => { im.onload = ok; im.onerror = () => { im.bad = true; if (window.LabLog) window.LabLog.add('error', `Film: ${s.image}`); ok(); }; });
      im.src = new URL('../../../' + s.image, import.meta.url).href; images.set(s.image, im); jobs.push(job);
    }
    if (document.fonts) jobs.push(...['600 60px', '500 34px'].map((f) => document.fonts.load(`${f} "Space Grotesk"`).catch(() => {})));
    waiting = Promise.all([waiting, ...jobs]).then(() => { if (studio) studio.screen.draw(drawSlide, 15); }); studio.screen.draw(drawSlide, 15);
  }
  const FONT = '"Space Grotesk", system-ui, sans-serif';
  function wrap(c, text, w) { const out = []; for (const par of text.split('\n')) { let row = ''; for (const x of par.split(' ')) { const n = row ? row + ' ' + x : x; if (row && c.measureText(n).width > w) { out.push(row); row = x; } else row = n; } out.push(row); } return out; }
  function slide(c, w, h, s) {
    c.fillStyle = '#0d141c'; c.fillRect(0, 0, w, h);
    const im = s.image && images.get(s.image), has = im && im.complete && !im.bad && im.naturalWidth > 0, words = s.title || s.text, x0 = has && words ? w * 0.52 : w * 0.08, tw = w * 0.92 - x0;
    if (has) { const bw = words ? w * 0.47 : w, k = Math.max(bw / im.naturalWidth, h / im.naturalHeight), sw = bw / k, sh = h / k; c.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, 0, 0, bw, h); }
    if (!words) return;
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const big = s.text ? 64 : 84;
    c.font = `600 ${big}px ${FONT}`; const T = s.title ? wrap(c, s.title, tw) : []; c.font = `500 36px ${FONT}`; const X = s.text ? wrap(c, s.text, tw) : [];
    let y = (h - T.length * big * 1.12 - (T.length && X.length ? 44 : 0) - X.length * 52) / 2;
    c.font = `600 ${big}px ${FONT}`; c.fillStyle = '#f4efe6'; for (const r of T) { y += big * 1.12; c.fillText(r, x0, y - big * 0.24); }
    if (T.length && X.length) { c.fillStyle = '#f47d50'; c.fillRect(x0, y + 12, 96, 6); y += 44; }
    c.font = `500 36px ${FONT}`; c.fillStyle = '#c3ccd6'; for (const r of X) { y += 52; c.fillText(r, x0, y - 14); }
  }
  // slajd z chwili t; nowy wchodzi przez przenikanie 0,4 s; przed pierwszym — tytuł filmu
  function drawSlide(c, w, h, t) {
    let i = -1; while (i + 1 < slides.length && slides[i + 1].at <= t) i++;
    const get = (k) => (k >= 0 ? slides[k] : { title, text: '', image: '' }), u = i >= 0 ? smooth((t - slides[i].at) / 0.4) : 1;
    if (u < 1) slide(c, w, h, get(i - 1)); c.globalAlpha = u; slide(c, w, h, get(i)); c.globalAlpha = 1;
  }

  /* ---------- świat w chwili t ---------- */
  function setWorld(t) {
    for (const k of ['A', 'B']) {
      const h = studio.hosts[k]; if (!h) continue;
      const m = moves[k], i = last(m, t), g = looks[k], j = last(g, t), u = smooth((t - g[j].t) / TURN), now = gaze(k, g[j].v, t), l = lines.find((x) => KEY[x.who] === k && t >= x.at - 0.2 && t <= x.at + x.plan.end + 0.4);
      h.animate(t, { sit: 1, yaw: studio.marks[k].yaw, seed: k === 'A' ? 1 : 2, gesture: m[i].v, from: i ? m[i - 1].v : 'rest', blend: (t - m[i].t) / MOVE,
        look: j && u < 1 ? blend(gaze(k, g[j - 1].v, t), now, u) : now, ...(l ? { plan: l.plan, at: t - l.at } : {}) });
    }
    studio.screen.showAt(Math.max(0, t)); studio.group.updateMatrixWorld(true);
  }
  const subj = { position: new THREE.Vector3(), forward: new THREE.Vector3(0, 0, 1) }, none = () => {};
  return {
    kind: 'studio', get studio() { return studio; }, script, shots(layout) { L = layout; }, setWorld, headOf, ready: () => waiting,
    get lines() { return lines; }, ctx: { camera, focus, subject: () => { subj.position.copy(middle()); return subj; } },
    subject() { subj.position.copy(middle()); return subj; },
    show(v) {
      on = !!v; root.visible = on; const { base, look } = stage;
      if (on) {   // wnętrze: bez nieba, słońca i gruntu
        base.setSkyMode('space'); base.setSurface('none'); base.sun.intensity = 0; base.sun.castShadow = false; base.hemi.intensity = 0; look.sunVisible = 0; look.set({ ...LOOK_DEFAULTS, ...STUDIO_LOOK });
      } else look.set(LOOK_PRESETS.clean);
    },
    prepare(cam) { lamps.update(cam); },
    // mikrofony przy prowadzących: głos tak samo głośny z każdej kamery
    voices(world, filmOf, gain = 1) { return lines.filter((l) => filmOf(l.at) != null).map((l) => ({ start: filmOf(l.at), text: l.text, plan: l.plan, speech: l.speech, gain: 0.85 * gain, at: null })); },
    sounds: () => [],
    // tego planu droga nie dotyczy
    cast: { actors: {} }, speedAt: () => 0, reset: none, pov: none, setTornado: none, stepTornado: none, tornadoPath: none, tornadoPos: () => [0, 0], drive: none, setPaint: none,
  };
}
