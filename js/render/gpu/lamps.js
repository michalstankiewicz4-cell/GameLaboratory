// Miękkie cienie lamp na WebGPU (SpotLight, PointLight po softLamp — js/render/shadows.js): ten sam półcień co w WebGL,
// tłumaczony z jego GLSL. Rozmiar lampy idzie jako ujemny shadow.radius; lampa bez niego i ostre cienie
// (renderer.shadowMap.type inny niż BasicShadowMap) zostają przy filtrach Three.js.
// useLamps() — raz, przed pierwszym rysowaniem.
import * as T from '../../../vendor/three/three.tsl.js';
import { ShadowNode, PointShadowNode, SpotLightNode, PointLightNode, SpotLight, PointLight, BasicShadowMap } from '../../../vendor/three/three.webgpu.js';
import { SHADOW_GLSL } from '../shadows.js';
import { glslLibrary } from './glsl/library.js';

const DEF = { SHADOWMAP_TYPE_BASIC: '', NUM_SPOT_LIGHT_SHADOWS: 1, NUM_SPOT_LIGHT_COORDS: 1, NUM_POINT_LIGHT_SHADOWS: 1, PI2: '6.283185307179586' };
const isSoft = (node, builder) => node.shadow.radius < 0 && builder.renderer.shadowMap.type === BasicShadowMap;
const ref = (o, name, type) => T.reference(name, type, o).setGroup(T.renderGroup);
const face = () => T.normalize(T.cameraWorldMatrix.mul(T.vec4(T.normalize(T.cross(T.positionView.dFdx(), T.positionView.dFdy())), 0)).xyz).toVar();   // normalna ścianki z pochodnych położenia
const wgslFace = (b) => { const n = face(); return b.renderer.backend.isWebGPUBackend ? n.negate() : n; };   // oś y ekranu w dół: pochodna ma przeciwny znak

class SpotSoft extends ShadowNode {
  static get type() { return 'LampSpotShadow'; }
  setupRenderTarget(shadow, b) { const r = super.setupRenderTarget(shadow, b); if (isSoft(this, b)) r.depthTexture.compareFunction = null; return r; }
  setupShadowCoord(b, p) { return isSoft(this, b) ? p.toVar() : super.setupShadowCoord(b, p); }
  setupShadowFilter(b, o) {
    if (!isSoft(this, b)) return super.setupShadowFilter(b, o); const s = this.shadow, M = T.uniform('mat4').setGroup(T.renderGroup).onRenderUpdate(() => s.matrix);
    return T.Fn(() => glslLibrary(SHADOW_GLSL.lamps, DEF).fn('gameLabSpotShadow')({ t: 'sampler2D', tex: T.texture(o.depthTexture), flip: T.bool(true) }, M, ref(s, 'mapSize', 'vec2'), T.float(1), ref(s, 'radius', 'float').negate(), T.vec4(o.shadowCoord), wgslFace(b)))();
  }
}
class PointSoft extends PointShadowNode {
  static get type() { return 'LampPointShadow'; }
  setupRenderTarget(shadow, b) { const r = super.setupRenderTarget(shadow, b); if (isSoft(this, b)) r.depthTexture.compareFunction = null; return r; }
  setupShadowFilter(b, o) {
    if (!isSoft(this, b)) return super.setupShadowFilter(b, o); const s = this.shadow;
    return T.Fn(() => glslLibrary(SHADOW_GLSL.lamps, DEF).fn('gameLabPointShadow')({ t: 'samplerCube', tex: T.cubeTexture(o.depthTexture), raw: true }, ref(s, 'mapSize', 'vec2'), T.float(1), ref(s, 'radius', 'float').negate(), o.shadowCoord.xyz, ref(s.camera, 'near', 'float'), ref(s.camera, 'far', 'float'), wgslFace(b)))();
  }
}
class LampSpotNode extends SpotLightNode { static get type() { return 'LampSpotNode'; } setupShadowNode() { return new SpotSoft(this.light); } }
class LampPointNode extends PointLightNode { static get type() { return 'LampPointNode'; } setupShadowNode() { return new PointSoft(this.light); } }
export function useLamps() { SpotLight.registerNode(LampSpotNode); PointLight.registerNode(LampPointNode); }
