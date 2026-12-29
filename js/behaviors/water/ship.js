// Zachowanie „okręt na wodzie” (środowisko woda): ruch po powierzchni w płaszczyźnie (3 stopnie swobody: naprzód,
// w bok, obrót) i kołysanie na falach z WaterKit. Naprzód: ciąg śród (moc × sprawność / prędkość, ograniczony ciągiem
// na postoju), opór kadłuba ∝ v² dobrany tak, by przy pełnej mocy wyszła prędkość maksymalna; wstecz — część ciągu.
// Obrót: ster działa tym mocniej, im szybciej płynie woda wzdłuż kadłuba (promień cyrkulacji z def), z bezwładnością;
// dryf w bok tłumiony przez kadłub. Pion: przechył, przegłębienie i zanurzenie podążają (sprężyny z tłumieniem) za
// powierzchnią fal pod kadłubem (heightAt), na szybkości dziób unosi się, rufa siada. Mielizna: gdy punkt kadłuba jest
// na lądzie (isWater(x, z) = false) — opór gruntu zatrzymuje okręt. Bez przyklejania do brzegu: tylko siły.
// Układ: +z dziób, +x lewa burta, y = 0 wodnica. Liczby okrętu: def (np. shipDef z modelu albo wyliczone z info).
import { heightAt } from '../../envs/water/waterkit.js';
export const ENVIRONMENTS = ['water'];

