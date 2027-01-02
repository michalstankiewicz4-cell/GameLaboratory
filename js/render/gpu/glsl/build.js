// Trzeci etap tłumacza GLSL → TSL: drzewo programu (parse.js) → węzły Three.js (TSL), z których renderer robi WGSL albo GLSL ES.
// Nic nie powstaje jako tekst JavaScriptu (CSP bez unsafe-eval): każda instrukcja od razu woła odpowiednik w TSL.
// new Program(drzewo, { stage: 'vertex' | 'fragment', resolve, native })
//   resolve(nazwa) → wartość | null — nazwa spoza shadera (uniformy, atrybuty, varyings i wbudowane z Three.js)
//   native(nazwa, program, zakres) — instrukcja #include <nazwa>, którą na WebGPU liczy Three.js
//   run(nazwa, zakres) — treść funkcji bez parametrów (main) w bieżącym stosie TSL
// Wartość: { t: typ, n: węzeł } · stała liczbowa: + c · tablica: { t, len, n } · próbnik: { t, tex, flip } · struktura: { t, f: { pole: wartość } }
//   stage: true — istnieje tylko w głównej funkcji etapu (varyings, gl_FragCoord): funkcje dostają ją dodatkowym parametrem
// Funkcje: zwykłe — prawdziwe funkcje shadera; z out / inout, próbnikiem, strukturą albo zapisem do zmiennej globalnej — wklejane.
// return w środku funkcji: reszta instrukcji idzie do gałęzi else (a z pętli — znacznik i break), bo TSL nie ma return z wartością.
import * as T from '../../../../vendor/three/three.tsl.js';

const SWIZZLE = { r: 'x', g: 'y', b: 'z', a: 'w', s: 'x', t: 'y', p: 'z', q: 'w' };
const swz = (f) => (/^[xyzw]+$/.test(f) ? f : f.replace(/./g, (c) => SWIZZLE[c] || c));
const isVec = (t) => /^[iub]?vec[234]$/.test(t), isMat = (t) => /^mat[234]$/.test(t), isScalar = (t) => t === 'float' || t === 'int' || t === 'uint' || t === 'bool', isSampler = (t) => /sampler/.test(t);
const width = (t) => (isVec(t) ? +t.slice(-1) : isMat(t) ? t[3] ** 2 : 1), comp = (t) => (isVec(t) ? { v: 'float', i: 'int', u: 'uint', b: 'bool' }[t[0]] : isMat(t) ? 'float' : t);
const vecOf = (c, n) => (n === 1 ? c : { float: '', int: 'i', uint: 'u', bool: 'b' }[c] + 'vec' + n);
const val = (t, n) => ({ t, n });
const node = (v) => { if (!v.n) throw new Error(`GLSL: a value of type ${v.t} cannot be used here`); return v.n; };
export const constant = (t, c) => ({ t, n: t === 'bool' ? T.bool(!!c) : T[t](c), c });
const zero = (t) => (isMat(t) ? T[t](...Array(t[3] ** 2).fill(0)) : t === 'bool' ? T.bool(false) : isScalar(t) ? T[t](0) : T[t](...Array(width(t)).fill(comp(t) === 'bool' ? false : 0)));

// --- funkcje wbudowane GLSL: nazwa → [odpowiednik TSL, rodzaj wyniku]; same — jak pierwszy argument (krótsze argumenty poszerzane) ---
const FN = {};
for (const n of ['radians', 'degrees', 'sin', 'cos', 'tan', 'asin', 'acos', 'sinh', 'cosh', 'tanh', 'exp', 'log', 'exp2', 'log2', 'sqrt', 'abs', 'sign', 'floor', 'trunc', 'round', 'ceil', 'fract', 'normalize', 'dFdx', 'dFdy', 'fwidth']) FN[n] = [T[n], 'same'];
Object.assign(FN, {
  inversesqrt: [T.inverseSqrt, 'same'], roundEven: [T.round, 'same'], pow: [T.pow, 'same'], mod: [T.mod, 'same'], min: [T.min, 'same'], max: [T.max, 'same'], clamp: [T.clamp, 'same'], mix: [null, 'mix'],
  step: [T.step, 'wide'], smoothstep: [T.smoothstep, 'wide'], length: [T.length, 'float'], distance: [T.distance, 'float'], dot: [T.dot, 'float'], cross: [T.cross, 'vec3'],
  faceforward: [T.faceForward, 'same'], reflect: [T.reflect, 'same'], refract: [T.refract, 'same'], any: [T.any, 'bool'], all: [T.all, 'bool'], not: [T.not, 'same'],
  transpose: [T.transpose, 'same'], inverse: [T.inverse, 'same'], determinant: [T.determinant, 'float'], matrixCompMult: [null, 'compmult'],
  floatBitsToUint: [T.floatBitsToUint, 'uint*'], floatBitsToInt: [T.floatBitsToInt, 'int*'], uintBitsToFloat: [T.uintBitsToFloat, 'float*'], intBitsToFloat: [T.intBitsToFloat, 'float*'],
});
const CMP = { lessThan: 'lessThan', lessThanEqual: 'lessThanEqual', greaterThan: 'greaterThan', greaterThanEqual: 'greaterThanEqual', equal: 'equal', notEqual: 'notEqual' };
const REL = { '<': 'lessThan', '>': 'greaterThan', '<=': 'lessThanEqual', '>=': 'greaterThanEqual' }, ARITH = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div', '%': 'mod' }, BIT = { '&': 'bitAnd', '|': 'bitOr', '^': 'bitXor', '<<': 'shiftLeft', '>>': 'shiftRight' };
const TEX = new Set(['texture2D', 'texture', 'textureLod', 'texture2DLodEXT', 'texture2DLod', 'textureGrad', 'texture2DGradEXT', 'textureCube', 'textureCubeLodEXT', 'texelFetch', 'textureSize', 'texture2DProj']);

