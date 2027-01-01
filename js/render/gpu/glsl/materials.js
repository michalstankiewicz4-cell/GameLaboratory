// Nasze materiały na WebGPU bez przepisywania: shader GLSL zostaje jedynym źródłem, a tłumacz (preprocess → parse → build)
// zamienia go na węzły TSL w chwili, gdy renderer buduje obiekt.
// toNode(materiał) → materiał węzłowy albo null (niech zrobi to Three.js — zwykły materiał bez łatki)
//   ShaderMaterial, RawShaderMaterial — cały shader; materiał Three.js z onBeforeCompile — jego shader z ShaderLib razem
//   z naszą łatką: wszystko do świateł liczy się z GLSL (barwa, szorstkość, normalna, emisja), światła, cienie, mgłę
//   i odbicia dokłada Three.js, a potem wraca to, co łatka robi z gotową barwą.
// W GLSL dla WebGPU są makra: GPU_RENDERER oraz DEPTH_NDC(d) — głębia 0…1 na współrzędną przed odwróceniem macierzy rzutu.
import * as T from '../../../../vendor/three/three.tsl.js';
import { NodeMaterial, MeshStandardNodeMaterial, MeshPhysicalNodeMaterial, MeshLambertNodeMaterial, MeshPhongNodeMaterial, Vector2, BackSide, DoubleSide, TangentSpaceNormalMap } from '../../../../vendor/three/three.webgpu.js';
import { ShaderLib, ShaderChunk, UniformsUtils } from '../../../../vendor/three/three.module.js';
import { tokens } from './preprocess.js';
import { parse } from './parse.js';
import { Program, Scope, value, isSampler } from './build.js';
import { symbols, packVaryings, fromCard } from './symbols.js';

const GPU = { GPU_RENDERER: 1, 'DEPTH_NDC(d)': '(d)', __VERSION__: 300 };
// fragmenty, których treść tłumaczymy; pozostałe #include daje Three.js (światła, cienie, mgła, szkielet, instancje…)
const TEXT = new Set(['common', 'packing', 'uv_pars_vertex', 'uv_pars_fragment', 'uv_vertex', 'map_pars_fragment', 'map_fragment', 'color_pars_vertex', 'color_pars_fragment', 'color_vertex', 'color_fragment', 'alphamap_pars_fragment', 'alphamap_fragment',
  'alphatest_pars_fragment', 'alphatest_fragment', 'emissivemap_pars_fragment', 'emissivemap_fragment', 'bumpmap_pars_fragment', 'normalmap_pars_fragment', 'aomap_pars_fragment', 'normal_pars_vertex', 'normal_pars_fragment', 'roughnessmap_pars_fragment', 'roughnessmap_fragment',
  'metalnessmap_pars_fragment', 'metalnessmap_fragment', 'displacementmap_pars_vertex', 'displacementmap_vertex', 'begin_vertex', 'beginnormal_vertex', 'defaultnormal_vertex', 'normal_vertex', 'worldpos_vertex', 'normal_fragment_begin', 'normal_fragment_maps',
  'opaque_fragment', 'specularmap_pars_fragment', 'specularmap_fragment', 'premultiplied_alpha_fragment']);
const LIGHTS = /^lights_(physical|lambert|phong|toon)_fragment$/;
const cache = new Map();   // ten sam tekst z tymi samymi makrami → jedno drzewo
function tree(text, defines, label) {
  const key = text + JSON.stringify(defines); let a = cache.get(key); if (a) return a;
  try { const words = tokens(text, { defines: { ...GPU, ...defines }, chunks: ShaderChunk, native: (n) => !TEXT.has(n) }); a = parse(words); a.names = new Map(); for (const w of words) if (w.t === 'id') a.names.set(w.v, (a.names.get(w.v) || 0) + 1); } catch (e) { e.message = `${label}: ${e.message}`; throw e; }
  cache.set(key, a); if (cache.size > 400) cache.delete(cache.keys().next().value); return a;
}
const label = (m) => `${m.type}${m.name ? ` "${m.name}"` : ''}`;
const observe = (o) => { o.hasNode = true; return o; };   // uniformy z GLSL: odświeżać przy każdym rysowaniu
const copyTo = (to, from) => { for (const k in from) if (k !== 'type' && k !== 'customProgramCacheKey' && k !== 'onBeforeCompile') to[k] = from[k]; return to; };

