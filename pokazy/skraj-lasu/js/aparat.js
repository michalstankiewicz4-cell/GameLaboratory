// Aparat: zdjęcie z podpisem, co niezwykłego na nim widać, i licznik sfotografowanych anomalii.
// To, co jest w kadrze, wynika ze sceny: rzut na obraz, odległość i pnie po drodze, a nie losowanie.
import * as THREE from 'three/webgpu';
import { CROSS } from './world.js';
import { clamp } from './util.js';

const KEY = 'gameLab.pokazy.skraj-lasu.anomalie', $ = id => document.getElementById(id);
const DRZEWO = { pine: 'sosny', birch: 'brzozy', oak: 'dębu', spruce: 'świerka', beech: 'buka', aspen: 'osiki', larch: 'modrzewia', rowan: 'jarzębiny', dead: 'martwego drzewa' };
export const ANOMALIE = {
  wyglada: t => `Zza ${DRZEWO[t] || 'drzewa'} wystaje kawałek głowy. Patrzy prosto w obiektyw.`,
  chwyt: t => `Czarna dłoń obejmuje pień ${DRZEWO[t] || 'drzewa'}. Za pniem nikogo nie widać.`,
  kuca: () => 'Ktoś kuca między drzewami, z kolanami przy głowie.',
  dlon: () => 'Z ziemi wyrasta dłoń, prawie tak wysoka jak człowiek.',
  stoi: () => 'Ktoś stoi między pniami. Ręce sięgają mu za kolana.',
  pelznie: () => 'Coś na czworakach. Łokcie ma wyżej niż grzbiet.',
  zmiana: () => 'Krzew, który jeszcze przed chwilą miał ręce.',
  twarz: t => `W korze ${DRZEWO[t] || 'drzewa'} jest twarz.`,
  slajm: () => 'Zielony, przezroczysty slajm. Nie wiadomo, skąd się wziął.',
};
const POGODA = { pogodnie: 'pogodnie', chmury: 'pochmurno', mgla: 'mgła', deszcz: 'deszcz', burza: 'burza', poDeszczu: 'po deszczu' };

