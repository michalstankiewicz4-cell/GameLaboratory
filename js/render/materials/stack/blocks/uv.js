// Ułożenie kafelków: obrót, rozciągnięcie i przesunięcie wzoru na modelu.
export default {
  id: 'uv', group: 'uv', label: 'Turn and stretch', note: 'Turns, stretches and moves the pattern on the model.', needs: 'maps',
  fields: {
    turn: { label: 'Turn', type: 'range', min: -180, max: 180, step: 1, def: 45, unit: '°' },
    sx: { label: 'Stretch across', type: 'range', min: 0.25, max: 4, step: 0.05, def: 1 }, sy: { label: 'Stretch along', type: 'range', min: 0.25, max: 4, step: 0.05, def: 1 },
    ox: { label: 'Shift across', type: 'range', min: 0, max: 1, step: 0.01, def: 0 }, oy: { label: 'Shift along', type: 'range', min: 0, max: 1, step: 0.01, def: 0 },
  },
  uniforms: () => ({ skRot: { value: [1, 0, 0, 1] }, skShift: { value: [0, 0] } }),
  glsl: { head: 'uniform vec4 skRot; uniform vec2 skShift;', uv: 'vec2 skUv(vec2 q) { return vec2(dot(skRot.xy, q), dot(skRot.zw, q)) + skShift; }' },
  apply(m, v, U) { const a = v.turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); U.skRot.value = [c / v.sx, s / v.sx, -s / v.sy, c / v.sy]; U.skShift.value = [v.ox, v.oy]; },
};
