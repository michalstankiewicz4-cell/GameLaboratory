#!/usr/bin/env node
// Sprawdzenie laboratoriów modeli bez okna (Playwright + SwiftShader).
// Otwiera stronę startową (index.html) i labs/vehicles-water.html (strona wodna laboratorium okrętów), czeka na
// zbudowanie okrętu, przełącza części, obraca uzbrojenie, przebudowuje w innej szczegółowości i robi zrzuty kilku
// kamer do tools/out/lab-*.png; potem laboratorium wody, transformer, laboratorium wyglądu (pogody, profile wyglądu,
// porównanie, kamery), laboratorium lądu (zszycie mapy, dokładny udział lądu, 100 % lądu, góry na brzegu), roślin
// i budowli. Kod 1 przy błędach strony albo braku modelu. Bez karty graficznej wolne (pierwsza budowa ok. 15 s).
//   node tools/lab-check.mjs            # sprawdzenie + zrzuty
//   node tools/lab-check.mjs --thumb    # także czyste widoki Bow ¾ obu okrętów do tools/out/lab-thumb*.jpg
//   node tools/lab-check.mjs --only=look,land   # tylko te części (start, ship, water, transform, look, land, plants, structures)
// Funkcje dla strony są tekstem i idą wyrażeniem przez protokół przeglądarki (nie eval w stronie) — ścisłe CSP
// laboratoriów ich nie zatrzymuje; na warunki czeka Node (hold), nie strona.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { ROOT, serve, launch, sleep, hold } from './shared/headless.mjs';

const OUT = join(ROOT, 'tools', 'out'); mkdirSync(OUT, { recursive: true });
const CAMS = ['Bow ¾', 'Bridge', 'Funnel & tubes', 'Quarterdeck'];
const THUMB = process.argv.includes('--thumb');
let pg, base;
// fn — tekst funkcji (wywołana z arg) albo wyrażenie
const FN = /^\s*(async\s*)?\((\[[^\]]*\]|[\w$,\s]*)\)\s*=>/;   // tekst funkcji strzałkowej (nie wyrażenie w nawiasie)
const ev = (fn, arg) => pg.evaluate(FN.test(fn) ? `(${fn})(${arg === undefined ? '' : JSON.stringify(arg)})` : fn);
async function until(expr, ms, what) { if (!(await hold(() => ev(expr), ms))) throw new Error(`timeout: ${what || expr}`); }
const go = (u) => pg.goto(base + u, { timeout: 300000 });
const shot = (name) => pg.screenshot({ path: join(OUT, name), timeout: 600000 });
async function snap(label, file) {
  await ev("(l)=>[...document.querySelectorAll('#cams button')].find(b=>b.textContent===l).click()", label);
  await ev('()=>{const o=__lab.orbit;if(o.want){o.target.copy(o.want.target);o.dist=o.want.dist;o.yaw=o.want.yaw;o.pitch=o.want.pitch;o.want=null;}}');
  await sleep(4000); await shot(file);
}
// czysty widok do kafelka: bez okien i wymiarów, kadr środka sceny jako JPEG
async function thumb(file) {
  await pg.keyboard.press('h'); await ev("()=>{const c=document.getElementById('dimsChk');if(c.checked)c.click()}");
  await ev("(l)=>[...document.querySelectorAll('#cams button')].find(b=>b.textContent===l).click()", 'Bow ¾');
  await ev('()=>{const o=__lab.orbit;if(o.want){o.target.copy(o.want.target);o.dist=o.want.dist;o.yaw=o.want.yaw;o.pitch=o.want.pitch;o.want=null;}}');
  await sleep(4000);
  await pg.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 85, clip: { x: 60, y: 90, width: 1040, height: 585 }, timeout: 600000 });
  console.log('thumbnail written', file);
}
// liczby modelu z okna Wydajność (ui/shell/perf.js: Model — trójkąty, wierzchołki, siatki, materiały, tekstury, czas budowy)
const modelStats = () => ev("()=>{const g=document.querySelector('.stdModelHd + .stdStats');return g?[...g.children].map(e=>e.textContent).join(' '):''}");
// kliknięcie przez DOM: przycisk bywa w zwiniętym oknie albo w innej zakładce panelu (ui/shell/windows.js) — liczy się
// to, co robi, nie to, czy jest akurat na ekranie
const press = (sel) => ev('(s)=>document.querySelector(s).click()', sel);
async function pressAll(sel, wait = 0, times = 1) {
  const n = await ev('(s)=>document.querySelectorAll(s).length', sel);
  for (let i = 0; i < n; i++) { for (let k = 0; k < times; k++) await ev('([s,i])=>document.querySelectorAll(s)[i].click()', [sel, i]); if (wait) await sleep(wait); }
}
// --only=ship,water,… — tylko te części (start, ship, water, transform, look, land, plants, structures)
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const want = (k) => !ONLY.length || ONLY.includes(k);
const val = (id, v, evs = ['input']) => ev(`()=>{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(v)};${evs.map((x) => `e.dispatchEvent(new Event('${x}'))`).join(';')}}`);