// --- przegląd drzewa ---
const walk = (x, f) => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) { for (const q of x) walk(q, f); return; } if (x.k) f(x); for (const k in x) if (k !== 'line' && typeof x[k] === 'object') walk(x[k], f); };
const contains = (x, test) => { let r = false; walk(x, (q) => { r = r || test(q); }); return r; };
const hasReturn = (x) => contains(x, (q) => q.k === 'return');
const always = (b) => { const s = b && b[b.length - 1]; return !!s && (s.k === 'return' || (s.k === 'if' && !!s.b && always(s.a) && always(s.b)) || (s.k === 'block' && always(s.body))); };
const LOOPS = new Set(['for', 'while', 'do']);
const needsFlag = (b) => b.some((s) => hasReturn(s) && (LOOPS.has(s.k) || s.k === 'switch' || (s.k === 'if' ? !always(s.a) && !always(s.b) || needsFlag(s.a) || (s.b && needsFlag(s.b)) : s.k === 'block' && (!always(s.body) || needsFlag(s.body)))));
const root = (e) => (e.k === 'id' ? e.name : e.k === 'field' || e.k === 'index' ? root(e.e) : null);

class Scope {
  constructor(up = null) { this.up = up; this.m = new Map(); }
  get(n) { for (let s = this; s; s = s.up) if (s.m.has(n)) return s.m.get(n); return undefined; }
  set(n, v) { this.m.set(n, v); return v; }
}

let serial = 0;
export class Program {
  constructor(ast, { stage = 'fragment', resolve = () => null, native = () => {}, name = 'GLSL' } = {}) {
    this.ast = ast; this.stage = stage; this.resolve = resolve; this.native = native; this.name = name; this.id = ++serial;
    this.top = new Scope(); this.globals = new Map(ast.globals.filter((d) => d.qual === 'const' || d.qual === '').map((d) => [d.name, d]));
    this.fns = new Map(); for (const f of ast.functions) { if (!this.fns.has(f.name)) this.fns.set(f.name, []); this.fns.get(f.name).push(this.inspect(f)); }
    for (const l of this.fns.values()) for (const f of l) this.close(f, new Set());
  }
  fail(e, msg) { throw new Error(`${this.name}, line ${(e && e.line) || '?'}: ${msg}`); }

  // co funkcja czyta i zmienia: z tego wynika, czy może być osobną funkcją shadera
  inspect(f) {
    const own = new Set(f.params.map((p) => p.name)), ids = new Set(), calls = new Set(), set = new Set();
    walk(f.body, (q) => {
      if (q.k === 'decl') own.add(q.name); else if (q.k === 'id') ids.add(q.name); else if (q.k === 'call' && !q.ctor) calls.add(q.name);
      if (q.k === 'set') set.add(root(q.a)); else if (q.k === 'post' || (q.k === 'un' && (q.op === '++' || q.op === '--'))) set.add(root(q.e));
    });
    const free = [...ids].filter((n) => !own.has(n));
    return { ...f, own, free, calls, set, inputs: new Set(), closed: false,
      inline: f.type === 'void' || f.params.some((p) => p.dir !== 'in' || isSampler(p.type) || p.size != null || this.ast.structs[p.type]) || !!this.ast.structs[f.type] || contains(f.body, (q) => q.k === 'inc') };
  }
  close(f, busy) {
    if (f.closed || busy.has(f)) return f; busy.add(f);
    for (const n of f.free) {
      const g = this.globals.get(n);
      if (g) { if (g.qual !== 'const') f.inline = true; continue; }   // zmienna globalna: jedna na cały etap
      const v = this.resolve(n); if (v && v.stage) f.inputs.add(n); if (v && v.stage && f.set.has(n)) f.inline = f.touches = true;   // funkcja zmienia varying
    }
    for (const c of f.calls) for (const g of this.fns.get(c) || []) { this.close(g, busy); for (const n of g.inputs) f.inputs.add(n); if (g.inline && g.touches) f.inline = f.touches = true; }
    if (f.free.some((n) => this.globals.has(n) && this.globals.get(n).qual !== 'const')) f.touches = true;
    f.closed = true; return f;
  }

