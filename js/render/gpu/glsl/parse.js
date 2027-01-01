// Drugi etap tłumacza GLSL → TSL: lista słów → drzewo programu.
// parse(słowa) → { structs: { nazwa: [{ name, type }] }, globals: [deklaracja], functions: [{ name, type, params, body }] }
//   deklaracja: { k: 'decl', qual: 'uniform' | 'varying' | 'attribute' | 'const' | '', flat, type, name, size (wyrażenie | null), init }
//   typ — napis ('vec3', 'sampler2D', nazwa struktury); tablica — pole size.
// Wyrażenia: num, bool, id, call, index, field, un, post, bin, tern, set (przypisanie), list (przecinek), arr (float[3](…)).
// Instrukcje: decl, expr, if, for, while, do, switch, return, break, continue, discard, block, inc (#include fragmentu Three.js).
export const TYPES = new Set(['void', 'float', 'int', 'uint', 'bool', 'vec2', 'vec3', 'vec4', 'ivec2', 'ivec3', 'ivec4', 'uvec2', 'uvec3', 'uvec4', 'bvec2', 'bvec3', 'bvec4', 'mat2', 'mat3', 'mat4',
  'sampler2D', 'sampler3D', 'samplerCube', 'sampler2DArray', 'sampler2DShadow', 'samplerCubeShadow', 'sampler2DArrayShadow', 'isampler2D', 'usampler2D']);
const SKIP = new Set(['highp', 'mediump', 'lowp', 'precise', 'smooth', 'invariant', 'centroid']);
const LEVEL = { '||': 1, '^^': 2, '&&': 3, '|': 4, '^': 5, '&': 6, '==': 7, '!=': 7, '<': 8, '>': 8, '<=': 8, '>=': 8, '<<': 9, '>>': 9, '+': 10, '-': 10, '*': 11, '/': 11, '%': 11 };
const SET = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=']);
const SAME = { mat2x2: 'mat2', mat3x3: 'mat3', mat4x4: 'mat4' };

