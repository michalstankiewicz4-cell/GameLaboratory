// Renderer WebGPU silnika (próba przejścia z WebGL, docs/tools/webgpu.md). Three.js sam przechodzi na WebGL2, gdy
// przeglądarka nie ma WebGPU — te same shadery TSL działają na obu.
// createGpuRenderer({ webgl2, canvas }) → { renderer (gotowy, po init), name: 'WebGPU' | 'WebGL2', finish() — czeka, aż karta skończy }
// Obraz wychodzi z potoku kamery (look.js) już w sRGB i po mapowaniu tonów, więc renderer niczego nie dokłada.
import { WebGPURenderer, HemisphereLight, HemisphereLightNode, LinearSRGBColorSpace, NoToneMapping, PMREMGenerator, Vector2, ShadowNode, FrontSide, BackSide, DoubleSide } from '../../../vendor/three/three.webgpu.js';
import { mix, normalWorld } from '../../../vendor/three/three.tsl.js';
import { toNode, textureKinds, setPointScale } from './glsl/materials.js';
import { useSun } from './sun.js';
import { useLamps } from './lamps.js';
import { standIn } from './points.js';
import { pack } from './attributes.js';
import { likeWebGL } from './viewport.js';

// światło nieba tylko rozproszone, gdy jest mapa otoczenia — odbicia daje ona (odpowiednik js/render/env-reflections.js)
class SkyLightNode extends HemisphereLightNode {
  setup(builder) {
    if (!builder.environmentNode && !builder.material.envMap) return super.setup(builder);
    return builder.context.irradiance.addAssign(mix(this.groundColorNode, this.colorNode, normalWorld.dot(this.lightDirectionNode).mul(0.5).add(0.5))), undefined;
  }
}

const size2 = new Vector2(), SHADOW_SIDE = { [FrontSide]: BackSide, [BackSide]: FrontSide, [DoubleSide]: DoubleSide };
// cienie na żądanie (renderer.shadowMap.autoUpdate = false, needsUpdate), jak w WebGLRenderer; mapa jeszcze nienarysowana powstaje zawsze
function shadowsOnDemand(renderer) {
  const map = renderer.shadowMap, draw = ShadowNode.prototype.updateShadow, done = new WeakSet(); map.autoUpdate = true; map.needsUpdate = false; let used = false;
  ShadowNode.prototype.updateShadow = function (frame) { if (frame.renderer === renderer && !map.autoUpdate && !map.needsUpdate && done.has(this.shadowMap)) return; if (map.needsUpdate) used = true; draw.call(this, frame); done.add(this.shadowMap); };
  return () => { if (used) { map.needsUpdate = false; used = false; } };   // po całej klatce
}

// ile kopii ma geometria z atrybutami kopii, gdy nikt tego nie podał (WebGLRenderer liczy tak samo)
const copies = (g) => { let n = Infinity; for (const k in g.attributes) { const a = g.attributes[k]; if (a.isInstancedBufferAttribute) n = Math.min(n, a.count * a.meshPerAttribute); else if (a.data && a.data.isInstancedInterleavedBuffer) n = Math.min(n, a.data.count * a.data.meshPerAttribute); } return n === Infinity ? 1 : n; };

// płaszczyzny przycięcia z renderera i z materiału, jak w WebGLRenderer (Three.js na WebGPU zna tylko te z ClippingGroup)
const cuts = new WeakMap();
function clipped(renderer, material, clip) {
  const use = (owner, planes, all, shadows) => { let g = cuts.get(owner); if (!g) cuts.set(owner, g = {}); g.clippingPlanes = planes; g.clipIntersection = !!all; g.clipShadows = !!shadows; return clip.getGroupContext(g); };
  if (!clip || (material.isShaderMaterial && !material.clipping)) return clip; const all = renderer.clippingPlanes, own = renderer.localClippingEnabled && material.clippingPlanes;
  if (all && all.length) clip = use(renderer, all, false, false); if (own && own.length) clip = use(material, own, material.clipIntersection, material.clipShadows); return clip;
}

