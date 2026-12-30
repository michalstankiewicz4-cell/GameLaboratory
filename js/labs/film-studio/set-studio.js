// Plan zdjęciowy „studio”: studio filmowe do rozmów przy stole (js/models/interiors/film-studio.js) z tym samym
// interfejsem co plan drogi (js/labs/film-camera/set.js), żeby silnik filmu (engine.js) używał ich tak samo.
// Wszystko, co się rusza, wynika z chwili akcji (setWorld(t)): prowadzący mówią i gestykulują z kwestii projektu,
// siedzą albo chodzą po studiu (host-moves.js), patrzą w kamerę ujęcia, na rozmówcę, na ekran, na stół albo na gołębia
// (pigeon-actor.js); na ekranie jest slajd z tej chwili (screen-slides.js), a na stole kartka z rysunkiem (studio/sheet.js).
// createStudioSet(stage) → { kind, show(on), script({ studio, lines, title, layout }), shots(layout) — ujęcia (na którą
//   kamerę patrzeć), setWorld(t), ctx ({ camera, focus, target } dla RigKit), subject(t), headOf('hostA' | 'hostB') → Vector3 | null,
//   lines, voices, sounds, hits — dźwięki gołębia, ready() — obrazki, czcionki i nagrane głosy wczytane, prepare(kamera, wysokość) —
//   lampy z cieniem, ao — przyciemnienie zakamarków dla ShootKit, jumps(kto), studio (model) }
import * as THREE from '../../../vendor/three/three.module.js';
import { buildFilmStudio } from '../../models/interiors/film-studio.js';
import { listed } from '../../models/characters/list.js';
import { sheet } from '../../models/studio/sheet.js';
import { createLampShadows } from '../../render/lamp-shadows.js';
import { STUDIO_LOOK } from '../../render/film/studio-look.js';
import { lightBeam, dustMotes } from '../../render/effects/light-beam.js';
import { LOOK_DEFAULTS, LOOK_PRESETS } from '../../render/sea/look.js';
import { RIGS } from '../../render/film/rigs.js';
import { shotAt, lineVoices } from '../../render/film/edit.js';
import { speak } from '../../audio/speech/speechkit.js';
import { loadPack, packNow, lineOf } from '../../audio/voice/voice-pack.js';
import { createPigeon } from './pigeon-actor.js';
import { createMoves } from './host-moves.js';
import { createSlides } from './screen-slides.js';

const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const KEY = { hostA: 'A', hostB: 'B' }, EYE = 1.2, STAND_EYE = 1.505, UP = new THREE.Vector3(0, 1, 0), PERCH = { head: [0, 0.103, -0.1], shoulder: [0.195, -0.297, -0.1] };
const VOICE = { hz: 118, size: 1 };   // pusty fotel nie ma głosu postaci
// gest zaczyna się tuż przed głosem i trwa chwilę po nim; krótkiej przerwy między kwestiami nie wypełnia powrót do spoczynku
const GLANCE = 0.22;   // o tyle źrenice wyprzedzają głowę (s)
const LEAD = 0.35, TAIL = 0.3, GAP = 1.3, MOVE = 0.6, TURN = 0.5, CUT_DELAY = 0.15, PICK = 1.0, GRAB = 0.45;
// kartka: miejsce na stole (środek dolnej krawędzi) i jak leży — górą od widzów, lekko obrócona
const DESK = new THREE.Vector3(-0.5, 0.7575, 0.08), FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.22, 'YXZ'));

