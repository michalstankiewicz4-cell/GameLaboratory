// Strona HTML dla narzędzi (tools/paths.mjs, tools/quality.mjs): znaczniki z atrybutami bez biblioteki.
//   blank(src, re) → tekst z dopasowaniami zamienionymi na spacje (długość i numery wierszy bez zmian)
//   tags(src) → [{ name, attrs: { nazwa: wartość }, index, text }] po kolei; komentarze i treść <script>, <style>,
//     <textarea> się nie liczą (text — treść <script> i <style>, z miejscem at); atrybut w cudzysłowie, w apostrofach
//     albo bez nich, bez wartości — ''
//   scripts(src) → skrypty z kodem (bez danych, np. ld+json): [{ src, type: 'module' | 'classic', defer, async, index, tag }]
export const blank = (src, re) => src.replace(re, (m) => m.replace(/[^\n]/g, ' '));
const TAG = /<([a-zA-Z][\w-]*)((?:\s+[^\s=>/"']+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>"']+))?|\s+|\/(?!>))*)\s*\/?>/g;
const ATTR = /([^\s=>/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/g;
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export function tags(html) {
  const src = blank(html, /<!--[\s\S]*?(?:-->|$)/g), out = [];
  TAG.lastIndex = 0;
  for (let m; (m = TAG.exec(src));) {
    const name = m[1].toLowerCase(), attrs = {};
    for (const a of m[2].matchAll(ATTR)) { const k = a[1].toLowerCase(); if (!Object.hasOwn(attrs, k)) attrs[k] = unesc(a[2] ?? a[3] ?? a[4] ?? ''); }
    const t = { name, attrs, index: m.index, tag: m[0], text: '', at: TAG.lastIndex };
    if (['script', 'style', 'textarea'].includes(name)) {
      const end = src.slice(TAG.lastIndex).search(new RegExp(`</${name}\\s*>`, 'i')), stop = end < 0 ? src.length : TAG.lastIndex + end;
      t.text = src.slice(TAG.lastIndex, stop); TAG.lastIndex = stop;
    }
    out.push(t);
  }
  return out;
}

const JS_TYPE = /^(|text\/javascript|application\/javascript|text\/ecmascript|application\/ecmascript|module)$/i;
export function scripts(html) {
  return tags(html).filter((t) => t.name === 'script' && JS_TYPE.test((t.attrs.type || '').trim())).map((t) => ({ src: t.attrs.src ?? null, type: /^module$/i.test((t.attrs.type || '').trim()) ? 'module' : 'classic',
    defer: Object.hasOwn(t.attrs, 'defer'), async: Object.hasOwn(t.attrs, 'async'), index: t.index, tag: t.tag, text: t.text, at: t.at }));
}
