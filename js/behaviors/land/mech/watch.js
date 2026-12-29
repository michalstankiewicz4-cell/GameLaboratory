// Zegarek mechaniczny (ETA/Unitas 6497-1) — fizyka całego mechanizmu (środowisko ląd): sprężyna napędowa w bębnie,
// przekładnia chodu z wychwytem kotwicowym i balansem (js/behaviors/land/mech/lever-escapement.js), naciąg koronką przez
// koło koronowe i koło naciągowe z zapadką, przekładnia wskazań. Moment sprężyny idzie przez przekładnię (sprawność
// zazębień) na koło wychwytowe; koło stoi albo rusza tylko wtedy, gdy wychwyt je puści, a sprężyna rozwija się o tyle,
// o ile obróciło się koło (bęben 1 : 4400). Koła przekładni nie mają własnej dynamiki — zredukowane na oś koła
// wychwytowego (bezwładność, moment), ich kąty wynikają z kąta koła wychwytowego i zazębień.
//
//   const w = createWatch({ G, layout, J: { escape, fork, balance, train }, time })
//   w.step(dt)               — krok fizyki (s)
//   w.windCrown(turns)       — obrót koronki (obroty; naciąg tylko w jedną stronę, zapadka trzyma, pełny naciąg blokuje)
//   w.pullCrown('wind' | 'set') — położenie koronki: wciśnięta (naciąg) albo wyciągnięta (nastawianie wskazówek)
//   w.setHands(turns)        — obrót wyciągniętą koronką: sprzęgiełko → koło nastawcze → pośrednie → koło zmianowe →
//                              ćwiertnik, który obraca się na osi koła środkowego z tarciem (przekładnia chodu idzie
//                              dalej — 6497 nie zatrzymuje balansu przy nastawianiu)
//   w.angles() → { escape, fork, balance, fourth, third, centre, barrel, arbor, ratchet, crownWheel, cannon, minuteWheel,
//                  hourWheel, settingWheel, interSetting, hour, minute, second, stem }   (rad, układ płyty: + przeciwnie
//                  do zegara patrząc od mostków, czyli zgodnie z zegarem od tarczy)
//   w.state → { wind, windFrac, Mbarrel, Te, ampl, period, rate, beats, contact, reserveH, stopped }
// Naciąg (wind) — obroty, o które sprężyna jest zwinięta względem stanu luźnego (moment idealnej spirali k·2π·wind):
// od 0 (rozwinięta, moment zero — zegarek stoi) do pełnego naciągu MAINSPRING.W0 + Wmax; kiedy przy małym naciągu
// zegarek stanie, wynika z wychwytu (za mała amplituda), nie z progu.
export const ENV = ['land'];
import { createLeverEscapement } from './lever-escapement.js';
import { WHEELS, MAINSPRING, MESH_EFF, BALANCE, MOVEMENT, RATIO } from '../../../models/watch/data.js';

const TAU = Math.PI * 2;
// zazębienie dwóch kół o osiach A, B (zęby za, zb; ząb 0 przy kącie 0 w górę — jak koła ClockKit): kąt koła b z kąta
// koła a tak, by ząb a na kierunku ψ trafiał we wrąb b (ten sam wzór co w zegarze laboratorium mechaniki)
export const meshFollow = (za, zb, A, B) => { const psi = Math.atan2(-(B[0] - A[0]), B[1] - A[1]), k = za / zb; return (ta) => -k * (ta - psi) + psi + Math.PI + Math.PI / zb; };