// def: { mass (kg), power (W), vmax (m/s), turnR (m), length, beam, bow, stern (z dziobu i rufy na wodnicy) }
const WS = [0, 0, 0];   // wiatr w punkcie (bez alokacji)
export function createShip(def, { x = 0, z = 0, th = 0 } = {}) {
  const k = def.power * 0.6 / def.vmax ** 3, Tst = def.power * 0.6 / Math.max(3, def.vmax * 0.6), m = def.mass * 1.08;
  const s = { x, z, th, vf: 0, vs: 0, r: 0, throttle: 0, rudder: 0, heave: 0, pitch: 0, roll: 0, vh: 0, vp: 0, vr: 0, aground: false };
  const spring = (x, v, target, T, zeta, dt) => { const w = 2 * Math.PI / T, a = w * w * (target - x) - 2 * zeta * w * v; v += a * dt; return [x + v * dt, v]; };
  // c: { throttle −0,4..1, rudder −1..1 (dodatni: w prawo) }; water: powierzchnia wody w punkcie świata
  // (x, z) → m (scena: stage.waterAt) albo fale z WaterKit (waveSet), t: czas, isWater(x, z);
  // wind(x, y, z, out) — wiatr w punkcie (trąba wodna: napiera na nadbudówki, przechyla), bez — cisza
  function step(dt, c = {}, water = [], t = 0, isWater = () => true, wind = null) {
    if (!(dt > 0)) return s;   // krok zerowy (pierwsza klatka) albo zły — nic się nie zmienia (hamowanie mielizny dzieli przez dt)
    s.throttle += (Math.max(-0.4, Math.min(1, c.throttle ?? 0)) - s.throttle) * Math.min(1, dt / 10);   // turbiny przyspieszają powoli
    s.rudder += (Math.max(-1, Math.min(1, c.rudder ?? 0)) - s.rudder) * Math.min(1, dt / 1.5);       // płetwa sterowa wychyla się w ok. 1,5 s
    const v = s.vf, T = s.throttle >= 0 ? Math.min(Tst * s.throttle, def.power * 0.6 * s.throttle / Math.max(Math.abs(v), 3)) : Tst * 0.5 * s.throttle;
    let F = T - k * v * Math.abs(v) * (1 + 0.6 * Math.abs(s.rudder));   // wychylony ster i cyrkulacja hamują
    // mielizna: dziób, śródokręcie i rufa
    const cs = Math.cos(s.th), sn = Math.sin(s.th); let dry = 0;
    for (const zz of [def.bow * 0.9, 0, def.stern * 0.9]) if (!isWater(s.x + sn * zz, s.z + cs * zz)) dry++;
    s.aground = dry > 0;
    // opór gruntu: 1,2 /s na punkt kadłuba na lądzie (przy małej prędkości), najwyżej 3 m/s² — nie zależy od długości kroku
    if (dry) F -= Math.sign(v) * Math.min(Math.abs(v) * m * Math.min(1.2 * dry, 1 / dt), m * 3 * dry);
    s.vf += F / m * dt;
    // obrót: prędkość kątowa zadana przez ster (promień cyrkulacji), bezwładność ~ 6 s; dryf w bok tłumiony
    const rT = -s.rudder * v / def.turnR;
    s.r += (rT - s.r) * Math.min(1, dt / 6);
    s.th += s.r * dt;
    s.vs += (-s.vs * 0.5 + s.r * v * 0.08) * dt;
    if (dry) s.vs -= Math.sign(s.vs) * Math.min(Math.abs(s.vs) * Math.min(1.2 * dry, 1 / dt), 3 * dry) * dt;   // grunt trzyma także w bok
    const fx = Math.sin(s.th), fz = Math.cos(s.th), rx = -fz, rz = fx;
    // wiatr na burtę i nadbudówki (opór powietrza 0,5·ρ·Cd·A·|v|·v; pole: długość × ok. 0,1 długości wysokości, z dziobu
    // szerokość × ta wysokość); siła z boku przechyla okręt (moment na ramieniu połowy wysokości, wysokość metacentryczna ~0,08 B)
    let heel = 0;
    if (wind) {
      const Hs = 0.1 * def.length, W = wind(s.x, Hs, s.z, WS);
      const ax = W[0] - (fx * s.vf + rx * s.vs), az = W[2] - (fz * s.vf + rz * s.vs), am = Math.hypot(ax, az);
      if ((W[0] || W[2]) && am > 0.01) {
        const af = ax * fx + az * fz, as = ax * rx + az * rz, q = 0.5 * 1.225 * 1.1 * am;
        const Ff = q * def.beam * Hs * af, Fs = q * def.length * Hs * as;
        s.vf += Ff / m * dt; s.vs += Fs / m * dt;
        heel = Math.atan(Fs * Hs * 0.5 / (m * 9.81 * 0.08 * def.beam));
      }
    }
    s.x += (fx * s.vf + rx * s.vs) * dt; s.z += (fz * s.vf + rz * s.vs) * dt;
    // kołysanie: średnia i nachylenie fal pod kadłubem — w miejscu, w którym okręt jest (zz do dziobu, xx na lewą burtę)
    const under = (xx, zz) => { const x = s.x + Math.cos(s.th) * xx + Math.sin(s.th) * zz, z = s.z - Math.sin(s.th) * xx + Math.cos(s.th) * zz; return typeof water === 'function' ? water(x, z) : heightAt(water, x, z, t); };
    const L = def.length, B = def.beam, ZS = [-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.4].map(f => f * L);
    let sum = 0, sz = 0, szz = 0, szh = 0;
    for (const zz of ZS) { const h = under(0, zz); sum += h; sz += zz; szz += zz * zz; szh += zz * h; }
    const n = ZS.length, heaveT = sum / n, slope = (n * szh - sz * sum) / (n * szz - sz * sz);
    let rollT = 0; for (const zz of [-0.18 * L, 0, 0.18 * L]) rollT += under(B * 0.4, zz) - under(-B * 0.4, zz);
    const vk = v / 20;
    rollT = Math.atan(rollT / 3 / (B * 0.8)) * 1.4 + s.r * Math.abs(v) * 0.12 + Math.max(-0.6, Math.min(0.6, heel));   // na cyrkulacji okręt przechyla się na zewnątrz; wiatr z boku — od wiatru
    [s.heave, s.vh] = spring(s.heave, s.vh, heaveT - 0.25 * vk * vk, 5.5, 0.55, dt);
    [s.pitch, s.vp] = spring(s.pitch, s.vp, Math.atan(slope) + 0.006 * vk * vk, 4.8, 0.5, dt);
    [s.roll, s.vr] = spring(s.roll, s.vr, rollT, 8.5, 0.12, dt);
    return s;
  }
  return { state: s, step };
}
// liczby ruchu z opisu okrętu ShipKit (gdy model nie podaje własnych)
export function shipDef(model, extra = {}) {
  const L = model.length || 100, B = model.beam || 10, at = (k, d) => (model.lines && typeof model.lines[k] === 'number' && Number.isFinite(model.lines[k]) ? model.lines[k] : d);   // zero to też miejsce
  return Object.assign({ mass: 2.2e6, power: 40e6, vmax: 20, turnR: L * 3, length: L, beam: B, bow: at('zBow', L / 2), stern: at('zStern', -L / 2) }, extra);
}
