// Słońce silnika na WebGPU: te same kaskady co w WebGL (SunLight, js/render/shadows.js) i ten sam miękki półcień — PCSS
// tłumaczony z jego GLSL. Budowa węzła jak w SunShadowNode z dodatków Three.js (atlas z dwóch map obok siebie).
// useSun() — raz, przed pierwszym rysowaniem: każde słońce z createSun() dostaje ten węzeł. Miękkie czy ostre cienie mówi
// renderer.shadowMap.type, jak w WebGL: BasicShadowMap — PCSS z próbek głębi, PCFShadowMap — filtr stałej szerokości.
// Daleka kaskada rysuje tylko rzucających cień większych od userData.farMinR (jak farOnlyBig w WebGL).
import * as T from '../../../vendor/three/three.tsl.js';
import { AnalyticLightNode, ShadowNode, DepthTexture, LessEqualCompare, LinearFilter, NearestFilter, BasicShadowMap, Vector2, Sphere } from '../../../vendor/three/three.webgpu.js';
import { SunLight } from '../../../vendor/three/addons/lights/SunLight.js';
import { SHADOW_GLSL } from '../shadows.js';
import { glslLibrary } from './glsl/library.js';

const _s = new Sphere(), { If, Fn, float, int, mix, reference, renderGroup, smoothstep, texture, uniform, vec2, vec4 } = T;
const radiusOf = (o) => { let b = null; if (o.boundingSphere !== undefined) { if (o.boundingSphere === null && o.computeBoundingSphere) o.computeBoundingSphere(); b = o.boundingSphere; } if (!b && o.geometry) { if (o.geometry.boundingSphere === null) o.geometry.computeBoundingSphere(); b = o.geometry.boundingSphere; } return b ? _s.copy(b).radius * o.matrixWorld.getMaxScaleOnAxis() : Infinity; };

class StageSunShadow extends ShadowNode {
  static get type() { return 'StageSunShadow'; }
  constructor(light) { super(light); this._atlas = new Vector2(); this._cascade = 0; }
  setupRenderTarget(shadow, builder) {
    const e = shadow.getFrameExtents(), w = shadow.mapSize.width * e.x, h = shadow.mapSize.height * e.y, soft = builder.renderer.shadowMap.type === BasicShadowMap, depthTexture = new DepthTexture(w, h);
    depthTexture.name = 'Sun Shadow / Depth'; depthTexture.compareFunction = soft ? null : LessEqualCompare; depthTexture.minFilter = depthTexture.magFilter = soft ? NearestFilter : LinearFilter;
    const shadowMap = builder.createRenderTarget(w, h, { count: 0 }); shadowMap.depthTexture = depthTexture; return { shadowMap, depthTexture, soft };
  }
  setupShadow(builder) {
    const { shadow } = this, { shadowMap, soft } = this.setupRenderTarget(shadow, builder); this.shadowMap = shadow.map = shadowMap; this._atlas.set(shadowMap.width, shadowMap.height);
    shadow.camera.coordinateSystem = builder.camera.coordinateSystem;
    return Fn((b) => this.cascades(b, soft))().toVar();
  }
  cascades(builder, soft) {
    builder.observer.hasNode = true;
    const { shadow, shadowMap } = this, depth = shadowMap.depthTexture, G = glslLibrary(SHADOW_GLSL.sun, { SHADOWMAP_TYPE_BASIC: '', PI2: '6.283185307179586' }), scale = G.fn('gameLabCascadeScale'), pcss = G.fn('gameLabSunPCSS');
    const strength = reference('intensity', 'float', shadow).setGroup(renderGroup), push = reference('normalBias', 'float', shadow).setGroup(renderGroup), size = uniform(shadow.mapSize).setGroup(renderGroup), atlas = uniform(this._atlas).setGroup(renderGroup);
    const at = vec4(T.shadowPositionWorld.add(T.normalWorldGeometry.mul(push)), 1).toVar(), far = T.positionView.z.negate().toVar(), lit = float(1).toVar();
    for (let i = shadow.getViewportCount() - 1; i >= 0; i--) {
      const M = uniform('mat4').setGroup(renderGroup).onRenderUpdate(() => shadow.getMatrix(i)), c = uniform('vec4').setGroup(renderGroup).onRenderUpdate(() => shadow._cascadeData[i]);
      If(far.greaterThanEqual(c.x).and(far.lessThan(c.y)), () => {
        const sc = scale(M).toVar(), bias = float(0.02).add(float(1.5).div(size.y.mul(sc.y))).toVar(), p = M.mul(at).toVar(); let s;   // 2 cm + półtora teksela
        if (soft) s = pcss({ t: 'sampler2D', tex: texture(depth), flip: T.bool(true) }, size, strength, p, sc, bias);
        else {
          const q = p.xyz.div(p.w).toVar(), uv = vec2(q.x, q.y.oneMinus()), z = q.z.sub(bias.mul(sc.z)), phi = T.interleavedGradientNoise(T.screenCoordinate.xy).mul(6.28318530718).toVar(), r = float(SHADOW_GLSL.pcfRadius).div(atlas);
          const taps = [0, 1, 2, 3, 4].map((k) => texture(depth, uv.add(T.vogelDiskSample(int(k), int(5), phi).mul(r))).compare(z)).reduce((a, b) => a.add(b)).mul(0.2);
          s = mix(1, q.x.greaterThanEqual(0).and(q.x.lessThanEqual(1)).and(q.y.greaterThanEqual(0)).and(q.y.lessThanEqual(1)).and(q.z.lessThanEqual(1)).select(taps, float(1)), strength);
        }
        lit.assign(mix(s, lit, smoothstep(c.z, c.y, far)));
      });
    }
    return lit;
  }
  // daleka kaskada bez drobiazgów
  getShadowRenderObjectFunction(renderer, shadow) {
    const draw = super.getShadowRenderObjectFunction(renderer, shadow);
    return (object, ...rest) => { const min = this.light.userData.farMinR || 0; if (this._cascade > 0 && min > 0 && radiusOf(object) < min) return; draw(object, ...rest); };
  }
  renderShadow(frame) {
    const { shadow, shadowMap, light } = this, { renderer, scene, camera } = frame, W = shadow.mapSize.width, H = shadow.mapSize.height, e = shadow.getFrameExtents();
    shadow.updateMatrices(light, camera); shadowMap.setSize(W * e.x, H * e.y); this._atlas.set(W * e.x, H * e.y);
    renderer.autoClear = false; renderer.clear();   // raz: kaskady leżą w jednej mapie
    for (let i = 0; i < shadow.getViewportCount(); i++) {
      const v = shadow.getViewport(i); this._cascade = i; shadowMap.viewport.set(W * v.x, shadowMap.height - H * (v.y + v.w), W * v.z, H * v.w);   // wiersze liczone od góry
      renderer.render(scene, shadow.getCamera(i));
    }
    this._cascade = 0;
  }
  vsmPass() {}
}
class StageSunNode extends AnalyticLightNode {
  static get type() { return 'StageSunNode'; }
  setupShadowNode() { return new StageSunShadow(this.light); }
  setupDirect() { return { lightDirection: T.cameraViewMatrix.transformDirection(T.lightPosition(this.light)), lightColor: this.colorNode }; }
}
export function useSun() { SunLight.registerNode(StageSunNode); }
