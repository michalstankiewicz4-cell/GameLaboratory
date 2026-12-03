// Metryki kodu (tools/metrics.mjs) · skaner JavaScriptu bez zależności: tokeny (komentarze, napisy, szablony z ${…},
// wyrażenia regularne odróżnione od dzielenia po poprzednim tokenie) i funkcje z ich metrykami.
//   tokenize(src) → { toks: [{ t: 'id' | 'num' | 'str' | 're' | 'p', v, line, q? }], commentLines: Set, lines }
//     (napis w cudzysłowie: v — treść, q — cudzysłów; szablon: v = '`')
//   scanFile(src) → { lines, code, comment, blank, functions: [{ name, line, end, length, cc, depth, params }],
//                     module: { cc }, imports: [tekst ścieżki] }
// Złożoność cyklomatyczna funkcji = 1 + if, for, while, case, catch, &&, ||, ??, ?: (i &&=, ||=, ??=). Funkcja to
// function, metoda (obiekt, klasa, get / set), funkcja strzałkowa z ciałem w { }; funkcja strzałkowa bez klamer
// (x => x * 2) liczy się do funkcji, w której stoi. Zagnieżdżenie — bloki { } instrukcji sterujących (if, for, while,
// switch, try, catch, else, do) w głąb funkcji. Kod poza funkcjami — „module”.
// Skaner nie buduje drzewa składni: przypadki skrajne (np. dzielenie zaraz po } bloku) mogą wyjść inaczej niż
// w parserze — liczby są informacją, nie werdyktem.

const KW_RE = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await', 'export', 'default', 'extends']);
const CTL = new Set(['if', 'for', 'while', 'switch', 'catch', 'with']);
const CTL_BARE = new Set(['else', 'try', 'finally', 'do']);
const DECIDE = new Set(['if', 'for', 'while', 'case', 'catch']);
const DECIDE_OP = new Set(['&&', '||', '??', '?', '&&=', '||=', '??=']);
const PUNCT = ['>>>=', '...', '===', '!==', '**=', '<<=', '>>=', '>>>', '&&=', '||=', '??=', '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.',
  '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '**', '<<', '>>'];
const isIdStart = (c) => /[A-Za-z_$#À-￿]/.test(c);
const isId = (c) => /[A-Za-z0-9_$À-￿]/.test(c);

export function tokenize(src) {
  const toks = [], commentLines = new Set(), n = src.length;
  let i = 0, line = 1, depth = 0;
  const tmpl = [];   // głębokość klamer przy każdym otwartym ${ w szablonie
  if (src.startsWith('#!')) { while (i < n && src[i] !== '\n') i++; }
  const regexOK = () => {
    const t = toks[toks.length - 1];
    if (!t) return true;
    if (t.t === 'id') return KW_RE.has(t.v);
    if (t.t === 'num' || t.t === 'str' || t.t === 're') return false;
    return !(t.v === ')' || t.v === ']' || t.v === '}' || t.v === '++' || t.v === '--');
  };
  // reszta szablonu od bieżącego miejsca: do ` (koniec) albo ${ (wyrażenie — wraca do głównej pętli)
  const template = (startLine) => {
    while (i < n) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '\n') line++;
      if (c === '`') { i++; toks.push({ t: 'str', v: '`', line: startLine }); return; }
      if (c === '$' && src[i + 1] === '{') { i += 2; toks.push({ t: 'str', v: '`', line: startLine }); tmpl.push(depth); return; }
      i++;
    }
  };
  while (i < n) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v' || c === '﻿' || c === ' ') { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { commentLines.add(line); while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2), stop = end < 0 ? n : end + 2;
      for (let k = i; k < stop; k++) { if (src[k] === '\n') { commentLines.add(line); line++; } }
      commentLines.add(line); i = stop; continue;
    }
    if (c === '"' || c === "'") {
      const l0 = line, s0 = i + 1; i++;
      while (i < n && src[i] !== c && src[i] !== '\n') { if (src[i] === '\\') { if (src[i + 1] === '\n') line++; i++; } i++; }
      toks.push({ t: 'str', v: src.slice(s0, i), q: c, line: l0 }); i++; continue;
    }
    if (c === '`') { i++; template(line); continue; }
    if (c === '/' && regexOK()) {
      const l0 = line; i++; let cls = false;
      while (i < n && src[i] !== '\n') {
        const d = src[i];
        if (d === '\\') { i += 2; continue; }
        if (d === '[') cls = true; else if (d === ']') cls = false; else if (d === '/' && !cls) break;
        i++;
      }
      i++; while (i < n && isId(src[i])) i++;
      toks.push({ t: 're', v: '/', line: l0 }); continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      const s = i; i++;
      while (i < n && (/[0-9A-Za-z_.]/.test(src[i]) || ((src[i] === '+' || src[i] === '-') && /[eE]/.test(src[i - 1]) && !/^0[xX]/.test(src.slice(s, i))))) i++;
      toks.push({ t: 'num', v: src.slice(s, i), line }); continue;
    }
    if (isIdStart(c)) { const s = i; i++; while (i < n && isId(src[i])) i++; toks.push({ t: 'id', v: src.slice(s, i), line }); continue; }
    if (c === '{') { depth++; toks.push({ t: 'p', v: '{', line }); i++; continue; }
    if (c === '}') {
      if (tmpl.length && tmpl[tmpl.length - 1] === depth) { tmpl.pop(); i++; template(line); continue; }   // koniec ${…} w szablonie
      depth--; toks.push({ t: 'p', v: '}', line }); i++; continue;
    }
    const p = PUNCT.find((x) => src.startsWith(x, i)) || c;
    if (p === '?.' && /[0-9]/.test(src[i + 2] || '')) { toks.push({ t: 'p', v: '?', line }); i++; continue; }   // a ? .5 : b
    toks.push({ t: 'p', v: p, line }); i += p.length;
  }
  return { toks, commentLines, lines: line };
}

