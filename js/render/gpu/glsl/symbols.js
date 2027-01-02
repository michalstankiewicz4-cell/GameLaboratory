// Nazwy, których shader używa, a których sam nie liczy: uniformy, atrybuty, varyings i to, co WebGLRenderer dokłada sam.
// symbols({ ast, stage, uniforms, material }) → resolve(nazwa) dla Program (build.js)
//   uniforms(materiał) → { nazwa: { value } } — skąd brać wartości; pytane przy każdym rysowaniu obiektu, bo ten sam
//   skompilowany shader obsługuje wiele materiałów (Three.js dzieli go po kluczu materiału)
// Obraz narysowany na karcie ma na WebGPU początek u góry — próbnik dostaje znacznik flip (patrz sample() w build.js).
import * as T from '../../../../vendor/three/three.tsl.js';
import { Texture, Vector2, Vector3, Vector4, Matrix3, Matrix4, CubeTexture, Data3DTexture, DataArrayTexture, DepthTexture, LessEqualCompare } from '../../../../vendor/three/three.webgpu.js';
import { isSampler } from './build.js';
import { slot } from '../attributes.js';

const EMPTY = new Texture(), EMPTY_CUBE = new CubeTexture(), EMPTY_3D = new Data3DTexture(new Uint8Array(4), 1, 1, 1), EMPTY_ARRAY = new DataArrayTexture(new Uint8Array(4), 1, 1, 1), EMPTY_SHADOW = Object.assign(new DepthTexture(1, 1), { compareFunction: LessEqualCompare });
export const fromCard = (t) => !!t && (t.isRenderTargetTexture === true || t.isFramebufferTexture === true || t.isDepthTexture === true);
const MAKE = { vec2: Vector2, vec3: Vector3, vec4: Vector4, mat3: Matrix3, mat4: Matrix4, ivec2: Vector2, ivec3: Vector3, ivec4: Vector4, uvec2: Vector2, uvec3: Vector3, uvec4: Vector4 };

// wartość uniformu w takiej postaci, jaką rozumie TSL (barwa → wektor, tablica → wektor)
function put(to, v, t) {
  if (v === null || v === undefined) return to;
  if (t === 'float' || t === 'int' || t === 'uint') return +v; if (t === 'bool') return !!v;
  if (t[0] === 'm') { if (v.elements) to.copy(v); else to.fromArray(v); return to; }
  if (v.isColor) { to.x = v.r; to.y = v.g; to.z = v.b; } else if (v.isQuaternion || v.isVector4) { to.x = v.x; to.y = v.y; to.z = v.z; to.w = v.w; } else if (v.length !== undefined && typeof v !== 'function' && v.x === undefined) to.fromArray(v); else to.copy(v);
  return to;
}
const start = (t) => (t === 'bool' ? false : MAKE[t] ? new MAKE[t]() : 0);

export function uniformNode(type, read, material) {
  const first = put(start(type), read(material), type);
  return T.uniform(first, type).onObjectUpdate((frame, self) => put(self.value, read(frame.material || material, frame), type));
}
function samplerValue(type, read, material) {
  const cube = type.startsWith('samplerCube'), vol = type === 'sampler3D' || type === 'sampler2DArray', none = type === 'sampler2DShadow' ? EMPTY_SHADOW : cube ? EMPTY_CUBE : type === 'sampler2DArray' ? EMPTY_ARRAY : vol ? EMPTY_3D : EMPTY, now = (m) => { const t = read(m) || none; if (t.isData3DTexture && t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = t.magFilter; } return t; };   // Three.js na WebGPU nie liczy mniejszych poziomów tekstur 3D
  const tex = (cube ? T.cubeTexture : type === 'sampler3D' ? T.texture3D : T.texture)(now(material)); tex.mergeable = false;
  tex.onObjectUpdate((frame, self) => now(frame.material || material));
  const flip = cube || vol ? null : T.uniform(fromCard(now(material)), 'bool').onObjectUpdate((frame) => fromCard(now(frame.material || material)));
  return { t: type, tex, flip };
}
function arrayValue(type, len, read, material) {
  const get = (m) => { const v = read(m) || []; if (typeof v[0] === 'number' && type !== 'float' && type !== 'int') { const n = type[0] === 'm' ? type[3] ** 2 : +type.slice(-1); return Array.from({ length: len }, (_, i) => new MAKE[type]().fromArray(v, i * n)); } return Array.from({ length: len }, (_, i) => (v[i] === undefined ? start(type) : v[i])); };
  const a = get(material), color = a[0] && a[0].isColor, n = T.uniformArray(a.map((q) => (q && q.isColor ? new Vector3(q.r, q.g, q.b) : q)), type);
  n.onObjectUpdate((frame, self) => { const b = get(frame.material || material); for (let i = 0; i < len; i++) { const q = b[i]; self.array[i] = color && q.isColor ? new Vector3(q.r, q.g, q.b) : q; } });
  return { t: type, len, n, pad: true };
}

