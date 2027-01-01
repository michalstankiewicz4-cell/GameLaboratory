// Próby naprawionych błędów: materiały (MatKit, UV w metrach), uproszczona geometria, cienie drobnych części, potok kamery
// i efekty. Numery — zgłoszenia z docs/history/audits/p001-p398.md. Na kodzie sprzed naprawy wykazują błąd (sprawdzone na 0.204.9,
// commit 1f7b05e). Laboratoria materiałów, efektów i grafiki: pages.mjs.
const caught = (fn) => { try { return { v: fn() }; } catch (e) { return { e }; } };
// renderer, który tylko zapisuje: cel, przycięcie i widok w chwili każdego rysowania; fail — numer rysowania z błędem
function recorder(THREE, { size = [800, 600], pr = 2, fail = 0 } = {}) {
  const s = { target: null, face: 0, mip: 0, test: false, box: new THREE.Vector4(0, 0, ...size), port: new THREE.Vector4(0, 0, ...size) }, draws = [];
  return { draws, s, autoClear: true, capabilities: {}, getPixelRatio: () => pr, getSize: (v) => v.set(...size), getDrawingBufferSize: (v) => v.set(size[0] * pr, size[1] * pr),
    getRenderTarget: () => s.target, getActiveCubeFace: () => s.face, getActiveMipmapLevel: () => s.mip, setRenderTarget(t, f = 0, m = 0) { s.target = t; s.face = f; s.mip = m; },
    getScissorTest: () => s.test, setScissorTest(x) { s.test = x; }, getScissor: (v) => v.copy(s.box), setScissor(x, ...a) { if (x.isVector4) s.box.copy(x); else s.box.set(x, ...a); }, getViewport: (v) => v.copy(s.port), setViewport(x, ...a) { if (x.isVector4) s.port.copy(x); else s.port.set(x, ...a); }, clear() {},
    render() { const t = s.target; draws.push(t ? { w: t.width, test: t.scissorTest, x: t.scissor.x, sw: t.scissor.z } : { w: size[0], test: s.test, x: s.box.x, sw: s.box.z }); if (fail && draws.length === fail) throw new Error('render'); } };
}

