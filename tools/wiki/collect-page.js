// Strona zbierania wiki: wszystkie słowniki stron (ui/i18n/pl/labs/), potem moduły zbierania i miniatur;
// gotowość — window.__wikiReady (tools/wiki/build.mjs)
const PAGES = ['art', 'blocks', 'bodies', 'buildings', 'caves', 'city', 'creator', 'effects-land', 'effects', 'filters', 'gameui', 'gear', 'graphics', 'human', 'items', 'land', 'life', 'look', 'materials', 'morgue', 'pixel', 'plants', 'rocks', 'scale', 'skin', 'sound-effects', 'sound-speech', 'sound', 'streets', 'structures', 'surface', 'systems', 'transform', 'trees', 'vehicles-land', 'vehicles-space', 'vehicles-water', 'walkers', 'water', 'zombies'];
const load = (src) => new Promise((ok) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ok; document.body.append(s); });
for (const p of PAGES) await load(`../../ui/i18n/pl/labs/${p}.js`);
const { collect } = await import('./collect.js');
window.__wikiCollect = collect;
window.__wikiThumbs = await import('./thumbs.js').catch((e) => { console.error(e); return null; });
window.__wikiReady = true;
