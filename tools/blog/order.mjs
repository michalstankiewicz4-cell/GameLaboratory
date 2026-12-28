// Kolejność wpisów bloga i ich godziny (tools/blog/build.mjs).
// godzina wpisu to czas ścienny w Warszawie: przesunięcie, które obowiązuje dokładnie w tej chwili. Godzina powtórzona
// jesienią — jej pierwsze wystąpienie (letnie); godzina, której wiosną nie ma — błąd
const offsetAt = (at) => { const n = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Warsaw', timeZoneName: 'longOffset' }).formatToParts(at).find((x) => x.type === 'timeZoneName').value; return n === 'GMT' ? '+00:00' : n.slice(3); };
export const warsawOffset = (d, t) => {
  for (const o of ['+02:00', '+01:00']) if (offsetAt(new Date(`${d}T${t || '12:00'}:00${o}`)) === o) return o;
  throw new Error(`${d} ${t}: no such time in Poland that day (the clocks go forward)`);
};
// spis: najnowszy pierwszy (dzień, potem godzina, potem nazwa folderu); odpowiedź z tego samego dnia stoi tuż nad wpisem,
// na który odpowiada, a jej odpowiedzi nad nią
export function orderPosts(list) {
  const depth = (p) => { let n = 0; for (let q = p; q && q.replyTo; q = list.find((x) => x.slug === q.replyTo)) if (++n > list.length) throw new Error(`blog/posts/${p.slug}/pl.md: replyTo goes in a circle (posts that answer each other)`); return n; };
  const out = list.slice().sort((a, b) => b.date.localeCompare(a.date) || (b.time || '').localeCompare(a.time || '') || a.slug.localeCompare(b.slug));
  for (const p of out.slice().reverse().sort((a, b) => depth(a) - depth(b))) {
    const q = p.replyTo && out.find((x) => x.slug === p.replyTo); if (!q || q === p || q.date !== p.date) continue;
    if (out.indexOf(p) > out.indexOf(q)) { out.splice(out.indexOf(p), 1); out.splice(out.indexOf(q), 0, p); }
  }
  return out;
}
