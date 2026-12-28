// Markdown bloga → HTML (bez zależności). Podzbiór, którego używają wpisy (opis: docs/tools/blog.md):
//   ## / ### nagłówki (id z tekstu — spis treści), akapity, **pogrubienie**, *kursywa*, `kod`, [link](adres),
//   - lista, 1. lista numerowana, > cytat, > [!note] / [!tip] / [!warn] ramka, ``` blok kodu ```, --- linia,
//   ![podpis](plik.jpg) w osobnej linii — zdjęcie z podpisem (plik .webm / .mp4 — film w pętli, bez dźwięku),
//   kilka obrazków w jednej linii — rząd zdjęć, ::lab labs/minerals.html — karta laboratorium z katalogu.
// markdown(text, { src(path) → adres pliku, lab(file) → { name, desc, href, kick, img | svg } | null, idPrefix }) → { html, toc, words }

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'sekcja';

// tekst w linii: kod najpierw (w nim nic nie jest formatowaniem), potem linki, pogrubienie, kursywa
export function inline(s, o = {}) {
  const parts = s.split(/(`[^`]+`)/g);
  return parts.map((p) => {
    if (/^`[^`]+`$/.test(p)) return `<code>${esc(p.slice(1, -1))}</code>`;
    let t = esc(p);
    t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, txt, href) => {
      const ext = /^https?:/.test(href);
      return `<a href="${esc(o.href ? o.href(href) : href)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${txt}</a>`;
    });
    t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>');
    return t;
  }).join('');
}

const IMG = /!\[([^\]]*)\]\(([^)\s]+)\)/g;
// linia z samymi obrazkami (jeden — zdjęcie z podpisem, kilka — rząd)
const imgLine = (l) => /!\[/.test(l) && l.trim().replace(IMG, '').trim() === '';
function media(alt, src, o) {
  const url = esc(o.src ? o.src(src) : src);
  if (/\.(webm|mp4)$/i.test(src)) return `<video src="${url}" autoplay loop muted playsinline preload="metadata" aria-label="${esc(alt.replace(/[*`]/g, ''))}"></video>`;
  return `<img src="${url}" alt="${esc(alt.replace(/[*`]/g, ''))}" loading="lazy" decoding="async">`;
}

export function markdown(text, o = {}) {
  const lines = text.replace(/\r/g, '').split('\n'), out = [], toc = [], ids = o.ids || new Set();   // cytat i ramka (niżej) mają wspólny spis identyfikatorów z całością
  let i = 0, words = 0;
  const count = (s) => { words += (s.match(/\S+/g) || []).length; };
  const para = (buf) => { if (!buf.length) return; const t = buf.join(' '); count(t); out.push(`<p>${inline(t, o)}</p>`); };
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    // blok kodu
    if (/^```/.test(l)) {
      const lang = l.slice(3).trim(), code = []; i++;
      while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]);
      i++; out.push(`<pre class="code"${lang ? ` data-lang="${esc(lang)}"` : ''}><code>${esc(code.join('\n'))}</code></pre>`); continue;
    }
    // nagłówki
    const h = /^(#{2,3})\s+(.+)$/.exec(l);
    if (h) {
      const lvl = h[1].length, txt = h[2].trim(), pre = o.idPrefix || ''; let id = pre + slugify(txt), n = 2; while (ids.has(id)) id = pre + slugify(txt) + '-' + n++;
      ids.add(id); if (lvl === 2) toc.push({ id, text: txt }); count(txt);
      out.push(`<h${lvl} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true">#</a>${inline(txt, o)}</h${lvl}>`); i++; continue;
    }
    if (/^---+$/.test(l.trim())) { out.push('<hr>'); i++; continue; }
    // karta laboratorium
    const lab = /^::lab\s+(\S+)\s*$/.exec(l.trim());
    if (lab) {
      const c = o.lab ? o.lab(lab[1]) : null;
      if (!c) throw new Error(`::lab ${lab[1]}: no such page in the catalogue`);
      out.push(`<a class="labCard" href="${esc(c.href)}"><span class="lcArt">${c.img ? `<img src="${esc(c.img)}" alt="" loading="lazy">` : c.svg || ''}</span><span class="lcText"><span class="lcKick">${esc(c.kick)}</span><b>${esc(c.name)}</b><span>${esc(c.desc)}</span></span><span class="lcGo" aria-hidden="true">→</span></a>`);
      i++; continue;
    }
    // zdjęcia: jedno w linii — z podpisem, kilka — rząd
    const imgs = [...l.trim().matchAll(IMG)];
    if (imgLine(l)) {
      if (imgs.length === 1) { const [, alt, src] = imgs[0]; out.push(`<figure>${media(alt, src, o)}${alt ? `<figcaption>${inline(alt, o)}</figcaption>` : ''}</figure>`); }
      else out.push(`<figure class="row r${imgs.length}">${imgs.map(([, alt, src]) => `<div>${media(alt, src, o)}${alt ? `<figcaption>${inline(alt, o)}</figcaption>` : ''}</div>`).join('')}</figure>`);
      i++; continue;
    }
    // cytat albo ramka
    if (/^>\s?/.test(l)) {
      const buf = []; while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      const k = /^\[!(note|tip|warn)\]\s*(.*)$/i.exec(buf[0] || '');
      const body = (k ? [k[2], ...buf.slice(1)] : buf).join('\n').trim();
      const inner = markdown(body, { ...o, ids }); words += inner.words;
      if (k) { const kind = k[1].toLowerCase(); out.push(`<aside class="callout ${kind}"><span class="ci" aria-hidden="true">${{ note: 'i', tip: '★', warn: '!' }[kind]}</span><div>${inner.html}</div></aside>`); }
      else out.push(`<blockquote>${inner.html}</blockquote>`);
      continue;
    }
    // listy
    if (/^(\s*)([-*]|\d+\.)\s+/.test(l)) {
      const ordered = /^\s*\d+\./.test(l), items = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
        let t = lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, '');
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*]|\d+\.)\s+/.test(lines[i])) t += ' ' + lines[i++].trim();
        count(t); items.push(`<li>${inline(t, o)}</li>`);
      }
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`); continue;
    }
    // akapit: do pustej linii albo początku innego bloku
    const buf = [lines[i++].trim()];
    while (i < lines.length && lines[i].trim() && !/^(```|#{2,3}\s|>|---+$|::lab\s|\s*([-*]|\d+\.)\s)/.test(lines[i]) && !imgLine(lines[i])) buf.push(lines[i++].trim());
    para(buf);
  }
  return { html: out.join('\n'), toc, words };
}

// nagłówek wpisu: --- klucz: wartość … --- ; tags: [a, b]; true / false
export function frontMatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text.replace(/\r/g, ''));
  if (!m) return { meta: {}, body: text };
  const meta = {};
  for (const line of m[1].split('\n')) {
    const kv = /^([\w-]+):\s*(.*)$/.exec(line); if (!kv) continue;
    let v = kv[2].trim();
    if (/^\[.*\]$/.test(v)) v = v.slice(1, -1).split(',').map((x) => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    else if (v === 'true' || v === 'false') v = v === 'true';
    else v = v.replace(/^["']|["']$/g, '');
    meta[kv[1]] = v;
  }
  return { meta, body: text.replace(/\r/g, '').slice(m[0].length) };
}