// --- mgła sceny w GLSL (#include <fog_vertex>, <fog_fragment>) ---
function fogInto(builder, program, sc) {
  const fog = builder.fogNode; if (!fog || !builder.material.fog) return;
  const c = program.lookup('gl_FragColor', sc); T.output.assign(c.n); c.n.assign(T.vec4(fog));
}

// --- własny shader (ShaderMaterial) ---
export class GlslNodeMaterial extends NodeMaterial {
  static get type() { return 'GlslNodeMaterial'; }
  constructor(source) { super(); copyTo(this, source); this.source = source; this.lights = false; this.fogged = source.fog; this.fog = false; }
  setupObserver(b) { return observe(super.setupObserver(b)); }
  setupPosition() { return T.positionLocal; }
  setupPremultipliedAlpha(b, out) { return out; }   // mnoży sam shader, jeśli chce — jak w WebGLRenderer
  setupVertex() { return null; }
  setupClipping(b) { this.clip = super.setupClipping(b); return this.clip; }   // przy fragmentNode Three.js go nie dokłada
  setup(builder) {
    const m = this.source, glsl3 = m.glslVersion === '300 es', d = { ...m.defines }, { object, geometry } = builder;
    if (m.vertexColors) d.USE_COLOR = ''; if (object.isInstancedMesh) { d.USE_INSTANCING = ''; if (object.instanceColor) d.USE_INSTANCING_COLOR = ''; } if (m.fog && builder.fogNode) d.USE_FOG = '';
    if (m.side === DoubleSide) d.DOUBLE_SIDED = ''; if (m.side === BackSide) d.FLIP_SIDED = '';
    const uniforms = (q) => (q && q.uniforms) || m.uniforms, read = (stage, text) => tree(text, d, `${label(m)} (${stage})`), slots = packVaryings(read('vertex', m.vertexShader), read('fragment', m.fragmentShader)), go = (stage, text) => {
      const ast = read(stage, text), resolve = symbols({ ast, stage, uniforms, material: m, geometry, varyings: slots, glsl3 });
      return new Program(ast, { stage, resolve, name: `${label(m)} (${stage})`, native: (n, p, sc) => { if (n === 'fog_fragment') fogInto(builder, p, sc); else if (n === 'project_vertex') projectVertex(builder, p, sc); } });
    };
    const vs = go('vertex', m.vertexShader), fs = go('fragment', m.fragmentShader);
    this.vertexNode = T.Fn(() => { const q = vs.lookup('gl_Position', vs.top); vs.run('main'); pointQuad(builder, vs); return q.n; })();
    this.fragmentNode = T.Fn(() => { const q = vs.ast && fs.resolve(outName(fs.ast)); if (this.clip) this.clip.toStack(); q.n.assign(T.vec4(0, 0, 0, 1)); fs.run('main'); return q.n; })();
    super.setup(builder);
  }
}
// punkt jako kwadrat (js/render/gpu/points.js): róg odsunięty o gl_PointSize pikseli
function pointQuad(builder, vs) {
  if (!builder.object.isPointQuads) return; const c = T.attribute('pointCorner', 'vec2'), p = vs.lookup('gl_Position', vs.top).n, s = vs.lookup('gl_PointSize', vs.top).n;
  T.varyingProperty('vec2', 'w_pointCoord').assign(T.vec2(c.x.mul(0.5).add(0.5), T.float(0.5).sub(c.y.mul(0.5)))); p.xy.addAssign(c.mul(s).div(T.viewportSize).mul(p.w));
}
const outName = (ast) => { const d = ast.globals.find((g) => g.qual === 'out'); return d ? d.name : 'gl_FragColor'; };

