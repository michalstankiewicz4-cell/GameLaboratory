// Glob — nazwy miejsc (js/start/globe/marks.js): przyciski nad płótnem, więc działają też z klawiatury i z czytnikiem
// ekranu. Nazwa stoi pod modelem; miejsce, którego model się jeszcze wczytuje albo go nie ma, to kropka z nazwą. Bliskie sobie miejsca łączą się w jeden znacznik z liczbą; nazwa, która wyszłaby za prawą krawędź, staje po lewej
// stronie znacznika, a nazwy, które by się nakładały albo nie mieszczą się wcale, chowają się. Dymek jak
// przy kafelku (.tileTip, ui/pages/start.css).
//   createMarks(host, { pick(miejsca), categoryName }) → { draw(lista, wybrane, kamera, uniformy, [W, H], lewa krawędź, nachylenie), hideTip() }
import { RE, D2R } from '../../envs/space/earth/site.js';
import { el, short } from './dom.js';
import * as THREE from '../../../vendor/three/three.module.js';

const { t, LANG, CATALOG, VERSIONS } = window.LabMenu, PL = LANG === 'pl';
const NEAR_PX = 30, ROW = 24, FOOT = 40;   // FOOT — pas na dole okna z podpowiedzią, bez nazw

export function createMarks(host, { pick, categoryName }) {
  const pool = [], v3 = new THREE.Vector3();

  // miejsca widoczne z tej strony globu, w pikselach
  function visible(list, camera, E, W, H, pitch) {
    const out = [], eye = camera.position, zoom = H / 2 / Math.tan(camera.fov * D2R / 2);
    for (const p of list) {
      const n = [0, 3, 6].map((r) => E[r] * p.v[0] + E[r + 1] * p.v[1] + E[r + 2] * p.v[2]);   // normalna w układzie lokalnym
      const at = [n[0] * RE, n[1] * RE - RE, n[2] * RE];
      if ((eye.x - at[0]) * n[0] + (eye.y - at[1]) * n[1] + (eye.z - at[2]) * n[2] < 0) continue;
      v3.set(...at).project(camera);
      const x = (v3.x * 0.5 + 0.5) * W, down = p.shown ? p.radius / Math.hypot(eye.x - at[0], eye.y - at[1], eye.z - at[2]) * zoom * (0.35 + 0.6 * Math.sin(pitch)) + 12 : 0, y = (0.5 - v3.y * 0.5) * H + down;
      if (v3.z > 1 || x < -30 || y < -30 || x > W + 30 || y > H + 30) continue;
      out.push({ p, x, y });
    }
    return out;
  }
  function groups(points, chosen) {
    const out = [];
    for (const q of points) {
      const g = q.p.i === chosen ? null : out.find((o) => o.list[0].p.i !== chosen && Math.hypot(o.x - q.x, o.y - q.y) < NEAR_PX);
      if (!g) { out.push({ x: q.x, y: q.y, list: [q] }); continue; }
      g.list.push(q);
      g.x = g.list.reduce((s, r) => s + r.x, 0) / g.list.length; g.y = g.list.reduce((s, r) => s + r.y, 0) / g.list.length;
    }
    return out;
  }
  function button() {
    const b = el('button', 'gMark'); b.type = 'button'; b.append(el('i'), el('span'));
    b.addEventListener('click', () => { hideTip(); pick(b.places); });
    b.addEventListener('pointerenter', () => { if (b.places.length === 1) showTip(b, b.places[0]); });
    b.addEventListener('pointerleave', hideTip);
    host.append(b); pool.push(b);
  }
  function draw(list, chosen, camera, E, [W, H], left, pitch) {
    const marks = groups(visible(list, camera, E, W, H, pitch), chosen), taken = [];
    while (pool.length < marks.length) button();
    marks.sort((a, b) => Math.hypot(a.x - W / 2 - left / 2, a.y - H / 2) - Math.hypot(b.x - W / 2 - left / 2, b.y - H / 2));   // nazwy bliżej środka mają pierwszeństwo
    pool.forEach((b, i) => {
      const o = marks[i]; b.style.display = o ? '' : 'none'; if (!o) return;
      const many = o.list.length > 1, p = o.list[0].p, name = many ? t(`${o.list.length} places`, `Miejsca: ${o.list.length}`) : short(p.name);
      b.places = o.list.map((r) => r.p); b.dataset.cat = many ? '' : p.cat;
      b.classList.toggle('many', many); b.classList.toggle('on', !many && p.i === chosen); const model = !many && !!p.shown; b.classList.toggle('model', model);
      if (b.lastChild.textContent !== name) { b.lastChild.textContent = name; b.setAttribute('aria-label', many ? b.places.map((r) => r.name).join(', ') : p.name); }
      b.firstChild.textContent = many ? o.list.length : '';
      const w = name.length * 7 + (model ? 24 : 44);
      const flip = !many && !model && o.x + w > W, x0 = model ? o.x - w / 2 : flip ? o.x - w : o.x, x1 = x0 + w;   // pas zajęty przez nazwę
      const crowded = many || x0 < left || x1 > W || o.y > H - FOOT || marks.some((q) => q !== o && !q.list[0].p.shown && q.x > x0 - (flip ? 0 : 14) && q.x < x1 + (flip ? 14 : 0) && Math.abs(q.y - o.y) < ROW - 2)
        || taken.some(([x, y, l]) => Math.abs(y - o.y) < ROW && x < x1 && x + l > x0);
      if (!crowded) taken.push([x0, o.y, w]);
      b.classList.toggle('noName', crowded); b.classList.toggle('flip', flip);
      b.style.transform = `translate(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px)${flip ? ' translateX(calc(24px - 100%))' : ''}`;   // 24 px — szerokość samej kropki
    });
  }

  const tip = el('div', 'tileTip'); tip.setAttribute('role', 'tooltip'); document.body.append(tip);
  let timer = 0;
  function showTip(b, p) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const meta = el('div', 'tt-meta'), words = el('div', 'tt-phrases'), ver = VERSIONS.labs[p.file];
      for (const id of p.cats) { const cat = el('div', 'tt-cat'); cat.dataset.cat = id; cat.append(el('i'), categoryName(id)); meta.append(cat); } if (p.kit) meta.append(el('div', 'tt-tag', p.kit));
      for (const w of p.phrases.slice(0, 8)) words.append(el('div', 'tt-phrase', PL ? w : (CATALOG.phraseEn || {})[w] || w));
      tip.replaceChildren(el('div', 'tt-name', p.name), el('div', 'tt-file', p.file + (ver ? ` · v${ver}` : '')), el('div', 'tt-desc', p.desc), meta, words, el('div', 'tt-go', t('Fly closer →', 'Podleć bliżej →')));
      tip.classList.add('on');
      const r = b.getBoundingClientRect(), w = tip.offsetWidth, x = r.right + 10 + w > innerWidth - 8 ? r.left - 10 - w : r.right + 10;
      tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.max(8, Math.min(innerHeight - tip.offsetHeight - 8, r.top - 20)) + 'px';
    }, 280);
  }
  function hideTip() { clearTimeout(timer); tip.classList.remove('on'); }
  return { draw, hideTip };
}