  // --- wartości ---
  lookup(name, sc, e) {
    const v = sc.get(name); if (v) return v;
    const g = this.globals.get(name);
    if (g) return g.qual === 'const' ? this.top.set(name, this.declared(g, this.top, true)) : this.top.set(name, this.fresh(g, this.top, `g${this.id}_${name}`));
    const r = this.resolve(name); if (!r) this.fail(e, `unknown name "${name}"`);
    return r;
  }
  len(e, sc) { const v = this.ex(e, sc); if (v.c === undefined) this.fail(e, 'an array needs a constant size'); return v.c; }
  // nowa zmienna bez wartości początkowej
  fresh(d, sc, name = null) {
    const S = this.ast.structs[d.type], make = (t) => (name ? T.property(t, name) : zero(t).toVar());
    if (S && d.size == null) return { t: d.type, f: Object.fromEntries(S.map((m) => [m.name, this.fresh(m, sc, name && `${name}_${m.name}`)])) };
    if (d.size != null) { const len = this.len(d.size, sc); if (S) return { t: d.type, len, list: Array.from({ length: len }, () => this.fresh({ type: d.type }, sc)) }; return { t: d.type, len, n: T.array(d.type, len).toVar() }; }
    return val(d.type, make(d.type));
  }
  // deklaracja z wartością; fixed — stała globalna (samo wyrażenie, bez zmiennej)
  declared(d, sc, fixed = false) {
    if (!d.init) return this.fresh(d, sc);
    const v = this.ex(d.init, sc); if (d.qual === 'const' && v.c !== undefined) return v;
    return fixed ? { ...v, global: true } : this.copy(v, d.qual === 'const');
  }
  copy(v, constant_ = false) {
    if (v.f) return { t: v.t, f: Object.fromEntries(Object.entries(v.f).map(([k, q]) => [k, this.copy(q)])) };
    if (v.tex) return v; if (v.list) return { ...v, list: v.list.map((q) => this.copy(q)) };
    return { t: v.t, len: v.len, n: constant_ && v.len === undefined ? node(v).toConst() : node(v).toVar() };
  }
  to(v, t) { if (v.t === t) return v; const a = comp(v.t), b = comp(t); if (isScalar(v.t) && isVec(t)) return val(t, T[t](a === b ? node(v) : T[b](node(v)))); return val(t, T[t](node(v))); }