// --- łatka na materiale Three.js ---
const LIB = { MeshStandardMaterial: 'physical', MeshPhysicalMaterial: 'physical', MeshBasicMaterial: 'basic', MeshLambertMaterial: 'lambert', MeshPhongMaterial: 'phong', MeshDepthMaterial: 'depth', PointsMaterial: 'points', SpriteMaterial: 'sprite', LineBasicMaterial: 'basic' };
const BASE = { MeshStandardMaterial: MeshStandardNodeMaterial, MeshPhysicalMaterial: MeshPhysicalNodeMaterial, MeshLambertMaterial: MeshLambertNodeMaterial, MeshPhongMaterial: MeshPhongNodeMaterial };
const MAPS = { map: 'MAP', alphaMap: 'ALPHAMAP', lightMap: 'LIGHTMAP', aoMap: 'AOMAP', bumpMap: 'BUMPMAP', normalMap: 'NORMALMAP', displacementMap: 'DISPLACEMENTMAP', emissiveMap: 'EMISSIVEMAP', metalnessMap: 'METALNESSMAP', roughnessMap: 'ROUGHNESSMAP', specularMap: 'SPECULARMAP' };

// shader materiału po łatce: onBeforeCompile wołane raz na wersję materiału, jak w WebGLRenderer
const patched = new WeakMap();
export function patchOf(m) {
  let r = patched.get(m); if (r && r.version === m.version && r.by === m.onBeforeCompile) return r;
  const lib = ShaderLib[LIB[m.type]], sh = { name: m.type, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: r ? r.shader.uniforms : UniformsUtils.clone(lib.uniforms), defines: m.defines };
  m.onBeforeCompile(sh, null); r = { shader: sh, version: m.version, by: m.onBeforeCompile }; patched.set(m, r); return r;
}
// wartości, które WebGLRenderer wkłada do uniformów z pól materiału
const flipN = new Vector2();
function fieldOf(m, name) {
  switch (name) {
    case 'diffuse': return m.color; case 'emissive': return m.emissive ? m.emissive.clone().multiplyScalar(m.emissiveIntensity) : undefined;
    case 'normalScale': return m.normalScale && (m.side === BackSide ? flipN.copy(m.normalScale).negate() : m.normalScale); case 'bumpScale': return m.side === BackSide ? -m.bumpScale : m.bumpScale;
    case 'size': return m.size * (fieldOf.pixelRatio || 1); case 'scale': return (fieldOf.height || 1080) * 0.5;
    default: if (name.endsWith('Transform')) { const t = m[name.slice(0, -9)]; if (t && t.isTexture) { if (t.matrixAutoUpdate) t.updateMatrix(); return t.matrix; } } return m[name];
  }
}
function definesFor(m, { object, geometry, environmentNode, renderer }, stage) {
  const d = { ...m.defines }, on = (k, yes) => { if (yes) d[k] = ''; };
  for (const [k, n] of Object.entries(MAPS)) if (m[k]) { d['USE_' + n] = ''; d[n + '_UV'] = m[k].channel ? 'uv' + m[k].channel : 'uv'; }
  on('USE_NORMALMAP_TANGENTSPACE', m.normalMap && m.normalMapType === TangentSpaceNormalMap); on('USE_NORMALMAP_OBJECTSPACE', m.normalMap && m.normalMapType !== TangentSpaceNormalMap);
  on('USE_TANGENT', geometry.attributes.tangent && (m.normalMap || m.anisotropy > 0)); on('USE_COLOR_ALPHA', m.vertexColors && geometry.attributes.color && geometry.attributes.color.itemSize === 4); on('USE_COLOR', m.vertexColors || (stage === 'fragment' && object.isInstancedMesh && object.instanceColor));
  on('USE_INSTANCING', object.isInstancedMesh); on('USE_INSTANCING_COLOR', object.isInstancedMesh && object.instanceColor); on('FLAT_SHADED', m.flatShading); on('DOUBLE_SIDED', m.side === DoubleSide); on('FLIP_SIDED', m.side === BackSide);
  on('USE_ALPHATEST', m.alphaTest > 0); on('ALPHA_TO_COVERAGE', m.alphaToCoverage); on('OPAQUE', m.transparent === false && m.blending === 1 && m.alphaToCoverage === false); on('USE_SIZEATTENUATION', m.sizeAttenuation); on('PREMULTIPLIED_ALPHA', m.premultipliedAlpha);
  on('USE_UV', m.defines && m.defines.USE_UV !== undefined); on('PHYSICAL', m.type === 'MeshPhysicalMaterial'); on('USE_POINTS_UV', m.type === 'PointsMaterial' && (m.map || m.alphaMap) && geometry.attributes.uv);
  on('USE_ANISOTROPY', m.anisotropy > 0); on('USE_CLEARCOAT', m.clearcoat > 0);   // łatki, które poprawiają te własności
  if (stage === 'vertex') d.USE_ENVMAP = '';   // worldPosition liczone zawsze (w WebGL: gdy są cienie)
  if (m.isMeshDepthMaterial) d.DEPTH_PACKING = m.depthPacking; on('USE_SHADOWMAP', stage === 'fragment' && renderer.shadowMap.enabled && object.receiveShadow);
  on('USE_ENVMAP', stage === 'fragment' && (m.envMap || environmentNode)); if (stage === 'fragment') { delete d.USE_TANGENT; on('USE_TANGENT', geometry.attributes.tangent && m.normalMap); } return d;
}
// wierzchołek: instancje, szkielet i morfy robi Three.js na positionLocal / normalLocal
function projectVertex(builder, p, sc) {
  p.projected = true; const { object } = builder, pos = p.lookup('transformed', sc).n; T.positionLocal.assign(pos); const on = sc.get('objectNormal'); if (on) T.normalLocal.assign(on.n);
  if (object.isBatchedMesh) T.batch(object); if (object.isInstancedMesh) T.instancedMesh(object);
  const mv = sc.set('mvPosition', value('vec4', T.modelViewMatrix.mul(T.vec4(T.positionLocal, 1)).toVar())); p.lookup('gl_Position', sc).n.assign(T.cameraProjectionMatrix.mul(mv.n));
}
function vertexNative(builder) {
  const { object, geometry } = builder, morph = geometry.morphAttributes.position || geometry.morphAttributes.normal;
  const bones = (sc, p) => { T.normalLocal.assign(sc.get('objectNormal') ? sc.get('objectNormal').n : T.normalGeometry); void p; if (morph) T.morphReference(object); if (object.isSkinnedMesh) T.skinning(object); };
  return (n, p, sc) => {
    if (n === 'project_vertex') projectVertex(builder, p, sc);
    else if (n === 'skinnormal_vertex' && (object.isSkinnedMesh || morph)) { T.positionLocal.assign(T.positionGeometry); bones(sc, p); sc.get('objectNormal').n.assign(T.normalLocal); }
    else if (n === 'skinning_vertex' && (object.isSkinnedMesh || morph)) { const q = sc.get('transformed').n; T.positionLocal.assign(q); const keep = sc.get('objectNormal'), was = keep && keep.n.toVar(); bones(sc, p); q.assign(T.positionLocal); if (keep) keep.n.assign(was); }
  };
}

