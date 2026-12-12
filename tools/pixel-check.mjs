#!/usr/bin/env node
// Sprawdzenie Pixel Studio bez okna (labs/pixel.html), Playwright + SwiftShader.
// Każdy temat 3D, każdy generator i każdy przykładowy sprite powstaje w kilku wielkościach; każdy wynik musi mieć
// nieprzezroczyste piksele, żadnych półprzezroczystych, rozsądną liczbę kolorów i raport Pixel Doctora. Eksport GIF
// i PNG jest kodowany, a ich sygnatury sprawdzane; tryb Rysuj przechodzi próbę (kreska ołówkiem, wypełnienie,
// cofnięcie, tekst tam i z powrotem, Edytuj w Rysuj). Generator zombie rysuje zombie realistycznie i w pixel arcie
// (twarda przezroczystość, stopy na linii zaczepienia), metadane arkusza idą za prostokątami Unity od lewego dołu,
// a ZIP jest poprawny. Zrzuty do tools/out/pixel-*.png. Kod 1 przy błędach strony albo nieudanym sprawdzeniu.
//   node tools/pixel-check.mjs
// Funkcje dla strony są tekstem i idą wyrażeniem przez protokół przeglądarki (nie eval w stronie); na warunki czeka
// Node (hold).
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, serve, launch, sleep, hold } from './shared/headless.mjs';

const OUT = join(ROOT, 'tools', 'out'); mkdirSync(OUT, { recursive: true });
const STATS = `()=>{const fr=__pixel.frames;let op=0,semi=0;const cols=new Set();
for(const f of fr)for(let i=0;i<f.data.length;i+=4){const a=f.data[i+3];if(a===255){op++;cols.add((f.data[i]<<16)|(f.data[i+1]<<8)|f.data[i+2]);}else if(a)semi++;}
return {n:fr.length,w:fr[0].w,h:fr[0].h,op,semi,cols:cols.size,score:window.__pixelDoctor&&window.__pixelDoctor.score,status:document.getElementById('status').textContent};}`;
let pg;
const FN = /^\s*(async\s*)?\((\[[^\]]*\]|[\w$,\s]*)\)\s*=>/;   // tekst funkcji strzałkowej (nie wyrażenie w nawiasie)
const ev = (fn, arg) => pg.evaluate(FN.test(fn) ? `(${fn})(${arg === undefined ? '' : JSON.stringify(arg)})` : fn);
async function until(expr, ms) { if (!(await hold(() => ev(expr), ms))) throw new Error('timeout: ' + expr); }
const settle = () => until("!/rendering/.test(document.getElementById('status').textContent)", 300000);
const options = (id) => ev(`()=>[...document.getElementById('${id}').options].map(o=>o.value)`);
const pick = (id, v) => ev(`(v)=>{const e=document.getElementById('${id}');e.value=v;e.dispatchEvent(new Event('change'))}`, v);
const shot = (name, more = {}) => pg.screenshot({ path: join(OUT, name), ...more });