  // --- wyrażenia ---
  ex(e, sc) {
    switch (e.k) {
      case 'num': return constant(e.type, e.v);
      case 'val': return e.v;
      case 'bool': return constant('bool', e.v);
      case 'id': return this.lookup(e.name, sc, e);
      case 'list': { let r; for (const q of e.l) r = this.ex(q, sc); return r; }
      case 'field': {
        const v = this.ex(e.e, sc); if (v.f) { if (!v.f[e.f]) this.fail(e, `no field "${e.f}"`); return v.f[e.f]; }
        if (isScalar(v.t)) return v; const s = swz(e.f); if (!isVec(v.t)) this.fail(e, `no field "${e.f}" in ${v.t}`);
        return val(vecOf(comp(v.t), s.length), T.split(node(v), s));
      }
      case 'index': {
        const v = this.ex(e.e, sc), i = this.ex(e.i, sc);
        if (v.list) { if (i.c === undefined) this.fail(e, 'an array of structures needs a constant index'); return v.list[i.c]; }
        const t = v.len !== undefined ? v.t : isMat(v.t) ? 'vec' + v.t[3] : comp(v.t);
        if (v.len === undefined && isVec(v.t) && i.c !== undefined) return val(t, T.split(node(v), 'xyzw'[i.c]));
        const base = v.len !== undefined && v.global ? node(v).toVar() : node(v), el = base.element(i.c !== undefined ? T.int(i.c) : node(i));
        return val(t, v.pad ? T[t](el) : el);
      }
      case 'len': { const v = this.ex(e.e, sc); return constant('int', v.len !== undefined ? v.len : width(v.t)); }
      case 'un': return this.unary(e, sc);
      case 'post': { const v = this.ex(e.e, sc), old = this.copy(v); this.store(e.e, this.arith(e.op[0], v, constant(comp(v.t), 1), e), sc); return old; }
      case 'bin': return this.binary(e, sc);
      case 'tern': return this.ternary(e, sc);
      case 'set': { const b = this.ex(e.b, sc); this.store(e.a, e.op === '=' ? b : this.arith(e.op.slice(0, -1), this.ex(e.a, sc), b, e), sc); return this.ex(e.a, sc); }
      case 'arr': { const l = e.args.map((a) => this.ex(a, sc)); return l[0].f ? { t: e.type, len: l.length, list: l } : { t: e.type, len: l.length, n: T.array(l.map(node)) }; }
      case 'call': return this.call(e, sc);
      default: return this.fail(e, `cannot translate "${e.k}"`);
    }
  }
  unary(e, sc) {
    if (e.op === '++' || e.op === '--') { const v = this.ex(e.e, sc); this.store(e.e, this.arith(e.op[0], v, constant(comp(v.t), 1), e), sc); return this.ex(e.e, sc); }
    const v = this.ex(e.e, sc);
    if (e.op === '+') return v; if (e.op === '!') return v.c !== undefined ? constant('bool', !v.c) : val('bool', node(v).not());
    if (e.op === '~') return val(v.t, node(v).bitNot()); return v.c !== undefined ? constant(v.t, -v.c) : val(v.t, isMat(v.t) ? node(v).mul(-1) : node(v).negate());
  }
  arith(op, a, b, e) {
    if (BIT[op]) { const r = isScalar(b.t) && isVec(a.t) ? T[vecOf(comp(b.t), width(a.t))](node(b)) : node(b); return val(a.t, node(a)[BIT[op]](op.length === 2 && comp(b.t) === 'int' ? T[vecOf('uint', width(a.t))](r) : r)); }
    if (a.c !== undefined && b.c !== undefined && a.t === b.t) {
      const x = a.c, y = b.c, r = op === '+' ? x + y : op === '-' ? x - y : op === '*' ? x * y : op === '/' ? (a.t === 'float' ? x / y : Math.trunc(x / y)) : a.t === 'float' ? x - y * Math.floor(x / y) : x % y;
      if (Number.isFinite(r)) return constant(a.t, r);
    }
    const A = node(a), B = node(b);
    if (isMat(a.t) && isScalar(b.t)) return val(a.t, op === '*' ? A.mul(B) : op === '/' ? A.mul(T.float(1).div(B)) : this.fail(e, `${a.t} ${op} ${b.t}`));
    if (isScalar(a.t) && isMat(b.t) && op === '*') return val(b.t, B.mul(A));
    if (op === '*' && isMat(a.t) && isVec(b.t)) return val(b.t, A.mul(B)); if (op === '*' && isVec(a.t) && isMat(b.t)) return val(a.t, A.mul(B));
    if (comp(a.t) !== comp(b.t)) this.fail(e, `${a.t} ${op} ${b.t}`);
    return val(width(a.t) >= width(b.t) ? a.t : b.t, A[ARITH[op]](B));
  }
  binary(e, sc) {
    const { op } = e;
    if (op === '&&' || op === '||') {
      const a = this.ex(e.a, sc); if (a.c !== undefined) return (op === '&&') === !!a.c ? this.ex(e.b, sc) : a;
      if (this.emits(e.b)) { const r = node(a).toVar(); T.If(op === '&&' ? r : r.not(), () => { r.assign(node(this.ex(e.b, new Scope(sc)))); }); return val('bool', r); }
      const b = this.ex(e.b, sc); return val('bool', node(a)[op === '&&' ? 'and' : 'or'](node(b)));
    }
    const a = this.ex(e.a, sc), b = this.ex(e.b, sc);
    if (op === '^^') return val('bool', node(a).notEqual(node(b)));
    if (op === '==' || op === '!=') {
      if (a.c !== undefined && b.c !== undefined) return constant('bool', (a.c === b.c) === (op === '=='));
      const q = node(a)[op === '==' ? 'equal' : 'notEqual'](node(b)); return val('bool', isVec(a.t) ? T[op === '==' ? 'all' : 'any'](q) : q);
    }
    if (REL[op]) { if (a.c !== undefined && b.c !== undefined) return constant('bool', op === '<' ? a.c < b.c : op === '>' ? a.c > b.c : op === '<=' ? a.c <= b.c : a.c >= b.c); return val('bool', node(a)[REL[op]](node(b))); }
    return this.arith(op, a, b, e);
  }
  // czy wyrażenie dopisuje instrukcje (wklejana funkcja, przypisanie): wtedy tylko wewnątrz gałęzi
  emits(x) { return contains(x, (q) => q.k === 'set' || q.k === 'post' || (q.k === 'call' && !q.ctor && (this.fns.get(q.name) || []).some((f) => f.inline))); }
  ternary(e, sc) {
    const c = this.ex(e.c, sc); if (c.c !== undefined) return this.ex(c.c ? e.a : e.b, sc);
    if (!this.emits(e.a) && !this.emits(e.b)) { const a = this.ex(e.a, sc), b = this.ex(e.b, sc); if (!a.f) return val(a.t, T.select(node(c), node(a), node(b))); }
    let r = null; const t = this.typeOf(e.a, sc); r = this.fresh({ type: t }, sc);
    T.If(node(c), () => { this.put(r, this.ex(e.a, new Scope(sc))); }).Else(() => { this.put(r, this.ex(e.b, new Scope(sc))); });
    return r;
  }
  // typ wyrażenia bez dopisywania instrukcji (gałęzie ?: z wklejaną funkcją)
  typeOf(e, sc) {
    if (e.k === 'call') { if (e.ctor) return e.name; const f = this.fns.get(e.name); if (f) return f[0].type; if (TEX.has(e.name)) return 'vec4'; const d = FN[e.name]; if (d) return d[1] === 'same' || d[1] === 'mix' ? this.typeOf(e.args[0], sc) : d[1] === 'wide' ? this.typeOf(e.args[e.args.length - 1], sc) : d[1].replace('*', ''); }
    if (e.k === 'set') return this.typeOf(e.a, sc); if (e.k === 'tern') return this.typeOf(e.a, sc); if (e.k === 'un') return this.typeOf(e.e, sc);
    if (e.k === 'field') { const t = this.typeOf(e.e, sc), S = this.ast.structs[t]; return S ? S.find((m) => m.name === e.f).type : vecOf(comp(t), e.f.length); }
    if (e.k === 'bin') { if (REL[e.op] || /^(==|!=|&&|\|\||\^\^)$/.test(e.op)) return 'bool'; const a = this.typeOf(e.a, sc), b = this.typeOf(e.b, sc); return isMat(a) && isVec(b) ? b : isVec(a) && isMat(b) ? a : width(a) >= width(b) ? a : b; }
    return this.ex(e, sc).t;
  }

