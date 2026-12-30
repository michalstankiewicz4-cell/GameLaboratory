/* RDZEŃ: liczby, wektory, macierze, WebGL 2.  Układ: X w prawo od drogi, Y w stronę miasta, Z w górę, 1 = 1 metr */
export const PI = Math.PI, TAU = PI * 2, RAD = PI / 180;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mod = (a, b) => ((a % b) + b) % b;
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), nrm = (a) => mul(a, 1 / (len(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* liczby losowe z ziarna: ten sam świat za każdym razem */
export const los = (n, s = 0) => { let h = Math.imul(n | 0, 374761393) + Math.imul(s | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
export const seria = (s) => { let i = 0; return () => los(s, 1000 + i++); };
/* macierze kolumnowe */
export const mnoz = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
export const persp = (tx, ty, n, f) => new Float32Array([1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]);
export const orto = (w, h, n, f) => new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
/* widok względem kamery: położenie odejmuje shader, więc daleko od środka świata obraz nie drży */
export const widok = (r, u, b) => new Float32Array([r[0], u[0], b[0], 0, r[1], u[1], b[1], 0, r[2], u[2], b[2], 0, 0, 0, 0, 1]);

export const canvas = document.getElementById('c');
export const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__test });
if (!gl) throw new Error('Ta przeglądarka nie ma WebGL 2.');
if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('Karta graficzna nie obsługuje buforów HDR.');
gl.getExtension('OES_texture_float_linear'); const ANI = gl.getExtension('EXT_texture_filter_anisotropic');
const HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DArray; precision highp sampler2DArrayShadow;\n';
export const FSV = 'out vec2 vUv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }';
const PAR = gl.getExtension('KHR_parallel_shader_compile');
export function prog(vs, fs, name) { const mk = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, HEAD + s); gl.compileShader(h); return h; }, p = gl.createProgram(), a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return { p, a, b, name, u: {}, done: false }; }
export const gotowy = (P) => P.done || !PAR || gl.getProgramParameter(P.p, PAR.COMPLETION_STATUS_KHR);
function spis(P) { if (P.done) return; if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) throw new Error(P.name + ': ' + (gl.getShaderInfoLog(P.a) || '') + (gl.getShaderInfoLog(P.b) || '') + gl.getProgramInfoLog(P.p)); const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(P.p, i); P.u[a.name.replace('[0]', '')] = [gl.getUniformLocation(P.p, a.name), a.type]; } P.done = true; }
let unit = 0; export function use(P, ...o) { spis(P); gl.useProgram(P.p); unit = 0; for (const x of o) set(P, x); return P; }
export function set(P, o) { for (const k in o) { const q = P.u[k]; if (!q) continue; const [l, t] = q, v = o[k]; if (t === gl.FLOAT) v.length !== undefined ? gl.uniform1fv(l, v) : gl.uniform1f(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, v); else if (t === gl.FLOAT_MAT3) gl.uniformMatrix3fv(l, false, v); else if (t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v); else if (t === gl.INT) gl.uniform1i(l, v); else { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(v.target || gl.TEXTURE_2D, v.t); gl.uniform1i(l, unit++); } } }
export const F16 = [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], B8 = [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], R16 = [gl.R16F, gl.RED, gl.HALF_FLOAT], R8 = [gl.R8, gl.RED, gl.UNSIGNED_BYTE];
function par(T, mn, mg, s, t = s) { gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, mn); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, mg); gl.texParameteri(T, gl.TEXTURE_WRAP_S, s); gl.texParameteri(T, gl.TEXTURE_WRAP_T, t); gl.texParameteri(T, gl.TEXTURE_WRAP_R, t); }
const poziomy = (w, h) => Math.floor(Math.log2(Math.max(w, h))) + 1;
export function cel(w, h, f = F16, o = {}) { const t = gl.createTexture(), T = gl.TEXTURE_2D; gl.bindTexture(T, t); gl.texStorage2D(T, o.mip ? poziomy(w, h) : 1, f[0], w, h); par(T, o.near ? gl.NEAREST : o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, o.near ? gl.NEAREST : gl.LINEAR, o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE); const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, t, 0); return { t, f: b, w, h, target: T, free() { gl.deleteTexture(t); gl.deleteFramebuffer(b); } }; }
export const mipy = (T) => { gl.bindTexture(T.target, T.t); gl.generateMipmap(T.target); };
/* stos warstw (tablica albo 3D) rysowany warstwa po warstwie */
export function stos(typ, w, h, n, f, o = {}) { const t = gl.createTexture(); gl.bindTexture(typ, t); gl.texStorage3D(typ, o.mip ? poziomy(w, h) : 1, f[0], w, h, n); par(typ, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.LINEAR, o.clamp ? gl.CLAMP_TO_EDGE : gl.REPEAT); if (o.mip && ANI) gl.texParameterf(typ, ANI.TEXTURE_MAX_ANISOTROPY_EXT, 8); return { t, w, h, n, target: typ }; }
export function mapaCienia(s, n) { const T = gl.TEXTURE_2D_ARRAY, t = gl.createTexture(); gl.bindTexture(T, t); gl.texStorage3D(T, 1, gl.DEPTH_COMPONENT24, s, s, n); par(T, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(T, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); const f = []; for (let i = 0; i < n; i++) { f[i] = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f[i]); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, t, 0, i); gl.drawBuffers([gl.NONE]); } return { t, target: T, f, s }; }
export function dolaczGlebie(T) { const t = gl.createTexture(), D = gl.TEXTURE_2D; gl.bindTexture(D, t); gl.texStorage2D(D, 1, gl.DEPTH_COMPONENT32F, T.w, T.h); par(D, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, D, t, 0); const f = T.free; T.free = () => { f(); gl.deleteTexture(t); }; T.gl = { t, target: D }; }
const pusty = gl.createVertexArray(); export const pelny = (T, w, h) => { do_(T, w, h); gl.bindVertexArray(pusty); gl.drawArrays(gl.TRIANGLES, 0, 3); };
export const do_ = (T, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, T ? T.f : null); gl.viewport(0, 0, w || (T ? T.w : canvas.width), h || (T ? T.h : canvas.height)); };
export const pustyVao = pusty;