async function main() {
  const errs = [], fails = [];
  const { srv, base } = await serve(), br = await launch();
  try {
    pg = await br.newPage({ viewport: { width: 1400, height: 860 } });
    pg.on('pageerror', (e) => errs.push('pageerror ' + e.message + ' ' + String(e.stack || '').slice(0, 400)));
    pg.on('console', (m) => { if (m.type() === 'error') errs.push('error ' + m.text()); });
    await pg.goto(base + 'labs/pixel.html');
    await ev('()=>localStorage.clear()'); await pg.reload();
    await until('!!window.__pixel', 120000); await settle();
    const check = (label, st, minOp = 12) => {
      const ok = st.op >= minOp && st.semi === 0 && st.cols >= 2 && st.cols <= 64 && st.score != null;
      console.log(ok ? 'ok  ' : 'FAIL', label, JSON.stringify(st));
      if (!ok) fails.push(label);
    };
    // tematy 3D
    for (const s of await options('sub')) {
      await pick('sub', s); await pick('frames', '2');
      await settle(); check('3d ' + s, await ev(STATS));
      await shot(`pixel-3d-${s}.png`);
    }
    // wielkości na jednym temacie, każda paleta
    for (const n of [16, 32, 96]) {
      await ev("(n)=>{const e=document.getElementById('w');e.value=n;document.getElementById('h').value=n;__pixel.S.h=n;e.dispatchEvent(new Event('change'))}", n);
      await settle(); const st = await ev(STATS); check(`3d size ${n}`, st, 4);
      if (st.w !== n) fails.push(`size ${n} gave ${st.w}`);
    }
    for (const p of await options('palette')) {
      await pick('palette', p); await settle(); const st = await ev(STATS);
      if (p === 'free') st.cols = Math.min(st.cols, 64);
      check('palette ' + p, st, 4);
    }
    await pick('palette', 'auto');
    await ev("()=>{const e=document.getElementById('w');e.value=48;document.getElementById('h').value=48;__pixel.S.h=48;e.dispatchEvent(new Event('change'))}");
    // generatory
    await ev("()=>__pixel.setMode('gen')"); await settle();
    for (const g of await options('gen')) {
      await pick('gen', g); await settle(); check('gen ' + g, await ev(STATS));
      await shot(`pixel-gen-${g}.png`);
    }
    // eksport: bajty GIF i PNG
    const gif = await ev('()=>{const u=__pixel.encodeGIF(__pixel.frames,{delay:100,scale:2});return [String.fromCharCode(...u.slice(0,6)),u.length,u[u.length-1]]}');
    console.log('gif', JSON.stringify(gif));
    if (gif[0] !== 'GIF89a' || gif[2] !== 0x3B) fails.push('gif bytes');
    const png = await ev(`async()=>{const {toCanvas}=await import('../js/render/pixel/core.js');const c=toCanvas(__pixel.frames[0],4);
      const b=await new Promise(r=>c.toBlob(r,'image/png'));const u=new Uint8Array(await b.arrayBuffer());return [Array.from(u.slice(0,8)).join(','),c.width,(await createImageBitmap(b)).width]}`);
    console.log('png', JSON.stringify(png));
    if (png[0] !== '137,80,78,71,13,10,26,10' || png[2] !== png[1]) fails.push('png bytes');   // pełna sygnatura PNG i obraz, który się dekoduje
    for (const [btn, ext, what] of [['#gif', '.gif', 'gif download'], ['#sheet', '.png', 'sheet download']]) {
      const [d] = await Promise.all([pg.waitForEvent('download'), pg.click(btn)]);
      if (!d.suggestedFilename().endsWith(ext)) fails.push(what);
    }
    // hybryda: Edytuj w Rysuj, potem rysowanie
    await pg.click('#toDraw'); await sleep(500);
    const SUM = '()=>{const f=__pixel.frames[__pixel.shown];let h=0;for(let i=0;i<f.data.length;i++)h=(h*31+f.data[i])>>>0;return h}';
    const n0 = await ev(SUM);
    const box = await pg.locator('#stage').boundingBox();
    await pg.mouse.move(box.x + 3, box.y + 3); await pg.mouse.down(); await pg.mouse.move(box.x + box.width * 0.3, box.y + 6, { steps: 8 }); await pg.mouse.up();
    const n1 = await ev(SUM); console.log('draw stroke', n0, '->', n1);
    if (n1 === n0) fails.push('pencil');
    await pg.keyboard.press('Control+z'); const n2 = await ev(SUM);
    if (n2 !== n0) fails.push(`undo ${n2} != ${n0}`);
    for (const k of await options('sample')) {
      await pg.selectOption('#sample', k); await pg.click('#loadSample'); check('sprite ' + k, await ev(STATS), 8);
      await pg.click('#textOut'); const t1 = await pg.inputValue('#text'); await pg.click('#textIn'); await pg.click('#textOut');
      if (await pg.inputValue('#text') !== t1) fails.push('text round trip ' + k);
    }
    await shot('pixel-draw.png');
    // poprawki Doktora
    const nfix = await ev("()=>{const b=[...document.querySelectorAll('#findings button')].filter(x=>x.textContent==='Fix');b.forEach(x=>x.click());return b.length}");
    console.log('doctor fixes clicked', nfix);
    // ustawienia: kopia, zmiana, wklejenie kopii z powrotem
    await ev("()=>__pixel.setMode('3d')"); await settle();
    await pg.click('#setCopy'); const txt = await pg.inputValue('#setText');
    const yaw0 = JSON.parse(txt).yaw;
    await ev("()=>{const e=document.getElementById('yaw');e.value=-90;e.dispatchEvent(new Event('input'))}");
    await pg.fill('#setText', txt); await pg.click('#setApply'); await until('!!window.__pixel', 120000); await settle();
    if (await ev('__pixel.S.yaw') !== yaw0) fails.push('settings apply');
    // wąskie okna: okna osiągalne (szeroko — panele po obu stronach, ui/shell/windows.js; telefon — szuflada na dole),
    // bez przewijania w bok
    for (const vw of [1024, 390]) {
      await pg.setViewportSize({ width: vw, height: 844 }); await sleep(500);
      const lay = await ev("()=>{const w=(q)=>{const e=document.querySelector(q);return e&&!e.hidden?e.getBoundingClientRect().width:0};return {sw:document.documentElement.scrollWidth,l:w('.labDock.left'),r:w('.labDock.right'),drawer:w('.labDrawer'),narrow:document.body.classList.contains('lmNarrow'),st:document.getElementById('stage').getBoundingClientRect().width}}");
      console.log('layout', vw, JSON.stringify(lay));
      const reach = vw > 640 ? lay.l >= 200 && lay.r >= 200 : lay.narrow && lay.drawer >= vw - 1;
      if (lay.sw > vw || !reach || lay.st > vw) fails.push(`layout ${vw}`);
      await shot(`pixel-narrow-${vw}.png`, { fullPage: true });
    }
    // Generator zombie: zombie się rysuje (realistycznie i w pixel arcie), metadane arkusza zgodne z układem Unity,
    // ZIP jest ZIP-em, a skrypt cięcia jest na miejscu.
    // mały pierwszy rysunek (ta sama domena co studio): domyślne 12 × 512² blokuje SwiftShader na minuty
    await ev(`()=>localStorage.setItem('gameLab.zombies.v1', JSON.stringify({S:{frame:256,frames:2,cols:2,engine:'cpu'}}))`);
    await pg.goto(base + 'labs/zombies.html', { timeout: 600000 });
    // nic nie rysuje się samo: strona czeka z Rozpocznij
    await until("!!(window.__zombies && document.getElementById('loader').classList.contains('idle'))", 120000);
    if (await ev('__zombies.frames.length') !== 0) throw new Error('rendered by itself');
    await pg.click('#start');
    await until('!!(window.__zombies && window.__zombies.frames.length > 0)', 1200000);
    const zr = await ev(`async()=>{const Z=__zombies;Object.assign(Z.S,{frame:256,frames:2,cols:2,style:'real'});const out={};
      for (const st of ['real','pixel','gpu']) { Z.S.style=st==='gpu'?'real':st; Z.S.engine=st==='gpu'?'gpu':'cpu'; Z.S.px=64; const fr=await Z.make(0,'shamble'); let op=0,semi=0,low=1e9;
        for (const f of fr) for (let y=0;y<f.h;y++) for (let x=0;x<f.w;x++){const a=f.data[(y*f.w+x)*4+3]; if(a===255){op++;low=Math.min(low,f.h-1-y);} else if(a) semi++;}
        out[st]={n:fr.length,w:fr[0].w,op,semi,feet:low}; }
      const m=Z.meta('t',12,0,'shamble'); out.meta=[m.width,m.height,m.sprites[0].y,m.sprites[6].y,m.pivot.y];
      const z=Z.zip([{name:'a.txt',data:'hi'}]); out.zip=[z[0],z[1],z[2],z[3]]; const e=z.length-22; out.eocd=[z[e],z[e+1],z[e+2],z[e+3],z[e+10]|(z[e+11]<<8)]; out.cs=Z.SLICER.includes('SpriteMetaData'); return out;}`);
    console.log('zombies', JSON.stringify(zr));
    // karta ładowania widoczna, póki klatki się rysują, i znika, gdy są gotowe
    if (Math.abs(zr.gpu.op - zr.real.op) > zr.real.op * 0.08) fails.push('zombie GPU and CPU differ');
    await pick('anim', 'idle');
    await until("document.getElementById('loader').classList.contains('idle') && /changed/.test(document.getElementById('loaderTxt').textContent)", 60000);
    await pg.click('#startIn');
    await until("document.getElementById('loader').hidden", 900000);
    for (const st of ['real', 'pixel', 'gpu']) {
      const r = zr[st];
      if (r.n !== 2 || r.w !== 256 || r.op < 2000 || r.semi !== 0 || r.feet > 12) fails.push('zombie ' + st);
    }
    if (JSON.stringify(zr.meta.slice(0, 4)) !== JSON.stringify([512, 1536, 1280, 512])) fails.push('zombie sheet layout ' + JSON.stringify(zr.meta));   // 2 kolumny po 256: klatka 0 w lewym górnym rogu
    // ZIP: nagłówek pliku i koniec katalogu centralnego (PK\x05\x06) z liczbą plików 1 — archiwum całe, nie ucięte
    if (JSON.stringify(zr.zip) !== JSON.stringify([80, 75, 3, 4]) || JSON.stringify(zr.eocd) !== JSON.stringify([80, 75, 5, 6, 1]) || !zr.cs) fails.push('zombie zip/slicer');
    // Przywróć domyślne: zapisane ustawienia znikają, wracają domyślne
    await pg.click('#resetAll'); await until("!!(window.__zombies && document.getElementById('loader').classList.contains('idle'))", 120000);
    const rs = await ev('[__zombies.S.style, __zombies.S.engine, __zombies.S.frame, __zombies.Z.seed]');
    console.log('reset', JSON.stringify(rs));
    if (JSON.stringify(rs) !== JSON.stringify(['pixel', 'gpu', 512, 17])) fails.push('reset to default ' + JSON.stringify(rs));
    await shot('pixel-zombies.png');
  } finally { await br.close(); srv.close(); }
  for (const e of errs) console.log('ERR', e);
  if (errs.length || fails.length) { console.log('FAILED', JSON.stringify(fails)); process.exit(1); }
  console.log('pixel OK');
}

main().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