  // --- przypisania ---
  put(r, v) {
    if (r.f) { for (const k in r.f) this.put(r.f[k], v.f[k]); return; } if (r.list) { r.list.forEach((q, i) => this.put(q, v.list[i])); return; }
    if (r.cols) { const m = node(v).toVar(); r.cols.forEach((c, i) => c.assign(m.element(T.int(i)))); return; }
    node(r).assign(node(r.t === v.t || r.len !== undefined ? v : this.to(v, r.t)));
  }
  store(e, v, sc) {
    if (e.k === 'field') {
      const b = this.ex(e.e, sc); if (b.f) { this.put(b.f[e.f], v); return; }
      const s = swz(e.f);
      if (s.length > 1 && e.e.k !== 'id') { const q = node(v).toVar(); for (let i = 0; i < s.length; i++) T.split(node(b), s[i]).assign(isScalar(v.t) ? q : T.split(q, 'xyzw'[i])); return; }
      T.split(node(b), s).assign(node(v)); return;
    }
    if (e.k !== 'id' && e.k !== 'index') this.fail(e, 'cannot assign here');
    this.put(this.ex(e, sc), v);
  }

  // --- wywołania ---
  call(e, sc) {
    if (e.ctor) return this.construct(e, sc);
    const own = this.fns.get(e.name); if (own) return this.user(own, e, sc);
    if (TEX.has(e.name)) return this.sample(e, e.args.map((a) => this.ex(a, sc)));
    const a = e.args.map((q) => this.ex(q, sc));
    if (e.name === 'modf') { const x = node(a[0]).toVar(), whole = T.trunc(x).toVar(); this.store(e.args[1], val(a[0].t, whole), sc); return val(a[0].t, x.sub(whole)); }
    if (CMP[e.name]) return val(vecOf('bool', width(a[0].t)), node(a[0])[CMP[e.name]](node(a[1])));
    if (e.name === 'atan') return val(a[0].t, a.length > 1 ? T.atan(node(a[0]), node(a[1])) : T.atan(node(a[0])));
    if (e.name === 'isnan') return val(vecOf('bool', width(a[0].t)), node(a[0]).notEqual(node(a[0]))); if (e.name === 'isinf') return val('bool', node(a[0]).abs().greaterThan(3.4e38));
    if (e.name === 'outerProduct') return val('mat' + a[1].t.slice(-1), T['mat' + a[1].t.slice(-1)](...'xyzw'.slice(0, width(a[1].t)).split('').map((c) => node(a[0]).mul(T.split(node(a[1]), c)))));
    const d = FN[e.name]; if (!d) this.fail(e, `unknown function "${e.name}"`);
    const [f, kind] = d, big = a.reduce((m, v) => (width(v.t) > width(m) ? v.t : m), a[0].t), up = (v) => node(isScalar(v.t) && isVec(big) ? this.to(v, vecOf(comp(v.t), width(big))) : v);
    if (kind === 'mix') return val(big, comp(a[2].t) === 'bool' ? T.select(node(a[2]), up(a[1]), up(a[0])) : T.mix(up(a[0]), up(a[1]), up(a[2])));
    if (kind === 'compmult') return val(a[0].t, T[a[0].t](...'0123'.slice(0, +a[0].t[3]).split('').map((i) => node(a[0]).element(T.int(+i)).mul(node(a[1]).element(T.int(+i))))));
    if (kind === 'float' || kind === 'bool') return val(kind, f(...a.map(node))); if (kind === 'vec3') return val('vec3', f(...a.map(node)));
    if (kind.endsWith('*')) return val(vecOf(kind.slice(0, -1), width(a[0].t)), f(node(a[0])));
    if (e.name === 'refract') return val(a[0].t, f(node(a[0]), node(a[1]), node(a[2])));
    return val(big, f(...a.map(up)));
  }
  construct(e, sc) {
    const t = e.name, a = e.args.map((q) => this.ex(q, sc)), S = this.ast.structs[t];
    if (S) return { t, f: Object.fromEntries(S.map((m, i) => [m.name, a[i]])) };
    if (!a.length) this.fail(e, `${t}() without values`);
    if (isScalar(t)) { const v = a[0]; if (v.c !== undefined) return constant(t, t === 'int' || t === 'uint' ? Math.trunc(+v.c) : t === 'bool' ? !!v.c : +v.c); const s = isScalar(v.t) ? node(v) : T.split(node(v), 'x'); return val(t, comp(v.t) === t ? s : T[t](s)); }
    if (isMat(t)) {
      const n = +t[3]; if (a.length === 1 && isScalar(a[0].t)) return val(t, T[t](...Array.from({ length: n * n }, (_, i) => (i % (n + 1) ? T.float(0) : node(a[0])))));
      if (a.length === 1 && isMat(a[0].t)) {
        if (a[0].t === t) return a[0]; const m = +a[0].t[3]; if (m > n) return val(t, T[t](...Array.from({ length: n }, (_, i) => T.split(node(a[0]).element(T.int(i)), 'xyzw'.slice(0, n)))));
        return val(t, T[t](...Array.from({ length: n }, (_, i) => (i < m ? T['vec' + n](node(a[0]).element(T.int(i)), ...Array(n - m).fill(0)) : T['vec' + n](...Array.from({ length: n }, (__, j) => +(i === j)))))));
      }
      return val(t, T[t](...a.map((v) => node(comp(v.t) === 'float' ? v : this.to(v, vecOf('float', width(v.t)))))));
    }
    const n = width(t), c = comp(t);
    if (a.length === 1) { const v = a[0]; if (v.t === t) return v; if (isScalar(v.t)) return this.to(v, t); const s = width(v.t) > n ? val(vecOf(comp(v.t), n), T.split(node(v), 'xyzw'.slice(0, n))) : v; return s.t === t ? s : val(t, T[t](node(s))); }
    let left = n; const parts = [];
    for (const v of a) { if (left <= 0) break; const w = width(v.t), k = Math.min(w, left), s = k < w ? val(vecOf(comp(v.t), k), T.split(node(v), 'xyzw'.slice(0, k))) : v; parts.push(comp(s.t) === c ? node(s) : T[vecOf(c, k)](node(s))); left -= k; }
    return val(t, T[t](...parts));
  }
  // odczyt tekstury: obraz narysowany na karcie ma początek u góry, a GLSL liczy od dołu — flip odwraca współrzędną
  sample(e, a) {
    const s = a[0]; if (!s.tex) this.fail(e, `${e.name}: not a sampler`);
    const wrap = (n) => val('vec4', T.vec4(n)), is2D = s.t === 'sampler2D' || s.t === 'isampler2D' || s.t === 'usampler2D';
    if (e.name === 'textureSize') return val(is2D ? 'ivec2' : 'ivec3', T[is2D ? 'ivec2' : 'ivec3'](T.textureSize(s.tex, a[1] ? node(a[1]) : T.int(0))));
    if (e.name === 'texelFetch') {
      if (s.t === 'sampler2DArray') { const q = node(a[1]).toVar(); return wrap(s.tex.load(q.xy).depth(q.z).level(node(a[2]))); }   // warstwa tablicy tekstur
      let p = node(a[1]); if (is2D && s.flip) { p = p.toVar(); p = T.select(s.flip, T.ivec2(p.x, T.int(T.textureSize(s.tex, node(a[2])).y).sub(1).sub(p.y)), p); }
      return wrap(s.tex.load(p).level(node(a[2])));
    }
    if (/Shadow$/.test(s.t)) { const q = node(a[1]).toVar(), y = s.flip ? T.select(s.flip, q.y.oneMinus(), q.y) : q.y; return val('float', s.t === 'samplerCubeShadow' ? s.tex.sample(q.xyz.mul(T.vec3(-1, 1, 1))).compare(q.w) : s.tex.sample(T.vec2(q.x, y)).compare(q.z)); }
    let uv = node(a[1]); const flip = is2D && s.flip ? (v) => { const q = v.toVar(); return T.select(s.flip, T.vec2(q.x, q.y.oneMinus()), q); } : (v) => v;
    if (e.name === 'texture2DProj') uv = uv.xy.div(a[1].t === 'vec4' ? uv.w : uv.z); if (s.t === 'samplerCube' && !s.raw) uv = uv.mul(T.vec3(-1, 1, 1));   // TSL odwraca oś x sam; surowy odczyt ma iść wprost
    let n = s.tex.sample(flip(uv));
    if (/Lod/.test(e.name)) n = n.level(node(a[2])); else if (/Grad/.test(e.name)) { const k = (v) => (is2D && s.flip ? T.select(s.flip, node(v).mul(T.vec2(1, -1)), node(v)) : node(v)); n = n.grad(k(a[2]), k(a[3])); } else if (a[2]) n = n.bias(node(a[2]));
    return wrap(n);
  }
  // funkcja shadera do użycia w kodzie TSL: fn('nazwa')(wartość…) → węzeł; argumenty — wartości albo węzły w kolejności parametrów
  fn(name) { const list = this.fns.get(name); return (...args) => node(this.user(list, { name, args: args.map((v, i) => ({ k: 'val', v: v && (v.n || v.tex || v.f) ? v : val(list[0].params[i].type, v) })) }, this.top)); }
  user(list, e, sc) {
    let a = null, f = list.length === 1 ? list[0] : null;
    if (!f) { a = e.args.map((q) => this.ex(q, sc)); f = list.find((g) => g.params.length === a.length && g.params.every((p, i) => p.type === a[i].t)); if (!f) this.fail(e, `no version of ${e.name}(${a.map((v) => v.t).join(', ')})`); }
    if (f.params.length !== e.args.length) this.fail(e, `${e.name}: ${f.params.length} parameters expected`);
    a = a || e.args.map((q) => this.ex(q, sc));
    if (!f.inline) return val(f.type, this.shaderFn(f)(...a.map((v, i) => node(v.t === f.params[i].type ? v : this.to(v, f.params[i].type))), ...[...f.inputs].map((n) => node(this.lookup(n, sc, e)))));
    const s = new Scope(this.top), back = [];
    f.params.forEach((p, i) => { const v = p.dir === 'out' ? this.fresh(p, sc) : this.copy(a[i], p.dir === 'in' && !f.set.has(p.name)); s.set(p.name, v); if (p.dir !== 'in') back.push([e.args[i], v]); });
    for (let q = sc; q; q = q.up) for (const n of f.inputs) if (q.m.has(n) && !s.m.has(n)) s.set(n, q.m.get(n));
    const r = this.body(f, s); for (const [x, v] of back) this.store(x, v, sc);
    return r || { t: 'void' };
  }
  // osobna funkcja shadera (raz na program)
  shaderFn(f) {
    if (f.fn) return f.fn;
    const extra = [...f.inputs], types = extra.map((n) => this.resolve(n).t);
    f.fn = T.Fn((given) => {
      const args = [...given], s = new Scope(this.top); f.params.forEach((p, i) => s.set(p.name, f.set.has(p.name) ? val(p.type, args[i].toVar()) : val(p.type, args[i]))); extra.forEach((n, i) => s.set(n, val(types[i], args[f.params.length + i])));
      return node(this.body(f, s));
    }, null);
    f.fn.setLayout({ name: `${f.name}_${this.id}_${this.fns.get(f.name).indexOf(f)}`, type: f.type, inputs: [...f.params.map((p, i) => ({ name: `p${i}_${p.name}`, type: p.type })), ...extra.map((n, i) => ({ name: `x${i}_${n}`, type: types[i] }))] });
    return f.fn;
  }

