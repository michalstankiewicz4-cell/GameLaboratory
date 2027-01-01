// Próby błędów znalezionych w przeglądzie całego kodu (2027-01-01): kod połknięty przez komentarz, łatki shaderów,
// które nic nie zmieniały, bo fragment był już rozwinięty albo dopiero miał być wczytany. Każda na kodzie sprzed
// naprawy (0.242.0) wykazuje błąd; R-05 pilnuje, że łatki pasują po każdej aktualizacji Three.js. R-06 — oddech
// gadów: był liczony, ale nie ruszał niczym (0.247.0).
export default async function tests(env) {
  const { imp, THREE } = env;
  const has = (g, x, z, r = 3) => { let n = 0; g.updateMatrixWorld(true); const v = new THREE.Vector3(); g.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 7) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (Math.hypot(v.x - x, v.z - z) < r) n++; } }); return n; };
  const compile = (m) => { const S = THREE.ShaderLib.physical, sh = { uniforms: {}, vertexShader: S.vertexShader, fragmentShader: S.fragmentShader }; m.onBeforeCompile(sh, null); return sh.fragmentShader; };
  return [
    { id: 'R-01', name: 'platforma SUPER 300: każda noga ma swoją maszynownię podnoszenia', async run(t) {
      const { build, DIM } = await imp('js/models/structures/offshore/super300.js'), k = build({ detail: 0.3 }); let jh = null;
      (k.group || k).traverse((o) => { if (o.name === 'jack houses') jh = o; }); t.ok(jh, 'jest część „jack houses”');
      for (const [x, z] of DIM.legs) { const n = has(jh, x, z, DIM.legW); t.ok(n > 0, `noga (${x.toFixed(0)}; ${z.toFixed(0)}): ${n} punktów maszynowni`); }
    } },
    { id: 'R-02', name: 'monitor na stojaku ma ramię między słupkiem a ekranem', async run(t) {
      const { monitor } = await imp('js/models/mech/video/monitor.js'), g = monitor({ stand: 'floor', Hc: 1.2 }); let ok = false;
      g.traverse((o) => { const p = o.geometry && o.geometry.parameters; if (p && p.width === 0.08 && p.height === 0.06) ok = true; }); t.ok(ok, `ramię ${ok ? 'jest' : 'brak'}`);
    } },
    { id: 'R-03', name: 'rany na skórze i łuskach z reliefem zmieniają szorstkość, metaliczność i normalne', async run(t) {
      const { makeSurface } = await imp('js/render/skin/skinkit.js');
      for (const kind of ['skin', 'scales', 'feathers']) { const s = makeSurface({ kind, relief: 'relief', wounds: 0.8, blood: 0.5 }, { res: 32 }), d = s.dress(new THREE.SphereGeometry(0.1, 8, 6)); let m = null; d.object.traverse((o) => { if (o.material) m = m || o.material; });
        const f = compile(m); t.ok(/roughnessFactor = mix\(roughnessFactor, injR/.test(f) && /metalnessFactor \*= 1\.0 - texture2D\(tInj/.test(f) && /injN = texture2D\(tInjN/.test(f), `${kind}: szorstkość, metaliczność i normalne ran w shaderze`); d.dispose(); s.dispose(); }
    } },
    { id: 'R-04', name: 'ciecz dwuwarstwowa: przepuszczalność i barwa dolnej warstwy trafiają do shadera', async run(t) {
      const { liquidMaterials } = await imp('js/render/chem/vessel-liquid.js'), f = compile(liquidMaterials().side);
      t.ok(f.includes('mix(transmission, lqTrB, lqM)') && f.includes('mix(attenuationColor, lqAttB, lqM)'), 'transmisja i pochłanianie mieszane z dolną warstwą');
    } },
    { id: 'R-05', name: 'łatki oświetlenia pasują do fragmentów Three.js: przeświecanie, miękkie cienie słońca i lamp', async run(t) {
      const { translucent } = await imp('js/render/translucency.js'), S = await imp('js/render/shadows.js'); const f = compile(translucent(new THREE.MeshPhysicalMaterial()));
      t.ok(f.includes('uTranslOn > 0.0'), 'przeświecanie dołożone do światła bezpośredniego'); t.ok(S.SOFT_SHADOWS_READY, 'miękki cień słońca'); t.ok(S.LAMP_SHADOWS_READY, 'miękki cień lamp');
    } },
    { id: 'R-06', name: 'jaszczurka i kameleon oddychają: boki rozchylają się o objętość jednego oddechu, w biegu oddech zanika', async run(t) {
      await imp('js/models/life/creatures/sand-lizard.js'); await imp('js/models/life/creatures/chameleon.js'); await imp('js/models/life/move/herp.js'); const LK = globalThis.window.LifeKit;
      for (const id of ['sand-lizard', 'chameleon']) {
        const c = LK.build(id, { seed: 1 }), go = (act, speed) => { let lo = 0; for (let i = 0; i < 300; i++) { LK.MOVES.herp.animate(c, i / 30, 1 / 30, { act, speed, curv: 0 }); if (i > 120) lo = Math.min(lo, c.breath.uniform.value); } return -lo; };
        const rest = go('idle', 0); t.ok(rest > 0.01 && rest < 0.04 && Math.abs(rest / c.breath.amp - 1) < 0.05, `${id}: boki rozchylają się o ${(rest * 100).toFixed(1)}%`);
        if (id === 'sand-lizard') t.ok(go('run', 0.6) < rest * 0.05, 'zwinka w biegu nie oddycha');
      }
    } },
    { id: 'R-07', name: 'mysz przy złapanym kursorze: fałszywy skok przeglądarki odpada, prawdziwy szybki ruch przechodzi', async run(t) {
      const { jumpFilter } = await imp('js/core/mouse-look.js'), play = (list) => { const f = jumpFilter(); let ms = 1000, x = 0; for (const d of list) { ms += 8; if (f.real(d, 0, ms)) x += d; } return x; };
      const slow = Array(20).fill(3); t.ok(play([...slow, 240, ...slow]) === 120, 'skok o 240 px w spokojnym ruchu nie obraca'); t.ok(play([...slow, 400, -400, ...slow]) === 120, 'skok i powrót też nie');
      const flick = [5, 15, 40, 80, 120, 120, 80, 30, 8]; t.ok(play(flick) === 498, 'szybki obrót przechodzi w całości'); t.ok(play(Array(12).fill(90)) >= 900, 'nagły, długi ruch gubi najwyżej dwie próbki');
    } },
    { id: 'R-08', name: 'jesienią każdy gatunek ma swoją barwę: liście brzozy i borówki to osobne shadery', async run(t) {
      globalThis.ImageData ??= class { constructor(w, h) { Object.assign(this, { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }); } };   // node nie ma ImageData
      const { plantMaterials, windUniforms, SPECIES } = await imp('js/models/plants/plantkit.js'), wu = windUniforms(), seen = new Map();
      for (const id of Object.keys(SPECIES).filter((k) => SPECIES[k].deciduous)) { const m = plantMaterials(id, wu).leaf, sh = compile(m), key = m.customProgramCacheKey(), was = seen.get(key); if (was && was.sh !== sh) t.ok(false, `${id} i ${was.id}: różne barwy, ten sam shader`); seen.set(key, { id, sh }); }
      t.ok(seen.size > 5, `${seen.size} shaderów liści`);
    } },
  ];
}
