// Laboratorium lądu — podgląd biegu potoków (js/envs/land/streams.js, stage.streams): linie na mapie morskiej, na życzenie
// także na terenie, i liczby w oknie „Mapa”. To sam bieg; woda w nim — stage.setStreamWater (js/envs/water/streamwater.js).
// createStreamsView({ scene, stage, box, toggle }) → { set() po zmianie świata, chart(ctx, W) — rysunek na mapie, follow(camera) }
import * as THREE from '../../../vendor/three/three.module.js';

const LIFT = 2;   // m nad gruntem, żeby linia nie ginęła w siatce terenu
const el = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
const km = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`), flow = (q) => (q < 1 ? `${Math.round(q * 1000)} l/s` : `${q.toFixed(1)} m³/s`);

export function createStreamsView({ scene, stage, box, toggle }) {
  const group = new THREE.Group(), mat = new THREE.LineBasicMaterial({ color: 0x3fa2ff, fog: false, toneMapped: false }); group.visible = false; scene.add(group);
  let S = null, T = null, built = null;
  // linie buduje się dopiero po włączeniu; na mapie zawijanej ta sama geometria stoi w dziewięciu miejscach wokół kamery
  function build() {
    if (built === T) return; built = T;
    for (const l of [...group.children]) group.remove(l); if (group.userData.geo) group.userData.geo.dispose(); group.userData.geo = null;
    if (!S || !S.streams.length) return;
    const p = []; for (const s of S.streams) for (let i = 1; i < s.n; i++) for (const k of [i - 1, i]) p.push(s.x[k], Math.max(s.y[k], stage.terrainAt(s.x[k], s.z[k]) ?? 0) + LIFT, s.z[k]);
    const g = group.userData.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const r = T.wrap ? [-1, 0, 1] : [0];
    for (const a of r) for (const b of r) { const l = new THREE.LineSegments(g, mat); l.position.set(a * T.size, 0, b * T.size); l.castShadow = l.receiveShadow = false; group.add(l); }
  }
  const show = () => { group.visible = toggle.checked; if (toggle.checked) build(); };
  toggle.onchange = show;
  return {
    set() {
      T = stage.land; S = stage.streams; built = null; show();
      const L = S ? S.streams : [], end = (s, k) => s[k][s.n - 1], long = L.reduce((a, s) => (s.length > (a ? a.length : 0) ? s : a), null), big = L.reduce((a, s) => (end(s, 'flow') > (a ? end(a, 'flow') : 0) ? s : a), null);
      toggle.disabled = !L.length;
      const rows = [['Streams', String(L.length)]];
      if (L.length) rows.push(['Together', `${km(S.length)} · ${S.density.toFixed(1)} km/km²`], ['Longest', km(long.length)], ['Largest at its mouth', `${flow(end(big, 'flow'))} · ${end(big, 'width').toFixed(1)} × ${end(big, 'depth').toFixed(2)} m · ${end(big, 'speed').toFixed(1)} m/s`], ['Its catchment', `${end(big, 'area').toFixed(1)} km²`]);
      if (S && S.ponds.length) rows.push(['Ponds', String(S.ponds.length)]);
      box.replaceChildren(...rows.flatMap(([a, b]) => [el('span', a), el('b', b)]));
    },
    chart(ctx, W) {
      if (!S || !S.streams.length) return;
      const k = W / T.size, turns = T.wrap ? [-1, 0, 1] : [0];
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, W); ctx.clip(); ctx.strokeStyle = '#3fa2ff'; ctx.lineCap = 'round';
      for (const s of S.streams) {
        ctx.lineWidth = 0.6 + 0.35 * s.order; ctx.beginPath();
        for (const a of turns) for (const b of turns) for (let i = 0; i < s.n; i++) { const x = s.x[i] * k + a * W, z = s.z[i] * k + b * W; if (i) ctx.lineTo(x, z); else ctx.moveTo(x, z); }
        ctx.stroke();
      }
      ctx.restore();
    },
    follow(camera) { if (group.visible && T && T.wrap) group.position.set(Math.floor(camera.position.x / T.size) * T.size, 0, Math.floor(camera.position.z / T.size) * T.size); },
  };
}
