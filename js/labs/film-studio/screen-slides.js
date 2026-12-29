// Slajdy na ekranie studia: { at — czas akcji, title, text, image (plik z assets/) }. createSlides() → { load(list, title) → Promise
// (obrazki i czcionki), draw(ctx, w, h, t) } — slajd z chwili t; nowy wchodzi przez przenikanie 0,4 s, przed pierwszym — tytuł filmu.
const FONT = '"Space Grotesk", system-ui, sans-serif';
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export function createSlides() {
  const images = new Map(); let slides = [], title = '', waiting = Promise.resolve();
  function load(list, name) {
    slides = list; title = name; const jobs = [];
    for (const s of list) if (s.image && (!images.has(s.image) || images.get(s.image).bad)) {   // obrazek, który się nie wczytał — jeszcze raz
      const im = new Image(), job = new Promise((ok) => { im.onload = ok; im.onerror = () => { im.bad = true; if (window.LabLog) window.LabLog.add('error', `Film: ${s.image}`); ok(); }; });
      im.src = new URL('../../../' + s.image, import.meta.url).href; images.set(s.image, im); jobs.push(job);
    }
    if (document.fonts) jobs.push(...['600 60px', '500 50px'].map((f) => document.fonts.load(`${f} "Space Grotesk"`).catch(() => {})));
    waiting = Promise.all([waiting, ...jobs]); return waiting;
  }
  function wrap(c, text, w) { const out = []; for (const par of text.split('\n')) { let row = ''; for (const x of par.split(' ')) { const n = row ? row + ' ' + x : x; if (row && c.measureText(n).width > w) { out.push(row); row = x; } else row = n; } out.push(row); } return out; }
  function slide(c, w, h, s) {
    c.fillStyle = '#0d141c'; c.fillRect(0, 0, w, h);
    const im = s.image && images.get(s.image), has = im && im.complete && !im.bad && im.naturalWidth > 0, words = s.title || s.text, x0 = has && words ? w * 0.52 : w * 0.08, tw = w * 0.92 - x0;
    if (has) { const bw = words ? w * 0.47 : w, k = Math.max(bw / im.naturalWidth, h / im.naturalHeight), sw = bw / k, sh = h / k; c.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, 0, 0, bw, h); c.fillStyle = 'rgba(13,20,28,0.4)'; c.fillRect(0, 0, bw, h); }
    if (!words) return;
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const big = s.text ? 92 : 118;
    c.font = `600 ${big}px ${FONT}`; const T = s.title ? wrap(c, s.title, tw) : []; c.font = `500 50px ${FONT}`; const X = s.text ? wrap(c, s.text, tw) : [];
    let y = (h - T.length * big * 1.12 - (T.length && X.length ? 44 : 0) - X.length * 68) / 2;
    c.font = `600 ${big}px ${FONT}`; c.fillStyle = '#f4efe6'; for (const r of T) { y += big * 1.12; c.fillText(r, x0, y - big * 0.24); }
    if (T.length && X.length) { c.fillStyle = '#f47d50'; c.fillRect(x0, y + 12, 96, 6); y += 44; }
    c.font = `500 50px ${FONT}`; c.fillStyle = '#c3ccd6'; for (const r of X) { y += 68; c.fillText(r, x0, y - 18); }
  }
  return { load, draw(c, w, h, t) {
    let i = -1; while (i + 1 < slides.length && slides[i + 1].at <= t) i++;
    const get = (k) => (k >= 0 ? slides[k] : { title, text: '', image: '' }), u = i >= 0 ? smooth((t - slides[i].at) / 0.4) : 1;
    if (u < 1) slide(c, w, h, get(i - 1)); c.globalAlpha = u; slide(c, w, h, get(i)); c.globalAlpha = 1;
  } };
}