export function createStudioSet(stage) {
  const root = new THREE.Group(); root.name = 'studio set'; stage.scene.add(root);
  let studio = null, built = '', lamps = null, on = false, lines = [], slides = [], title = '', L = [], moves = { A: [], B: [] }, looks = { A: [], B: [] }, last0 = null, packing = null;
  const slidesKit = createSlides(), walks = { A: null, B: null }; let bird = null, paper = null, beams = [], motes = null, env = null, chairTop = null, props = {}, now = 0;
  const poses = [0, 1, 2, 3].map(() => ({ position: new THREE.Vector3(), quaternion: new THREE.Quaternion() })), S = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3();

  function build(o) {
    const key = `${o.hostA}|${o.hostB}`; if (studio && key === built) return;
    if (studio) { lamps.dispose(); if (bird) bird.dispose(); bird = null; paper.dispose(); for (const b of beams) b.dispose(); motes.dispose(); if (env) env.dispose(); root.remove(studio.group); studio.dispose(); }
    built = key; studio = buildFilmStudio({ hostA: o.hostA, hostB: o.hostB }); studio.hideCameras(true); root.add(studio.group); root.updateMatrixWorld(true);
    for (const k of ['A', 'B']) walks[k] = createMoves(k, studio.marks[k]);
    paper = sheet({ drawing: 'michal' }); studio.group.add(paper.group); reflect();
    const L = studio.lights.back.map((f) => f.light); beams = L.map((l) => lightBeam(l, { length: 3.4, strength: 0.16 })); for (const b of beams) root.add(b.group); motes = dustMotes({ strength: 0.6, lamps: [...L, ...studio.lights.boxes.map((b) => b.light)] }); root.add(motes.points);
    chairTop = topOf(studio.chairs[1].group);
    studio.screen.draw(slidesKit.draw, 15); studio.screen.setBright(2.2); for (let i = 0; i < 4; i++) camera(i, { track: 0 });
    lamps = createLampShadows(studio.group, { max: 4, map: 1024, still: false, renderer: stage.renderer });
  }
  // odbicia: studio widziane znad stołu (bez prowadzących) — mosiądz i szkło mają co odbijać, a światło odbite od ścian i podłogi
  // liczy się z obrazu zamiast ze stałego światła ogólnego
  function reflect() {
    const hosts = Object.values(studio.hosts).filter(Boolean); for (const h of hosts) h.group.visible = false; paper.group.visible = false; studio.lights.amb.intensity = 0.5;
    studio.screen.draw(slidesKit.draw, 15); studio.screen.setBright(2.2); studio.screen.showAt(0); const g = new THREE.PMREMGenerator(stage.renderer), was = stage.scene.environment; stage.scene.environment = null;
    env = g.fromScene(stage.scene, 0.02, 0.05, 30, { size: 256, position: new THREE.Vector3(0, 1.45, 0.15) }); g.dispose(); stage.scene.environment = was;
    for (const h of hosts) h.group.visible = true; paper.group.visible = true;
  }
  // najwyższy punkt oparcia fotela (miejsce dla ptaka)
  function topOf(g) { const v = new THREE.Vector3(), best = new THREE.Vector3(0, -1, 0); g.updateMatrixWorld(true); g.traverse((o) => { if (!o.isMesh || o.isInstancedMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.y > best.y) best.copy(v); } }); return best; }
  // kamera i (0…3) w układzie świata; wózek ustawia się na torze
  function camera(i, P) {
    if (i === 3) studio.dolly(P && Number.isFinite(P.track) ? P.track : 0);
    studio.cameras[i].lens.matrixWorld.decompose(poses[i].position, poses[i].quaternion, S); return poses[i];
  }
  const ofHost = (k, f) => { const h = studio && studio.hosts[k]; return h && h.info[f]; }, eyeY = (k, sit) => { const e = ofHost(k, 'eyes') || { sit: EYE, stand: STAND_EYE }; return sit ? e.sit : e.stand; };   // postacie mają różny wzrost
  // oczy prowadzącego w chwili t: z miejsca, w którym siedzi albo stoi (bez drobnych ruchów głowy — kamera nie drży)
  function eyesAt(k, t) { const w = walks[k].at(t); return new THREE.Vector3(w.x + 0.1 * Math.sin(w.yaw), eyeY(k, w.sit), w.z + 0.1 * Math.cos(w.yaw)); }
  const headOf = (who, t = now) => (studio && studio.hosts[KEY[who]] ? eyesAt(KEY[who], t) : null);
  const present = (who) => !!(studio && studio.hosts[KEY[who]]);   // z pustego fotela nic nie słychać
  const middle = (t = now) => { const a = headOf('hostA', t), b = headOf('hostB', t); return a && b ? a.add(b).multiplyScalar(0.5) : a || b || new THREE.Vector3(0, 1.2, -0.6); };
  const ahead = (at, p) => Math.max(0.3, at.clone().sub(p.position).dot(new THREE.Vector3(0, 0, -1).applyQuaternion(p.quaternion)));
  // ostrość wzdłuż osi obiektywu: zbliżenia — na oczy swojego prowadzącego, plan ogólny i wózek — na tego, kto jest w kadrze
  const focus = (i, p) => ahead((i === 1 && headOf('hostA')) || (i === 2 && headOf('hostB')) || middle(), p);
  // na co patrzy ruchoma kamera (AIMS w RigKit): ptak uśredniony z ostatnich 0,4 s, jak prowadzony ręką operatora
  function target(i, t) {
    if (i === 1) return headOf('hostB', t) || middle(t);
    if (i === 2) return studio.screen.group.getWorldPosition(new THREE.Vector3());
    if (i === 3) return new THREE.Vector3(0, 0.78, 0);
    if (i === 4) { if (!bird) return new THREE.Vector3(0, 0.85, 0); const v = new THREE.Vector3(); for (let j = 0; j < 6; j++) v.add(bird.where(t - j * 0.08)); return v.multiplyScalar(1 / 6).add(new THREE.Vector3(0, 0.1, 0)); }
    if (i === 5) return sheetPoint(t);
    if (i === 6) { const e = middle(t); return e.setY(e.y - 0.45); }
    return headOf('hostA', t) || middle(t);
  }

  /* ---------- kwestie: głos, gesty i spojrzenia jako listy zmian w czasie akcji ---------- */
  const said = new Map();
  function script(o1 = {}) {
    last0 = o1; const { studio: o = { hostA: 'robot-watchmaker', hostB: '', slides: [] }, lines: list = [], title: name = '', layout = [] } = o1;
    build(o); props = o; title = name; L = layout;
    // nagrany głos odcinka (Piper) — a gdy go nie ma, głos liczony w przeglądarce (SpeechKit)
    const pack = o.voice ? packNow(o.voice) : null; packing = pack === undefined ? loadPack(o.voice).then(() => { if (last0 === o1) script(o1); }) : null;
    lines = list.map((l) => {
      const rec = lineOf(pack, o[l.who], l.say || l.text); if (rec) return { ...l, plan: rec.plan, speech: { samples: rec.samples, sr: rec.sr }, recorded: true };
      if (packing) return { ...l, plan: { ev: [], end: (l.say || l.text).length / 14 }, speech: { samples: new Float32Array(8), sr: 44100 } };
      const c = listed(o[l.who]), voice = c ? c.voice : VOICE, words = l.say || l.text, k = words + '|' + JSON.stringify(voice);
      if (!said.has(k)) { if (said.size > 200) said.clear(); said.set(k, speak(words, voice)); }
      const r = said.get(k); return { ...l, voice, plan: r.plan, speech: { samples: r.samples, sr: r.sr } };
    });
    for (const [who, k] of Object.entries(KEY)) {
      const mine = lines.filter((l) => l.who === who); moves[k] = [{ t: -1e9, v: 'rest' }]; looks[k] = [{ t: -1e9, v: mine.length ? mine[0].look : 'camera' }];
      mine.forEach((l, i) => {
        moves[k].push({ t: l.at - (l.gesture === 'show' ? PICK : LEAD), v: l.gesture }); const end = l.at + l.plan.end + TAIL, next = mine[i + 1];
        if (!next || next.at - LEAD - end > GAP) moves[k].push({ t: end, v: 'rest' });
      });
      // mówi — patrzy, gdzie każe kwestia; słucha — patrzy na tego, kto mówi
      for (const l of lines) looks[k].push({ t: l.at - LEAD, v: l.who === who ? l.look : 'partner' });
      for (const x of o.looks || []) if (x.who === who) looks[k].push({ t: x.at, v: x.look });
    }
    for (const list2 of [moves, looks]) for (const k of ['A', 'B']) list2[k].sort((a, b) => a.t - b.t);
    for (const [who, k] of Object.entries(KEY)) walks[k].set((o.places || []).filter((p) => p.who === who));
    const flock = o.pigeon || []; if (flock.length && !bird) { bird = createPigeon(SPOTS); root.add(bird.group); } if (bird) bird.script(flock);
    slidesKit.load(o.slides || [], name).then(() => { if (studio) studio.screen.draw(slidesKit.draw, 15); }); studio.screen.draw(slidesKit.draw, 15);
  }
  const last = (list, t) => { let i = 0; while (i + 1 < list.length && list[i + 1].t <= t) i++; return i; };

  /* ---------- gołąb: gdzie może usiąść (miejsca na prowadzącym idą razem z nim) ---------- */
  const fixed = (x, y, z, yaw) => () => ({ p: new THREE.Vector3(x, y, z), yaw });
  const onHost = (spot) => (t) => { const [dx, dy, dz] = (ofHost('A', 'perch') || PERCH)[spot], w = walks.A.at(t), c = Math.cos(w.yaw), s = Math.sin(w.yaw); return { p: new THREE.Vector3(w.x + dx * c + dz * s, eyeY('A', w.sit) + dy, w.z - dx * s + dz * c), yaw: w.yaw }; };
  const SPOTS = { table: fixed(0.05, 0.752, 0.16, 0.25), tableLeft: fixed(-0.3, 0.752, 0.2, 0.5), tableRight: fixed(0.72, 0.752, 0.1, -0.7), screen: fixed(0.52, 2.21, -2.47, -0.35), head: onHost('head'), shoulder: onHost('shoulder'), away: fixed(2.9, 2.25, -1.5, -1),
    chair: () => ({ p: chairTop.clone(), yaw: -0.5 }) };

  /* ---------- spojrzenie: kąt głowy względem ustawienia ciała ---------- */
  function toward(k, p, t) {
    const w = walks[k].at(t), e = eyesAt(k, t), x = p.x - e.x, y = p.y - e.y, z = p.z - e.z; let a = Math.atan2(x, z) - w.yaw; a = Math.atan2(Math.sin(a), Math.cos(a));
    return [Math.max(-1.15, Math.min(1.15, a)), Math.max(-0.5, Math.min(0.55, -Math.atan2(y, Math.hypot(x, z))))];
  }
  const blend = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  // kamera na antenie w chwili akcji; po cięciu prowadzący odwraca się do następnej z krótkim opóźnieniem, jak w telewizji
  const cameraAt = (x, t) => { const s = shotAt(x.shot, Math.max(0, Math.min(x.shot.dur, t - x.world))); return RIGS[s.rig].pose(t, ctx, s.params).position; };
  function liveShot(t) { let i = L.findIndex((x) => t >= x.world && t < x.world + x.shot.dur); if (i < 0) i = L.length && t < L[0].world ? 0 : L.length - 1; return i; }
  function toLive(k, t) {
    if (!L.length) return toward(k, camera(0).position, t);
    const i = liveShot(t), here = toward(k, cameraAt(L[i], t), t), b = L[i - 1], into = t - L[i].world - CUT_DELAY;
    if (!b || into >= TURN || Math.abs(b.world + b.shot.dur - L[i].world) > 1e-6) return here;
    return blend(toward(k, cameraAt(b, Math.min(t, b.world + b.shot.dur)), t), here, smooth(into / TURN));
  }
  const screenAt = () => studio.screen.group.getWorldPosition(new THREE.Vector3());
  function gaze(k, v, t) {
    if (v === 'partner') return toward(k, headOf(k === 'A' ? 'hostB' : 'hostA', t) || studio.marks[k === 'A' ? 'B' : 'A'].eyes, t);
    if (v === 'screen') return toward(k, screenAt(), t);
    if (v === 'table') return toward(k, new THREE.Vector3(0, 0.75, eyesAt(k, t).z + 0.35), t);
    if (v === 'pigeon' && bird) return toward(k, bird.where(t).add(new THREE.Vector3(0, 0.12, 0)), t);
    if (v === 'sheet') return toward(k, sheetPoint(t), t);
    return toLive(k, t);
  }

  /* ---------- kartka: leży na stole, a przy geście „pokazuje kartkę” jest w prawej dłoni ---------- */
  // odcinki gestu „show”: chwila sięgnięcia i odłożenia
  // cięcie, które przenosi prowadzącego z fotela albo na fotel, kończy też gest i odkłada kartkę
  const sinceJump = (k, t) => { let j = -1e9; for (const x of walks[k].jumps) if (x <= t) j = x; return j; };
  function holding(k, t) {
    const m = moves[k], J = sinceJump(k, t); let i = last(m, t); if (m[i].v !== 'show' && (!i || m[i - 1].t < J)) return null; if (m[i].v === 'show' && m[i].t < J) return null; if (m[i].v !== 'show' && i > 0 && m[i - 1].v === 'show' && t - m[i].t < PICK) return { u: 1 - (t - m[i].t) / PICK, back: true };
    if (m[i].v !== 'show') return null; while (i > 0 && m[i - 1].v === 'show') i--; return { u: Math.min(1, (t - m[i].t) / PICK), back: false };
  }
  // gdzie jest środek kartki (z miejsca prowadzącego, bez drgań dłoni — dla kamery i spojrzenia)
  function sheetPoint(t) {
    for (const k of ['A', 'B']) { const x = studio.hosts[k] && holding(k, t); if (!x) continue; const w = walks[k].at(t), e = eyesAt(k, t), c = Math.cos(w.yaw), s = Math.sin(w.yaw), u = smooth((x.u - GRAB) / (1 - GRAB)); return DESK.clone().lerp(e.add(new THREE.Vector3(-0.27 * c + 0.2 * s, -0.12, 0.27 * s + 0.2 * c)), u); }
    return DESK.clone();
  }
  function placeSheet(t) {
    paper.group.visible = props.sheet !== false; if (!paper.group.visible) return;
    let who = null, h = null; for (const k of ['A', 'B']) if (studio.hosts[k] && studio.hosts[k].hand) { const x = holding(k, t); if (x) { who = k; h = x; } }
    const w = who && walks[who].at(t), up = who && w.place !== 'chair';   // wstał od stołu — kartka z kieszeni, na stole jej nie ma
    if (!who || (h.u < GRAB && !up)) { paper.group.position.copy(DESK); paper.group.quaternion.copy(FLAT); if (['A', 'B'].some((k) => studio.hosts[k] && moves[k].some((m) => m.v === 'show') && walks[k].at(t).place !== 'chair')) paper.group.visible = false; return; }
    if (h.u < GRAB) { paper.group.visible = false; return; }
    const wr = studio.hosts[who].hand('R'); wr.updateWorldMatrix(true, false); V.set(0.004, -0.036, 0.055).applyMatrix4(wr.matrixWorld);
    // przodem do kamery na antenie, lekko odchylona
    const c = L.length ? cameraAt(L[liveShot(t)], t) : camera(0).position; M.lookAt(c, V.clone().setY(c.y + (V.y - c.y) * 0.5), UP); Q.setFromRotationMatrix(M).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.04, 0, -0.07)));
    const u = smooth((h.u - GRAB) / (1 - GRAB)); paper.group.quaternion.slerpQuaternions(up ? Q : FLAT, Q, u); paper.group.position.copy(V).addScaledVector(V.set(0, 1, 0).applyQuaternion(paper.group.quaternion), -0.035);
  }

  /* ---------- świat w chwili t ---------- */
  function setWorld(t) {
    now = t;
    for (const k of ['A', 'B']) {
      const h = studio.hosts[k]; if (!h) continue;
      const w = walks[k].at(t), m = moves[k], i = last(m, t), g = looks[k], l = lines.find((x) => KEY[x.who] === k && t >= x.at - 0.2 && t <= x.at + x.plan.end + 0.4);
      const lookAt = (t) => { const j = last(g, t), u = smooth((t - g[j].t) / TURN), eye = w.moving && g[j].v === 'camera' ? blend([0, 0], gaze(k, 'camera', t), 0.6) : gaze(k, g[j].v, t); return j && u < 1 ? blend(gaze(k, g[j - 1].v, t), eye, u) : eye; };
      const hold = holding(k, t), local = (p) => { const x = p.x - w.x, z = p.z - w.z, c = Math.cos(w.yaw), s = Math.sin(w.yaw); return [x * c - z * s, p.y, x * s + z * c]; };
      const J = sinceJump(k, t), old = i > 0 && m[i - 1].t < J, slow = m[i].v === 'show' || (i && m[i - 1].v === 'show'), grab = hold ? (w.sit ? local(DESK.clone().add(V.set(0.02, 0.05, -0.03))) : [-0.12, 0.65 * eyeY(k, 0), 0.2]) : null;
      h.group.position.set(w.x, 0, w.z);
      h.animate(t, { sit: w.sit, yaw: w.yaw, walk: w.walk, seed: k === 'A' ? 1 : 2, gesture: m[i].v === 'show' && m[i].t < J ? 'rest' : m[i].v, from: i && !(old && m[i - 1].v === 'show') ? m[i - 1].v : 'rest', blend: (t - m[i].t) / (slow ? PICK : MOVE), since: t - m[i].t, point: local(screenAt()),
        ...(grab ? { reach: { p: grab, k: hold.u < GRAB ? smooth(hold.u / GRAB) : 1 - smooth((hold.u - GRAB) / 0.4) } } : {}),
        look: lookAt(t), next: lookAt(t + GLANCE), ...(l ? { plan: l.plan, at: t - l.at } : {}) });
    }
    if (bird) bird.at(t);
    studio.screen.showAt(Math.max(0, t)); for (const b of beams) b.tick(t); studio.group.updateMatrixWorld(true); placeSheet(t); paper.group.updateMatrixWorld(true); if (bird) bird.group.updateMatrixWorld(true);
  }
  const subj = { position: new THREE.Vector3(), forward: new THREE.Vector3(0, 0, 1) }, none = () => {}, subject = (t = now) => { subj.position.copy(middle(t)); return subj; };
  const ctx = { camera, focus, target, ahead, subject };
  return {
    kind: 'studio', get studio() { return studio; }, get bird() { return bird; }, script, shots(layout) { L = layout; }, setWorld, headOf, ctx, subject, ao: { k: 0.7, radius: 0.5 },
    ready: async () => { while (packing) await packing; await slidesKit.load(props.slides || [], title); },
    get lines() { return lines; }, jumps: (who) => walks[KEY[who]].jumps,
    show(v) {
      on = !!v; root.visible = on; const { base, look, scene } = stage;
      if (on) {   // wnętrze: bez nieba, słońca i gruntu
        base.setSkyMode('space'); base.setSurface('none'); base.sun.intensity = 0; base.sun.castShadow = false; base.hemi.intensity = 0; look.sunVisible = 0; look.set({ ...LOOK_DEFAULTS, ...STUDIO_LOOK });
      } else { look.set(LOOK_PRESETS.clean); base.setSpaceEnvironment(null); scene.environment = null; }
    },
    prepare(cam, height) { lamps.update(cam); motes.tick(now, height); if (stage.scene.environment !== env.texture) { stage.base.setSpaceEnvironment(env.texture); stage.scene.environmentIntensity = 0.75; } },
    // mikrofony przy prowadzących: głos tak samo głośny z każdej kamery
    voices(world, spans, gain = 1) { return lines.filter((l) => present(l.who)).flatMap((l) => lineVoices(l, spans, { gain: (l.recorded ? 1.9 : 0.85) * gain, at: null })); }, present,
    // gołąb: skrzydła przy starcie, grucha, gdy dziobie albo stoi z „coo”
    hits(filmOf) {
      const out = []; if (!bird) return out;
      for (const m of props.pigeon || []) { const T = filmOf(m.at); if (T == null) continue; const at = () => bird.where(m.at + 0.2), snd = m.do === 'fly' ? { sound: 'wings', params: { beats: 9, rate: 8 } } : m.coo ? { sound: 'bird', params: { species: 6 } } : null; if (snd) out.push({ start: T, sound: snd, at, ref: 2.5, gain: m.do === 'fly' ? 0.8 : 0.9 }); }
      return out;
    },
    sounds: () => [],
    // tego planu droga nie dotyczy
    cast: { actors: {} }, speedAt: () => 0, reset: none, pov: none, setTornado: none, stepTornado: none, tornadoPath: none, tornadoPos: () => [0, 0], drive: none, setPaint: none,
  };
}
