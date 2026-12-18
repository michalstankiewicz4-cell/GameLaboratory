// Laboratorium chemiczne — płonąca ciecz i wyrzut cieczy spod gorącej warstwy organicznej.
// Część laboratorium (chemistry.js): kontekst C (context.js) — nazwy innych części rozpakowane na początku,
// a te, które powstają później albo się zmieniają, jako C.nazwa; swoje udostępnia przez share.
import * as THREE from '../../../vendor/three/three.module.js';
import { FUELS, gasVolume, ORG } from '../../behaviors/land/chem/chem.js';
import { flameTex } from '../../render/chem/metal-pieces.js';
import { T, num } from '../building-materials/lang.js';
import { share } from './context.js';

export function createFire(C) {
  const { BURNER_POS, S, TOP, emit, lit, scene, status, vessels } = C;
  share(C, { ejectOil: () => ejectOil, fires: () => fires, ignite: () => ignite, oilSpray: () => oilSpray,
    stepFire: () => stepFire, stepSpatter: () => stepSpatter });

  /* ---------------- płonąca ciecz ---------------- */
  // Ciecz zapala się, gdy przy jej powierzchni stężenie par paliwa osiąga dolną granicę wybuchowości (etanol 3,3 %, heksan
  // 1,1 % obj.) i jest źródło ognia: płonące łuczywko w naczyniu, płonący metal w cieczy albo płomień palnika, do którego
  // sięga obłok par (promień, przy którym para wypływająca z naczynia rozcieńcza się w powietrzu do granicy wybuchowości:
  // r = √(Q / (π·u·LFL)), ruch powietrza u ≈ 0,2 m/s). Płomień pali pary z szybkością pożaru powierzchniowego; gaśnie,
  // gdy par jest za mało (rozcieńczenie wodą, wypalenie) albo brakuje tlenu (korek). Wysokość płomienia — wzór
  // Heskestada L = 0,235·Q^0,4 − 1,02·D (Q w kW).
  const fires = new Map();
  function fireVis(v) {
    let f = fires.get(v.id); if (f) return f;
    const mat = (o) => new THREE.SpriteMaterial({ map: flameTex(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: o });
    f = { a: new THREE.Sprite(mat(0.9)), b: new THREE.Sprite(mat(0.7)), light: new THREE.PointLight(0xffa040, 0, 1.2, 2) };
    for (const s of [f.a, f.b]) { s.renderOrder = 17; s.userData.doctorOk = 'clash'; s.userData.T = 1200; scene.add(s); } scene.add(f.light); fires.set(v.id, f); return f;
  }
  function ignite(v, src) {
    if (v.fire || v.reagent || v.stopper || v.cover) return false;
    const fv = v.mix.fuelVapour(); if (fv.x < fv.lfl) return false;
    v.fire = { t: 0, kW: 0 }; const k = Object.keys(fv.f)[0], F = FUELS[k];
    status(T(`Pary (${F.name}, ${num(fv.x * 100, 1)} % przy powierzchni — powyżej granicy wybuchowości ${num(F.lfl * 100, 1)} %) zapaliły się od: ${src}.`, `The vapour (${F.nameEn}, ${num(fv.x * 100, 1)} % at the surface — above the lower flammability limit ${num(F.lfl * 100, 1)} %) caught fire from: ${src}.`));
    return true;
  }
  function stepFire(v, cdt, dt) {
    // źródła ognia: płonący metal w cieczy, samozapłon (ciecz gorętsza od temperatury samozapłonu), palnik (obłok par
    // sięga płomienia)
    if (!v.fire && !v.reagent && v.mix.Vtot > 1e-6) {
      const fvA = v.mix.fuelVapour(), ait = Object.keys(fvA.f).map((k) => FUELS[k].ait).filter((t) => t != null);
      if (v.metals && v.metals.some((p) => p.burn)) ignite(v, T('płonący metal', 'burning metal'));
      else if (ait.length && v.mix.T >= Math.min(...ait)) ignite(v, T(`samozapłon (${num(v.mix.T, 0)} °C — powyżej temperatury samozapłonu ${Math.min(...ait)} °C)`, `autoignition (${num(v.mix.T, 0)} °C — above the autoignition temperature ${Math.min(...ait)} °C)`));
      else if (lit() && v.ev) {
        let nF = v.ev.vapE || 0; for (const k in v.ev.vapO || {}) if (ORG[k].fuel) nF += v.ev.vapO[k];
        const Qv = nF * gasVolume(1, v.mix.T), fv = v.mix.fuelVapour();
        if (Qv > 0 && fv.x >= fv.lfl) {
          const r = Math.sqrt(Qv / (Math.PI * 0.2 * fv.lfl)), mouth = new THREE.Vector3(0, v.g.rim.y, 0).applyQuaternion(v.quat).add(v.pos);
          const lum = Math.max(0, 1 - S.air / 0.35), H = 0.06 + S.gas * 0.06 + lum * 0.07, fy = Math.max(TOP + 0.1365, Math.min(TOP + 0.1365 + H, mouth.y));
          if (mouth.distanceTo(new THREE.Vector3(BURNER_POS.x, fy, BURNER_POS.z)) < r) ignite(v, T('płomień palnika', 'the burner flame'));
        }
      }
    }
    const f = fires.get(v.id);
    if (!v.fire) { if (f) { f.a.visible = f.b.visible = false; f.light.intensity = 0; } return; }
    const V = v.mix.Vtot / 1000, y = V > 0 ? v.g.yAt(V) : 0, D = 2 * v.g.rAt(Math.max(0.001, y));
    const H = v.head || { O2: 0.21 }, closed = !!v.stopper || !!v.cover, r = closed || H.O2 < 0.12 ? null : v.mix.burn(cdt, D);
    if (!r) { v.fire = null; status(closed ? T('Korek odciął dopływ powietrza — płomień zgasł.', 'The stopper cut off the air — the flame went out.') : T('Płomień zgasł — za mało par palnych nad cieczą.', 'The flame went out — too little flammable vapour above the liquid.')); if (f) { f.a.visible = f.b.visible = false; f.light.intensity = 0; } return; }
    v.fire.t += cdt; v.fire.kW = r.kW; v.fire.fuel = r.fuel;
    v.mix.total.CO2 += r.co2;   // spaliny uchodzą z naczynia
    if (v.cond || v.stopper) { const Vh = Math.max(2e-6, v.g.volMax - V), nAir = Vh / gasVolume(1, v.mix.T); H.O2 = Math.max(0, H.O2 - r.o2 / nAir); }
    const g = fireVis(v), F = FUELS[r.fuel], Lh = Math.max(0.02, Math.min(0.5, 0.235 * Math.max(0.001, r.kW) ** 0.4 - 1.02 * D)), t = C.simT;
    const surf = new THREE.Vector3(0, v.g.y0 + y, 0).applyQuaternion(v.quat).add(v.pos), fl = 1 + 0.12 * Math.sin(t * 19 + v.id) + 0.08 * Math.sin(t * 31);
    // płomień alkoholu: blady, niebieski, prawie niewidoczny w świetle dnia; heksan — żółty, świecący (sadza)
    const eth = r.fuel === 'EtOH';
    g.a.visible = g.b.visible = true; g.a.material.color.setRGB(...F.flame.map((c) => c * (eth ? 0.45 : 2.2)));
    g.a.scale.set(D * 0.95, Lh * 1.3 * fl, 1); g.a.position.copy(surf).add(new THREE.Vector3(0, Lh * 0.55 * fl, 0));
    g.b.material.color.setRGB(...(eth ? [0.12, 0.2, 0.7] : [1.2, 0.9, 0.5])); g.b.scale.set(D * 0.55, Lh * 0.55, 1); g.b.position.copy(surf).add(new THREE.Vector3(0, Lh * 0.3, 0));
    g.light.position.copy(surf).add(new THREE.Vector3(0, Lh * 0.5, 0)); g.light.color.setRGB(...F.flame); g.light.intensity = (eth ? 0.03 : 0.8) * Math.min(3, r.kW) * fl;
  }

  /* ---------------- wyrzut cieczy (woda pod gorącą warstwą organiczną) ---------------- */
  // Ciecz wyrzucona z naczynia (chem.js: piana z pary i oleju nie mieści się w naczyniu) leci kroplami po rzutach
  // (g = 9,81 m/s²; prędkość wylotu 1,5–6 m/s, rośnie z ilością wyrzuconej cieczy — szacunek obrazu); gorący olej powyżej temperatury zapłonu
  // zapala się w powietrzu od płomienia (palnik, płonące naczynie) — kula ognia: chmura kropel spala się w ok. 1 s
  const oilSpray = { n: 400, pos: new Float32Array(1200), vel: new Float32Array(1200), life: new Float32Array(400), i: 0 };
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(oilSpray.pos, 3)); oilSpray.pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe8c770, size: 0.004, transparent: true, opacity: 0.9, depthWrite: false })); oilSpray.pts.frustumCulled = false; oilSpray.pts.userData.doctorOk = 'clash'; scene.add(oilSpray.pts); oilSpray.pts.visible = false; for (let i = 0; i < 400; i++) oilSpray.pos[i * 3 + 1] = -10; }
  const balls = [];
  function ejectOil(v, out) {
    const mouth = new THREE.Vector3(0, v.g.rim.y, 0).applyQuaternion(v.quat).add(v.pos), r = v.g.rim.r, vel = Math.min(6, 1.5 + out.V * 60);
    const nd = Math.min(160, 20 + Math.round(out.V * 4000));
    for (let k = 0; k < nd; k++) { const i = oilSpray.i = (oilSpray.i + 1) % oilSpray.n, a = Math.random() * 6.283, sp = vel * (0.4 + Math.random() * 0.6); oilSpray.pos.set([mouth.x + Math.cos(a) * r * Math.random(), mouth.y, mouth.z + Math.sin(a) * r * Math.random()], i * 3); oilSpray.vel.set([Math.cos(a) * sp * 0.35, sp, Math.sin(a) * sp * 0.35], i * 3); oilSpray.life[i] = 1.5 + Math.random(); }
    oilSpray.pts.visible = true;
    let fuel = null; for (const k in out.n) { const F = FUELS[ORG[k] && ORG[k].fuel]; if (F && (F.fp == null || out.T >= F.fp)) fuel = F; }
    const flame = lit() || v.fire || vessels.some((o) => o.fire);
    if (fuel && flame) { const kg = Object.entries(out.n).reduce((a, [k, n]) => a + n * ORG[k].M, 0); for (const k in out.n) { const F = FUELS[ORG[k] && ORG[k].fuel]; if (F) emit(v, 'CO2', out.n[k] * F.co2); } balls.push({ p: mouth.clone().add(new THREE.Vector3(0, 0.15, 0)), t: 0, kg, vis: fireVis({ id: 'ball' + (balls.length % 3) }) });
      status(T(`Woda pod gorącym olejem zamieniła się w parę i wyrzuciła ${num(out.V * 1000, 0)} ml oleju — krople zapaliły się w powietrzu (kula ognia). Płonącego oleju nie gasi się wodą.`, `Water under the hot oil flashed to steam and threw out ${num(out.V * 1000, 0)} ml of oil — the droplets caught fire in the air (fireball). Never put water on burning oil.`)); }
    else if (out.V > 5e-4) status(T(`Woda pod gorącą warstwą (${num(out.T, 0)} °C) zamieniła się w parę — wyrzuciła ${num(out.V * 1000, 0)} ml cieczy z naczynia.`, `Water under the hot layer (${num(out.T, 0)} °C) flashed to steam — it threw ${num(out.V * 1000, 0)} ml of liquid out of the vessel.`));
  }
  function stepSpatter(dt) {
    if (oilSpray.pts.visible) { let any = false; for (let i = 0; i < oilSpray.n; i++) { if (oilSpray.life[i] <= 0) continue; any = true; oilSpray.life[i] -= dt; oilSpray.vel[i * 3 + 1] -= 9.81 * dt; for (let a = 0; a < 3; a++) oilSpray.pos[i * 3 + a] += oilSpray.vel[i * 3 + a] * dt; if (oilSpray.pos[i * 3 + 1] < TOP) { oilSpray.pos[i * 3 + 1] = TOP + 0.001; oilSpray.vel.fill(0, i * 3, i * 3 + 3); } if (oilSpray.life[i] <= 0) oilSpray.pos[i * 3 + 1] = -10; } oilSpray.pts.geometry.attributes.position.needsUpdate = true; if (!any) oilSpray.pts.visible = false; }
    for (let j = balls.length - 1; j >= 0; j--) { const b = balls[j]; b.t += dt; const k = b.t / 1.2, s = Math.min(1.2, 0.35 + Math.cbrt(b.kg) * 2.2) * (0.6 + k);
      b.vis.a.visible = b.vis.b.visible = k < 1; b.vis.a.material.color.setRGB(2.2, 1.2, 0.45); b.vis.a.scale.set(s, s * 1.3, 1); b.vis.a.position.copy(b.p).add(new THREE.Vector3(0, b.t * 0.3, 0)); b.vis.b.scale.set(s * 0.6, s * 0.7, 1); b.vis.b.position.copy(b.vis.a.position); b.vis.a.material.opacity = 0.9 * (1 - k);
      b.vis.light.position.copy(b.vis.a.position); b.vis.light.intensity = 6 * (1 - k);
      if (k >= 1) { b.vis.a.visible = b.vis.b.visible = false; b.vis.light.intensity = 0; balls.splice(j, 1); } }
  }
}
