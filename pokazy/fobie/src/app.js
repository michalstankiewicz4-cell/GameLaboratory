import { silnik } from './silnik.js';
import { pokoj } from './pokoj.js';
import { dziuplak } from './dziuplak.js';
import { gasnik } from './gasnik.js';
import { zaokienny } from './zaokienny.js';
import { krawcowa, budujKr } from './krawcowa.js';
import { budujDz } from './dziuplak.js';
import { budujGa } from './gasnik.js';
import { t, JEZ, zmien } from './jezyk.js';
const $ = (i) => document.getElementById(i), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const KJ = 'gameLab.pokazy.fobie.jakosc'; let jz = 'auto'; try { const q = localStorage.getItem(KJ); if (['auto', 'high', 'low'].includes(q)) jz = q; } catch {}
/* nowy potwór: plik z tym samym interfejsem co dziuplak.js, wpis tutaj i w ID */
const SPIS = [dziuplak, gasnik, zaokienny, krawcowa], ID = ['dziuplak', 'gasnik', 'zaokienny', 'krawcowa'], BUD = { dziuplak: budujDz, gasnik: budujGa, krawcowa: budujKr }, S = { i: 0, zach: 'sam', pauza: false, cz: 0, ty: 0, pi: 0, zo: 1, cel: { ty: 0, pi: 0, zo: 1 }, tg: null };
/* bryła potwora z wątku, a gdy przeglądarka go nie da — policzona tutaj */
const bryly = {}, bryla = (id) => (bryly[id] ||= !BUD[id] ? Promise.resolve(null) : new Promise((ok, zle) => { const sam = () => { try { ok(BUD[id]()); } catch (e) { zle(e); } }; let w; try { w = new Worker(new URL('./watek.js', import.meta.url), { type: 'module' }); } catch { sam(); return; } w.onmessage = (e) => { ok(e.data); w.terminate(); }; w.onerror = () => { w.terminate(); sam(); }; w.postMessage(id); }));
let G, C, A = null, sk = 1, sr = 16, kl = 0, wgore = false, sufit = 1 /* wyżej jakość „auto” już nie próbuje */; const gotowe = [];

