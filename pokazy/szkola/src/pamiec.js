// Pamięć osób (właściciel, 2026-12-31): oprócz tego, co widać i słychać (zdarzenie() w ludnosc.js), każdy pamięta to, co sam przeżył — kto go wypuścił, kto mu
// pomógł, kogo rozdzielał, kogo pouczył. Tu są zapis własnych przeżyć, szukanie w pamięci i zapis najważniejszych wspomnień razem z grą.
import { A, S, by, pamietaj } from './ludnosc.js';
import { BY } from './plan.js';
import { waga } from './wagi.js';
/** osoba a zapamiętuje własne przeżycie: typ, kto to zrobił, kogo dotyczyło */
export function przezyl(a, typ, o = {}) { const m = { ev: 0, typ, t: S.t, dzien: S.dzien, kto: null, w: null, ofiara: null, room: a.room || BY.dwor, d: 0, waga: waga({ typ }), wlasne: true, ...o }; pamietaj(a, m); return m; }
/** ostatnie wspomnienie, które spełnia warunek f; dzis — tylko z dzisiaj, sek — nie starsze niż tyle sekund (dzisiaj) */
export function wspomnij(a, f, { dzis = false, sek = 0 } = {}) { for (let i = a.mem.length - 1; i >= 0; i--) { const m = a.mem[i]; if ((dzis || sek) && m.dzien !== S.dzien || sek && S.t - m.t > sek) continue; if (f(m)) return m; } return null; }
/** czy a pamięta, że z pomieszczenia r ktoś wołał o pomoc */
export const slyszalWolanie = (a, r, sek = 600) => wspomnij(a, (m) => m.room === r && (m.typ === 'wolanie' || m.co === 'wolanie'), { sek });
/** czy osoba k pomogła kiedyś osobie a */
export const pomogl = (a, k) => !!wspomnij(a, (m) => m.wlasne && m.kto === k && ['pomoc', 'ratunek'].includes(m.typ));
const ILE = 8;
/** do zapisu gry: osiem najważniejszych wspomnień każdej osoby (świeższe mają pierwszeństwo) */
export const zapisz = () => Object.fromEntries(A.filter((a) => !a.dead && !a.med && a.mem.length).map((a) => [a.id, a.mem.filter((m) => Math.abs(m.waga || 0) >= 3 || m.wlasne).map((m, i) => [Math.abs(m.waga || 0) + (m.wlasne ? 2 : 0) - (S.dzien - m.dzien) * 1.5, i, m]).sort((x, y) => y[0] - x[0] || y[1] - x[1]).slice(0, ILE).sort((x, y) => x[1] - y[1]).map(([, , m]) => [m.typ, m.dzien, Math.round(m.t), m.kto || 0, m.ofiara || 0, m.room?.id || 'dwor', Math.round((m.waga || 0) * 10) / 10, m.wlasne ? 1 : 0, m.co || 0])]).filter(([, L]) => L.length));
const osoba = (k) => k === 'ja' || typeof k === 'string' && Object.hasOwn(by, k) ? k : null;
/** z zapisu gry; zły wpis się pomija */
export function wczytaj(o) { if (!o || typeof o !== 'object') return; for (const [id, L] of Object.entries(o)) { if (!Object.hasOwn(by, id) || !Array.isArray(L)) continue; by[id].mem = L.slice(0, ILE).filter((m) => Array.isArray(m) && typeof m[0] === 'string' && Number.isInteger(m[1]) && m[1] >= 0 && m[1] < 5 && Number.isFinite(m[2]) && Number.isFinite(m[6]) && Object.hasOwn(BY, m[5])).map(([typ, dzien, t, kto, ofiara, r, w, wl, co]) => ({ ev: 0, typ, dzien, t, kto: osoba(kto), w: null, ofiara: osoba(ofiara), room: BY[r], d: 0, waga: Math.max(-10, Math.min(10, w)), wlasne: !!wl, ...(co === 'wolanie' || co === 'ogien' ? { co } : {}) })); } }
