// Doba w 10 minut i pogoda. Tor słońca liczony jak na 52° szerokości w połowie sierpnia, noc oświetla księżyc w pełni.
// Pogoda przechodzi płynnie między stanami; ziemia moknie w deszczu i powoli schnie.
import * as THREE from 'three/webgpu';
import { Fn, float, vec2, vec3, vec4, attribute, uv, positionLocal, normalLocal, mix, smoothstep, step, time, sin, floor, fract, cameraWorldMatrix } from 'three/tsl';
import { SUN } from './world.js';
import { U, worldMap, instMesh, hash } from './shading.js';
import { ringAttrs, wrapCell } from './ground.js';
import { rng, clamp, lerp, smooth } from './util.js';

export const DAY = 600; // sekund na dobę
const LAT = 52 * Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
const START = 14 + 32 / 60;
function track(h, decl, out) { // godzina słoneczna -> kierunek; azymut liczony od południa na zachód
  const H = (h - 12) * Math.PI / 12, d = decl * Math.PI / 180, y = Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(H), c = Math.sqrt(1 - y * y), a = Math.atan2(Math.cos(d) * Math.sin(H), Math.sin(LAT) * Math.cos(d) * Math.cos(H) - Math.cos(LAT) * Math.sin(d)) + track.off;
  return out.set(Math.sin(a) * c, y, Math.cos(a) * c);
}
track.off = 0; { const t = track(START, 14, V(0, 0, 0)); track.off = Math.atan2(SUN.x, SUN.z) - Math.atan2(t.x, t.z); }