function kadr() {
  const k = A.kamera(), pion = innerWidth / innerHeight < .8, oczy = A.oczy /* kamera w oczach widza: obraca się w miejscu, a przybliża kątem widzenia */, dl = k.dl * (pion ? k.pion : 1) / (oczy ? 1 : S.zo), fov = oczy ? clamp(k.fov * (pion ? 1.25 : 1) / S.zo ** .8, 16, 95) : k.fov, ty = k.ty + S.ty, pi = clamp(k.pi + S.pi, -.28, 1.25); S.tg ||= [...k.cel];
  const e = [S.tg[0] + Math.sin(ty) * Math.cos(pi) * dl, Math.max(.06, S.tg[1] + Math.sin(pi) * dl), S.tg[2] + Math.cos(ty) * Math.cos(pi) * dl], d = norm(S.tg.map((v, i) => v - e[i])), r = norm(cross(d, [0, 1, 0])), u = cross(r, d), h = Math.tan(fov * Math.PI / 360), w = h * innerWidth / innerHeight, n = .04, f = 30;
  const V = [r[0], u[0], -d[0], 0, r[1], u[1], -d[1], 0, r[2], u[2], -d[2], 0, 0, 0, 0, 1], P = [1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0], vp = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let q = 0; q < 4; q++) vp[j * 4 + i] += P[q * 4 + i] * V[j * 4 + q];
  const L = A.swiatlo(S.cz), mn = L.min || .5, ml = mn + (1 - mn) * L.moc; return { uVP: vp, uC: e, uT: S.cz, uLP: L.lp, uLk: L.pan.map((v) => v * L.moc), uLa: L.odb.map((v) => v * ml), uKc: L.cien, uSh: G.SH, tan: [w, h], k3: [...r, ...u, ...d.map((v) => -v)], ostro: Math.max(.2, A.ostrosc(e)), ap: k.ap, jas: L.jas, mg: A.mrug ? A.mrug() : 0, px: h * 2 / innerHeight, det: (jz === 'low' ? .5 : 1) * (jz === 'auto' ? Math.max(.55, sk) : 1) };
}
function rysuj(dt) {
  const k = 1 - Math.exp(-dt * 8); for (const a of ['ty', 'pi', 'zo']) S[a] += (S.cel[a] - S[a]) * k; const st = S.pauza ? 0 : dt; S.cz += st; const kc = A.kamera().cel; if (S.tg) S.tg = S.tg.map((v, i) => mix(v, kc[i], 1 - Math.exp(-dt * 1.6)));
  const dpr = Math.min(devicePixelRatio || 1, jz === 'high' ? 2 : jz === 'low' ? .8 : 1.5) * (jz === 'auto' ? sk : 1); G.rozmiar(Math.max(2, Math.round(innerWidth * dpr)), Math.max(2, Math.round(innerHeight * dpr))); const K = kadr(); A.krok(st, S.cz, K, S.zach);
  G.cienie(() => { C.cien(K, A.me); A.cien(K); }); G.scena(() => { A.rysuj(K); C.rysuj(K, A.me, A.okno); }); /* najpierw potwór: zasłonięte ściany nie liczą się wcale */ G.koniec(K);
}
let ost = 0; function klatka(tt) {
  if (!window.__reczne) requestAnimationFrame(klatka); const dt = Math.min((tt - ost) / 1000 || .016, .1); ost = tt; if (!A || document.hidden) return; rysuj(Math.min(dt, .05)); sr += (dt * 1000 - sr) * .06; kl++;
  if (jz === 'auto' && kl > 50 && kl % 25 === 0) { if (sr > 24 && sk > .45) { if (wgore) sufit = Math.min(sufit, sk * .93); wgore = false; sk *= .86; kl = 1; } else if (sr < 13 && sk * 1.08 <= sufit + .001) { sk = Math.min(1, sk * 1.08); wgore = true; kl = 1; } }
}
async function wybierz(i) {
  S.i = i; S.zach = 'sam'; oznacz(); $('zas').className = 'on'; await new Promise((r) => setTimeout(r, window.__reczne ? 0 : 260)); if (S.i !== i) return;
  const br = await bryla(ID[i]); if (S.i !== i) return; if (!gotowe[i]) { const a = SPIS[i](G, br); a.me = C.meble(a.meble); gotowe[i] = a; } A = gotowe[i]; S.tg = null; sufit = 1; kl = 0; Object.assign(S.cel, { ty: 0, pi: 0, zo: 1 }); Object.assign(S, { ty: 0, pi: 0, zo: 1 }); $('tyt').textContent = document.title = t(A.id + '_n'); $('kla').textContent = t(A.id + '_k'); $('opis').textContent = t(A.id);
  $('zac').replaceChildren(...['sam', ...A.zachowania].map((z) => { const b = document.createElement('button'); b.textContent = t(z); b.dataset.z = z; b.onclick = () => { S.zach = z; oznacz(); }; return b; })); oznacz(); $('zas').className = '';
}
const oznacz = () => { document.querySelectorAll('#scp button').forEach((b, i) => b.setAttribute('aria-pressed', i === S.i)); document.querySelectorAll('#zac button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.z === S.zach)); };
function guziki() {
  document.documentElement.lang = JEZ; document.title = t('tyt'); $('scp').setAttribute('aria-label', t('wybor')); $('zac').setAttribute('aria-label', t('zach')); ID.forEach((n, i) => { const b = document.createElement('button'); b.textContent = t(n + '_n'); b.onclick = () => { if (i !== S.i) wybierz(i); }; $('scp').append(b); });
  const p = $('pau'); p.textContent = t('pauza'); p.setAttribute('aria-pressed', false); p.onclick = () => { S.pauza = !S.pauza; p.setAttribute('aria-pressed', S.pauza); };
  const ja = $('jak'); ja.setAttribute('aria-label', t('jak')); for (const [v, n] of [['auto', 'auto'], ['high', 'wys'], ['low', 'nis']]) ja.append(new Option(t('jak') + ': ' + t(n), v)); ja.value = jz; ja.onchange = () => { jz = ja.value; sk = 1; kl = 0; sufit = 1; wgore = false; try { localStorage.setItem(KJ, jz); } catch {} };
  const j = $('jez'); j.textContent = JEZ === 'pl' ? 'EN' : 'PL'; j.setAttribute('aria-label', JEZ === 'pl' ? 'English' : 'Polski'); j.onclick = () => zmien(JEZ === 'pl' ? 'en' : 'pl'); $('hin').textContent = t('przec'); setTimeout(() => $('hin')?.classList.add('koniec'), 7000);
  const c = $('c'), P = new Map(); let roz = 0; c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); roz = 0; $('hin').classList.add('koniec'); }; const pu = (e) => { P.delete(e.pointerId); roz = 0; }; c.onpointerup = pu; c.onpointercancel = pu; const zoom = (k) => { S.cel.zo = clamp(S.cel.zo * k, .55, 4); };
  c.onpointermove = (e) => { const o = P.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size > 1) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (roz) zoom(d / roz); roz = d; return; } const s = 3 / innerHeight; S.cel.ty -= dx * s; S.cel.pi = clamp(S.cel.pi + dy * s, -.5, 1.1); };
  c.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-clamp(e.deltaY, -120, 120) * .0016)); }, { passive: false });
  c.onkeydown = (e) => { const k = { ArrowLeft: ['ty', -.14], ArrowRight: ['ty', .14], ArrowUp: ['pi', .1], ArrowDown: ['pi', -.1] }[e.key]; if (k) { S.cel[k[0]] += k[1]; S.cel.pi = clamp(S.cel.pi, -.5, 1.1); e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoom(1.12); else if (e.key === '-') zoom(1 / 1.12); else if (e.key === ' ') { $('pau').click(); e.preventDefault(); } };
}
(async () => {
  guziki(); ID.forEach(bryla); const l = $('lad'), p = l.querySelector('p'); p.textContent = t('lad'); await new Promise((r) => setTimeout(r, 30));
  try { G = silnik($('c')); C = pokoj(G); if (!window.__reczne) await new Promise((r) => { l.classList.add('wejscie'); p.textContent = t('uwaga'); ID.forEach((n, i) => { const b = document.createElement('button'); b.textContent = t(n + '_n') + ' · ' + t(n + '_k'); b.onclick = () => { S.i = i; r(); }; $('wej').append(b); }); }); $('wej').replaceChildren(); l.classList.remove('wejscie'); p.textContent = t('lad'); await new Promise((r) => setTimeout(r, 40)); await wybierz(S.i); rysuj(.016); } catch (e) { console.error(e); l.classList.add('blad'); p.textContent = e.message === 'webgl2' ? t('brak') : t('blad') + e.message.slice(0, 400); return; }
  l.remove(); window.__fob = { S, rysuj, wybierz, get A() { return A; }, get G() { return G; } }; if (!window.__reczne) requestAnimationFrame(klatka);
})();