// nasze materiały (shadery GLSL i łatki) przechodzą przez tłumacza (glsl/materials.js), zwykłe — przez Three.js
function translateMaterials(renderer) {
  const lib = renderer.library, own = lib.fromMaterial.bind(lib), draw = renderer.renderObject.bind(renderer), kinds = new WeakMap(), counts = new WeakMap();
  lib.fromMaterial = (m) => (m.isNodeMaterial ? m : toNode(m) || own(m));
  // uniform dostał teksturę innego rodzaju (głębię, żadną) → shader trzeba zbudować od nowa
  renderer.renderObject = (object, scene, camera, geometry, material, group, lights, clip, ...rest) => {
    clip = clipped(renderer, material, clip);
    if (material.isShaderMaterial) {
      const k = textureKinds(material), was = kinds.get(material); if (was === undefined) { const key = material.customProgramCacheKey; material.customProgramCacheKey = function () { return key.call(this) + textureKinds(this); }; } else if (was !== k) material.version++;
      if (was !== k) kinds.set(material, k);
    }
    if (object.isPoints) { const rt = renderer.getRenderTarget(); setPointScale(rt ? rt.height : renderer.domElement.height, renderer.getPixelRatio()); object.onBeforeRender(renderer, scene, camera, geometry, material, null); object = standIn(object); object.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, object.matrixWorld); geometry = object.geometry; }
    // mapa cienia: własny materiał głębi obiektu (wiatr w liściach, wycięcia, futro) — z polami źródła, jak w WebGLRenderer
    const dm = scene.overrideMaterial && scene.overrideMaterial.isShadowPassMaterial ? object.customDepthMaterial : null;
    if (dm) { dm.side = material.shadowSide ?? SHADOW_SIDE[material.side]; dm.map = material.map || dm.map; dm.alphaMap = material.alphaMap; dm.alphaTest = material.alphaTest || dm.alphaTest; dm.allowOverride = false; material = dm; }
    // geometria dostała atrybuty dopiero teraz (pasy dróg, granice) → shader, który ich nie miał, trzeba zbudować od nowa
    const n = Object.keys(geometry.attributes).length, had = counts.get(geometry); if (had !== undefined && had !== n) material.version++; counts.set(geometry, n);
    pack(geometry); const all = geometry.isInstancedBufferGeometry && geometry.instanceCount === Infinity; if (all) geometry.instanceCount = copies(geometry);
    draw(object, scene, camera, geometry, material, group, lights, clip, ...rest); if (all) geometry.instanceCount = Infinity;
  };
}

// Three.js r188 zapisuje rozmiar tekstury w zmiennej przy pierwszym użyciu — gdy było ono w funkcji albo w gałęzi, która
// się nie wykonała, następne odczyty (głębia, tekstury bez filtrowania) dostają zero. Rozmiar wpisany wprost jest zawsze dobry.
function directTextureSize(backend) {
  const make = backend.createNodeBuilder.bind(backend);
  backend.createNodeBuilder = (object, renderer) => {
    const b = make(object, renderer);
    b.generateTextureDimension = (texture, name, level) => `textureDimensions( ${name}${backend.utils.getTextureSampleData(texture).primarySamples > 1 || texture.isStorageTexture || !level ? '' : `, u32( ${level} )`} )`;
    return b;
  };
}

// to, o co nasz kod pyta WebGLRenderer, a czego nowy renderer nie ma
function familiar(renderer, backend) {
  const L = backend.device ? backend.device.limits : null, max = L ? L.maxTextureDimension2D : 8192;
  renderer.capabilities = { isWebGL2: true, maxTextureSize: max, maxTextures: 16, maxSamples: 4, getMaxAnisotropy: () => 16, logarithmicDepthBuffer: false, reversedDepthBuffer: false, precision: 'highp' };
  const fl = !L || backend.device.features.has('float32-filterable'); renderer.extensions = { has: (n) => n === 'EXT_color_buffer_float' || (fl && n === 'OES_texture_float_linear'), get: () => null }; renderer.getContext = () => null; renderer.getCurrentViewport = (v) => { const t = renderer.getRenderTarget(); return t ? v.copy(t.viewport) : renderer.getDrawingBufferSize(size2) && v.set(0, 0, size2.x, size2.y); };
  renderer.state = { buffers: { depth: { setMask() {} }, color: { setMask() {} }, stencil: { setMask() {} } }, viewport() {}, reset() {} }; renderer.forceContextLoss = () => {};
  // strony wołają compileAsync() dla ekranu, a rysują do celu kamery — na WebGPU to inne potoki, więc kompilacja byłaby na darmo
  // (a z klatkami rysowanymi w trakcie nie kończyła się); shadery powstają w pierwszych klatkach, na które tu czekamy
  renderer.compileAsync = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r)); };
  Object.defineProperty(renderer.info.render, 'calls', { get() { return this.drawCalls; }, set() {}, configurable: true }); renderer.info.programs = [];
}

export async function createGpuRenderer({ webgl2 = false, canvas = null } = {}) {
  HemisphereLight.registerNode(SkyLightNode); useSun(); useLamps();
  const renderer = new WebGPURenderer({ ...(canvas ? { canvas } : {}), antialias: !!canvas, powerPreference: 'high-performance', forceWebGL: webgl2 });
  renderer.outputColorSpace = LinearSRGBColorSpace; renderer.toneMapping = NoToneMapping;
  renderer.PMREMGenerator = PMREMGenerator;   // js/render/pmrem.js
  await renderer.init(); translateMaterials(renderer); likeWebGL(renderer, shadowsOnDemand(renderer));
  const b = renderer.backend, gpu = !!b.isWebGPUBackend, px = new Uint8Array(4); if (gpu) directTextureSize(b); familiar(renderer, b);
  const finish = gpu ? () => b.device.queue.onSubmittedWorkDone() : async () => { b.gl.readPixels(0, 0, 1, 1, b.gl.RGBA, b.gl.UNSIGNED_BYTE, px); };
  return { renderer, name: gpu ? 'WebGPU' : 'WebGL2', finish };
}
