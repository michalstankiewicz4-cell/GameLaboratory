// Okno rysowania i przycięcie jak w WebGL. Na WebGPU wiersze liczy się od góry, a czyszczenie obejmuje zawsze cały cel —
// nasz kod (atlasy drzew, podziały ekranu, miniatury) ustawia je od dołu i czyści samo przycięcie.
// likeWebGL(renderer, po klatce) — opakowuje render() i clear(); rysowanie zagnieżdżone (cienie) i mapy otoczenia Three.js zostają bez zmian.
import * as T from '../../../vendor/three/three.tsl.js';
import { NodeMaterial, QuadMesh, AlwaysDepth, NoBlending, Vector4, Color } from '../../../vendor/three/three.webgpu.js';

const _was = new Vector4(), _was2 = new Vector4(), _c = new Color();
export function likeWebGL(renderer, after = () => {}) {
  const draw = renderer.render.bind(renderer), wipe = renderer.clear.bind(renderer); let depth = 0;
  const area = () => { const rt = renderer.getRenderTarget(); if (rt) return rt.texture && rt.texture.isPMREMTexture ? null : { h: rt.height, view: rt.viewport, cut: rt.scissor, on: rt.scissorTest }; const c = renderer.getCanvasTarget(); return { h: c._height, view: c._viewport, cut: c._scissor, on: c._scissorTest }; };
  const flipped = (a, f) => {
    if (!a) return f(); _was.copy(a.view); _was2.copy(a.cut); const v = a.view.y, s = a.cut.y; a.view.y = a.h - v - a.view.w; a.cut.y = a.h - s - a.cut.w;
    try { return f(); } finally { a.view.y = v; a.cut.y = s; }
  };
  const full = (a) => a.cut.x <= 0 && a.cut.y <= 0 && a.cut.w >= a.h;
  // czyszczenie przyciętego obszaru: prostokąt na cały cel, który karta sama przycina
  const color = T.uniform(new Vector4()), mat = new NodeMaterial(); mat.fragmentNode = color; mat.vertexNode = T.vec4(T.positionGeometry.xy, 1, 1);
  Object.assign(mat, { blending: NoBlending, depthFunc: AlwaysDepth, depthWrite: true, fog: false, lights: false, name: 'clear' }); const quad = new QuadMesh(mat);
  const patch = (tint, alpha, paint = true, deep = true) => {
    color.value.set(tint.r * alpha, tint.g * alpha, tint.b * alpha, alpha); mat.colorWrite = paint; mat.depthWrite = deep; const auto = renderer.autoClear, view = area(), v = view.view, keep = v.toArray(); renderer.autoClear = false; v.set(0, 0, 1e4, 1e4); v.z = renderer.getRenderTarget() ? renderer.getRenderTarget().width : renderer.getCanvasTarget()._width; v.w = view.h;
    try { draw(quad, quad.camera); } finally { renderer.autoClear = auto; v.fromArray(keep); }
  };
  renderer.clear = (c = true, d = true, s = true) => {
    const a = depth ? null : area(); if (!a || !a.on || full(a)) return wipe(c, d, s);
    depth++; try { flipped(a, () => patch(renderer.getClearColor(_c), renderer.getClearAlpha(), c, d)); } finally { depth--; } return undefined;
  };
  renderer.render = (scene, camera) => {
    if (!camera.updateProjectionMatrix) camera.updateProjectionMatrix = () => {};   // goła THREE.Camera (obrazy na cały cel)
    if (depth) return draw(scene, camera);
    const a = area(); depth++;
    try {
      return flipped(a, () => {
        if (!a || !a.on || full(a)) return draw(scene, camera);
        const bg = scene.background, tint = bg && bg.isColor ? bg : null, auto = renderer.autoClear; if (!auto && !tint) return draw(scene, camera);
        patch(tint || renderer.getClearColor(_c), tint ? 1 : renderer.getClearAlpha()); renderer.autoClear = false; if (tint) scene.background = null;
        try { return draw(scene, camera); } finally { renderer.autoClear = auto; if (tint) scene.background = bg; }
      });
    } finally { depth--; after(); }
  };
}
