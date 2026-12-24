// Glob — kamera (js/start/globe/camera.js): patrzy na miejsce (szerokość, długość) z odległości d, z obrotem yaw
// i nachyleniem pitch; up — wysokość celu nad ziemią. Przelot idzie po kole wielkim, a odległość zmienia się w skali
// logarytmicznej (z orbity do kilku metrów), z łukiem w górę na dłuższych trasach.
//   createCamera(camera, { size, uniforms, home, drop — o ile pikseli niżej stoi glob widziany z orbity }) → { V — stan, goal — cel, flyTo(o, sekundy), step(dt) → czy coś się zmieniło,
//     flying(), stop(), pan(dx, dy), look(dx, dy) }
import { RE, D2R, site, vec, latLon, angle, dot } from '../../envs/space/earth/site.js';

export const wrap = (a) => ((a + 540) % 360) - 180;
const smooth = (x) => x * x * (3 - 2 * x), TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function createCamera(camera, { size, uniforms: U, home, drop = 0 }) {
  const V = { ...home, up: 0 }, goal = { ...home, up: 0 };
  let fly = null, shift = 0, lower = drop, dirty = true;

  /** odległość, z której cała Ziemia ma na ekranie promień px pikseli */
  const distanceFor = (px) => RE / Math.sin(Math.atan(px / (size()[1] / 2) * Math.tan(camera.fov * D2R / 2))) - RE;

  function flyTo(o, seconds) {
    const a = { ...V }, b = { ...goal, up: 0, ...o }, va = vec(a.lat, a.lon), vb = vec(b.lat, b.lon), ang = angle(va, vb);
    b.yaw = a.yaw + ((b.yaw - a.yaw + Math.PI * 9) % TAU) - Math.PI;   // obrót krótszą drogą
    Object.assign(goal, b);
    const arc = Math.max(0, Math.log(ang * RE * 1.3 / Math.max(a.d, b.d)));
    const sec = seconds || 1.4 + 1.5 * Math.min(1, ang * 1.4) + 0.16 * Math.abs(Math.log(a.d / b.d));
    fly = { a, b, va, vb, ang, arc, t: 0, sec: calm.matches ? 0.01 : sec };
  }

  function flight(dt) {
    fly.t = Math.min(1, fly.t + dt / fly.sec);
    const { a, b, va, vb, ang } = fly, s = smooth(fly.t), e = smooth(Math.min(1, s * 1.35)), k = Math.sin(ang);
    if (e >= 1) { V.lat = b.lat; V.lon = b.lon; } else if (ang > 1e-6) {
      const p = Math.sin((1 - e) * ang) / k, q = Math.sin(e * ang) / k;
      [V.lat, V.lon] = latLon(va.map((x, i) => x * p + vb[i] * q));
    }
    V.d = Math.exp(Math.log(a.d) * (1 - s) + Math.log(b.d) * s + fly.arc * Math.sin(Math.PI * s));
    const turn = b.d < 5000 ? smooth(Math.max(0, (s - 0.45) / 0.55)) : s;   // przechył dopiero przy ziemi
    V.yaw = a.yaw + (b.yaw - a.yaw) * turn; V.pitch = a.pitch + (b.pitch - a.pitch) * turn; V.up = a.up + (b.up - a.up) * s;
    if (fly.t >= 1) { fly = null; Object.assign(V, goal); }
  }

  // bez przelotu: miękko do celu
  function follow(dt) {
    const k = 1 - Math.exp(-dt * 12), o = { ...V };
    V.lat += (goal.lat - V.lat) * k; V.lon = wrap(V.lon + wrap(goal.lon - V.lon) * k); V.d *= (goal.d / V.d) ** k;
    V.yaw += (goal.yaw - V.yaw) * k; V.pitch += (goal.pitch - V.pitch) * k;
    return Math.abs(o.lat - V.lat) + Math.abs(o.lon - V.lon) > 1e-10 * V.d || Math.abs(o.d / V.d - 1) > 1e-5 || Math.abs(o.yaw - V.yaw) + Math.abs(o.pitch - V.pitch) > 1e-5;
  }

  /** dt — sekundy; near — kamera przy miejscu: środek obrazu przesunięty obok karty, na orbicie obok bocznej kolumny */
  function step(dt, near) {
    if (fly) { flight(dt); dirty = true; } else if (follow(dt)) dirty = true;
    const [W, H] = size(), F = site(V.lat, V.lon), c = Math.cos(V.pitch);
    const eye = [Math.sin(V.yaw) * c * V.d, Math.max(Math.max(0.02, V.d * 0.03), Math.sin(V.pitch) * V.d + V.up), Math.cos(V.yaw) * c * V.d];
    camera.position.set(...eye);
    camera.up.set(...(V.pitch > 1.45 ? [-Math.sin(V.yaw), 0.2, -Math.cos(V.yaw)] : [0, 1, 0]));
    camera.near = Math.max(0.004, V.d * 0.02); camera.far = Math.max(2000, V.d * 60);
    camera.lookAt(0, V.up, 0);
    const aside = W > 900 ? (near ? -58 : 126) : 0, was = shift;
    shift += (aside - shift) * (fly ? Math.min(1, dt * 3) : 1);
    const down = near ? 0 : drop, wasDown = lower;   // na orbicie pod paskiem wyszukiwania, przy miejscu na środku
    lower += (down - lower) * (fly ? Math.min(1, dt * 3) : 1);
    if (shift !== was || lower !== wasDown) dirty = true;
    camera.setViewOffset(W, H, -shift, -lower, W, H); camera.updateMatrixWorld();
    // położenie kamery dla shadera Ziemi (kilometry, js/envs/space/earth/earth-sky.js)
    const x = F.ecef([1, 0, 0]), y = F.ecef([0, 1, 0]), z = F.ecef([0, 0, 1]);
    U.uE.value.set(x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]);
    const r = Math.hypot(eye[0], eye[1] + RE, eye[2]), above = (dot(eye, eye) + 2 * RE * eye[1]) / (r + RE);   // wysokość bez utraty cyfr
    U.uC.value.set(eye[0] / 1000, eye[1] / 1000 + RE / 1000, eye[2] / 1000);
    U.uH.value = Math.max(2e-5, above / 1000); U.uCam.value.set(eye[0] / 1000, eye[2] / 1000);
    U.uPx.value = camera.fov * D2R / H;
    const d = dirty; dirty = false; return d;
  }

  const metresPerPixel = () => 2 * V.d * Math.tan(camera.fov * D2R / 2) / size()[1];
  return {
    V, goal, flyTo, step, distanceFor,
    flying: () => !!fly,
    landing: () => !!fly && fly.b.d < 5000,
    stop() { if (fly) { fly = null; Object.assign(goal, V); } },
    /** obrót globu przeciąganiem: punkt pod palcem zostaje pod palcem */
    pan(dx, dy) {
      const k = metresPerPixel() / RE / D2R * Math.min(1, 0.55 + 0.45 * 1.2e7 / Math.max(1.2e7, V.d)), c = Math.cos(V.yaw), s = Math.sin(V.yaw), x = -dx * k, y = dy * k;
      goal.lat = Math.max(-84, Math.min(84, goal.lat + y * c + x * s));
      goal.lon = wrap(goal.lon + (x * c - y * s) / Math.max(0.15, Math.cos(goal.lat * D2R)));
      V.lat = goal.lat; V.lon = goal.lon; dirty = true;
    },
    /** rozglądanie się na miejscu */
    look(dx, dy) { goal.yaw -= dx * 0.006; goal.pitch = Math.max(0.06, Math.min(1.35, goal.pitch + dy * 0.005)); },
    touch() { dirty = true; },
  };
}
