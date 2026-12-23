// Miejsce na Ziemi (js/envs/space/earth/site.js): przeliczenia między szerokością i długością a układem lokalnym
// (x — wschód, y — góra, z — południe; początek na powierzchni) i układem Ziemi (z — biegun północny).
// Z Tornado.io (js/behaviors/launch/earth.js, funkcja site); bez Three.js.
//   site(lat, lon) → { ecef(v), local(v) } — wektor z układu lokalnego do układu Ziemi i z powrotem
//   vec(lat, lon) → wektor jednostkowy od środka Ziemi; latLon(v) → [szerokość, długość]; angle(a, b) → kąt (rad)
export const RE = 6371000, D2R = Math.PI / 180;

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vec = (lat, lon) => {
  const f = lat * D2R, l = lon * D2R;
  return [Math.cos(f) * Math.cos(l), Math.cos(f) * Math.sin(l), Math.sin(f)];
};
export const latLon = (v) => [Math.asin(Math.max(-1, Math.min(1, v[2]))) / D2R, Math.atan2(v[1], v[0]) / D2R];
export const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b))));

export function site(lat, lon) {
  const f = lat * D2R, l = lon * D2R;
  const E = [-Math.sin(l), Math.cos(l), 0], U = vec(lat, lon);
  const N = [-Math.sin(f) * Math.cos(l), -Math.sin(f) * Math.sin(l), Math.cos(f)];
  return {
    ecef: (v) => [0, 1, 2].map((i) => E[i] * v[0] + U[i] * v[1] - N[i] * v[2]),
    local: (v) => [dot(E, v), dot(U, v), -dot(N, v)],
  };
}
