// Pierwszy etap tłumacza GLSL → TSL (js/render/gpu/glsl/): tekst shadera → lista słów, z wykonanymi dyrektywami.
// tokens(tekst, { defines, chunks, native }) → [{ t: 'id' | 'num' | 'op' | 'inc', v, line }]
//   defines — makra z zewnątrz { NAZWA: wartość, 'NAZWA(a)': treść }, chunks — fragmenty do #include <nazwa>, native(nazwa) → true — fragment,
//   którego treść daje Three.js na WebGPU (zostaje jako słowo 'inc'). Makra: #define (też z parametrami), #undef, #if,
//   #ifdef, #ifndef, #elif, #else, #endif. #version, #extension, #pragma i precision nic nie znaczą na WebGPU.
const WORD = /\s+|(0[xX][0-9a-fA-F]+[uU]?|(?:\d+\.\d*|\.\d+|\d+)(?:[eE][-+]?\d+)?[uUfF]?)|([A-Za-z_]\w*)|(<<=|>>=|\+\+|--|<<|>>|<=|>=|==|!=|&&|\|\||\^\^|[-+*/%&|^]=|[-+*/%<>=!&|^~?:;,.(){}[\]#])/y;

function scan(text, line) {
  const out = []; let at = 0;
  while (at < text.length) {
    WORD.lastIndex = at; const m = WORD.exec(text);
    if (!m) throw new Error(`GLSL, line ${line}: unexpected "${text.slice(at, at + 20)}"`);
    at = WORD.lastIndex;
    if (m[1] !== undefined) out.push({ t: 'num', v: m[1], line }); else if (m[2] !== undefined) out.push({ t: 'id', v: m[2], line }); else if (m[3] !== undefined) out.push({ t: 'op', v: m[3], line });
  }
  return out;
}

// wyrażenie w #if: liczby, defined(X), ! && || == != < > <= >= + - * / % ( )
const LEVEL = { '||': 1, '&&': 2, '==': 3, '!=': 3, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6 };
const CALC = { '||': (a, b) => +(a || b ? 1 : 0), '&&': (a, b) => +(a && b ? 1 : 0), '==': (a, b) => +(a === b), '!=': (a, b) => +(a !== b), '<': (a, b) => +(a < b), '>': (a, b) => +(a > b), '<=': (a, b) => +(a <= b), '>=': (a, b) => +(a >= b), '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => Math.trunc(a / b), '%': (a, b) => a % b };
function calc(list) {
  let i = 0;
  const one = () => {
    const w = list[i++]; if (!w) return 0;
    if (w.v === '!') return one() ? 0 : 1; if (w.v === '-') return -one(); if (w.v === '+') return one();
    if (w.v === '(') { const r = expr(1); i++; return r; }
    return w.t === 'num' ? parseFloat(w.v) : 0;   // nieznana nazwa to zero, jak w GLSL
  };
  const expr = (min) => { let a = one(); while (i < list.length && LEVEL[list[i].v] >= min) { const op = list[i++].v; a = CALC[op](a, expr(LEVEL[op] + 1)); } return a; };
  return expr(1);
}

export function tokens(source, { defines = {}, chunks = {}, native = () => false } = {}) {
  const macros = new Map(), out = [];
  for (const [k, v] of Object.entries(defines)) if (v !== false && v !== undefined) { const f = /^(\w+)\(([^)]*)\)$/.exec(k); macros.set(f ? f[1] : k, { args: f ? f[2].split(',').map((x) => x.trim()) : null, body: scan(v === true ? '' : String(v), 0) }); }

  // rozwinięcie makr w liście słów; off — nazwy, które właśnie się rozwijają (makro nie rozwija samego siebie)
  function expand(list, off = []) {
    const r = [];
    for (let i = 0; i < list.length; i++) {
      const w = list[i], m = w.t === 'id' && !off.includes(w.v) ? macros.get(w.v) : null;
      if (!m) { r.push(w); continue; }
      if (!m.args) { r.push(...expand(m.body.map((q) => ({ ...q, line: w.line })), [...off, w.v])); continue; }
      if (!list[i + 1] || list[i + 1].v !== '(') { r.push(w); continue; }
      const args = [[]]; let depth = 0, j = i + 1;
      for (; j < list.length; j++) {
        const q = list[j].v;
        if (q === '(' && depth++ === 0) continue; if (q === ')' && --depth === 0) break;
        if (q === ',' && depth === 1) args.push([]); else args[args.length - 1].push(list[j]);
      }
      const full = args.map((a) => expand(a, off)); i = j;
      r.push(...expand(m.body.flatMap((q) => { const k = q.t === 'id' ? m.args.indexOf(q.v) : -1; return k < 0 ? [{ ...q, line: w.line }] : full[k] || []; }), [...off, w.v]));
    }
    return r;
  }

  function run(text, first) {
    const lines = text.replace(/\\\r?\n/g, ' ').replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).split('\n');
    const stack = []; let live = true, hold = [];
    const flush = () => { if (hold.length) out.push(...expand(hold)); hold = []; };   // wywołanie makra może zajmować kilka wierszy
    lines.forEach((raw, n) => {
      const s = raw.replace(/\/\/.*$/, ''), at = first || n + 1, d = /^\s*#\s*(\w+)\s*(.*)$/.exec(s);
      if (!d) { if (live && s.trim()) hold.push(...scan(s, at)); return; }
      const [, name, rest] = d; flush();
      const test = (x) => calc(expand(scan(x.replace(/defined\s*(?:\(\s*(\w+)\s*\)|(\w+))/g, (_, a, b) => (macros.has(a || b) ? '1' : '0')), at)));
      if (name === 'ifdef' || name === 'ifndef' || name === 'if') {
        const ok = live && (name === 'if' ? !!test(rest) : macros.has(rest.trim().split(/\s/)[0]) === (name === 'ifdef'));
        stack.push({ outer: live, done: ok }); live = ok;
      } else if (name === 'elif') { const q = stack[stack.length - 1]; live = q.outer && !q.done && !!test(rest); q.done = q.done || live;
      } else if (name === 'else') { const q = stack[stack.length - 1]; live = q.outer && !q.done; q.done = true;
      } else if (name === 'endif') live = stack.pop().outer;
      else if (!live) return;
      else if (name === 'define') {
        const m = /^(\w+)(\(([^)]*)\))?\s*(.*)$/.exec(rest); if (!m) throw new Error(`GLSL, line ${at}: bad #define`);
        macros.set(m[1], { args: m[2] ? m[3].split(',').map((x) => x.trim()).filter(Boolean) : null, body: scan(m[4], at) });
      } else if (name === 'undef') macros.delete(rest.trim());
      else if (name === 'include') {
        const f = /<\s*([\w\d./]+)\s*>/.exec(rest)[1];
        if (native(f)) out.push({ t: 'inc', v: f, line: at }); else if (chunks[f] !== undefined) run(chunks[f], at); else throw new Error(`GLSL, line ${at}: no chunk "${f}"`);
      }
    });
    flush(); if (stack.length) throw new Error('GLSL: #if without #endif');
  }
  run(source, 0); return out;
}