function patchClass(Base) {
  return class extends Base {
    constructor(source) { super(); copyTo(this, source); this.source = source; }
    setupObserver(b) { return observe(super.setupObserver(b)); }
    program(builder, stage, text) {
      const m = this.source, help = (s, src) => { const t = s === 'fragment' ? src.replace(COAT, '') : src; return tree(s === 'fragment' && /computeSpecularOcclusion/.test(t) ? t.replace(/void\s+main\s*\(/, LIT_HELP + 'void main(') : t, definesFor(m, builder, s), `${label(m)} (${s})`); }, ast = help(stage, text), sh = patchOf(m).shader, varyings = packVaryings(help('vertex', sh.vertexShader), help('fragment', sh.fragmentShader));
      const uniforms = (q) => { const r = patchOf(q && !q.isNodeMaterial && q.type === m.type ? q : m).shader.uniforms, own = q || m; return new Proxy(r, { get: (o, k) => { const lib = ShaderLib[LIB[m.type]].uniforms; if (lib[k] !== undefined || (typeof k === 'string' && k.endsWith('Transform'))) { const f = fieldOf(own, k); if (f !== undefined) return { value: f }; } return o[k]; } }); };
      return new Program(ast, { stage, name: `${label(m)} (${stage})`, resolve: symbols({ ast, stage, uniforms, material: m, geometry: builder.geometry, varyings }), native: stage === 'vertex' ? vertexNative(builder) : (n, p, sc) => this.native(n, p, sc, builder) });
    }
    setup(builder) { this.shader = patchOf(this.source).shader; if (!this.shader.fragmentShader.includes('#include <aomap_fragment>')) this.aoMap = null; super.setup(builder); }   // łatka z własnym przyciemnieniem: Three.js go nie dokłada
    setupPosition(builder) {
      const p = this.program(builder, 'vertex', this.shader.vertexShader), sc = new Scope(p.top); p.body(p.fns.get('main')[0], sc);
      // łatka sama liczy rzut (wiatr w roślinach): położenie i normalna do świateł z instancją, a mvPosition — jej
      if (!p.projected) { const { object } = builder, q = sc.get('transformed'), n = sc.get('objectNormal'); if (q) T.positionLocal.assign(q.n); if (n) T.normalLocal.assign(n.n); if (object.isInstancedMesh) T.instancedMesh(object); this.viewSpace = sc.get('mvPosition'); }
      // łatka zmienia samo położenie na ekranie (np. odsunięcie głębi): wtedy liczy się jej gl_Position
      if (/gl_Position\s*(\.\w+\s*)?[-+*/]?=/.test(this.shader.vertexShader.replace(/#include <project_vertex>/, '').replace(/[\s\S]*void\s+main/, ''))) this.vertexNode = p.lookup('gl_Position', p.top).n;
      return T.positionLocal;
    }
    setupPositionView(builder) { return this.viewSpace ? this.viewSpace.n.xyz : super.setupPositionView(builder); }
    native(n) { void n; }
    // wszystko przed światłami: od „vec4 diffuseColor” do #include <lights_…_fragment>
    setupDiffuseColor(builder) {
      const p = this.program(builder, 'fragment', this.shader.fragmentShader), main = p.fns.get('main')[0].body, at = main.findIndex((s) => s.k === 'inc' && LIGHTS.test(s.name)), sc = new Scope(p.top);
      const find = (n) => main.findIndex((x, i) => i > at && x.k === 'inc' && x.name === n), cut = (i, j) => main.slice(i + 1, j).filter((x) => x.k !== 'inc'), begin = find('lights_fragment_begin'), end = find('lights_fragment_end');
      const total = main.findIndex((x) => x.k === 'decl' && x.name === 'totalDiffuse'), last = main.findIndex((x) => x.k === 'decl' && x.name === 'outgoingLight');
      this.glsl = { p, sc, surface: cut(at, begin), lit: cut(end, total), post: main.slice(last + 1) };
      sc.set('clearcoatNormal', value('vec3', T.normalViewGeometry.toVar())); p.seq(main.slice(0, at), sc, {});
      T.diffuseColor.assign(sc.get('diffuseColor').n);
      const g = (k) => sc.get(k) && sc.get(k).n; if (g('roughnessFactor')) this.roughnessNode = g('roughnessFactor'); if (g('metalnessFactor')) this.metalnessNode = g('metalnessFactor'); if (g('totalEmissiveRadiance')) this.emissiveNode = g('totalEmissiveRadiance');
    }
    // po <lights_physical_fragment>: łatka poprawia własności powierzchni (material.…)
    setupVariants(builder) {
      super.setupVariants(builder); const { p, sc, surface } = this.glsl; sc.set('material', { t: 'PhysicalMaterial', f: surfaceFields() });
      if (surface.length) p.seq(surface, sc, {});
    }
    // po światłach, przed zsumowaniem: łatka poprawia reflectedLight.…
    // gameLabDirect…(lightDir, lightColor, N, V, diffuse, inout directDiffuse) — funkcje łatki wołane dla każdego światła (js/render/translucency.js)
    setupLightingModel(builder) {
      const m = super.setupLightingModel(builder), { p, sc, lit } = this.glsl, per = [...p.fns.keys()].filter((n) => n.startsWith('gameLabDirect')), tint = p.fns.has('gameLabSunTint');
      if (per.length || tint) {
        const direct = m.direct.bind(m);
        m.direct = (light, b) => {
          // gameLabSunTint(inout barwa) — łatka przyciemnia słońce (DirectionalLight, słońce sceny)
          if (tint && light.lightNode && (light.lightNode.light.isDirectionalLight || light.lightNode.light.isSunLight)) { const c = value('vec3', light.lightColor.toVar()); sc.set('gpuSun', c); p.call({ k: 'call', name: 'gameLabSunTint', args: [{ k: 'id', name: 'gpuSun' }] }, sc); light = { ...light, lightColor: c.n }; }
          direct(light, b); for (const n of per) { const d = value('vec3', light.reflectedLight.directDiffuse), a = [light.lightDirection, light.lightColor, T.normalView, T.positionViewDirection, T.diffuseContribution].map((x) => value('vec3', x)); sc.set('gpuDirectDiffuse', d); p.call({ k: 'call', name: n, args: [...a.map((v) => ({ k: 'val', v })), { k: 'id', name: 'gpuDirectDiffuse' }] }, sc); } };
      }
      if (!lit.length) return m;
      const indirect = m.indirect.bind(m);
      m.indirect = (b) => {
        indirect(b); const r = b.context.reflectedLight, v = (n) => value('vec3', n);
        sc.set('reflectedLight', { t: 'ReflectedLight', f: { directDiffuse: v(r.directDiffuse), directSpecular: v(r.directSpecular), indirectDiffuse: v(r.indirectDiffuse), indirectSpecular: v(r.indirectSpecular) } });
        sc.set('geometryNormal', v(T.normalView)); sc.set('geometryViewDir', v(T.positionViewDirection)); sc.set('geometryPosition', v(T.positionView)); p.seq(lit, sc, {});
      };
      return m;
    }
    setupClearcoatNormal(builder) { return /clearcoatNormal\s*=/.test(this.shader.fragmentShader) && this.glsl ? this.glsl.sc.get('clearcoatNormal').n : super.setupClearcoatNormal(builder); }
    setupNormal(builder) { const n = this.glsl && this.glsl.sc.get('normal'); return n ? n.n : super.setupNormal(builder); }
    // po światłach: to, co łatka robi z outgoingLight i gl_FragColor
    setupOutput(builder, out) {
      const { p, sc, post } = this.glsl, own = post.filter((s) => s.k !== 'inc' && !(s.k === 'expr' && s.line === 0));
      if (own.length && this.touches(post)) {
        const c = out.toVar(); sc.set('outgoingLight', value('vec3', c.rgb.toVar())); p.lookup('gl_FragColor', sc).n.assign(c);
        p.seq(post, sc, {}); out = p.lookup('gl_FragColor', sc).n;
      }
      return super.setupOutput(builder, out);
    }
    touches() { const f = this.shader.fragmentShader, lib = ShaderLib[LIB[this.source.type]].fragmentShader, tail = (s) => s.slice(s.indexOf('vec3 outgoingLight')); return tail(f) !== tail(lib); }
  };
}
const surfaceFields = () => { const f = {}; for (const [k, t, n] of [['diffuseColor', 'vec3', T.diffuseColor.rgb], ['diffuseContribution', 'vec3', T.diffuseContribution], ['specularColor', 'vec3', T.specularColor], ['specularColorBlended', 'vec3', T.specularColorBlended], ['specularF90', 'float', T.specularF90], ['roughness', 'float', T.roughness], ['metalness', 'float', T.metalness],
  ['clearcoat', 'float', T.clearcoat], ['clearcoatRoughness', 'float', T.clearcoatRoughness], ['sheenColor', 'vec3', T.sheen], ['sheenRoughness', 'float', T.sheenRoughness], ['iridescence', 'float', T.iridescence], ['iridescenceThickness', 'float', T.iridescenceThickness], ['anisotropy', 'float', T.anisotropy], ['anisotropyT', 'vec3', T.anisotropyT], ['anisotropyB', 'vec3', T.anisotropyB], ['alphaT', 'float', T.alphaT],
  ['transmission', 'float', T.transmission], ['thickness', 'float', T.thickness], ['attenuationDistance', 'float', T.attenuationDistance], ['attenuationColor', 'vec3', T.attenuationColor], ['ior', 'float', T.ior], ['dispersion', 'float', T.dispersion]]) f[k] = value(t, n); return f; };
// funkcje świateł Three.js, z których korzystają nasze łatki (ich fragmenty tłumacz pomija)
// zsumowanie lakieru po światłach robi Three.js
const COAT = /#ifdef USE_CLEARCOAT\s+float dotNVcc[\s\S]*?#endif/;
const LIT_HELP = 'float computeSpecularOcclusion( const in float dotNV, const in float ao, const in float roughness ) { return saturate( pow( dotNV + ao, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ao ); }\n';
const classes = new Map();

// materiał bez świateł (basic, points, sprite, depth) — cały shader z ShaderLib, jak własny
class GlslUnlitMaterial extends GlslNodeMaterial {
  setup(builder) {
    const m = this.source, { shader } = patchOf(m), base = patchClass(NodeMaterial), make = (stage, text) => base.prototype.program.call({ source: m, native: (n, p, sc) => { if (n === 'fog_fragment') fogInto(builder, p, sc); } }, builder, stage, text);
    const vs = make('vertex', shader.vertexShader), fs = make('fragment', shader.fragmentShader);
    this.vertexNode = T.Fn(() => { vs.run('main'); pointQuad(builder, vs); return vs.lookup('gl_Position', vs.top).n; })();
    this.fragmentNode = T.Fn(() => { const q = fs.lookup('gl_FragColor', fs.top); fs.run('main'); return q.n; })();
    NodeMaterial.prototype.setup.call(this, builder);
  }
}

const plain = (m) => m.onBeforeCompile === Object.getPrototypeOf(m).onBeforeCompile;
export function toNode(m) {
  if (m.isShaderMaterial) return new GlslNodeMaterial(m);
  if ((plain(m) && !m.isPointsMaterial && !m.isMeshDepthMaterial) || !LIB[m.type]) return null;
  if (!BASE[m.type]) return new GlslUnlitMaterial(m);
  let C = classes.get(m.type); if (!C) classes.set(m.type, C = patchClass(BASE[m.type])); return new C(m);
}
// rodzaje tekstur w uniformach: inny rodzaj (głębia, brak) to inny shader — dochodzi do klucza materiału
export function textureKinds(m) {
  const p = m.isShaderMaterial ? null : patched.get(m), U = p ? p.shader.uniforms : m.uniforms; let s = ''; if (!U) return s;   // materiał z łatką: jej uniformy
  for (const k in U) { const v = U[k] && U[k].value; if (v && v.isTexture) s += (v.isDepthTexture ? 'd' : v.isCubeTexture ? 'c' : v.isData3DTexture ? '3' : v.type === 1014 || v.type === 1013 ? 'i' : 't') + v.minFilter + v.magFilter + v.wrapS + v.wrapT; else if (v === null) s += '0'; }
  return s;
}
// czy materiał ma nasz shader; łatkę czyta od razu — rodzaje tekstur wchodzą do klucza, zanim powstanie pierwszy shader
export const isOurs = (m) => m.isShaderMaterial || (!m.isNodeMaterial && !plain(m) && !!LIB[m.type] && !!patchOf(m));
export const setPointScale = (height, pixelRatio) => { fieldOf.height = height; fieldOf.pixelRatio = pixelRatio; };
export { isSampler, fromCard };
