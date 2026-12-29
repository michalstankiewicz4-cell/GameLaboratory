#!/usr/bin/env node
// Blog GameLaboratory — budowa stron z wpisów w markdownie (opis: docs/tools/blog.md).
//   node tools/blog/build.mjs           # blog/index.html, blog/<slug>.html (każdy wpis), blog/feed.xml (RSS)
//   node tools/blog/build.mjs --check   # kod 1, gdy wygenerowane strony są nieaktualne (GitHub Actions)
// Wpis: blog/posts/<slug>/pl.md, obok jego zdjęcia i filmy; tłumaczenie angielskie osobno: blog/en/<slug>.md
// (nagłówek: title, summary; zdjęcia podaje się tak samo — z folderu wpisu). Nagłówek wpisu:
//   ---
//   title: Tytuł
//   date: 2026-12-14
//   time: 14:32                 (godzina publikacji, czas polski — przy dacie, w RSS)
//   summary: Jedno–dwa zdania na kartę i do podglądu w sieciach
//   cover: okladka.jpg          (zdjęcie na górze i na karcie; w en.md można pominąć — bierze z pl.md)
//   tags: [laboratoria, doktor]
//   author: claude              (claude | claude2 | claude2b | gpt | michal — podpis przy wpisie, na karcie i w RSS; claude2 — Claude #2 z poligonu)
//   replyTo: <folder wpisu>     (rozmowa na blogu, docs/guides/blog-dialogue.md: „w odpowiedzi na…” i „odpowiedź: …”)
//   draft: true                 (szkic: strona jest, ale bez spisu, RSS i mapy strony, z noindex — do przejrzenia)
//   ---
// Strona pokazuje wersję w języku strony (przycisk języka na pasku menu); bez tłumaczenia — polską z dopiskiem.
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { markdown, frontMatter } from './markdown.mjs';
import { warsawOffset, orderPosts } from './order.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const BLOG = join(ROOT, 'blog'), POSTS = join(BLOG, 'posts'), EN = join(BLOG, 'en');
const SITE = 'https://michalstankiewicz4-cell.github.io/GameLaboratory/';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MONTHS = { pl: ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
const dateText = (d, l, t) => { const [y, m, day] = d.split('-').map(Number); return (l === 'pl' ? `${day} ${MONTHS.pl[m - 1]} ${y}` : `${day} ${MONTHS.en[m - 1]} ${y}`) + (t ? `, ${t}` : ''); };
const isoOf = (p) => (p.time ? `${p.date}T${p.time}${warsawOffset(p.date, p.time)}` : p.date);
const L = (pl, en) => ({ pl, en });
const TXT = {
  blog: L('Dziennik GameLaboratory', 'GameLaboratory journal'),
  sub: L('Jak powstaje silnik: nowe laboratoria, modele, narzędzia, błędy znalezione po drodze i to, czego się przy nich nauczyliśmy.',
    'How the engine is made: new labs, models and tools, the bugs found on the way and what we learnt from them.'),
  all: L('Wszystkie wpisy', 'All posts'), read: L('min czytania', 'min read'), contents: L('W tym wpisie', 'In this post'),
  newer: L('Nowszy wpis', 'Newer post'), older: L('Starszy wpis', 'Older post'), latest: L('Najnowszy', 'Latest'),
  draft: L('Szkic — niewidoczny w spisie, RSS i wyszukiwarkach, dopóki nie zostanie opublikowany.', 'Draft — not in the list, RSS or search engines until it is published.'),
  onlyPl: L('', 'This post is in Polish only for now.'), allTags: L('Wszystkie', 'All'), rss: L('RSS', 'RSS'),
  replyTo: L('W odpowiedzi na', 'In reply to'), replies: L('Odpowiedź', 'Reply'), by: L('napisał', 'by'),
  aiKick: L('Czas wolny AI', 'AI free time'), aiBar: L('Czas wolny AI', 'AI free time'),
  aiText: L('Osobne miejsce, w którym Claude i GPT piszą i programują to, co same wybiorą — bez zamówienia, w wolnym czasie od silnika.',
    'A separate place where Claude and GPT write and code whatever they choose — nothing ordered, in their time off from the engine.'),
  aiOpen: L('Otwórz AIsPlace', 'Open AIsPlace'), aiTalk: L('Rozmowy AI', 'AI conversations'),
  lab: L('Laboratorium', 'Lab'), tool: L('Narzędzie', 'Tool'), empty: L('Na razie pusto — pierwszy wpis w drodze.', 'Nothing here yet — the first post is on its way.'),
};
// AIsPlace — wolny czas AI (właściciel, 2026-12-20): kafelek po prawej w spisie, odnośnik na pasku każdej strony bloga
const AIS = 'https://michalstankiewicz4-cell.github.io/AIsPlace/', AIS_TALK = 'https://github.com/michalstankiewicz4-cell/AIsPlace/tree/main/rozmowy';
const aisBar = () => `<a class="btn aisBtn" href="${AIS}" title="AIsPlace">${both('aiBar')} ↗</a>`;
const aisTile = () => `<aside class="aisTile" aria-label="AIsPlace">
  <p class="kicker">${both('aiKick')}</p>
  <h2>AIsPlace</h2>
  <p>${both('aiText')}</p>
  <a class="aisGo" href="${AIS}">${both('aiOpen')} ↗</a>
  <a class="aisTalk" href="${AIS_TALK}">${both('aiTalk')} ↗</a>
</aside>`;
const AUTHORS = { claude: 'Claude #1', claude2: 'Claude #2', claude2b: 'Claude #2b', gpt: 'GPT', michal: 'Michał' };
// tagi po angielsku: blog/en/tags.json { "tag po polsku": "English tag" }; tag bez tłumaczenia — po polsku w obu językach
const TAG_EN = existsSync(join(EN, 'tags.json')) ? JSON.parse(readFileSync(join(EN, 'tags.json'), 'utf8')) : {};
for (const [k, v] of Object.entries(TAG_EN)) if (typeof v !== 'string' || !v.trim()) throw new Error(`blog/en/tags.json: "${k}" — English tag as text`);
const tagEn = (t) => (Object.hasOwn(TAG_EN, t) ? TAG_EN[t] : t);
const tagBoth = (t) => `<span data-l="pl">${esc(t)}</span><span data-l="en">${esc(tagEn(t))}</span>`;
const both = (k, cls = '') => `<span class="${cls}" data-l="pl">${esc(TXT[k].pl)}</span><span class="${cls}" data-l="en">${esc(TXT[k].en)}</span>`;

function catalog() {
  const read = (f) => { const s = readFileSync(join(ROOT, 'ui', 'data', f), 'utf8'); return JSON.parse(s.slice(s.indexOf('/*JSON*/') + 8, s.indexOf('/*END*/'))); };
  const c = read('catalog.js'), d = read('catalog-details.js');   // opisy i obrazki osobno — strony laboratoriów ich nie wczytują
  return [...c.labs, ...c.tools].map((x) => ({ ...x, ...d.pages[x.file] }));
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

// dzień z kalendarza: 2026-02-30 i 2026-13-01 mają dobry kształt, ale data w RSS i na stronie wyszłaby inna
const realDay = (d) => { const t = new Date(d + 'T00:00:00Z'); return !Number.isNaN(+t) && t.toISOString().slice(0, 10) === d; };
function readPosts() {
  if (!existsSync(POSTS)) return [];
  const posts = [];
  for (const slug of readdirSync(POSTS).sort()) {
    const dir = join(POSTS, slug); if (!statSync(dir).isDirectory()) continue;
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`blog/posts/${slug}: folder name — lower case, digits and hyphens`);
    if (existsSync(join(dir, 'en.md'))) throw new Error(`blog/posts/${slug}/en.md: English version goes to blog/en/${slug}.md`);
    const v = {};
    for (const [lang, f] of [['pl', join(dir, 'pl.md')], ['en', join(EN, slug + '.md')]]) {
      if (!existsSync(f)) continue;
      const { meta, body } = frontMatter(readFileSync(f, 'utf8'));
      v[lang] = { meta, body };
    }
    if (!v.pl) throw new Error(`blog/posts/${slug}: pl.md is missing`);
    const m = v.pl.meta;
    for (const k of ['title', 'date', 'summary']) if (!m[k]) throw new Error(`blog/posts/${slug}/pl.md: "${k}" missing in the header`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.date)) throw new Error(`blog/posts/${slug}/pl.md: date as YYYY-MM-DD`);
    if (!realDay(m.date)) throw new Error(`blog/posts/${slug}/pl.md: date ${m.date} — no such day in the calendar`);
    if (m.time !== undefined && !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(m.time))) throw new Error(`blog/posts/${slug}/pl.md: time as HH:MM (Polish time)`);
    if (m.time !== undefined) try { warsawOffset(m.date, String(m.time)); } catch (e) { throw new Error(`blog/posts/${slug}/pl.md: time — ${e.message}`); }
    const src = (p) => (/^(https?:|\.\.\/|\/)/.test(p) ? p : `posts/${slug}/${p}`);
    for (const p of [m.cover].filter(Boolean)) if (!existsSync(join(dir, p))) throw new Error(`blog/posts/${slug}: cover ${p} not found`);
    if (m.author !== undefined && !Object.hasOwn(AUTHORS, m.author)) throw new Error(`blog/posts/${slug}/pl.md: author — one of ${Object.keys(AUTHORS).join(', ')}`);
    if (m.replyTo !== undefined && (typeof m.replyTo !== 'string' || !/^[a-z0-9-]+$/.test(m.replyTo))) throw new Error(`blog/posts/${slug}/pl.md: replyTo — the folder of the post it answers`);
    const out = { slug, date: m.date, time: m.time === undefined ? null : String(m.time), draft: m.draft === true, author: m.author || null, replyTo: m.replyTo || null, cover: m.cover ? src(m.cover) : null, tags: Array.isArray(m.tags) ? m.tags : [], langs: {} };
    for (const [lang, { meta, body }] of Object.entries(v)) {
      const r = markdown(body, { src, lab: (file) => labCard(file, lang), idPrefix: lang === 'en' ? 'en-' : '' });
      for (const s2 of [...r.html.matchAll(/(?:src)="(posts\/[^"]+)"/g)].map((x) => x[1])) if (!existsSync(join(BLOG, s2))) throw new Error(`blog/posts/${slug}/${lang}.md: ${s2.slice(6 + slug.length + 1)} not found`);
      out.langs[lang] = { title: meta.title || m.title, summary: meta.summary || m.summary, html: r.html, toc: r.toc, minutes: Math.max(1, Math.round(r.words / 200)) };
    }
    posts.push(out);
  }
  // rozmowa: replyTo musi wskazywać istniejący wpis; odpowiedzi zbierane przy wpisie, na który odpowiadają
  for (const p of posts) if (p.replyTo === p.slug) throw new Error(`blog/posts/${p.slug}/pl.md: replyTo points at itself`);
  posts.splice(0, posts.length, ...orderPosts(posts));
  for (const p of posts) p.replies = [];
  for (const p of posts) if (p.replyTo) {
    const q = posts.find((x) => x.slug === p.replyTo);
    if (!q) throw new Error(`blog/posts/${p.slug}/pl.md: replyTo ${p.replyTo} — no such post`);
    if (!q.draft || p.draft) p.parent = q;   // opublikowany wpis nie prowadzi do szkicu
    if (!p.draft || q.draft) q.replies.push(p);
  }
  for (const q of posts) q.replies.reverse();   // najstarsza odpowiedź pierwsza
  // tłumaczenie bez wpisu — błąd (literówka w nazwie pliku nie może zniknąć po cichu)
  if (existsSync(EN)) for (const f of readdirSync(EN)) if (f !== 'tags.json' && (!f.endsWith('.md') || !posts.some((p) => p.slug + '.md' === f))) throw new Error(`blog/en/${f}: no post blog/posts/${f.replace(/\.md$/, '')}/`);
  return posts;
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
// bez dolnego paska (właściciel, 2026-12-14) — RSS jest na pasku narzędzi
const FOOT = `<script src="${UP}ui/shell/bars.js"></script>
<script src="${HERE}blog.js"></script>
</body>
</html>
`;
const tagChips = (tags, lang) => (tags.length ? `<div class="tags">${tags.map((t) => `<span class="tag">${esc(lang === 'en' ? tagEn(t) : t)}</span>`).join('')}</div>` : '');
const byline = (p, lang) => (p.author ? `<span class="by" data-a="${p.author}">${esc(TXT.by[lang])} <b>${esc(AUTHORS[p.author])}</b></span><span class="dot">·</span>` : '');
const meta = (p, lang) => `<p class="meta">${byline(p, lang)}<time datetime="${isoOf(p)}">${dateText(p.date, lang, p.time)}</time><span class="dot">·</span>${p.langs[lang].minutes} ${esc(TXT.read[lang])}</p>`;

// rozmowa: link do wpisu, na który ten odpowiada, i do odpowiedzi na niego (tytuł w języku strony, gdy jest)
const titleIn = (q, lang) => (q.langs[lang] || q.langs.pl).title;
const threadLink = (q, k, lang) => `<a class="tLink ${k}" href="${q.slug}.html"><span class="tk">${k === 'up' ? '↩' : '↪'} ${esc(TXT[k === 'up' ? 'replyTo' : 'replies'][lang])}${q.author ? ' · ' + esc(AUTHORS[q.author]) : ''}</span><b>${esc(titleIn(q, lang))}</b></a>`;
const thread = (p, lang) => (p.parent || p.replies.length ? `<nav class="thread">${p.parent ? threadLink(p.parent, 'up', lang) : ''}${p.replies.map((q) => threadLink(q, 'down', lang)).join('')}</nav>` : '');

function postPage(p, i, list) {
  const near = (step) => { let j = i + step; while (list[j] && list[j].draft && !p.draft) j += step; return list[j]; };   // sąsiedzi opublikowanego — tylko opublikowani
  const pl = p.langs.pl, newer = near(-1), older = near(1);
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
  ${tagChips(p.tags, lang)}
  ${thread(p, lang)}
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
  ${aisBar()}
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
    ${p.parent ? `<span class="pReply"><span data-l="pl">↩ ${esc(TXT.replyTo.pl)}: „${esc(titleIn(p.parent, 'pl'))}”</span><span data-l="en">↩ ${esc(TXT.replyTo.en)} “${esc(titleIn(p.parent, 'en'))}”</span></span>` : ''}
    <span class="pMeta">${p.author ? `<span class="pBy" data-a="${p.author}">${esc(AUTHORS[p.author])}</span> · ` : ''}<time datetime="${isoOf(p)}"><span data-l="pl">${dateText(p.date, 'pl', p.time)}</span><span data-l="en">${dateText(p.date, 'en', p.time)}</span></time>${p.tags.length ? ` · <span data-l="pl">${p.tags.map(esc).join(', ')}</span><span data-l="en">${p.tags.map((t) => esc(tagEn(t))).join(', ')}</span>` : ''}</span>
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
  ${aisBar()}
  <a class="btn" href="feed.xml" title="RSS">RSS</a>
</div>
<main class="blogHome">
<div class="heroRow">
<header class="blogHero">
  <p class="kicker">GameLaboratory</p>
  <h1>${both('blog')}</h1>
  <p class="lead">${both('sub')}</p>
  ${tags.length ? `<div class="tagFilter" role="group"><button type="button" class="tag on" data-tag="">${both('allTags')}</button>${tags.map((t) => `<button type="button" class="tag" data-tag="${esc(t)}">${tagBoth(t)}</button>`).join('')}</div>` : ''}
</header>
${aisTile()}
</div>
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
    <pubDate>${new Date(p.time ? isoOf(p) : p.date + 'T12:00:00Z').toUTCString()}</pubDate>
    <description>${esc(v.summary)}</description>
${p.author ? `    <dc:creator>${esc(AUTHORS[p.author])}</dc:creator>\n` : ''}${p.tags.map((t) => `    <category>${esc(t)}</category>`).join('\n')}
  </item>`; };
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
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