export function createWatch({ G, layout: L, frame: F, J, time = null, wind = null } = {}) {
  if (!G || !L || !F || !J) throw new Error('createWatch: G, layout, frame and J are required');
  for (const k of ['escape', 'fork', 'balance']) if (!(J[k] > 0) || !Number.isFinite(J[k])) throw new Error(`createWatch: J.${k} must be a positive number`);
  if (time != null && !Number.isFinite(time)) throw new Error('createWatch: time must be a finite number of seconds from 12:00');
  const W = WHEELS;
  // bezwładność przekładni zredukowana na oś koła wychwytowego: J_i / (przełożenie do koła wychwytowego)²
  const toEsc = { fourth: W.fourth.z / W.escape.zp, third: (W.third.z / W.fourth.zp) * (W.fourth.z / W.escape.zp), centre: RATIO.escape, barrel: RATIO.escape / RATIO.barrel };
  let Je = J.escape; for (const [k, r] of Object.entries(toEsc)) if (J.train && J.train[k] > 0) Je += J.train[k] / (r * r);
  // sprężyna włosowa: sztywność z częstotliwości balansu (2,5 Hz) i jego bezwładności z modelu
  const w0 = TAU * MOVEMENT.hz, k = J.balance * w0 * w0;
  const esc = createLeverEscapement(G, { Je, Jp: J.fork, Jb: J.balance, k, Q: BALANCE.Q });
  const FULL = MAINSPRING.W0 + MAINSPRING.Wmax;   // pełny naciąg (obroty)
  const kS = MAINSPRING.k, eff = MESH_EFF ** 4, barrelPerEsc = RATIO.barrel / RATIO.escape;   // bęben : koło wychwytowe = 1 : 4400
  const zWP = 16, crownToArbor = zWP / W.ratchet.z;   // zębnik naciągu 16 zębów (przyjęte) → koło koronowe → koło naciągowe 56
  // nastawianie: zęby czołowe sprzęgiełka (16, przyjęte) → koła nastawcze (pośrednie, nie zmieniają przełożenia) → koło
  // zmianowe 36 → ćwiertnik 12: obrót koronki = 16/12 obrotu wskazówki minutowej
  const zSP = 16, crownToCannon = zSP / W.cannon.z;
  const st = {
    wind: wind == null ? FULL : Math.max(0, Math.min(FULL, +wind || 0)), arbor: 0, crown: 0, crownPos: 'wind', slip: 0,
    theta0: esc.state.theta, Mbarrel: 0, Te: 0, ampl: 0, period: null, rate: null, beats: 0, contact: null, reserveH: 0, stopped: false, t: 0,
  };
  // nastawienie wskazówek (czas początkowy, s od 12:00) — wskazówki przekładni wskazań obracają się od tego położenia
  const now = time == null ? (() => { const d = new Date(); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds(); })() : time;
  const t0 = ((now % 43200) + 43200) % 43200;
  // kąty kół z kąta koła wychwytowego (kolejne zazębienia; zębnik na osi koła — ten sam kąt co jego koło)
  const E = F.E, psi = F.psi;
  const fFourth = meshFollow(W.escape.zp, W.fourth.z, E, L.fourth), fThird = meshFollow(W.fourth.zp, W.third.z, L.fourth, L.third);
  const fCentre = meshFollow(W.third.zp, W.centre.z, L.third, L.centre), fBarrel = meshFollow(W.centre.zp, W.barrel.z, L.centre, L.barrel);
  const fMinute = meshFollow(W.cannon.z, W.minute.z, L.centre, L.minuteWheel), fHour = meshFollow(W.minute.zp, W.hour.z, L.minuteWheel, L.centre);
  const fCrown = meshFollow(W.ratchet.z, W.crown.z, L.barrel, L.crownWheel), fSet = meshFollow(W.minute.z, W.setting.z, L.minuteWheel, L.settingWheel);
  const fInter = meshFollow(W.setting.z, 14, L.settingWheel, [L.settingWheel[0] + 3.4e-3, L.settingWheel[1] + 1.6e-3]);
  const base = (() => { const e = psi + esc.state.theta, f4 = fFourth(e), f3 = fThird(f4), c = fCentre(f3); return { f4, c, h: fHour(fMinute(c)) }; })();
  const torque = () => kS * TAU * st.wind;
  let lastTheta = esc.state.theta;

  function step(dt) {
    if (!Number.isFinite(dt) || dt < 0) throw new Error('watch.step: dt must be a finite number ≥ 0');
    st.Mbarrel = torque(); st.Te = -st.Mbarrel * barrelPerEsc * eff;
    const s = esc.step(Math.min(dt, 0.25), st.Te);
    // sprężyna rozwija się o tyle, o ile obrócił się bęben (koło wychwytowe obraca się zgodnie z zegarem: θ maleje)
    const dTh = s.theta - lastTheta; lastTheta = s.theta;
    st.wind = Math.max(0, st.wind + dTh / TAU * barrelPerEsc);
    st.t += Math.min(dt, 0.25);
    st.ampl = s.ampl; st.beats = s.beats; st.contact = s.contact;
    st.period = esc.period(); st.rate = st.period ? (1 / MOVEMENT.hz - st.period) / (1 / MOVEMENT.hz) * 86400 : null;
    st.reserveH = st.wind / RATIO.barrel;   // godziny, w których bęben rozwinąłby sprężynę do końca (12/88 obrotu na godzinę)
    st.stopped = st.t > 4 && s.ampl < MOVEMENT.liftAngle / 2;   // amplituda poniżej połowy kąta podniesienia — kołek nie dosięga widełek
    return st;
  }
  // naciąg: koronka → zębnik naciągu → koło koronowe → koło naciągowe na wałku bębna; obrót wstecz trzyma zapadka
  // (koronka obraca się luzem), pełny naciąg zatrzymuje koronkę
  function windCrown(turns) {
    if (!Number.isFinite(turns)) throw new Error('watch.windCrown: turns must be a finite number');
    if (st.crownPos !== 'wind') return 0;   // wyciągnięta: zębnik naciągu odsunięty od sprzęgiełka
    if (turns <= 0) { st.crown += turns; return 0; }
    const room = (FULL - st.wind) / crownToArbor, used = Math.min(turns, Math.max(0, room));
    st.crown += used; st.arbor += used * crownToArbor; st.wind += used * crownToArbor;
    return used;
  }
  function pullCrown(pos) {
    if (pos !== 'wind' && pos !== 'set') throw new Error("watch.pullCrown: 'wind' or 'set'");
    st.crownPos = pos; return pos;
  }
  function setHands(turns) {
    if (!Number.isFinite(turns)) throw new Error('watch.setHands: turns must be a finite number');
    if (st.crownPos !== 'set') return 0;
    st.crown += turns; st.slip += turns * crownToCannon * TAU;   // ćwiertnik — zgodnie z obrotem wskazówek przy obrocie koronki „do siebie”
    return turns;
  }
  function angles() {
    const s = esc.state, e = psi + s.theta, f4 = fFourth(e), f3 = fThird(f4), c = fCentre(f3), b = fBarrel(c);
    const cn = c + st.slip, mw = fMinute(cn), h = fHour(mw), ra = -st.arbor * TAU;
    return {
      escape: s.theta, fork: s.phi, balance: s.beta, fourth: f4, third: f3, centre: c, barrel: b, arbor: ra, ratchet: ra, crownWheel: fCrown(ra),
      cannon: cn, minuteWheel: mw, hourWheel: h, settingWheel: fSet(mw), interSetting: fInter(fSet(mw)), stem: st.crown * TAU, crownPos: st.crownPos,
      second: f4 - base.f4 + (t0 % 60) / 60 * TAU, minute: cn - base.c + (t0 % 3600) / 3600 * TAU, hour: h - base.h + t0 / 43200 * TAU,
    };
  }
  const windFrac = () => st.wind / FULL;
  return { step, windCrown, pullCrown, setHands, angles, windFrac, state: st, esc, Je, k, kS, crownToArbor, turnsToFull: () => (FULL - st.wind) / crownToArbor, FULL };
}