export default async function tests(env) {
  const { imp, THREE, V3 } = env;
  const MK = await imp('js/render/materials/matkit.js'), { metricUV } = await imp('js/render/materials/metric-uv.js');
  const mat = (tile) => { const m = new THREE.MeshStandardMaterial(); m.userData = { tile, matDef: {} }; return m; }, span = (o) => { const u = o.geometry.attributes.uv, ix = o.geometry.index, g = o.geometry.groups[o.userData.group || 0]; let lo = 9e9, hi = -9e9; for (let k = g.start; k < g.start + g.count; k++) { const x = u.getX(ix.getX(k)); lo = Math.min(lo, x); hi = Math.max(hi, x); } return +(hi - lo).toFixed(3); };
  const group = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };

  return [
    { id: 'P-155', name: 'zapis materiału zachowuje każde pole MatKit (też P-152)', async run(t) {
      const { saveAsset, getAsset, ASSET_KINDS } = await imp('js/scene/assets.js'), all = [...Object.keys(MK.FIELDS), ...Object.keys(MK.CHOICE_FIELDS), ...Object.keys(MK.DEFAULTS)], lost = all.filter((k) => !ASSET_KINDS.material.keys.includes(k)); t.ok(!lost.length, `gubione pola: ${lost.join(' ') || 'żadne'}`);
      for (const d of [{ kind: 'tiles', tiles: 9, grout: 0.06, wave: 0.2 }, { kind: 'bark', style: 'birch.rough' }, { kind: 'paint', coat: 1, coatRough: 0.03 }]) { saveAsset('material', 'próba', MK.normalize(d)); const b = MK.normalize(getAsset('material', 'próba')); t.ok(Object.entries(d).every(([k, v]) => b[k] === v), JSON.stringify(Object.fromEntries(Object.keys(d).map((k) => [k, b[k]])))); }
    } },
    { id: 'P-157', name: 'tekst zamiast liczby daje wartość domyślną, a nie czarną mapę normalnych', run(t) {
      const d = MK.normalize({ kind: 'wood', bump: 'typo', roughness: 'typo', planks: 'typo' }); t.ok(d.bump === MK.DEFAULTS.bump && d.roughness === MK.DEFAULTS.roughness && d.planks === MK.FIELDS.planks[4], `bump ${d.bump}, roughness ${d.roughness}, planks ${d.planks}`);
      const n = MK.normalData(MK.generate(d, 16)); t.ok(n[2] > 100, `kanał Z normalnej ${n[2]}`); t.ok(MK.normalize({ roughness: 0, bump: 0 }).bump === 0 && MK.normalize({ roughness: '0.3' }).roughness === 0.3, 'zero i liczba w tekście jak dotąd');
    } },
    { id: 'P-158', name: 'wspólna geometria: każda siatka ma UV swojego kafelka i skali, własne mapowanie zostaje (też P-160)', run(t) {
      for (const order of [[1, 2], [2, 1]]) { const g = new THREE.BoxGeometry(2, 2, 2), ms = order.map((x) => new THREE.Mesh(g, mat(x))); metricUV(group(...ms)); t.ok(ms.every((m, i) => span(m) === 2 / order[i]), `kafelki ${order}: powtórzeń ${ms.map(span)}`); }
      const g = new THREE.BoxGeometry(2, 2, 2), a = new THREE.Mesh(g, mat(1)), b = new THREE.Mesh(g, mat(1)), c = new THREE.Mesh(g, mat(1)); c.scale.setScalar(3); metricUV(group(a, b, c)); t.ok(a.geometry === b.geometry && span(a) === 2 && span(c) === 6, `zgodne siatki dalej wspólne, przeskalowana ${span(c)}`);
      const h = new THREE.BoxGeometry(2, 2, 2), before = h.attributes.uv.array.slice(), own = new THREE.Mesh(h, new THREE.MeshStandardMaterial()), kit = new THREE.Mesh(h, mat(1)); metricUV(group(own, kit)); t.ok(own.geometry.attributes.uv.array.every((x, i) => x === before[i]) && span(kit) === 2, 'zwykły materiał ma swoje UV');
    } },
    { id: 'P-159', name: 'grupy materiałów jednej siatki mają każda swój kafelek', run(t) {
      const g = new THREE.BoxGeometry(2, 2, 2), m = new THREE.Mesh(g, [mat(1), mat(2), mat(1), mat(1), mat(1), new THREE.MeshStandardMaterial()]); metricUV(group(m)); const s = [0, 1, 5].map((k) => { m.userData.group = k; return span(m); }); t.ok(s.join() === '2,1,1', `powtórzeń: ${s}`);
      const p = new THREE.PlaneGeometry(2, 2, 2, 1); p.clearGroups(); p.addGroup(0, 6, 0); p.addGroup(6, 6, 1); const q = new THREE.Mesh(p, [mat(1), mat(0.5)]); metricUV(group(q)); const r = [0, 1].map((k) => { q.userData.group = k; return span(q); }); t.ok(r.join() === '1,2' && q.geometry.index.count === 12, `wspólny brzeg grup: ${r}`);
    } },
    { id: 'P-162', name: 'powiększona część przestaje być drobna i rzuca cień', async run(t) {
      const { refresh } = await imp('js/render/game-graphics.js'), { QUALITY } = await imp('js/render/quality.js'), was = QUALITY.smallShadows; QUALITY.smallShadows = false;
      try { const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial()), off = m.clone(); off.castShadow = false; m.castShadow = true; s.add(m, off); refresh(s, null); t.ok(!m.castShadow, 'drobna bez cienia'); for (const o of [m, off]) o.scale.setScalar(10); s.updateMatrixWorld(true); refresh(s, null); t.ok(m.castShadow && !off.castShadow, `po powiększeniu: ${m.castShadow}, bez cienia z modelu: ${off.castShadow}`); m.scale.setScalar(1); s.updateMatrixWorld(true); refresh(s, null); t.ok(!m.castShadow, 'i z powrotem'); } finally { QUALITY.smallShadows = was; }
    } },
    { id: 'P-214', name: 'uproszczona geometria liczy się od nowa po zmianie wierzchołków, a morfy zostają (też P-363)', async run(t) {
      const { simplified } = await imp('js/render/simplify.js'), g = new THREE.SphereGeometry(4, 48, 32), w = (x) => { const b = new THREE.Box3().setFromBufferAttribute(x.attributes.position); return b.max.x - b.min.x; }, a = simplified(g), wa = w(a); t.ok(a !== g && simplified(g) === a, 'bez zmian — ta sama');
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * 3); p.needsUpdate = true; const b = w(simplified(g)); t.ok(b > wa * 2.5, `szerokość ${wa.toFixed(1)} → ${b.toFixed(1)}`);
      const m = new THREE.SphereGeometry(4, 48, 32); m.morphAttributes.position = [m.attributes.position.clone()]; t.ok(simplified(m) === m, 'z celami morfu — cała');
    } },
    { id: 'Q-6', name: 'metricUV: wspólna geometria kitu przy następnej budowie zachowuje bufor UV, a kopia dla innego kafelka należy do modelu', async run(t) {
      const g = new THREE.BoxGeometry(2, 2, 2); g.userData.shared = true; metricUV(group(new THREE.Mesh(g, mat(1)))); const uv = g.attributes.uv; metricUV(group(new THREE.Mesh(g, mat(1)))); t.ok(g.attributes.uv === uv, 'druga budowa podmieniła bufor UV');
      const a = new THREE.Mesh(g, mat(1)), b = new THREE.Mesh(g, mat(2)); metricUV(group(a, b)); t.ok(b.geometry !== g && !b.geometry.userData.shared && g.userData.shared === true, 'kopia oznaczona jako wspólna'); } },
    { id: 'P-362', name: 'potok kamery oddaje stan renderera także po błędzie, a A/B dzieli cel, nie ekran (też P-164, P-355, P-361, P-366)', async run(t) {
      globalThis.innerWidth ??= 800; globalThis.innerHeight ??= 600; const { LookPipeline } = await imp('js/render/sea/look.js'), cam = new THREE.PerspectiveCamera(), scene = new THREE.Scene(), mk = (o) => { const r = recorder(THREE, o), l = new LookPipeline(r); l.resize(800, 600); return { r, l }; }, small = new THREE.WebGLRenderTarget(400, 200), mine = new THREE.WebGLRenderTarget(32, 16);
      { const { r, l } = mk(), rt = l.rt; l.resize(800, 600); t.ok(l.rt === rt, 'ten sam rozmiar — ten sam bufor'); l.resize(400, 300); t.ok(l.rt !== rt && l.rt.width === 800, 'inny — nowy'); l.split = 0.5; r.setRenderTarget(mine, 2, 1); l.render(scene, cam, small); const d = r.draws.slice(-2); t.ok(d.every((x) => x.w === 400 && x.test) && d[0].x === 0 && d[1].x === 200 && d[1].sw === 200, JSON.stringify(d)); t.ok(r.s.target === mine && r.s.face === 2 && r.s.mip === 1 && !small.scissorTest, 'poprzedni cel wrócił'); }
      { const { r, l } = mk({ fail: 2 }); l.split = 0.5; const e = caught(() => l.render(scene, cam)); t.ok(e.e && r.s.test === false && r.s.box.z === 800, `po błędzie połowy: przycięcie ${r.s.test}, szerokość ${r.s.box.z}`); }
      { const { r, l } = mk({ fail: 1 }), lens = new THREE.Object3D(); lens.position.set(0, 0, -10); scene.add(lens); scene.updateMatrixWorld(true); cam.updateMatrixWorld(true); l.space = { lens: { object: lens, position: lens.position, radius: 1 } }; let hidden = false; const f = r.render; r.render = (...a) => { hidden = !lens.visible; return f(...a); }; const e = caught(() => l.render(scene, cam)); t.ok(e.e && hidden && lens.visible, `soczewka: ukryta w czasie rysowania ${hidden}, po błędzie widoczna ${lens.visible}`); }
    } },
    { id: 'P-252', name: 'znak i dym jako efekt strzału są u celu, nie w początku sceny', async run(t) {
      const { shotOptions } = await imp('js/render/effects/effects.js'), s = { from: V3(2, 2, 2), to: V3(10, 4, 8), dir: V3(1, 0, 0) }; for (const k of ['scorch', 'ember', 'smoke', 'sparks', 'explosion', 'debris']) { const o = shotOptions(k, s); t.ok(o.at && o.at.join() === '10,4,8' && o.dir && o.dir[0] < 0, `${k}: ${JSON.stringify(o)}`); }
      t.ok(shotOptions('scorch', { ...s, normal: V3(0, 1, 0) }).dir.join() === '0,1,0', 'normalna trafienia, gdy jest');
    } },
    { id: 'P-253', name: 'soczewki ze wszystkich zestawów rysują się razem, także w rzucie równoległym (też P-260)', async run(t) {
      const { createEffectLibrary } = await imp('js/render/effects/effects.js'), cam = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 100); cam.position.z = 20; cam.updateMatrixWorld(true);
      for (const order of [['hole', 'bubble'], ['bubble', 'hole']]) {
        const lib = createEffectLibrary(new THREE.Scene(), () => null); for (const k of order) lib.play(k, k === 'hole' ? { at: [1, 0, 0] } : { from: [-5, 0, 0], to: [5, 0, 0] }); for (let i = 0; i < 20; i++) lib.step(cam);
        const r = recorder(THREE); let u = null; r.render = (s) => { const m = s && s.material || (s && s.children && s.children.find((c) => c.material && c.material.uniforms && c.material.uniforms.holes)); const q = m && (m.uniforms || m.material.uniforms); if (q && q.holes) u = q; }; lib.render(r, new THREE.Scene(), cam, () => {});
        const n = u && Object.entries(u).filter(([k]) => /count/i.test(k)).map(([, v]) => v.value), rad = u && [u.holes.value[0].z, u.drops.value[0].z]; t.ok(u && n.every((x) => x === 1) && rad.every((x) => Number.isFinite(x) && x > 0), `${order}: dziur i kul ${n}, promienie ${rad && rad.map((x) => x.toFixed(3))}`); lib.dispose();
      }
    } },
    { id: 'P-259', name: 'holowanie nie zostawia punktów po każdym pokazie', async run(t) {
      const { createEffects } = await imp('js/render/effects/effects.js'), fx = createEffects(new THREE.Scene()), cam = new THREE.PerspectiveCamera();
      const push = Array.prototype.push; let cells = null; Array.prototype.push = function (...a) { if (a[0] && a[0].f && a[0].o && a[0].f.cells) cells = this; return push.apply(this, a); };
      try { for (let k = 0; k < 5; k++) { fx.play('tow', { from: [0, 0, 0], to: [5, 0, 0] }); for (let i = 0; i < 600; i++) fx.step(cam); } } finally { Array.prototype.push = push; } t.ok(fx.counts().tow === 0 && (!cells || cells.length <= 120), `punktów po 5 pokazach: ${cells ? cells.length : 'stałe miejsca'}`);
    } },
    { id: 'P-261', name: 'strzał z zerową prędkością dolatuje, a jego kształt ma skończoną skalę', async run(t) {
      const { createEffects } = await imp('js/render/effects/effects.js'); for (const k of ['shot', 'orb', 'bubble']) { const s = new THREE.Scene(), fx = createEffects(s, { settings: { [k]: { speed: 0 } } }), cam = new THREE.PerspectiveCamera(); fx.play(k, { from: [0, 0, 0], to: [0.5, 0, 0] }); let bad = 0; for (let i = 0; i < 300; i++) { fx.step(cam); s.traverse((o) => { if (!Number.isFinite(o.scale.x + o.position.x)) bad++; }); } t.ok(!bad && fx.counts()[k] === 0, `${k}: złych skal ${bad}, zostało ${fx.counts()[k]}`); fx.dispose(); }
    } },
    { id: 'P-374', name: 'pomniejszanie pikseli: najpierw krycie, potem kolor; doktor widzi słabe piksele (też P-375, P-379, P-390, P-391)', async run(t) {
      const { PixelImage, modeDownsample, halve, sheet } = await imp('js/render/pixel/core.js'), { examine } = await imp('js/render/pixel/doctor.js'), { GENERATORS, GENERATOR_IDS } = await imp('js/render/pixel/generators.js');
      const img = (rows) => { const p = new PixelImage(rows[0].length, rows.length); rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') p.set(x, y, [+c * 25, 10, 10, 255]); })); return p; };
      t.ok(modeDownsample(img(['123', '456', '...']), 3).alpha(0, 0) === 255, 'sześć kryjących odcieni z dziewięciu daje piksel kryjący');
      t.ok(modeDownsample(img(['12', '21']), 2).key(0, 0) === modeDownsample(img(['21', '12']), 2).key(0, 0), 'remis nie zależy od kolejności pikseli');
      const faint = new PixelImage(8, 8); faint.set(3, 3, [200, 0, 0, 90]); const f = examine(faint).findings[0]; t.ok(f.id === 'alpha' && f.fix(faint).alpha(3, 3) === 255, `słaby piksel: ${f.id}`); t.ok(examine(new PixelImage(8, 8)).findings[0].id === 'empty', 'pusty obraz');
      for (const id of GENERATOR_IDS) { const G = GENERATORS[id]; for (const [w, h] of [[4, 4], [5, 4]]) { const fr = G.draw(w, h, { ...G.params, seed: 3, frames: 4 }); t.ok(fr.some((q) => q.data.some((v, k) => k % 4 === 3 && v > 0)), `${id} ${w}×${h}: jest obraz`); } }
      for (const at of [0, 1]) { const l = new PixelImage(8, 8); for (let y = 0; y < 8; y++) l.set(4 + at, y, [255, 0, 0, 255]); t.ok(typeof halve === 'function' && halve(l).alpha(2, 1) === 255, `kreska w kolumnie ${4 + at} zostaje`); }
      for (const c of [0, NaN, 1.5]) t.ok(caught(() => sheet([new PixelImage(4, 4)], c)).e, `arkusz o ${c} kolumnach to błąd`);
    } },
    { id: 'P-392', name: 'GIF trwa tyle, ile zadano', async run(t) {
      const { encodeGIF } = await imp('js/render/pixel/gif.js'), { PixelImage } = await imp('js/render/pixel/core.js'), one = new PixelImage(4, 4); one.set(1, 1, [9, 9, 9, 255]);
      for (const [fps, n] of [[12, 24], [30, 30], [8, 16]]) { const b = encodeGIF(Array.from({ length: n }, () => one), { delay: 1000 / fps }); let sum = 0; for (let i = 0; i < b.length - 7; i++) if (b[i] === 0x21 && b[i + 1] === 0xf9 && b[i + 2] === 4) sum += b[i + 4] | (b[i + 5] << 8); t.ok(Math.abs(sum - 100 * n / fps) <= 1, `${n} klatek przy ${fps}/s: ${sum} setnych, ma być ${100 * n / fps}`); }
    } },
    { id: 'P-396', name: 'ZIP odmawia, gdy coś nie mieści się w polach formatu', async run(t) {
      const { zip } = await imp('js/render/pixel/zip.js'); t.ok(caught(() => zip(Array.from({ length: 70000 }, () => ({ name: 'a', data: '' })))).e, '70 000 plików'); t.ok(caught(() => zip([{ name: 'a'.repeat(70000), data: '' }])).e, 'nazwa 70 000 bajtów'); t.ok(zip([{ name: 'a.txt', data: 'x' }]).length > 0, 'zwykłe archiwum powstaje');
    } },
    { id: 'P-382', name: 'luka w liście przemian i palecie to błąd, a brak obrazu nie zamienia się w pejzaż (też P-388)', async run(t) {
      const { normalize, render } = await imp('js/render/art/artkit.js'); const pal = ['#112233']; pal[2] = '#445566'; const list = [{ kind: 'grayscale' }]; list[2] = { kind: 'grayscale' }; const kind = 'pixelate';
      t.ok(caught(() => normalize({ convert: [{ kind: 'quantize', palette: pal }] })).e, 'paleta z luką'); list[0] = { kind }; list[2] = { kind }; t.ok(caught(() => normalize({ convert: list })).e, 'przemiany z luką'); t.ok(normalize({ convert: [{ kind }] }).convert.length === 1, 'pełna lista przechodzi');
      const e = caught(() => render({ subject: 'image', size: 128 })).e; t.ok(e && /image/.test(e.message) && /needs/.test(e.message), `brak obrazu: ${e && e.message}`);
    } },
    { id: 'P-394', name: 'odwołany render zombie niczego nie zaczyna', async run(t) {
      const { renderZombieAsync, randomZombie } = await imp('js/models/human/zombie/zombie.js'); const said = []; let r; try { r = await renderZombieAsync({ zombie: randomZombie(3), engine: 'gpu', frames: 1, size: 32, anim: 'walk' }, (...a) => said.push(a), () => true); } catch (e) { r = e.message; } t.ok(r === null && !said.length, `wynik ${r}, komunikaty ${said.length}`);
    } },
    { id: 'stack-off', name: 'materiał z klocków: wyłączony klocek nie zostawia śladu — bez tekstur, bez kodu, zwykły materiał', async run(t) {
      const { createStack, BLOCKS, GROUPS, normalize, active } = await imp('js/render/materials/stack/stack.js'), s = createStack({ color: '#336699' }); await s.ready();
      t.ok(s.cost().textures === 0 && s.cost().reads === 0 && !s.material.isMeshPhysicalMaterial && !Object.hasOwn(s.material, 'onBeforeCompile'), 'zwykły kolor');
      const only = (id) => ({ blocks: { [id]: { on: true } } }); for (const [id, b] of Object.entries(BLOCKS)) { t.ok(Object.hasOwn(GROUPS, b.group), `grupa ${id}`); t.ok(b.object || active(normalize(only(id))).some((x) => x.id === id) === (b.needs !== 'maps'), `${id} sam: działa, jeśli nie potrzebuje map`); }
      await s.set({ blocks: { pattern: { on: true }, coat: { on: true } } }); const m = s.material; t.ok(m.isMeshPhysicalMaterial && s.cost().textures === 3, 'wzór i lakier');
      await s.set({ blocks: { pattern: { on: true }, coat: { on: true, amount: 0 } } }); t.ok(s.material === m && m.clearcoat > 0, 'suwak na zero nie przebudowuje programu'); await s.set({}); t.ok(s.cost().textures === 0 && !s.material.isMeshPhysicalMaterial, 'powrót do koloru'); s.dispose();
    } },
    { id: 'stack-normalize', name: 'materiał z klocków: zły opis daje wartości w zakresie, a przesunięcia nie ruszają fug', async run(t) {
      const { normalize, BLOCKS, fieldsOf } = await imp('js/render/materials/stack/stack.js'), { period } = await imp('js/render/materials/stack/blocks/pattern.js');
      for (const bad of [null, 5, [], { blocks: 7 }, { blocks: { pattern: null } }, { color: 'red', roughness: NaN, metalness: 9, seed: Infinity, blocks: { pattern: { on: 1, kind: 'constructor', tile: -5 }, depth: { depth: 'x' }, __proto__: { on: true } } }]) {
        const d = normalize(bad); t.ok(/^#[0-9a-f]{6}$/.test(d.color) && d.roughness >= 0 && d.metalness <= 1 && Number.isInteger(d.seed), 'podstawa');
        for (const [id, b] of Object.entries(BLOCKS)) for (const [k, f] of Object.entries(fieldsOf(b))) { const x = d.blocks[id][k]; t.ok(f.type !== 'range' || (x >= f.min && x <= f.max), `${id}.${k}: ${x}`); } t.ok(d.blocks.pattern.kind === 'brick', 'znany wzór');
      }
      const { generate } = await imp('js/render/materials/matkit.js'), res = 64, d = { kind: 'brick', bricks: 8, tile: 1, roughness: 0.8, metalness: 0, bump: 1 }, m = generate(d, res), [px, py] = period(d), dx = Math.round(px * res), dy = Math.round(py * res); let off = 0;
      for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) if ((m.height[y * res + x] < 0.4) !== (m.height[((y + dy) % res) * res + (x + dx) % res] < 0.4)) off++; t.ok(off < res * res * 0.01, `fugi po przesunięciu: ${off} pikseli inaczej`);
    } },
    { id: 'stack-template', name: 'materiały ze wzorca: różnice wystarczą, a szkło nie płaci za rdzę', async run(t) {
      const { MATERIALS, material, differences, TEMPLATE } = await imp('js/render/materials/stack/materials.js'), { createStack, normalize } = await imp('js/render/materials/stack/stack.js'), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      t.ok(Object.keys(differences(TEMPLATE).blocks).length === 0, 'wzorzec bez różnic'); for (const id of Object.keys(MATERIALS)) t.ok(same(normalize(differences(material(id))), material(id)), `${id}: z różnic ten sam materiał`);
      const s = createStack(material('glass')); await s.ready(); t.ok(s.cost().textures === 0 && s.cost().reads === 0, 'szkło bez tekstur'); await s.set({ ...material('glass'), blocks: { ...material('glass').blocks, rust: { on: true, amount: 0.5 } } }); t.ok(s.cost().textures === 3, 'szkło z włączoną rdzą'); s.dispose();
      for (const bad of ['constructor', '', null, {}]) t.ok(/no such material/.test((caught(() => material(bad)).e || {}).message || ''), 'nieznany materiał');
    } },
    { id: 'matkit-relief', name: 'MatKit: relief oświetlony z dobrej strony i cegły w jednym odcieniu na łączeniu kafelków', async run(t) {
      const { generate, normalData, PRESETS } = await imp('js/render/materials/matkit.js'), n = 128;
      for (const id of ['brick', 'plate', 'planks', 'tiles']) {
        const m = generate({ ...PRESETS[id], wear: 0, dirt: 0 }, n), d = normalData(m); let bad = 0, all = 0;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [c, dx, dy] of [[0, 1, 0], [1, 0, 1]]) { const g = m.height[((y + dy) % n) * n + (x + dx) % n] - m.height[((y - dy + n) % n) * n + (x - dx + n) % n]; if (Math.abs(g) > 0.05) { all++; if ((d[(y * n + x) * 4 + c] - 127.5) * g > 0) bad++; } }
        t.ok(all > 50 && bad === 0, `${id}: ${bad} z ${all} stoków w złą stronę`);
      }
      for (const bricks of [5, 7, 8]) { const m = generate({ ...PRESETS.brick, bricks, wear: 0, dirt: 0 }, n); let off = 0; for (let y = 0; y < n; y++) { const p = y * n + n - 1, q = y * n; if (m.height[p] > 0.4 && m.height[q] > 0.4 && Math.abs(m.albedo[p * 4] - m.albedo[q * 4]) > 14) off++; } t.ok(off === 0, `${bricks} rzędów: ${off} wierszy z dwoma odcieniami`); }
    } },
    { id: 'wood-seam', name: 'MatKit: słoje drewna schodzą się na brzegach kafelka (deski, deski bez łączeń, lite drewno)', async run(t) {
      const { generate, PRESETS } = await imp('js/render/materials/matkit.js'), n = 128;
      for (const [id, more, axes] of [['planks', {}, 'u'], ['planks', { planks: 8, butt: 0 }, 'u'], ['lacquered', { planks: 1, seams: 0, grain: 0.6 }, 'uv']]) {
        const m = generate({ ...PRESETS[id], ...more, wear: 0, dirt: 0 }, n), H = m.height, A = m.albedo;
        for (const ax of axes) { let e = 0, en = 0, a = 0, an = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, p = ax === 'u' ? j * n + i : i * n + j, q = ax === 'u' ? j * n + k : k * n + j; if (H[p] < 0.3 || H[q] < 0.3) continue; const d = Math.abs(A[p * 4] - A[q * 4]); if (i === n - 1) { e += d; en++; } else { a += d; an++; } } t.ok(en > 0 && e / en < 3 * a / an + 1, `${id} ${JSON.stringify(more)} ${ax}: szew ${(e / en).toFixed(1)}, zwykłe miejsce ${(a / an).toFixed(1)}`); }
      }
    } },
    { id: 'skin-relief', name: 'SkinKit: relief skóry i ran oświetlony z dobrej strony', async run(t) {
      const { readFileSync } = await import('node:fs'), src = ['maps', 'injuries'].map((f) => readFileSync(new URL(`../../../js/render/skin/skinkit/${f}.js`, import.meta.url), 'utf8')).join('');
      t.ok((src.match(/ny = \(hd - hu\)/g) || []).length === 2 && !/ny = \(hu - hd\)/.test(src), 'normalna w y to spadek wysokości w stronę większego v (skóra i rany)');
    } },
  ];
}
