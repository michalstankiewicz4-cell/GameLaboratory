// Raport porównania: podsumowanie i listy według rodzaju (tekst) albo JSON.
import { KINDS } from './compare.js';

const QUIET = new Set(['same', 'gl', 'adapted-same']);   // bez --all tylko liczba

const baseTxt = (b) => (b ? `baza ${b.repo} ${b.commit} (${b.how})` : 'bez bazy');

function line(r) {
  const to = r.gl !== r.p ? ` → ${r.gl}` : '';
  switch (r.kind) {
    case 'both': return `${r.p}${to} — ${baseTxt(r.base)}, ${r.conflicts === 0 ? 'łączy się bez konfliktów' : r.conflicts < 0 ? 'błąd łączenia' : `konflikty: ${r.conflicts}`}`;
    case 'adapted': return `${r.p}${to} — ${baseTxt(r.base)}${r.lines != null ? `, zmienionych linii na poligonie: ${r.lines}` : ''}`;
    case 'poligon': case 'gl': case 'unknown': return `${r.p}${to} — ${baseTxt(r.base)}`;
    default: return `${r.p}${to}`;
  }
}

export function text(rows, { all = false, tn, lab } = {}) {
  const out = [`Poligon ${tn} ↔ GameLaboratory ${lab}`, ''];
  const by = new Map(Object.keys(KINDS).map((k) => [k, []]));
  for (const r of rows) by.get(r.kind).push(r);
  for (const [k, list] of by) out.push(`${String(list.length).padStart(4)}  ${KINDS[k]}`);
  for (const [k, list] of by) {
    if (!list.length || (QUIET.has(k) && !all)) continue;
    out.push('', `## ${KINDS[k]} (${list.length})`);
    if (k === 'new') {   // nowe — według folderu, żeby było widać całe kity i laboratoria
      const groups = new Map();
      for (const r of list) { const g = r.p.split('/').slice(0, -1).join('/') || '.'; (groups.get(g) || groups.set(g, []).get(g)).push(r); }
      for (const [g, gs] of groups) out.push(`- ${g}/: ${gs.map((r) => r.p.slice(g.length + 1)).join(', ')}${gs[0].gl !== gs[0].p ? `  → ${gs[0].gl.split('/').slice(0, -1).join('/')}/` : ''}`);
    } else for (const r of list) out.push(`- ${line(r)}`);
  }
  return out.join('\n');
}

export const json = (rows) => JSON.stringify(rows.map((r) => ({ ...r, base: r.base ? { repo: r.base.repo, commit: r.base.commit, how: r.base.how } : null })), null, 2);
