#!/usr/bin/env node
// Blog GameLaboratory — budowa stron z wpisów w markdownie (opis: docs/tools/blog.md).
//   node tools/blog/build.mjs           # blog/index.html, blog/<slug>.html (każdy wpis), blog/feed.xml (RSS)
//   node tools/blog/build.mjs --check   # kod 1, gdy wygenerowane strony są nieaktualne (GitHub Actions)
// Wpis: blog/posts/<slug>/pl.md (i en.md — wersja angielska, gdy jest), obok jego zdjęcia i filmy. Nagłówek wpisu:
//   ---
//   title: Tytuł
//   date: 2026-12-14
//   summary: Jedno–dwa zdania na kartę i do podglądu w sieciach
//   cover: okladka.jpg          (zdjęcie na górze i na karcie; w en.md można pominąć — bierze z pl.md)
//   tags: [laboratoria, doktor]
//   draft: true                 (szkic: strona jest, ale bez spisu, RSS i mapy strony, z noindex — do przejrzenia)
//   ---
// Strona pokazuje wersję w języku strony (przycisk języka na pasku menu); bez en.md — polską z dopiskiem.
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { markdown, frontMatter } from './markdown.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const BLOG = join(ROOT, 'blog'), POSTS = join(BLOG, 'posts');
const SITE = 'https://michalstankiewicz4-cell.github.io/GameLaboratory/';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MONTHS = { pl: ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
const dateText = (d, l) => { const [y, m, day] = d.split('-').map(Number); return l === 'pl' ? `${day} ${MONTHS.pl[m - 1]} ${y}` : `${day} ${MONTHS.en[m - 1]} ${y}`; };
const L = (pl, en) => ({ pl, en });
const TXT = {
  blog: L('Dziennik GameLaboratory', 'GameLaboratory journal'),
  sub: L('Jak powstaje silnik: nowe laboratoria, modele, narzędzia, błędy znalezione po drodze i to, czego się przy nich nauczyliśmy.',
    'How the engine is made: new labs, models and tools, the bugs found on the way and what we learnt from them.'),
  all: L('Wszystkie wpisy', 'All posts'), read: L('min czytania', 'min read'), contents: L('W tym wpisie', 'In this post'),
  newer: L('Nowszy wpis', 'Newer post'), older: L('Starszy wpis', 'Older post'), latest: L('Najnowszy', 'Latest'),
  draft: L('Szkic — niewidoczny w spisie, RSS i wyszukiwarkach, dopóki nie zostanie opublikowany.', 'Draft — not in the list, RSS or search engines until it is published.'),
  onlyPl: L('', 'This post is in Polish only for now.'), allTags: L('Wszystkie', 'All'), rss: L('RSS', 'RSS'),
  lab: L('Laboratorium', 'Lab'), tool: L('Narzędzie', 'Tool'), empty: L('Na razie pusto — pierwszy wpis w drodze.', 'Nothing here yet — the first post is on its way.'),
};
const both = (k, cls = '') => `<span class="${cls}" data-l="pl">${esc(TXT[k].pl)}</span><span class="${cls}" data-l="en">${esc(TXT[k].en)}</span>`;

function catalog() {
  const s = readFileSync(join(ROOT, 'ui', 'data', 'catalog.js'), 'utf8');
  const c = JSON.parse(s.slice(s.indexOf('/*JSON*/') + 8, s.indexOf('/*END*/')));
  return [...c.labs, ...c.tools];
}
const CAT = catalog();

// karta laboratorium (::lab plik): nazwa i opis w języku wpisu, obrazek kafelka (zdjęcie albo rysunek SVG z tłem)
let gid = 0;
function labCard(file, lang) {
  const c = CAT.find((x) => x.file === file); if (!c) return null;
  const art = c.art || {};
  let img = null, svg = null;
  if (art.img) img = '../' + art.img;
  else if (art.svg) { const id = 'lg' + (++gid); svg = `<svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${esc((art.bg || ['#333'])[0])}"/><stop offset="1" stop-color="${esc((art.bg || ['#333', '#111'])[1])}"/></linearGradient></defs><rect width="200" height="100" fill="url(#${id})"/>${art.svg}</svg>`; }
  return { name: lang === 'pl' ? c.namePl || c.name : c.name, desc: lang === 'pl' ? c.descPl || c.desc : c.desc, href: '../' + file, img, svg,
    kick: (c.kind === 'tool' ? TXT.tool : TXT.lab)[lang] };
}

function readPosts() {
  if (!existsSync(POSTS)) return [];
  const posts = [];
  for (const slug of readdirSync(POSTS).sort()) {
    const dir = join(POSTS, slug); if (!statSync(dir).isDirectory()) continue;
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`blog/posts/${slug}: folder name — lower case, digits and hyphens`);
    const v = {};
    for (const lang of ['pl', 'en']) {
      const f = join(dir, lang + '.md'); if (!existsSync(f)) continue;
      const { meta, body } = frontMatter(readFileSync(f, 'utf8'));
      v[lang] = { meta, body };
    }
    if (!v.pl) throw new Error(`blog/posts/${slug}: pl.md is missing`);
    const m = v.pl.meta;
    for (const k of ['title', 'date', 'summary']) if (!m[k]) throw new Error(`blog/posts/${slug}/pl.md: "${k}" missing in the header`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.date)) throw new Error(`blog/posts/${slug}/pl.md: date as YYYY-MM-DD`);
    const src = (p) => (/^(https?:|\.\.\/|\/)/.test(p) ? p : `posts/${slug}/${p}`);
    for (const p of [m.cover].filter(Boolean)) if (!existsSync(join(dir, p))) throw new Error(`blog/posts/${slug}: cover ${p} not found`);
    const out = { slug, date: m.date, draft: m.draft === true, cover: m.cover ? src(m.cover) : null, tags: Array.isArray(m.tags) ? m.tags : [], langs: {} };
    for (const [lang, { meta, body }] of Object.entries(v)) {
      const r = markdown(body, { src, lab: (file) => labCard(file, lang), idPrefix: lang === 'en' ? 'en-' : '' });
      for (const s2 of [...r.html.matchAll(/(?:src)="(posts\/[^"]+)"/g)].map((x) => x[1])) if (!existsSync(join(BLOG, s2))) throw new Error(`blog/posts/${slug}/${lang}.md: ${s2.slice(6 + slug.length + 1)} not found`);
      out.langs[lang] = { title: meta.title || m.title, summary: meta.summary || m.summary, html: r.html, toc: r.toc, minutes: Math.max(1, Math.round(r.words / 200)) };
    }
    posts.push(out);
  }
  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

// adresy z blog/ (przez zmienne — tools/paths.mjs sprawdza wygenerowane strony, nie ten szablon)
const UP = '../', HERE = '';
const HEAD = (title, desc, canon, extra = '') => `<!DOCTYPE html>
<html lang="pl" data-own-pl>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${canon}">
<link rel="alternate" type="application/rss+xml" title="${esc(TXT.blog.pl)}" href="${SITE}blog/feed.xml">
${extra}<link rel="icon" type="image/png" href="${UP}assets/favicon-32.png">
<link rel="stylesheet" href="${UP}ui/style/sea.css">
<link rel="stylesheet" href="${UP}ui/ui.css">
<link rel="stylesheet" href="${UP}ui/pages/blog.css">
</head>`;
const SHELL = `<script src="${UP}ui/shell/log.js"></script>
<script src="${UP}ui/data/versions.js"></script>
<script src="${UP}ui/data/catalog.js"></script>
<script src="${UP}ui/shell/menubar.js"></script>`;
const FOOT = `<div class="foot"><span class="sp"></span><a href="feed.xml">RSS</a><span>GameLaboratory</span></div>
<script src="${UP}ui/shell/bars.js"></script>
<script src="${HERE}blog.js"></script>
</body>
</html>
`;
const tagChips = (tags) => (tags.length ? `<div class="tags">${tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : '');
const meta = (p, lang) => `<p class="meta"><time datetime="${p.date}">${dateText(p.date, lang)}</time><span class="dot">·</span>${p.langs[lang].minutes} ${esc(TXT.read[lang])}</p>`;

function postPage(p, i, list) {
  const pl = p.langs.pl, newer = list[i - 1], older = list[i + 1];
  const og = `<meta property="og:type" content="article">
<meta property="og:title" content="${esc(pl.title)}">
<meta property="og:description" content="${esc(pl.summary)}">
<meta property="og:url" content="${SITE}blog/${p.slug}.html">
${p.cover ? `<meta property="og:image" content="${SITE}blog/${p.cover}">\n<meta name="twitter:card" content="summary_large_image">\n` : ''}${p.draft ? '<meta name="robots" content="noindex">\n' : ''}`;
  const card = (q, k) => (q ? `<a class="navCard ${k}" href="${q.slug}.html"><span class="nk">${both(k === 'newer' ? 'newer' : 'older')}</span>${Object.entries(q.langs).map(([l, x]) => `<b data-l="${l}">${esc(x.title)}</b>`).join('')}</a>` : '<span></span>');
  const version = (lang) => {
    const v = p.langs[lang]; if (!v) return '';
    return `<div class="postV" data-l="${lang}"${lang === 'pl' && !p.langs.en ? ' data-only' : ''}>
<header class="postHead">
  <p class="kicker"><a href="index.html">${esc(TXT.blog[lang])}</a></p>
  <h1>${esc(v.title)}</h1>
  <p class="lead">${esc(v.summary)}</p>
  ${meta(p, lang)}
  ${tagChips(p.tags)}
</header>
${p.cover ? `<figure class="cover"><img src="${esc(p.cover)}" alt="" fetchpriority="high"></figure>` : ''}
<div class="postBody">
  ${v.toc.length > 1 ? `<nav class="toc" aria-label="${esc(TXT.contents[lang])}"><p>${esc(TXT.contents[lang])}</p>${v.toc.map((t) => `<a href="#${t.id}">${esc(t.text)}</a>`).join('')}</nav>` : '<span></span>'}
  <article class="prose">
${v.html}
  </article>
</div>
</div>`;
  };
  return `${HEAD(`${pl.title} — ${TXT.blog.pl}`, pl.summary, `blog/${p.slug}.html`, og)}
<!-- Wpis bloga — strona generowana: node tools/blog/build.mjs (źródło blog/posts/${p.slug}/). -->
<body class="pageFlow blogPage blogPost">
${SHELL}
<div class="bar">
  <a class="btn" href="index.html">← ${both('all')}</a>
  <span class="sp"></span>
  <a class="btn" href="feed.xml" title="RSS">RSS</a>
</div>
<div class="readBar" aria-hidden="true"><i></i></div>
<main class="post">
${p.draft ? `<p class="draftNote">${both('draft')}</p>` : ''}
<p class="onlyPl">${esc(TXT.onlyPl.en)}</p>
${version('pl')}
${version('en')}
<nav class="postNav">${card(newer, 'newer')}${card(older, 'older')}</nav>
</main>
${FOOT}`;
}

function indexPage(list) {
  const pub = list.filter((p) => !p.draft), tags = [...new Set(list.flatMap((p) => p.tags))];
  const cardOf = (p, big) => `<a class="pCard${big ? ' big' : ''}${p.draft ? ' draft' : ''}" href="${p.slug}.html" data-tags="${esc(p.tags.join('|'))}">
  ${p.cover ? `<span class="pImg"><img src="${esc(p.cover)}" alt="" loading="${big ? 'eager' : 'lazy'}"></span>` : '<span class="pImg none"></span>'}
  <span class="pText">
    ${big ? `<span class="pKick">${both('latest')}</span>` : ''}${p.draft ? '<span class="pDraft">szkic · draft</span>' : ''}
    ${Object.entries(p.langs).map(([l, v]) => `<b data-l="${l}"${l === 'pl' && !p.langs.en ? ' data-only' : ''}>${esc(v.title)}</b><span class="pSum" data-l="${l}"${l === 'pl' && !p.langs.en ? ' data-only' : ''}>${esc(v.summary)}</span>`).join('')}
    <span class="pMeta"><time datetime="${p.date}"><span data-l="pl">${dateText(p.date, 'pl')}</span><span data-l="en">${dateText(p.date, 'en')}</span></time>${p.tags.length ? ' · ' + p.tags.map(esc).join(', ') : ''}</span>
  </span>
</a>`;
  const first = pub[0], rest = list.filter((p) => p !== first);
  return `${HEAD(`${TXT.blog.pl} — GameLaboratory`, TXT.sub.pl, 'blog/index.html', `<meta property="og:type" content="website">
<meta property="og:title" content="${esc(TXT.blog.en)}">
<meta property="og:description" content="${esc(TXT.sub.en)}">
<meta property="og:url" content="${SITE}blog/index.html">
<meta property="og:image" content="${SITE}${first && first.cover ? 'blog/' + first.cover : 'assets/og-image.jpg'}">
<meta name="twitter:card" content="summary_large_image">
`)}
<!-- Blog GameLaboratory — strona generowana: node tools/blog/build.mjs (wpisy: blog/posts/). -->
<body class="pageFlow blogPage blogIndex">
${SHELL}
<div class="bar">
  <span class="dimtxt">${both('blog')}</span>
  <span class="sp"></span>
  <a class="btn" href="feed.xml" title="RSS">RSS</a>
</div>
<main class="blogHome">
<header class="blogHero">
  <p class="kicker">GameLaboratory</p>
  <h1>${both('blog')}</h1>
  <p class="lead">${both('sub')}</p>
  ${tags.length ? `<div class="tagFilter" role="group"><button type="button" class="tag on" data-tag="">${both('allTags')}</button>${tags.map((t) => `<button type="button" class="tag" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
</header>
${first ? cardOf(first, true) : `<p class="empty">${both('empty')}</p>`}
<div class="pGrid">
${rest.map((p) => cardOf(p, false)).join('\n')}
</div>
</main>
${FOOT}`;
}

function feed(list) {
  const pub = list.filter((p) => !p.draft).slice(0, 30);
  const item = (p) => { const v = p.langs.pl; return `  <item>
    <title>${esc(v.title)}</title>
    <link>${SITE}blog/${p.slug}.html</link>
    <guid isPermaLink="true">${SITE}blog/${p.slug}.html</guid>
    <pubDate>${new Date(p.date + 'T12:00:00Z').toUTCString()}</pubDate>
    <description>${esc(v.summary)}</description>
${p.tags.map((t) => `    <category>${esc(t)}</category>`).join('\n')}
  </item>`; };
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${esc(TXT.blog.pl)}</title>
  <link>${SITE}blog/index.html</link>
  <atom:link href="${SITE}blog/feed.xml" rel="self" type="application/rss+xml"/>
  <description>${esc(TXT.sub.pl)}</description>
  <language>pl</language>
${pub.map(item).join('\n')}
</channel>
</rss>
`;
}

const list = readPosts(), files = new Map();
files.set(join(BLOG, 'index.html'), indexPage(list));
files.set(join(BLOG, 'feed.xml'), feed(list));
list.forEach((p, i) => files.set(join(BLOG, p.slug + '.html'), postPage(p, i, list)));
// strony wpisów, których już nie ma (usunięty folder) — do usunięcia ręcznie; --check je zgłasza
const stale = readdirSync(BLOG).filter((f) => f.endsWith('.html') && f !== 'index.html' && !files.has(join(BLOG, f)));
if (process.argv.includes('--check')) {
  const bad = [...files].filter(([f, s]) => !existsSync(f) || readFileSync(f, 'utf8') !== s).map(([f]) => f.slice(ROOT.length + 1));
  if (stale.length) bad.push(...stale.map((f) => `blog/${f} (no post for it)`));
  console.log(bad.length ? 'blog is out of date: node tools/blog/build.mjs — ' + bad.join(', ') : `blog is up to date (${list.length} post(s))`);
  process.exit(bad.length ? 1 : 0);
}
for (const [f, s] of files) writeFileSync(f, s);
console.log(`blog: ${list.filter((p) => !p.draft).length} published, ${list.filter((p) => p.draft).length} draft(s)` + (stale.length ? `; no post for: ${stale.join(', ')}` : ''));