// Miejsc między etapami jest na WebGPU 16, a część zajmuje Three.js: gdy nasz shader ma ich dużo, krótkie idą po kilka
// w jednym vec4, a te, których fragment nie czyta — wcale. packVaryings(drzewo wierzchołka, drzewo fragmentu) → Map nazwa → miejsce
const ROOM = 6, packed = (type, s) => ({ t: type, n: s ? T.varyingProperty('vec4', s.name)['xyzw'.slice(s.at, s.at + s.size)] : T.property(type, 'unused'), stage: true });
export function packVaryings(vs, fs) {
  const out = new Map(), list = vs.globals.filter((d) => (d.qual === 'varying' || d.qual === 'out') && !d.size && !d.flat), used = list.filter((d) => (fs.names.get(d.name) || 0) > 1), bins = [];
  for (const d of list) if (!used.includes(d) && !d.type.startsWith('mat')) out.set(d.name, null);
  if (used.reduce((n, d) => n + (d.type.startsWith('mat') ? +d.type[3] : 1), 0) <= ROOM) return out;
  const short = used.filter((d) => /^(float|vec[23])$/.test(d.type)).map((d) => ({ d, size: d.type === 'float' ? 1 : +d.type[3] })).sort((a, b) => b.size - a.size);
  for (const { d, size } of short) { let b = bins.find((q) => q.used + size <= 4); if (!b) bins.push(b = { name: 'w_pack' + bins.length, used: 0 }); out.set(d.name, { name: b.name, at: b.used, size }); b.used += size; }
  return out;
}
// macierz między etapami: WGSL przesyła tylko wektory, więc idzie kolumnami
const columns = (type, name) => { const n = type.slice(-1), cols = Array.from({ length: +n }, (_, i) => T.varyingProperty('vec' + n, `w_${name}_${i}`)); return { t: type, n: T[type](...cols), cols, stage: true }; };
// atrybut krótszy niż w shaderze: brakujące składowe jak w WebGL (0, 0, 1)
const fit = (n, size, type) => { const want = type === 'float' ? 1 : +type.slice(-1); if (want === size) return n; if (want < size) return n['xyzw'.slice(0, want)]; const fill = [0, 0, 1].slice(size - 1, want - 1); return T['vec' + want](n, ...fill); };