async function main() {
  const errs = [];
  const s = await serve(); base = s.base;
  const b = await launch();
  try {
    pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
    pg.setDefaultNavigationTimeout(300000);   // wyjście z zajętej strony laboratorium bez okna trwa
    pg.setDefaultTimeout(180000);             // kliknięcie czeka na wolną klatkę strony (programowa karta graficzna)
    pg.on('pageerror', (e) => errs.push('pageerror ' + e.message + ' @ ' + pg.url() + ' ' + String(e.stack || '').slice(0, 400)));
    pg.on('console', (m) => { if (m.type() === 'error') errs.push('error ' + m.text()); });
    if (want('start')) {
    await go('index.html');
    // kafelki laboratoriów (sekcja Laboratoria) i transformera (narzędzie — sekcja Narzędzia)
    for (const t of ['vehicles-water', 'look', 'land', 'structures', 'plants', 'water']) assert.equal(await pg.locator(`#labs a.tile[href$="labs/${t}.html"]`).count(), 1, t + ' tile missing');
    assert.equal(await pg.locator('#tools a.tile[href$="labs/transform.html"]').count(), 1, 'transform tile missing');
    }
    if (want('ship')) {
    // okręt: części, uzbrojenie, przebudowa, lampa sygnałowa, kamery
    await go('labs/vehicles-water.html');
    await until('!!(window.__lab && window.__lab.model)', 180000, 'ship model');
    console.log('stats', await modelStats());
    assert.ok(await pg.locator('#specs tr').count() > 5 && await pg.locator('#sources li').count() > 2, 'info panel empty');
    await pressAll('#parts input', 0, 2);
    await val('train', 60); await press('#action'); await sleep(1000); await press('#stow');
    await val('detail', 0.5, ['change', 'input']); await sleep(3000);
    await val('detail', 1, ['change', 'input']); await sleep(3000);
    // lampa sygnałowa: przesłony otwierają się i zamykają, gdy nadaje SOS
    await press('#signal'); const seen = new Set();
    for (let i = 0; i < 12; i++) { await sleep(400); seen.add(Math.round(await ev('__lab.signal.open'))); }
    await press('#signal');
    assert.ok(seen.has(0) && seen.has(1) && seen.size === 2, `signal shutters ${[...seen]}`);
    const bad = await ev('()=>{let n=0;__lab.model.group.traverse(o=>{if(o.isMesh){const a=o.geometry.attributes.position.array;for(let i=0;i<a.length;i+=97)if(!isFinite(a[i]))n++;}});return n}');
    assert.equal(bad, 0, `${bad} NaN vertices`);
    for (const c of CAMS) await snap(c, 'lab-' + c.replace(/ /g, '_').replace('¾', '34').replace('&', 'and') + '.png');
    if (THUMB) await thumb('lab-thumb.jpg');
    // ORP Orzeł: własne kamery, zanurzenie na głębokość peryskopową (40 mm w swojej studzience, peryskopy w górze, bandera zdjęta)
    await go('labs/vehicles-water.html?ship=orzel');
    await until("!!(window.__lab && window.__lab.model && window.__lab.model.info.id === 'orzel')", 180000, 'orzel');
    console.log('orzel', await modelStats());
    assert.ok(await pg.locator('#cams button').count() >= 8 && !(await pg.locator('#subPanel').isHidden()) && await pg.locator('#signalPanel').isHidden(), 'orzel panels');
    await pressAll('#parts input', 0, 2);
    await ev("()=>{document.getElementById('fastDive').checked=true;__lab.setDive(2);__lab.dive.keel=__lab.dive.want}");   // klatki bez okna są wolne: skok głębokości, póza biegnie
    await hold(() => ev('Math.abs(__lab.dive.keel-12)<0.05 && __lab.dive.pose.search>0.99 && __lab.dive.pose.aa<0.01'), 60000);
    const st = await ev("({y:__lab.model.group.position.y, aa:__lab.model.group.getObjectByName('40 mm twin (retractable)').position.y, flag:__lab.model.group.getObjectByName('ensign').visible, txt:document.getElementById('diveStatus').textContent})");
    assert.ok(Math.abs(st.y + (12 - 4.17)) < 0.1 && st.aa < -2 && !st.flag && st.txt.includes('above the sea'), `orzel dive ${JSON.stringify(st)}`);
    console.log('orzel dive', st.txt);
    await ev('()=>{__lab.setDive(0);__lab.dive.keel=__lab.dive.want}');
    await hold(() => ev('Math.abs(__lab.dive.keel-4.17)<0.01 && __lab.dive.pose.aa>0.99'), 60000);
    assert.ok(await ev("__lab.model.group.getObjectByName('40 mm twin (retractable)').position.y") === 0, 'orzel 40 mm not raised');   // === : −0 to też 0
    if (THUMB) await thumb('lab-thumb-orzel.jpg');
    }
    if (want('water')) {
    // laboratorium wody: wczytanie, warianty, profile, podzielony ekran, każdy efekt przełączony
    await go('labs/water.html');
    await until('!!(window.__water && window.__water.vars.A.waves.length > 0)', 180000, 'water');
    await press('#splitOn'); await sleep(2000);
    for (const k of ['planar', 'clear', 'motion', 'bowWave', 'wake', 'hullFoam', 'wet', 'spray']) { await press('#' + k); await press('#' + k); }
    await pg.selectOption('#seaPreset', 'gale'); await pg.selectOption('#lookPreset', 'storm'); await pg.selectOption('#grid', '96,90');
    await ev("()=>[...document.querySelectorAll('#cams button')].find(b=>b.textContent==='Bridge').click()"); await sleep(3000);
    await shot('lab-water-split.png');
    assert.ok(await ev('__water.vars.A.waves.length') >= 4, 'no waves');
    // akweny: fiord, jezioro i rzeka dają brzeg, który przesuwa się obok (prąd rzeki go zwalnia)
    await press('#splitOn');
    for (const k of ['fjord', 'lake', 'river']) {
      await ev("(k)=>{__water.edit='A';const s=document.getElementById('body');s.value=k;s.dispatchEvent(new Event('change'))}", k);
      if (!(await hold(() => ev('!!(__water.vars.A.T && __water.vars.A.terrain && __water.vars.A.terrain.group.visible)'), 120000))) throw new Error(`${k}: no shore`);
      const g0 = await ev('__water.vars.A.ground');
      if (!(await hold(async () => (await ev('__water.vars.A.ground')) !== g0, 20000))) throw new Error(`${k}: the shore does not move ` + errs.slice(0, 3).join('; '));
    }
    assert.ok(await ev('__water.vars.A.u.uCurrent.value') > 1, 'river without a current');
    for (const [k, expr] of [['harbour', '__water.vars.A.u.uOil.value > 0.3'], ['ice', '__water.vars.A.u.uIce.value.x > 0.5']]) {
      await ev("(k)=>{const s=document.getElementById('body');s.value=k;s.dispatchEvent(new Event('change'))}", k);
      assert.ok(await ev(expr), `${k}: not set`);
      assert.ok(!(await ev('!!(__water.vars.A.terrain && __water.vars.A.terrain.group.visible)')), `${k}: should have no shore`);
    }
    await sleep(3000); await shot('lab-water-ice.png'); await shot('lab-water-river.png');
    await ev("()=>{const s=document.getElementById('body');s.value='ocean';s.dispatchEvent(new Event('change'))}");
    // piana z pamięcią: pokrycie grzywaczami wg Monahana i O'Muircheartaigha (w granicach 35 %), ślad torowy zostaje za
    // okrętem, rozprysk pocisku i torpeda zostawiają pianę tam, gdzie były (układ wody)
    for (const sea of ['moderate', 'gale']) {
      const r = await ev(`async(sea)=>{const W=__water;const {SEAS}=await import('../js/envs/water/waterkit.js');const {monahan,windFromHs}=await import('../js/envs/water/foamkit.js');
        Object.assign(W.V.A,SEAS[sea],{sea,foamMap:true,kn:18});W.edit='A';W.applyVariant('A');W.vars.A.foam.clear();W.simulate(40);
        const v=W.vars.A,sh=v.u.uShift.value,s=v.foam.sample(60,sh+40,560,sh+540),w=v.foam.sample(-12,sh-260,12,sh-80);
        return {sea,target:monahan(windFromHs(SEAS[sea].Hs)),cov:s[3],active:s[4],wake:w[2]}}`, sea);
      console.log('whitecaps', sea, `${(r.cov * 100).toFixed(2)} % (Monahan ${(r.target * 100).toFixed(2)} %, active ${(r.active * 100).toFixed(2)} %), wake ${r.wake.toFixed(2)}`);
      assert.ok(r.cov / r.target > 0.65 && r.cov / r.target < 1.35, `whitecap coverage off for ${sea}`);
      assert.ok(r.wake > 0.1, 'no wake trail in the foam map');
    }
    const fx = await ev(`()=>{const W=__water,v=W.vars.A;v.events.length=0;const sh=v.u.uShift.value;
      v.events.push({kind:'shell',t0:W.t,x:120,z:sh+200,size:1,done:false});W.simulate(3);const a=v.foam.sample(115,sh+195,125,sh+205);
      v.events.push({kind:'torpedo',t0:W.t,x:-200,z:sh+300,vx:23,vz:0,life:12});W.simulate(10);const b=v.foam.sample(-150,sh+298.5,-50,sh+301.5);return [a[2],b[2]]}`);
    console.log('splash / torpedo foam', fx.map((x) => +x.toFixed(2)));
    assert.ok(fx[0] > 0.3 && fx[1] > 0.12, 'shell splash or torpedo track left no foam');
    await ev("()=>{const W=__water;Object.assign(W.V.A,{sea:'moderate'});document.getElementById('seaPreset').value='moderate';document.getElementById('seaPreset').dispatchEvent(new Event('change'))}");
    await ev("()=>{[...document.querySelectorAll('#cams button')].find(b=>b.textContent==='Wake').click();const o=__water.orbit;o.target.copy(o.want.target);o.dist=o.want.dist;o.yaw=o.want.yaw;o.pitch=o.want.pitch;o.want=null}");
    await sleep(3000); await shot('lab-water-foam.png');
    }
    if (want('transform')) {
    // transformer: poziomy, strefy trafień, uszkodzenie przez promień, flota
    await go('labs/transform.html');
    await until('!!(window.__tf && window.__tf.T.levels.length === 3)', 300000, 'transform');
    const lv = await ev('__tf.T.levels.map(l => [l.name, l.triangles, l.drawCalls])'); console.log('levels', JSON.stringify(lv));
    assert.ok(lv[0][2] > lv[1][2] && lv[1][2] > lv[2][2] && lv[0][1] > lv[1][1] && lv[1][1] > lv[2][1], 'levels must get cheaper');
    const nh = await ev('__tf.T.hitboxes.length'); assert.ok(nh >= 300, `only ${nh} hitboxes`);
    const got = await ev("async()=>{const THREE=await import('/vendor/three/three.module.js'); const r=__tf.T.raycast(new THREE.Ray(new THREE.Vector3(30,2,0), new THREE.Vector3(-1,0,0))); if(!r) return null; __tf.hit(r.box,0.5); return [r.box.kind, __tf.T.damage.level[r.box.id]]}");
    assert.ok(got && got[0] === 'hull' && got[1] > 0.4, `ray hit ${JSON.stringify(got)}`);
    await val('fleet', 6); await sleep(3000);
    await shot('lab-transform.png');
    }
    if (want('look')) {
    // laboratorium wyglądu: starzenie wypieczone, każda pogoda, każdy profil wyglądu, porównanie, kamery
    await go('labs/look.html');
    await until('!!window.__look', 300000, 'look');
    console.log('look', await pg.innerText('#bake'));
    for (const w of await ev("()=>[...document.querySelectorAll('#weather option')].map(o=>o.value)")) { await pg.selectOption('#weather', w); await sleep(500); }
    const np = await pg.locator('#presets button').count();
    for (let i = 0; i < np; i++) { await ev('(i)=>document.querySelectorAll("#presets button")[i].click()', i); await sleep(500); }
    await press('#splitOn'); await sleep(1000);
    await pressAll('#cams button', 1000);
    await pressAll('#times button', 500);
    await press('#salvo'); await press('#strike'); await press('#signal'); await sleep(2000); await press('#signal');
    assert.equal(await ev('window.__lookSalvos'), 1, 'salvo did not fire');
    await pg.keyboard.press('h'); await sleep(3000);
    await shot('lab-look.png');
    }
    if (want('land')) {
    // laboratorium lądu: układy akwenów; zszycie mapy, dokładny udział lądu, 100 % lądu, mapa z brzegiem z gór
    await go('labs/land.html');
    await until('!!(window.__land && window.__land.T)', 300000, 'land');
    console.log('land', (await pg.innerText('#genStats')).split(/\s+/).join(' '));
    // akweny mieszane wg regionów: każdy układ się buduje, jego akweny są, wagi sumują się do 1 i zmieniają płynnie
    const lay = (l, kw = {}) => ev('([l,kw])=>{__land.S.water.layout=l;Object.assign(__land.S.water,kw);__land.generate();const T=__land.T,R=T.regions,N=T.res,NB=6;let jump=0,bad=0;for(let k=0;k<N*N;k+=3){let s=0;for(let c=0;c<NB;c++)s+=R.w[k*NB+c];if(Math.abs(s-1)>0.02)bad++;if(k%N<N-1)for(let c=0;c<NB;c++)jump=Math.max(jump,Math.abs(R.w[(k+1)*NB+c]-R.w[k*NB+c]));}return {share:R.share,labels:R.labels,jump,bad,ms:T.ms}}', [l, kw]);
    const want = { estuary: ['river', 0.04], lake: ['lake', 0.2], fjord: ['fjord', 0.1], harbour: ['harbour', 0.03], iceEdge: ['ice', 0.3] };
    for (const [l, [wb, mn]] of Object.entries(want)) {
      const r = await lay(l);
      assert.ok(r.share[wb] > mn && r.bad === 0 && r.jump < 0.12, `layout ${l}: ${wb} ${r.share[wb].toFixed(3)} bad ${r.bad} jump ${r.jump.toFixed(3)}`);
      console.log('layout', l, `${wb} ${Math.round(r.share[wb] * 100)} %`, `max step ${r.jump.toFixed(3)}`, `${r.ms} ms`);
    }
    await lay('estuary');
    const fl = await ev("(()=>{const L=__land.T.regions.labels.find(x=>x[0]==='River');const r=__land.regionAt(L[1],L[2]);return [Math.hypot(r.flow[0],r.flow[1]), r.w.river, r.waves]})()");
    assert.ok(fl[0] > 0.5 && fl[1] > 0.9 && fl[2] < 0.3, `river current ${fl}`);
    await ev("()=>{Object.assign(__land.S.map,{shape:'islands',land:0.55,seed:7});}");
    const mx = await lay('mixed', { rivers: 4, ice: 0.3 });
    assert.ok(mx.labels.some((x) => x[0].startsWith('River')) && mx.share.lake > 0 && mx.share.ice > 0.05 && mx.bad === 0, `mixed ${JSON.stringify(mx.share)} ${JSON.stringify(mx.labels)}`);
    console.log('layout mixed', Object.fromEntries(Object.entries(mx.share).filter(([, v]) => v > 0).map(([k, v]) => [k, +v.toFixed(3)])));
    // biomy: równiny zostają niskie i łagodnie pofałdowane, pustynia dostaje płaskowyże, strefy mieszają wszystkie trzy
    const bio = (bm) => ev("(b)=>{Object.assign(__land.S.map,{seed:1939,land:0.5,shape:'islands'});Object.assign(__land.S.water,{layout:'single',biome:b});__land.generate();const T=__land.T;let n=0,s=0,s2=0;for(let k=0;k<T.h.length;k+=5)if(T.h[k]>0){n++;s+=T.h[k];s2+=T.h[k]*T.h[k]}return {share:T.biomes.share,maxH:T.maxH,mean:s/n,sd:Math.sqrt(s2/n-(s/n)**2)}}", bm);
    const pl = await bio('plains'), de = await bio('desert'), zo = await bio('zones');
    assert.ok(pl.maxH < 80 && pl.sd > 2 && pl.share.plains > 0.99, `plains ${JSON.stringify(pl)}`);
    assert.ok(de.maxH > 150 && de.share.desert > 0.99, `desert ${JSON.stringify(de)}`);
    assert.ok(['temperate', 'plains', 'desert'].every((x) => zo.share[x] > 0.05), `zones ${JSON.stringify(zo.share)}`);
    console.log('biomes', `plains max ${Math.round(pl.maxH)} m sd ${pl.sd.toFixed(1)} m`, `desert max ${Math.round(de.maxH)} m`, 'zones', Object.fromEntries(Object.entries(zo.share).map(([k, v]) => [k, +v.toFixed(2)])));
    // nowe biomy: tundra, step i mokradła niskie, góry wyższe od północnego, strefy klimatu mieszają wszystkie (jedenaście)
    const tu = await bio('tundra'), st = await bio('steppe'), we = await bio('wetland'), al = await bio('alpine'), te = await bio('temperate'), cl = await bio('climate');
    assert.ok(tu.maxH < 40 && st.maxH < 40 && we.maxH < 12 && tu.share.tundra > 0.99 && we.share.wetland > 0.99, `low biomes tundra ${tu.maxH} steppe ${st.maxH} wetland ${we.maxH}`);
    assert.ok(al.maxH > te.maxH * 1.2 && al.share.alpine > 0.99, `mountains ${al.maxH} vs northern ${te.maxH}`);
    assert.ok(Object.values(cl.share).every((v) => v > 0.003) && Math.abs(Object.values(cl.share).reduce((a, v) => a + v, 0) - 1) < 1e-3, `climate ${JSON.stringify(cl.share)}`);
    // tropiki i wulkany: biom na całej mapie, wulkany ze stożkami ponad równiną lawy
    const tr = await bio('tropical'), vo = await bio('volcanic');
    assert.ok(tr.share.tropical > 0.99 && vo.share.volcanic > 0.99 && vo.maxH > 150, `tropics ${tr.maxH} volcanoes ${vo.maxH}`);
    console.log('biomes', `tropics max ${Math.round(tr.maxH)} m`, `volcanoes max ${Math.round(vo.maxH)} m`);
    console.log('biomes', `tundra max ${Math.round(tu.maxH)} m`, `steppe ${Math.round(st.maxH)} m`, `wetland ${Math.round(we.maxH)} m`, `mountains ${Math.round(al.maxH)} m (northern ${Math.round(te.maxH)} m)`, 'climate', Object.fromEntries(Object.entries(cl.share).map(([k, v]) => [k, +v.toFixed(2)])));
    await ev("()=>{Object.assign(__land.S.map,{seed:1939,land:0.35});Object.assign(__land.S.water,{layout:'single',body:'ocean',ice:0,biome:'temperate'})}");
    await ev('()=>__land.generate()');
    const seam = await ev('()=>{const T=__land.T,N=T.res,h=T.h;let s=0,i=0;for(let j=0;j<N;j++){s+=Math.abs(h[j*N+N-1]-h[j*N]);for(let x=0;x<N-1;x+=7)i+=Math.abs(h[j*N+x+1]-h[j*N+x])}return [s/N, i/(N*Math.ceil((N-1)/7))]}');
    assert.ok(seam[0] < 3 * seam[1] + 0.5, `wrap seam ${seam}`);
    const gen = (kw) => ev('(kw)=>{Object.assign(__land.S.map,kw);__land.generate();return [__land.T.landShare, __land.ship.on]}', kw);
    let [share, on] = await gen({ land: 0.6 }); assert.ok(Math.abs(share - 0.6) < 0.01, `land share ${share}`);
    [share, on] = await gen({ land: 1.0 }); assert.ok(share > 0.999 && !on, `100 % land ${share} ship ${on}`);
    await gen({ land: 0.35, wrap: false, barrier: 'mountains' });
    const edge = await ev('__land.sampleHeight(20, __land.T.size / 2)'); assert.ok(edge > 100, `mountain barrier ${edge}`);
    assert.ok(Math.abs(await ev('__land.wrapC(__land.T.size + 10)') - 10) < 1e-6);
    await gen({ wrap: true }); await pg.keyboard.press('h'); await sleep(4000);
    await shot('lab-land.png');
    }
    if (want('plants')) {
    // laboratorium roślin: każdy gatunek rośnie (liście i drewno), jego impostor się wypieka; krajobraz każdego biomu
    // rozstawia rośliny, dzieli je na pełne modele i impostory, sieje trawę
    await go('labs/plants.html');
    await until('!!(window.__plants && window.__plants.plant)', 300000, 'plants');
    for (const sp of ['spruce', 'pine', 'birch', 'oak', 'palm', 'acacia', 'juniper', 'saltbush', 'larch', 'dwarfbirch', 'stipa', 'baobab', 'reed', 'coconut', 'banana', 'treefern', 'kapok']) {
      const inf = await ev('(s)=>{const P=__plants; P.S.species=s; P.S.compare=true; P.buildSpecimen(); return P.specInfo}', sp);
      assert.ok(inf.tris > (sp === 'stipa' ? 12 : 50) && inf.H > 0.3, `plant ${sp} ${JSON.stringify(inf)}`);
    }
    console.log('plants', 'seventeen species grow (the first eight, the new biomes\' five and the tropics\' four)');
    for (const bm of ['temperate', 'plains', 'desert', 'taiga', 'tundra', 'steppe', 'wetland', 'tropical', 'volcanic']) {
      const r = await ev("(bio)=>{const P=__plants; P.S.biome=bio; P.setMode('landscape'); P.buildLand(); const c=P.vegetation(); return {by:c.species, near:c.near, far:c.far, tufts:c.grass}}", bm);
      const sum = Object.values(r.by).reduce((a, x) => a + x, 0);
      assert.ok(sum > 500 && r.near + r.far === sum && r.tufts > 1000, `landscape ${bm} ${JSON.stringify(r)}`);
      const w = { temperate: 'spruce', plains: 'oak', desert: 'palm', taiga: 'larch', tundra: 'dwarfbirch', steppe: 'stipa', wetland: 'reed', tropical: 'treefern', volcanic: 'heather' }[bm];
      assert.ok((r.by[w] || 0) > 20, `landscape ${bm} has no ${w}: ${JSON.stringify(r.by)}`);
      console.log('landscape', bm, JSON.stringify(r.by), 'near', r.near, 'impostors', r.far);
      if (bm === 'plains') assert.ok((r.by.reed || 0) > 10, `no reed by the plains' lake: ${JSON.stringify(r.by)}`);
      if (bm === 'tropical') assert.ok((r.by.kapok || 0) > 20 && (r.by.coconut || 0) > 20 && !r.by.palm, `tropics' own trees: ${JSON.stringify(r.by)}`);
    }
    await ev("()=>__plants.setMode('specimen')");
    }
    if (want('structures')) {
    // laboratorium budowli: każdy rodzaj nabrzeża i falochronu się buduje (elementy rozstawione, wysokości brzegu
    // wypieczone, okręt przycumowany)
    await go('labs/structures.html');
    await until('!!(window.__structures && window.__structures.st)', 300000, 'structures');
    const pick = (k) => ev("(k)=>{const s=document.getElementById('structure');s.value=k;s.dispatchEvent(new Event('change'))}", k);
    const kind = (v) => ev("(v)=>{const e=document.querySelector('#params select');e.value=v;e.dispatchEvent(new Event('change'))}", v);
    for (const [sid, kinds] of [['quay', ['gravity', 'sheetpile', 'piled']], ['breakwater', ['tetrapod', 'rock', 'caisson']]]) {
      await pick(sid);
      for (const k of kinds) {
        await kind(k); await sleep(1000);
        const n = await ev('(()=>{let n=0;__structures.st.group.traverse(o=>{if(o.isInstancedMesh)n+=o.count});return n})()');
        assert.ok(await ev('!!__structures.st.heightAt') && ((sid === 'quay' && k !== 'piled') || n > 300), `${sid}/${k}: ${n} units`);
        assert.ok(await ev('!!__structures.stage.shore'), `${sid}/${k}: no shallows on the stage's sea`);   // płycizny z wysokości budowli (stage.setShore)
      }
      console.log(sid, JSON.stringify(kinds), 'ok');
    }
    await pick('quay'); await kind('gravity');
    assert.notEqual(await ev('__structures.S.moor'), false);
    await pick('super300');
    await ev('()=>{__structures.S.jspeed=1e5}');
    const settle = (cond) => hold(() => ev(cond), 60000);
    await press('#afloat'); assert.ok(await settle('__structures.jack.phase === "" && __structures.jack.air < 0 && __structures.jack.legs === 0'), 'rig did not float');
    await press('#jackup'); assert.ok(await settle('__structures.jack.phase === "" && __structures.jack.legs === 1 && __structures.jack.air === __structures.S.air'), 'rig did not jack up');
    const can = await ev('(()=>{const l=__structures.st.legs[0];return l.group.position.y - __structures.st.dim.spudH})()');
    assert.ok(Math.abs(can + await ev('__structures.S.depth') + 2) < 0.01, `spud can not on the seabed: ${can}`);
    await val('canti', 18);
    assert.ok(Math.abs(await ev('__structures.st.cantilever.position.z') + 18) < 1e-6, 'cantilever did not skid');
    await pressAll('#cams button', 500);
    await ev("()=>[...document.querySelectorAll('#cams button')].find(b=>b.textContent==='Overview').click()");
    await pg.keyboard.press('h'); await sleep(4000);
    await shot('lab-structures.png');
    }
  } finally { await b.close(); s.srv.close(); }
  if (errs.length) { console.log(errs.slice(0, 20).join('\n')); process.exit(1); }
  console.log('lab OK');
}

main().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