export function makeCamera(renderer, post, camera, dom, player, W) {
  let have; try { have = new Set(JSON.parse(localStorage.getItem(KEY) || '[]').filter(k => ANOMALIE[k])); } catch { have = new Set(); }
  const total = Object.keys(ANOMALIE).length, v = new THREE.Vector3(), s = { zoom: 0, aim: false, shoot: false, n: 0, have, last: null }; let rt = null, hide = 0, busy = false;
  const count = () => { $('anom').textContent = `ANOMALIE ${have.size}/${total}`; }; count();
  // czy punkt jest w kadrze i nie zasłania go w całości las
  function sees(x, y, z, half, far, skip) {
    v.set(x, y, z); const d = v.distanceTo(camera.position); if (d > far) return 0; v.project(camera); if (v.z > 1 || Math.abs(v.x) > 0.93 || Math.abs(v.y) > 0.93) return 0;
    const p = camera.position, vx = x - p.x, vz = z - p.z, l = Math.hypot(vx, vz) || 1, nx = -vz / l, nz = vx / l, block = []; W.forest.around((p.x + x) / 2, (p.z + z) / 2, l / 2 + 2, t => { if (t === skip || t.low) return; const w = t.hit ? Math.max(0.05, (t.hit - 0.22) / 1.25) : 0.5 * t.s; const u = ((t.x - p.x) * vx + (t.z - p.z) * vz) / (l * l); if (u > 0.01 && u < 0.99) block.push([(t.x - p.x) * nx + (t.z - p.z) * nz, u, w]); });
    for (let i = -3; i <= 3; i++) { const o = i / 3 * half; if (!block.some(([q, u, w]) => Math.abs(q - o * u) < w)) return d; } return 0;
  }
  function inFrame() {
    const out = [], add = (id, d, kind) => { if (d) out.push({ id, d, text: ANOMALIE[id](kind) }); };
    for (const g of W.ghosts.slots) {
      if (g.state === 'armed' && !g.tree) { /* jeszcze nieodkryta, ale jeśli jest w kadrze, to jest */ } if (g.k > 0.85) continue;
      if (g.k > 0.08) { add('zmiana', sees(g.x, g.y + 1, g.z, 0.5, 60)); continue; }
      if (g.kind === 'wyglada') { if (g.hide < 0.5) { const c = Math.cos(g.rot), q = Math.sin(g.rot); add('wyglada', sees(g.x + c * 0.36, g.y + 1.78, g.z - q * 0.36, 0.08, 60, g.tree), g.tree.kind); } }
      else if (g.kind === 'chwyt') { if (g.hide < 0.5) add('chwyt', sees(g.x + Math.sin(g.rot) * 0.4, g.y, g.z + Math.cos(g.rot) * 0.4, 0.1, 60, g.tree), g.tree.kind); }
      else add(g.kind, sees(g.x, g.y + (g.kind === 'stoi' ? 1.6 : 0.7), g.z, 0.3, 65));
    }
    for (const f of W.faces.slots) if (f.tree && f.out > 0.45) add('twarz', sees(f.tree.x + f.dir.x * 0.3, f.tree.y + 1.45, f.tree.z + f.dir.z * 0.3, 0.1, 40, f.tree), f.tree.kind);
    add('slajm', sees(W.slime.st.x, W.slime.st.y + 0.7, W.slime.st.z, 0.5, 60)); out.sort((a, b) => a.d - b.d);
    const plain = []; if (W.fox.state !== 'brak' && sees(W.fox.x, W.fox.y + 0.3, W.fox.z, 0.25, 45)) plain.push('Lis rudy, zwykły.'); if (CROSS.some(c => c.y != null && sees(c.x, c.y + 0.4, c.z, 1, 45))) plain.push('Mostek nad rzeczką.');
    return { out, plain };
  }
  function card(canvas, lines, foot) { const c = $('fotoObraz'), w = 720, h = Math.round(w * canvas.height / canvas.width); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(canvas, 0, 0, w, h); $('fotoTekst').textContent = lines; $('fotoStopka').textContent = foot; $('foto').classList.add('on'); hide = 9; }
  // odczyt obrazu z karty: ten sam obraz, który widać na ekranie
  async function read(target, w, h) { const d = await renderer.readRenderTargetPixelsAsync(target, 0, 0, w, h), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), row = Math.round(d.length / h); for (let y = 0; y < h; y++) im.data.set(d.subarray(y * row, y * row + w * 4), y * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0); return c; }
  const foot = (n, extra) => `FOT. ${n} · ${W.weather.text().slice(0, 16)} · ${POGODA[W.weather.name]}${extra}`;
  s.take = () => { if (!busy) s.shoot = true; };
  // rysuje klatkę: zwykle na ekran, a przy zdjęciu do osobnego obrazu
  s.render = dt => {
    if (!s.shoot || busy) { post.render(dt); return; } s.shoot = false; busy = true; W.audio.shutter();
    const size = renderer.getDrawingBufferSize(new THREE.Vector2()), w = size.x | 0, h = size.y | 0; if (!rt || rt.width !== w || rt.height !== h) { rt?.dispose(); rt = new THREE.RenderTarget(w, h); }
    const { out, plain } = inFrame(), n = ++s.n, before = have.size; for (const a of out) have.add(a.id); if (have.size !== before) { try { localStorage.setItem(KEY, JSON.stringify([...have])); } catch { } }
    renderer.setRenderTarget(rt); post.render(dt); renderer.setRenderTarget(null); s.last = { n, ids: out.map(a => a.id) };
    const txt = [...new Set(out.map(a => a.text)), ...plain].join(' ') || 'Nic niezwykłego. Chyba.'; $('blysk').classList.add('on'); setTimeout(() => $('blysk').classList.remove('on'), 90);
    s.done = read(rt, w, h).then(c => { card(c, txt, foot(n, out.length ? ` · ${Math.round(out[0].d)} m` : '')); count(); s.last.text = txt; }).catch(e => console.error(e)).finally(() => { busy = false; });
  };
  s.card = card; s.read = read; s.foot = foot;
  s.update = dt => { s.zoom += ((s.aim ? 1 : 0) - s.zoom) * (1 - Math.exp(-dt * 9)); const base = innerWidth > innerHeight ? 74 : 88; camera.fov = base + (30 - base) * s.zoom; player.sens = 1 - 0.62 * s.zoom; $('kadr').classList.toggle('on', s.aim); if (hide > 0 && (hide -= dt) <= 0) $('foto').classList.remove('on'); };
  const locked = () => document.pointerLockElement === dom;
  dom.addEventListener('mousedown', e => { if (!locked() || !player.active) return; if (e.button === 2) s.aim = true; else if (e.button === 0) s.take(); }); addEventListener('mouseup', e => { if (e.button === 2) s.aim = false; }); addEventListener('contextmenu', e => { if (player.active) e.preventDefault(); });
  document.addEventListener('pointerlockchange', () => { if (!locked()) s.aim = false; }); $('bFoto').addEventListener('click', () => s.take()); $('bZoom').addEventListener('click', () => { s.aim = !s.aim; });
  return s;
}