// odległość od kamery w buforze głębi (0…1) bieżącego punktu
const fragZ = T.Fn((builder) => T.expression(builder.getFragCoord().replace(/\.xy$/, '.z'), 'float'));
const mv = new Matrix4(), normalMatrix = () => T.uniform(new Matrix3()).onObjectUpdate(({ object, camera }, self) => { self.value.getNormalMatrix(mv.multiplyMatrices(camera.matrixWorldInverse, object.matrixWorld)); });
const BUILT_IN = {
  modelMatrix: () => ({ t: 'mat4', n: T.modelWorldMatrix }), modelViewMatrix: () => ({ t: 'mat4', n: T.modelViewMatrix }), viewMatrix: () => ({ t: 'mat4', n: T.cameraViewMatrix }),
  projectionMatrix: () => ({ t: 'mat4', n: T.cameraProjectionMatrix }), normalMatrix: () => ({ t: 'mat3', n: normalMatrix() }), cameraPosition: () => ({ t: 'vec3', n: T.cameraPosition }),
  isOrthographic: () => ({ t: 'bool', n: T.cameraProjectionMatrix.element(T.int(3)).w.equal(1) }),
  instanceMatrix: () => ({ t: 'mat4', n: T.referenceAttribute('instanceMatrix', 'mat4'), stage: true }), instanceColor: () => ({ t: 'vec3', n: T.referenceAttribute('instanceColor', 'vec3'), stage: true }),
  gl_FragCoord: () => ({ t: 'vec4', n: T.vec4(T.screenCoordinate.x, T.screenSize.y.sub(T.screenCoordinate.y), fragZ(), 1), stage: true }), gl_FrontFacing: () => ({ t: 'bool', n: T.frontFacing, stage: true }),
  receiveShadow: () => ({ t: 'bool', n: T.bool(true), c: true }),
  gl_PointCoord: () => ({ t: 'vec2', n: T.varyingProperty('vec2', 'w_pointCoord'), stage: true }),
  gl_VertexID: () => ({ t: 'int', n: T.int(T.vertexIndex), stage: true }), gl_InstanceID: () => ({ t: 'int', n: T.int(T.instanceIndex), stage: true }),
};
const ATTRIBUTES = { position: 'vec3', normal: 'vec3', uv: 'vec2', uv1: 'vec2', uv2: 'vec2', uv3: 'vec2', tangent: 'vec4', color: 'vec3' };

export function symbols({ ast, stage, uniforms, material, geometry = null, varyings = null, glsl3 = false, extra = {} }) {
  const decl = new Map(ast.globals.map((d) => [d.name, d])), made = new Map();
  const size = (d) => (d.size && d.size.k === 'num' ? d.size.v : d.size ? count(d.size) : null);
  const count = (e) => (e.k === 'num' ? e.v : e.k === 'id' && decl.get(e.name) && decl.get(e.name).init ? count(decl.get(e.name).init) : e.k === 'bin' ? { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => Math.trunc(a / b) }[e.op](count(e.a), count(e.b)) : NaN);
  const attr = (name, type) => { const s = slot(geometry, name); return { t: type, n: s ? fit(T.attribute(s.name, 'vec4')['xyzw'.slice(s.at, s.at + s.size)], s.size, type) : T.attribute(name, type), stage: true }; };
  function make(name) {
    if (extra[name]) return extra[name]();
    const d = decl.get(name), q = d && d.qual;
    if (q === 'uniform' && BUILT_IN[name] && !uniforms(material)[name]) return BUILT_IN[name]();   // macierz zadeklarowana we fragmencie — WebGLRenderer wypełnia ją sam
    if (q === 'uniform') {
      const read = (m) => { const u = uniforms(m)[name]; return u ? u.value : undefined; };
      if (isSampler(d.type)) return samplerValue(d.type, read, material);
      const len = size(d); return len ? arrayValue(d.type, len, read, material) : { t: d.type, n: uniformNode(d.type, read, material) };
    }
    if (q === 'varying' || (stage === 'fragment' && q === 'in') || (stage === 'vertex' && q === 'out')) return varyings && varyings.has(name) ? packed(d.type, varyings.get(name)) : d.type.startsWith('mat') ? columns(d.type, name) : { t: d.type, n: T.varyingProperty(d.type, `w_${name}`), stage: true };
    if (q === 'attribute' || q === 'in') return BUILT_IN[name] ? BUILT_IN[name]() : attr(name, d.type);
    if (stage === 'fragment' && q === 'out') return { t: d.type, n: T.property(d.type, 'fragOut') };
    if (name === 'gl_FragColor' || name === 'pc_fragColor') return { t: 'vec4', n: T.property('vec4', 'fragOut') }; if (name === 'gl_Position') return { t: 'vec4', n: T.property('vec4', 'clipOut') };
    if (name === 'gl_PointSize') return { t: 'float', n: T.property('float', 'pointSize') };
    if (BUILT_IN[name]) return BUILT_IN[name]();
    return stage === 'vertex' && ATTRIBUTES[name] ? attr(name, ATTRIBUTES[name]) : null;
  }
  return (name) => { if (!made.has(name)) made.set(name, make(name)); return made.get(name); };
}