export function scanFile(src) {
  const { toks, commentLines, lines } = tokenize(src);
  // nawiasy: para dla każdego ) i najbliższy otwarty ( dla każdego tokenu
  const match = new Map(), open = new Int32Array(toks.length).fill(-1), st = [];
  toks.forEach((t, k) => {
    open[k] = st.length ? st[st.length - 1] : -1;
    if (t.v === '(' && t.t === 'p') st.push(k);
    else if (t.v === ')' && t.t === 'p' && st.length) match.set(k, st.pop());
  });
  const v = (k) => (k >= 0 && toks[k] ? toks[k].v : '');
  const isName = (k) => k >= 0 && toks[k] && (toks[k].t === 'id' || toks[k].t === 'str');
  // nazwa po lewej stronie: x = …, x: …, x(…) (wywołanie z funkcją w argumencie)
  function nameBefore(j) {
    if (v(j) === 'async') j--;
    if ((v(j) === '=' || v(j) === ':') && isName(j - 1)) return toks[j - 1].t === 'str' ? '(key)' : toks[j - 1].v;
    if (v(j) === '(' || v(j) === ',') {
      const o = v(j) === '(' ? j : open[j];
      if (o > 0 && toks[o - 1].t === 'id') {
        let nm = toks[o - 1].v, q = o - 2;
        while (v(q) === '.' && toks[q - 1] && toks[q - 1].t === 'id') { nm = toks[q - 1].v + '.' + nm; q -= 2; }
        return nm + ' callback';
      }
    }
    return '(anonymous)';
  }
  const functions = [], frames = [], mod = { name: '(module)', cc: 1, depth: 0, line: 1, end: lines };
  const curFn = () => { for (let k = frames.length - 1; k >= 0; k--) if (frames[k].fn) return frames[k]; return null; };
  const params = (o, c) => { let n = 0, d = 0; for (let k = o + 1; k < c; k++) { const x = toks[k].v; if (x === '(' || x === '[' || x === '{') d++; else if (x === ')' || x === ']' || x === '}') d--; else if (x === ',' && d === 0) n++; } return c > o + 1 ? n + 1 : 0; };
  toks.forEach((t, k) => {
    if (t.t === 'id' && DECIDE.has(t.v) && v(k - 1) !== '.') { const f = curFn(); (f ? f.fn : mod).cc++; }
    else if (t.t === 'p' && DECIDE_OP.has(t.v)) { const f = curFn(); (f ? f.fn : mod).cc++; }
    if (t.t !== 'p') return;
    if (t.v === '{') {
      const pv = v(k - 1);
      let kind = 'blk', name = null, pc = 0;
      if (pv === '=>') {
        kind = 'fn';
        if (v(k - 2) === ')' && match.has(k - 2)) { const o = match.get(k - 2); name = nameBefore(o - 1); pc = params(o, k - 2); } else { name = nameBefore(k - 3); pc = 1; }
      } else if (pv === ')' && match.has(k - 1)) {
        const o = match.get(k - 1), b = v(o - 1);
        if (CTL.has(b) || (b === 'await' && v(o - 2) === 'for')) kind = 'ctl';
        else if (b === 'function') { kind = 'fn'; name = nameBefore(o - 2); pc = params(o, k - 1); }
        else if (toks[o - 1] && toks[o - 1].t === 'id' && (v(o - 2) === 'function' || (v(o - 2) === '*' && v(o - 3) === 'function'))) { kind = 'fn'; name = b; pc = params(o, k - 1); }
        else if (toks[o - 1] && (toks[o - 1].t === 'id' || toks[o - 1].t === 'str' || b === ']')) { kind = 'fn'; name = b === ']' ? '[computed]' : toks[o - 1].t === 'str' ? '(key)' : b; pc = params(o, k - 1); }
      } else if (CTL_BARE.has(pv)) kind = 'ctl';
      const fr = { kind };
      if (kind === 'fn') { fr.fn = { name, line: t.line, cc: 1, depth: 0, params: pc }; fr.ctl = 0; }
      else if (kind === 'ctl') { const f = curFn(); if (f) { f.ctl++; f.fn.depth = Math.max(f.fn.depth, f.ctl); } else { mod.ctl = (mod.ctl || 0) + 1; mod.depth = Math.max(mod.depth, mod.ctl); } }
      frames.push(fr);
    } else if (t.v === '}') {
      const fr = frames.pop(); if (!fr) return;
      if (fr.kind === 'fn') { fr.fn.end = t.line; fr.fn.length = t.line - fr.fn.line + 1; functions.push(fr.fn); }
      else if (fr.kind === 'ctl') { const f = curFn(); if (f) f.ctl--; else mod.ctl--; }
    }
  });
  // wiersze: z kodem (jakiś token zaczyna się w wierszu), sam komentarz, puste
  const codeLines = new Set(toks.map((t) => t.line));
  let comment = 0; for (const l of commentLines) if (!codeLines.has(l)) comment++;
  const text = src.split('\n'), blank = text.filter((x) => !x.trim()).length;
  // importy: import … 'x', import('x'), export … from 'x' (tekst ścieżki z tokenu napisu — odczyt z tekstu źródła)
  const imports = [];
  const strAt = (k) => (toks[k].q ? toks[k].v : null);   // napis w cudzysłowie (szablon `…` — nie ścieżka)
  toks.forEach((t, k) => {
    if (t.t !== 'id' || v(k - 1) === '.') return;
    if (t.v === 'import' || (t.v === 'export' && v(k + 1) !== 'default')) {
      for (let q = k + 1; q < Math.min(toks.length, k + 200); q++) {
        if (toks[q].v === ';' || (toks[q].t === 'id' && (toks[q].v === 'import' || toks[q].v === 'export') && q > k + 1)) break;
        if (toks[q].t === 'str' && (t.v === 'import' || v(q - 1) === 'from')) { const s = strAt(q); if (s != null) imports.push(s); break; }
        if (t.v === 'export' && !(toks[q].t === 'id' || toks[q].v === '{' || toks[q].v === '}' || toks[q].v === ',' || toks[q].v === '*' || toks[q].v === 'as')) break;
      }
    }
  });
  return { lines: text.length, code: codeLines.size, comment, blank, functions, module: { cc: mod.cc, depth: mod.depth }, imports };
}
// samosprawdzenie skanera na próbkach ze znanym wynikiem → lista niepowodzeń
export function selfTest() {
  const fails = [];
  const want = (src, exp) => {
    const r = scanFile(src), got = Object.fromEntries(r.functions.map((f) => [f.name, [f.cc, f.depth]]));
    for (const [nm, [cc, dp]] of Object.entries(exp)) {
      if (!got[nm]) fails.push(`metrics/scan: missed function ${nm} in: ${src.slice(0, 60)}`);
      else if (got[nm][0] !== cc || got[nm][1] !== dp) fails.push(`metrics/scan: ${nm} cc/depth ${got[nm]} (want ${cc},${dp})`);
    }
    return r;
  };
  want('function a(x) { if (x && y) { for (;;) {} } return x ? 1 : 2; }', { a: [5, 2] });
  want('const b = (x) => { switch (x) { case 1: case 2: return /re{1}\\//.test(`${x}a{${{ k: 1 }.k}`); default: } };', { b: [3, 1] });
  want('class C { get v() { return this.a ?? 0; } m() { try { } catch (e) { if (e) { } } } }', { v: [2, 0], m: [3, 2] });
  want("const o = { k: function () { return 1; }, l() { return a || b; }, 'q z'() { return 0; } };", { k: [1, 0], l: [2, 0], '(key)': [1, 0] });
  want('list.forEach((x) => { if (x) n++; }); const d = a / b / c; function e() { return d / 2; }', { 'list.forEach callback': [2, 0], e: [1, 0] });
  // (sklejone z kawałków — tools/paths.mjs nie bierze próbek za prawdziwe ładowania plików)
  const r = scanFile("import { a } from './" + "a.js';\nimport './" + "b.js';\nexport { c } from \"./" + "c.js\";\nconst m = await import('./" + "d.js');\n// x\n\nlet y = 1;");
  const im = r.imports.join(',');
  if (im !== './a.js,./b.js,./c.js,./d.js') fails.push('metrics/scan: imports ' + im);
  if (r.comment !== 1 || r.blank !== 1) fails.push(`metrics/scan: lines comment ${r.comment} blank ${r.blank}`);
  return fails;
}