  // --- instrukcje ---
  // treść funkcji: wartość wyniku albo undefined (void)
  body(f, sc) {
    const b = f.body, last = b[b.length - 1];
    if (!hasReturn(b)) { this.seq(b, sc, {}); return undefined; }
    if (last.k === 'return' && !b.slice(0, -1).some(hasReturn)) { this.seq(b.slice(0, -1), sc, {}); return last.e ? this.as(this.ex(last.e, sc), f.type) : undefined; }
    const fr = { ret: f.type === 'void' ? null : this.fresh({ type: f.type }, sc), flag: needsFlag(b) ? T.bool(false).toVar() : null, loop: 0 };
    this.seq(b, sc, fr); return fr.ret || undefined;
  }
  as(v, t) { return v.t === t || v.f ? v : this.to(v, t); }
  run(name, sc = new Scope(this.top)) { return this.body(this.fns.get(name)[0], sc); }
  seq(list, sc, fr) {
    for (let i = 0; i < list.length; i++) {
      const s = list[i]; if (!hasReturn(s)) { this.stmt(s, sc, fr); continue; }
      if (s.k === 'return') { if (s.e) this.put(fr.ret, this.ex(s.e, sc)); if (fr.flag) fr.flag.assign(true); if (fr.loop) T.Break(); return; }
      const rest = list.slice(i + 1), go = (b, tail) => () => { const q = new Scope(sc); this.seq(b, q, fr); if (tail && tail.length) this.seq(tail, new Scope(sc), fr); };
      if (s.k === 'if') {
        const c = this.ex(s.c, sc);
        if (c.c !== undefined) { this.seq([{ k: 'block', body: (c.c ? s.a : s.b) || [] }, ...rest], sc, fr); return; }
        if (always(s.a) && !(s.b && hasReturn(s.b) && !always(s.b))) { const q = T.If(node(c), go(s.a)); if (s.b || rest.length) q.Else(go(s.b || [], s.b && always(s.b) ? null : rest)); return; }
        if (s.b && always(s.b) && !hasReturn(s.a)) { T.If(node(c), go(s.a, rest)).Else(go(s.b)); return; }
        const q = T.If(node(c), go(s.a)); if (s.b) q.Else(go(s.b));
      } else if (s.k === 'block' && always(s.body)) { this.seq(s.body, new Scope(sc), fr); return;
      } else if (s.k === 'block') this.seq(s.body, new Scope(sc), fr);
      else this.stmt(s, sc, fr);
      if (!rest.length && !fr.loop) return;
      if (fr.loop) { T.If(fr.flag, () => { T.Break(); }); continue; }
      T.If(fr.flag.not(), () => { this.seq(rest, new Scope(sc), fr); }); return;
    }
  }
  stmt(s, sc, fr) {
    switch (s.k) {
      case 'decl': sc.set(s.name, this.declared(s, sc)); return;
      case 'expr': this.ex(s.e, sc); return;
      case 'block': this.seq(s.body, new Scope(sc), fr); return;
      case 'if': {
        const c = this.ex(s.c, sc); if (c.c !== undefined) { const b = c.c ? s.a : s.b; if (b) this.seq(b, new Scope(sc), fr); return; }
        const q = T.If(node(c), () => { this.seq(s.a, new Scope(sc), fr); }); if (s.b) q.Else(() => { this.seq(s.b, new Scope(sc), fr); }); return;
      }
      case 'for': this.loop(s, sc, fr); return;
      case 'while': this.loop({ ...s, init: [], step: null }, sc, fr); return;
      case 'do': this.loop({ ...s, init: [], step: null, after: s.c, c: null }, sc, fr); return;
      case 'break': T.Break(); return;
      case 'continue': if (fr.step) fr.step(); T.Continue(); return;
      case 'discard': T.Discard(); return;
      case 'switch': this.switch_(s, sc, fr); return;
      case 'inc': this.native(s.name, this, sc); return;
      default: this.fail(s, `cannot translate "${s.k}"`);
    }
  }
  loop(s, sc, fr) {
    const L = new Scope(sc), inner = { ...fr, loop: (fr.loop || 0) + 1, step: null }, d = s.init[0], c = s.c, st = s.step;
    // zwykły licznik: for (int i = a; i < b; i++), którego treść pętli nie zmienia
    if (s.init.length === 1 && d.k === 'decl' && d.init && c && c.k === 'bin' && REL[c.op] && c.a.k === 'id' && c.a.name === d.name && st && !contains(s.body, (q) => (q.k === 'set' && root(q.a) === d.name) || ((q.k === 'post' || q.k === 'un') && root(q.e || {}) === d.name && /^(\+\+|--)$/.test(q.op)) || (q.k === 'call' && !q.ctor && (this.fns.get(q.name) || []).some((f) => f.params.some((p, i) => p.dir !== 'in' && root(q.args[i]) === d.name)))) && !contains(c.b, (q) => q.k === 'call' && !q.ctor)) {
      const inc = (st.k === 'post' || st.k === 'un') && root(st.e) === d.name ? constant(d.type, 1) : st.k === 'set' && /^[+-]=$/.test(st.op) && root(st.a) === d.name ? this.ex(st.b, L) : null, up = inc && (st.op[0] === '+');
      if (inc && up === (c.op[0] === '<')) {
        const a = this.ex(d.init, L), b = this.ex(c.b, L), name = `i${++serial}_${d.name}`;
        T.Loop({ start: node(a), end: b.c !== undefined ? node(b) : node(b).toVar(), type: d.type, condition: c.op, name, update: inc.c !== undefined ? inc.c : node(inc) }, (o) => { const q = new Scope(L); q.set(d.name, val(d.type, o[name])); this.seq(s.body, q, inner); });
        return;
      }
    }
    for (const q of s.init) this.stmt(q, L, fr);
    const step = st ? () => { this.ex(st, L); } : null; inner.step = step;
    T.Loop(() => {
      const q = new Scope(L); if (c) { const k = this.ex(c, q); if (k.c === undefined) T.If(node(k).not(), () => { T.Break(); }); else if (!k.c) T.Break(); }
      this.seq(s.body, q, inner); if (s.after) { const k = this.ex(s.after, q); T.If(node(k).not(), () => { T.Break(); }); } if (step) step();
    });
  }
  // switch → łańcuch warunków; gałąź musi się kończyć break albo return (bez przechodzenia do następnej)
  switch_(s, sc, fr) {
    const v = this.copy(this.ex(s.c, sc)), groups = []; let cur = { when: [], rest: false };
    for (const c of s.cases) { if (c.v) cur.when.push(c.v); else cur.rest = true; if (!c.body.length) continue; const b = c.body.slice(), last = b[b.length - 1]; if (last.k === 'break') b.pop(); else if (last.k !== 'return' && c !== s.cases[s.cases.length - 1]) this.fail(s, 'switch: a case without break'); groups.push({ ...cur, body: b }); cur = { when: [], rest: false }; }
    const other = groups.find((g) => g.rest), tests = groups.filter((g) => g !== other); let q = null;
    for (const g of tests) { const c = g.when.map((w) => node(v).equal(node(this.ex(w, sc)))).reduce((a, b) => a.or(b)), f = () => { this.seq(g.body, new Scope(sc), fr); }; q = q ? q.ElseIf(c, f) : T.If(c, f); }
    if (other) { const f = () => { this.seq(other.body, new Scope(sc), fr); }; if (q) q.Else(f); else f(); }
  }
}
export { Scope, val as value, isSampler, isVec, isMat, width, comp };