//            chmury deszcz mgła wiatr burza  co dalej
const STATES = {
  pogodnie: [0.35, 0, 0, 0.55, 0, ['chmury', 'chmury', 'mgla', 'pogodnie']],
  chmury: [0.70, 0, 0.03, 0.8, 0, ['deszcz', 'deszcz', 'pogodnie', 'burza', 'mgla']],
  mgla: [0.55, 0, 0.62, 0.12, 0, ['pogodnie', 'chmury']],
  deszcz: [0.92, 0.6, 0.12, 0.85, 0, ['poDeszczu', 'burza', 'poDeszczu']],
  burza: [1, 1, 0.16, 1.5, 1, ['deszcz', 'poDeszczu']],
  poDeszczu: [0.5, 0, 0.3, 0.3, 0, ['pogodnie', 'mgla', 'pogodnie']],
};
export function makeWeather(scene, S, envs, seed = Date.now() & 0xffff) {
  const r = rng(seed), w = { hour: START, clock: 0, name: 'pogodnie', left: r.range(70, 110), cloud: 0.35, rain: 0, fog: 0, wind: 0.55, storm: 0, wet: 0, day: 1, sunY: 1, flash: 0, thunder: null, hold: false };
  const C = (x, y, z) => new THREE.Color(x, y, z), sunHigh = C(1, 0.9, 0.74), sunLow = C(1, 0.36, 0.10), moon = C(0.60, 0.76, 1), base = envs.map(m => m.envMapIntensity), day = V(0, 0, 0), mdir = V(0, 0, 0), g = C(0, 0, 0); let bolt = 9, spark = [];
  const set = (c, a, b, t) => c.copy(a).lerp(b, t);
  const HD = C(0.62, 0.8, 1.15), HC = C(0.72, 0.76, 0.82), HN = C(0.030, 0.044, 0.085), HE = C(0.55, 0.38, 0.42), GD = C(0.34, 0.32, 0.15), GN = C(0.010, 0.012, 0.012), AD = C(0.62, 0.78, 1), AC = C(0.60, 0.64, 0.68), AN = C(0.013, 0.019, 0.034), AE = C(0.62, 0.36, 0.28);
  w.set = name => { w.name = name; [w.cloud, w.rain, w.fog, w.wind, w.storm] = STATES[name]; w.wet = w.rain ? 1 : w.wet; };
  w.update = dt => {
    w.clock += dt; w.hour = (START + w.clock * 24 / DAY) % 24;
    if (!w.hold && (w.left -= dt) < 0) { const dawn = w.hour > 3 && w.hour < 6.5; w.name = dawn && r() < 0.5 ? 'mgla' : r.pick(STATES[w.name][5]); w.left = r.range(55, 120); }
    const to = STATES[w.name], e = 1 - Math.exp(-dt / 9); w.cloud += (to[0] - w.cloud) * e; w.rain += ((w.cloud > 0.75 ? to[1] : 0) - w.rain) * e; w.fog += (to[2] - w.fog) * e * 0.7; w.wind += (to[3] - w.wind) * e; w.storm += (to[4] - w.storm) * e;
    w.wet = clamp(w.wet + dt * (w.rain > 0.08 ? w.rain / 22 : -1 / 80));
    // błyskawica: kilka szybkich rozbłysków, grzmot dobiega po chwili
    w.thunder = null; if (w.storm > 0.55 && (bolt -= dt) < 0) { bolt = r.range(7, 24); const n = 2 + (r() * 3 | 0), a = r() * 6.283, d = r.range(300, 1500); let t = 0; spark = []; for (let i = 0; i < n; i++) { spark.push([t, r.range(0.5, 1)]); t += r.range(0.05, 0.16); } w.thunder = { a, d, delay: d / 340 }; }
    w.flash *= Math.exp(-dt * 11); spark = spark.filter(s => { s[0] -= dt; if (s[0] <= 0) { w.flash = Math.max(w.flash, s[1]); return false; } return true; });

    track(w.hour, 14, day); track((w.hour + 11.4) % 24, 9, mdir); const sy = w.sunY = day.y, heavy = smooth(0.45, 0.95, w.cloud), D = w.day = smooth(-0.15, 0.22, sy), dusk = smooth(-0.24, -0.02, sy) * smooth(0.34, 0.06, sy) * (1 - heavy * 0.7);
    U.sunD.value.copy(day); U.moonD.value.copy(mdir); U.day.value = D; U.dusk.value = dusk;
    const night = sy < -0.03, L = night ? mdir : day, up = night ? smooth(-0.05, -0.17, sy) * smooth(0.02, 0.16, mdir.y) : smooth(-0.012, 0.11, sy);
    SUN.copy(L); SUN.y = Math.max(SUN.y, 0.085); SUN.normalize();
    if (night) g.copy(moon).multiplyScalar(0.42 * up * lerp(1, 0.12, heavy)); else set(g, sunLow, sunHigh, smooth(0.02, 0.42, sy)).multiplyScalar(14 * up * lerp(0.45, 1, smooth(0, 0.3, sy)) * lerp(1, 0.035, heavy));
    U.sunColor.value.copy(g); S.sun.color.copy(g); S.sun.position.copy(SUN).multiplyScalar(100);
    const f = w.flash, dim = lerp(1, 0.52, heavy);
    set(S.hemi.color, HN, HD, D); if (heavy) S.hemi.color.lerp(g.copy(HC).multiplyScalar(lerp(0.05, 1, D)), heavy); S.hemi.color.lerp(HE, dusk * 0.5 * (1 - D * 0.5)); S.hemi.color.multiplyScalar(dim); S.hemi.color.r += f * 1.1; S.hemi.color.g += f * 1.25; S.hemi.color.b += f * 1.6;
    set(S.hemi.groundColor, GN, GD, D).multiplyScalar(dim);
    set(U.amb.value, AN, AD, D); if (heavy || w.fog > 0.05) U.amb.value.lerp(g.copy(AC).multiplyScalar(lerp(0.022, 1, D)), Math.max(heavy, w.fog)); U.amb.value.lerp(AE, dusk * 0.42 * (1 - D * 0.6)); U.amb.value.multiplyScalar(dim); U.amb.value.r += f * 0.35; U.amb.value.g += f * 0.4; U.amb.value.b += f * 0.5;
    U.cloud.value = w.cloud; U.rain.value = w.rain; U.fog.value = w.fog; U.wind.value = w.wind * lerp(0.35, 1, Math.max(D, w.storm)); U.wet.value = w.wet; U.flash.value = f; U.dust.value = D * (1 - heavy) * (1 - w.wet); U.expo.value = 1 - D;
    const k = lerp(0.012, 1, D) * lerp(1, 0.55, heavy) + f * 0.4; envs.forEach((m, i) => { m.envMapIntensity = base[i] * k; });
  };
  // skok pogody, gdy las zmienia się za zasłoną z liści
  w.jump = () => { if (w.hold) return; const o = Object.keys(STATES).filter(k => k !== w.name); w.name = r.pick(o); w.left = r.range(60, 120); const t = STATES[w.name]; for (const [k, i] of [['cloud', 0], ['rain', 1], ['fog', 2], ['wind', 3], ['storm', 4]]) w[k] = lerp(w[k], t[i], 0.7); if (w.rain > 0.2) w.wet = Math.max(w.wet, 0.5); };
  w.text = () => { const t = Date.UTC(2026, 7, 14) + Math.round((START * 3600 + w.clock * 86400 / DAY) * 1000); return new Date(t).toISOString().slice(0, 19).replace('T', ' '); };

  // --- deszcz: smugi zawijane wokół kamery; pod koronami rzadszy ---
  const add = (geo, n, size, seed2, fill) => { const [a, b] = ringAttrs(n, size, seed2), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), cell = wrapCell(size), ip = attribute('iPos', 'vec4'), rr = attribute('iRot', 'vec4'); fill(m, cell, ip, rr); const q = instMesh(geo, a, b, n, m, false); q.receiveShadow = false; q.visible = false; scene.add(q); return q; };
  const col = U.amb.mul(1.15).add(U.sunColor.mul(0.02));
  const drops = add(new THREE.PlaneGeometry(1, 1), 3400, 17, 811, (m, cell, ip, rr) => {
    m.positionNode = Fn(() => {
      const M = worldMap(cell), T = 9, y = fract(ip.z.sub(time.mul(rr.y.mul(0.3).add(0.85)))).mul(T), on = step(ip.w, U.rain.mul(mix(1, 0.5, M.g))), right = cameraWorldMatrix.mul(vec4(1, 0, 0, 0)).xyz, slant = U.wind.mul(0.11);
      const p = vec3(cell.x, M.r.add(y), cell.y).add(right.mul(positionLocal.x.mul(0.0068))).add(vec3(slant, 1, slant.mul(0.5)).mul(positionLocal.y.mul(0.42)));
      return mix(vec3(cell.x, -60, cell.y), p, on);
    })(); m.colorNode = col; m.opacityNode = smoothstep(0.5, 0.0, uv().x.sub(0.5).abs()).mul(smoothstep(0, 0.4, uv().y)).mul(smoothstep(1, 0.7, uv().y)).mul(0.46);
  });
  const splash = add(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), 900, 15, 812, (m, cell, ip, rr) => {
    const t = time.mul(rr.y.mul(1.4).add(1.6)).add(ip.z.mul(9)), n = floor(t), u = fract(t), c = cell.add(vec2(hash(vec2(n, ip.z.mul(97))), hash(vec2(n.add(41), ip.z.mul(53)))).sub(0.5).mul(0.9));
    m.positionNode = Fn(() => { const M = worldMap(c), on = step(ip.w, U.rain.mul(mix(1, 0.45, M.g))); return mix(vec3(c.x, -60, c.y), vec3(c.x, M.r.add(0.014), c.y).add(positionLocal.mul(u.mul(0.075).add(0.012))), on); })();
    const q = uv().sub(0.5).length().mul(2); m.colorNode = col.mul(1.3); m.opacityNode = smoothstep(0.55, 0.85, q).mul(smoothstep(1, 0.88, q)).mul(u.oneMinus()).mul(0.5);
  });
  let shown = 0; w.show = () => { drops.visible = splash.visible = w.rain > 0.02 || shown++ < 3; };
  w.update(0); return w;
}