export function parse(words) {
  let i = 0; const structs = {}, globals = [], functions = [];
  const END = { t: 'end', v: '', line: 0 }, peek = (n = 0) => words[i + n] || END, next = () => words[i++] || END;
  const fail = (msg) => { throw new Error(`GLSL, line ${peek().line}: ${msg} (at "${words.slice(i, i + 6).map((w) => w.v).join(' ')}")`); };
  const is = (v) => peek().v === v && peek().t !== 'num', take = (v) => (is(v) ? (i++, true) : false), need = (v) => { if (!take(v)) fail(`expected "${v}"`); };
  const isType = (w = peek()) => w.t === 'id' && (TYPES.has(w.v) || SAME[w.v] !== undefined || Object.hasOwn(structs, w.v));
  const skip = () => { while (peek().t === 'id' && SKIP.has(peek().v)) i++; };
  const name = () => { if (peek().t !== 'id') fail('expected a name'); return next().v; };
  const type = () => { skip(); if (!isType()) fail('expected a type'); const t = next().v; return SAME[t] || t; };
  const size = () => { if (!take('[')) return undefined; if (take(']')) return null; const e = expr(); need(']'); return e; };   // undefined — nie tablica, null — [] bez liczby

  function primary() {
    const w = peek(), line = w.line;
    if (w.t === 'num') {
      i++; const u = /[uU]$/.test(w.v), hex = /^0[xX]/.test(w.v), fl = !hex && /[.eEfF]/.test(w.v);
      return { k: 'num', type: u ? 'uint' : fl ? 'float' : 'int', v: fl ? parseFloat(w.v) : Number(w.v.replace(/[uU]$/, '')), line };
    }
    if (take('(')) { const e = expr(); need(')'); return e; }
    if (w.v === 'true' || w.v === 'false') { i++; return { k: 'bool', v: w.v === 'true', line }; }
    if (isType()) {
      const t = type(), n = size();
      need('('); const args = list(')');
      return n === undefined ? { k: 'call', name: t, ctor: true, args, line } : { k: 'arr', type: t, args, line };
    }
    return { k: 'id', name: name(), line };
  }
  function list(end) { const a = []; if (take(end)) return a; if (is('void') && peek(1).v === end) i++; else do a.push(assign()); while (take(',')); need(end); return a; }
  function postfix() {
    let e = primary();
    for (;;) {
      const line = peek().line;
      if (take('(')) { if (e.k !== 'id') fail('not a function'); e = { k: 'call', name: e.name, args: list(')'), line }; }
      else if (take('[')) { const x = expr(); need(']'); e = { k: 'index', e, i: x, line }; }
      else if (take('.')) { const f = name(); if (f === 'length' && is('(')) { i++; need(')'); e = { k: 'len', e, line }; } else e = { k: 'field', e, f, line }; }
      else if (is('++') || is('--')) e = { k: 'post', op: next().v, e, line };
      else return e;
    }
  }
  function unary() {
    const line = peek().line;
    for (const op of ['-', '+', '!', '~', '++', '--']) if (take(op)) { const e = unary(); return op === '-' && e.k === 'num' ? { ...e, v: -e.v } : { k: 'un', op, e, line }; }
    return postfix();
  }
  function binary(min) {
    let a = unary();
    while (peek().t === 'op' && LEVEL[peek().v] >= min) { const line = peek().line, op = next().v, b = binary(LEVEL[op] + 1); a = { k: 'bin', op, a, b, line }; }
    return a;
  }
  function assign() {
    const a = binary(1), line = peek().line;
    if (take('?')) { const b = expr(); need(':'); return { k: 'tern', c: a, a: b, b: assign(), line }; }
    if (peek().t === 'op' && SET.has(peek().v)) { const op = next().v; return { k: 'set', op, a, b: assign(), line }; }
    return a;
  }
  function expr() { const a = assign(); if (!is(',')) return a; const l = [a]; while (take(',')) l.push(assign()); return { k: 'list', l, line: a.line }; }

  // deklaracja jednej albo kilku nazw (typ już wiadomo, że jest): po średnik włącznie
  function decls(q, out) {
    const line = peek().line, t = type(), n0 = size();
    if (take(';')) return;
    do {
      const d = { k: 'decl', ...q, type: t, name: name(), size: n0, init: null, line }, n = size(); if (n !== undefined) d.size = n;
      if (take('=')) d.init = assign(); out.push(d);
    } while (take(','));
    need(';');
  }
  function block() { const b = []; while (!is('}')) { if (i >= words.length) fail('missing "}"'); statement(b); } i++; return b; }
  const body = () => { const b = []; statement(b); return b.length === 1 && b[0].k === 'block' ? b[0].body : b; };
  function statement(out) {
    skip(); const w = peek(), line = w.line;
    if (w.t === 'inc') { i++; out.push({ k: 'inc', name: w.v, line }); return; }
    if (take(';')) return;
    if (take('{')) { out.push({ k: 'block', body: block(), line }); return; }
    if (take('if')) { need('('); const c = expr(); need(')'); const a = body(), b = take('else') ? body() : null; out.push({ k: 'if', c, a, b, line }); return; }
    if (take('for')) {
      need('('); const init = []; if (!take(';')) { if (isType() || SKIP.has(peek().v)) decls({ qual: '' }, init); else { init.push({ k: 'expr', e: expr(), line }); need(';'); } }
      const c = is(';') ? null : expr(); need(';'); const step = is(')') ? null : expr(); need(')'); out.push({ k: 'for', init, c, step, body: body(), line }); return;
    }
    if (take('while')) { need('('); const c = expr(); need(')'); out.push({ k: 'while', c, body: body(), line }); return; }
    if (take('do')) { const b = body(); need('while'); need('('); const c = expr(); need(')'); need(';'); out.push({ k: 'do', c, body: b, line }); return; }
    if (take('switch')) {
      need('('); const c = expr(); need(')'); need('{'); const cases = [];
      while (!take('}')) {
        if (take('case')) { cases.push({ v: expr(), body: [] }); need(':'); } else if (take('default')) { cases.push({ v: null, body: [] }); need(':'); } else statement(cases[cases.length - 1].body);
      }
      out.push({ k: 'switch', c, cases, line }); return;
    }
    if (take('return')) { const e = is(';') ? null : expr(); need(';'); out.push({ k: 'return', e, line }); return; }
    for (const k of ['break', 'continue', 'discard']) if (take(k)) { need(';'); out.push({ k, line }); return; }
    if (is('const')) { i++; skip(); decls({ qual: 'const' }, out); return; }
    if (isType() && (peek(1).t === 'id' || peek(1).v === '[')) {
      if (peek(1).v === '[') { let j = 2; while (words[i + j] && words[i + j].v !== ']') j++; if (peek(j + 1).t !== 'id') { const e = expr(); need(';'); out.push({ k: 'expr', e, line }); return; } }   // float[2](…) jako wyrażenie
      decls({ qual: '' }, out); return;
    }
    const e = expr(); need(';'); out.push({ k: 'expr', e, line });
  }

  while (i < words.length) {
    const w = peek();
    if (w.t === 'inc') { i++; continue; }   // fragment z samymi deklaracjami (np. <fog_pars_fragment>): na WebGPU niepotrzebny
    if (take(';')) continue;
    if (take('precision')) { while (!take(';')) i++; continue; }
    if (take('layout')) { need('('); while (!take(')')) i++; continue; }
    if (take('struct')) {
      const n = name(); need('{'); const f = []; while (!take('}')) decls({ qual: '' }, f); structs[n] = f.map((d) => ({ name: d.name, type: d.type, size: d.size })); need(';'); continue;
    }
    let qual = '', flat = false;
    for (;;) { skip(); const v = peek().v; if (v === 'flat') { flat = true; i++; } else if (['uniform', 'varying', 'attribute', 'const', 'in', 'out'].includes(v)) { qual = v; i++; } else break; }
    if (isType() && peek(1).t === 'id' && peek(2).v === '(' && !qual) {
      const line = w.line, t = type(), n = name(), params = []; need('(');
      if (!take(')')) {
        if (is('void') && peek(1).v === ')') i++; else do {
          let dir = 'in'; for (;;) { skip(); if (take('const')) continue; if (is('in') || is('out') || is('inout')) dir = next().v; else break; }
          const pt = type(), s0 = size(), p = { name: peek().t === 'id' ? name() : '', type: pt, dir }, s = size(); p.size = s === undefined ? s0 : s; params.push(p);
        } while (take(','));
        need(')');
      }
      if (take(';')) continue;   // zapowiedź funkcji
      need('{'); functions.push({ name: n, type: t, params, body: block(), line }); continue;
    }
    decls({ qual, flat }, globals);
  }
  return { structs, globals, functions };
}
