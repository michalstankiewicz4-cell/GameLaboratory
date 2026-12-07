// Laboratorium pojazdów — śmieciarka wywrotna (RoadKit, js/models/road/trucks/garbage.js) z zachowaniem „wywrotka”
// (js/behaviors/land/tipper.js, środowisko ląd) na placu ze skarpą: rampa pod górę na 3 m, plac na górze i stroma
// skarpa (ok. 54°) w dół. Skrzynia pełna przedmiotów złomowiska (JunkKit) — bryły świata przedmiotów
// (land/items.js) na gruncie z ukształtowaniem: wjedź na górę, cofnij do krawędzi, otwórz klapę, podnieś skrzynię,
// dopchnij płytą — zawartość zsuwa się i stacza po skarpie.
// Sterowanie: W / S jazda, A / D skręt, ↑ / ↓ skrzynia, R / F klapa, E / Q płyta wypychająca (trzymać);
// przyciski robią to samo do końca ruchu.
import { buildVehicle, vehicleInfo } from "../../models/road/roadkit.js";
import { createTipper } from "../../behaviors/land/tipper.js";
import { createItems } from "../../behaviors/land/items.js";
import { itemKit } from "../../behaviors/land/junk-items.js";
import { applyTextures } from "../../models/junkyard/textures.js";
import { noiseMap } from "../../models/road/materials.js";
import { onFocusLoss } from "../../core/gesture.js";
import { lcg } from "../../core/rng.js";
const THREE = window.THREE;

const $ = (id) => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// plac: płasko do z = 12, rampa do z = 36 (wysokość 3 m, najwyżej ok. 10,6°), plac na górze do z = 57,6, skarpa
// (krawędź zaokrąglona na 0,6 m, stok ok. 54°) w dół do dna na poziomie 0
const H = 3, BANK = 57.6, SLOPE = 1.4, ROUND = 0.6;
export function bank(t) {   // spadek skarpy t metrów za krawędzią (0 przed nią)
  if (t <= 0) return 0;
  return t < ROUND ? SLOPE * t * t / (2 * ROUND) : SLOPE * (ROUND / 2 + t - ROUND);
}
export function embankment(x, z) {
  let h = 0;
  if (z > 12 && z < 36) h = H * sm((z - 12) / 24);
  else if (z >= 36) h = Math.max(0, H - bank(z - BANK));
  // lekkie nierówności nawierzchni (ubity grunt), poza stokiem skarpy
  if (z < BANK) h += 0.03 * Math.sin(x * 1.7 + z * 0.9) * Math.sin(z * 1.3 - x * 0.4);
  return h;
}
// zawartość: rodzaje przedmiotów złomowiska, cyklicznie w siatce na podłodze skrzyni (dwie warstwy)
const FILL = ["newspapers", "box", "tire-car", "pot", "box", "newspapers", "barrel", "tire-car", "box", "pot"];

function start(lab) {
  let kit = null, truck = null, world = null, items = null, junk = null;
  const keys = {}, panel = el("div", "hidden"), ui = {};
  const run = { tip: 0, gate: 0, eject: 0 };   // przyciski: ruch do końca (+1 / −1), klawisze — dopóki trzymane
  const readout = (key, label) => { const r = el("div", "row"), b = el("b", null, "–"); r.append(el("span", null, label), b); ui[key] = b; panel.append(r); };
  panel.append(el("div", "secHd", "DRIVE AND DUMP"));
  panel.append(el("p", "note", "W / S drive, A / D steer · ↑ / ↓ body · R / F tailgate · E / Q ejector plate (hold). Drive up the ramp, turn, back up to the edge of the bank, open the tailgate, raise the body and push the rest out with the plate."));
  const btn = (txt) => el("button", "tBtn", txt);
  const gateBtn = btn("OPEN THE TAILGATE"), tipBtn = btn("RAISE THE BODY"), ejBtn = btn("PUSH THE PLATE"), loadBtn = btn("LOAD AND START AGAIN");
  const two1 = el("div", "twoBtns"); two1.append(gateBtn, tipBtn); const two2 = el("div", "twoBtns"); two2.append(ejBtn, loadBtn); panel.append(two1, two2);
  readout("speed", "Speed"); readout("slope", "Pitch / roll"); readout("gate", "Tailgate"); readout("tip", "Body tipped"); readout("eject", "Ejector plate");
  readout("load", "Load in the body"); readout("ram", "Tipping ram"); readout("plate", "Plate push"); readout("axles", "Axle loads (front · 2 · 3)");
  panel.append(el("p", "note", "Physics in GameLaboratory: driving by forces (land/drive.js) — the truck gets heavier with its load; the chassis rides on six leaf springs, each wheel on its own height of the ground, so on the ramp and at the bank it lies along the slope because of the springs, and the weight moves between the axles on the slope and as the body tips. The tipping ram is telescopic (5 stages): its length comes from the pump's flow, the angle from the geometry, the force from the moment of the body, the tailgate and the load about the hinge, and above 200 bar the relief valve stops it. The load is rigid bodies (land/items.js) lying on the body's floor: they slide when the floor is steeper than friction allows and fall out when the tailgate is open; the ejector plate pushes what stays (up to 250 kN). The ground under each item has its own height and slope, so what falls rolls down the bank."));
  // stan 0…1 ruchu (klapa, skrzynia, płyta) — przycisk rusza w stronę przeciwnego końca, w ruchu — zawraca
  const frac = (k) => (!truck ? 0 : k === "tip" ? truck.tip / kit.layout.tipMax : k === "gate" ? truck.gate / kit.layout.gateMax : truck.eject);
  const toggleRun = (k, b) => { run[k] = run[k] ? -run[k] : frac(k) > 0.5 ? -1 : 1; b.blur(); };
  gateBtn.addEventListener("click", () => toggleRun("gate", gateBtn));
  tipBtn.addEventListener("click", () => toggleRun("tip", tipBtn));
  ejBtn.addEventListener("click", () => toggleRun("eject", ejBtn));
  loadBtn.addEventListener("click", () => { loadBtn.blur(); reset(); });   // na dole, przed rampą

  let active = false;
  const typing = (e) => e.target.closest && e.target.closest("input, textarea, select");
  addEventListener("keydown", (e) => {
    if (!active || typing(e)) return;
    if (["ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault();
    keys[e.code] = true;
  });
  addEventListener("keyup", (e) => { keys[e.code] = false; });
  onFocusLoss(() => { for (const k in keys) keys[k] = false; });
  const axis = (a, b) => (keys[a] ? 1 : 0) - (keys[b] ? 1 : 0);

  // ziemia placu: siatka z tej samej funkcji co dla kół i przedmiotów
  function groundMesh() {
    const g = new THREE.PlaneGeometry(90, 120, 180, 480); g.rotateX(-Math.PI / 2); g.translate(0, 0, 40);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, embankment(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 6, p.getZ(i) / 6);
    const tex = noiseMap(41, 512, 24); const m = new THREE.MeshStandardMaterial({ color: 0x7a6650, roughness: 0.96, bumpMap: tex, bumpScale: 1.4, map: tex });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.name = "embankment"; return mesh;
  }

  function fill() {
    for (const it of [...items.list]) items.remove(it);
    const rnd = lcg(7), cells = [];
    for (let iz = 0; iz < 8; iz++) for (let ix = 0; ix < 4; ix++) cells.push([-0.84 + ix * 0.56, 0.5 + iz * 0.62]);
    let k = 0;
    for (const layer of [0, 1]) for (let c = 0; c < cells.length; c += layer ? 4 : 1) {
      const kind = FILL[k++ % FILL.length], info = junk.info(kind), hy = kind === "barrel" ? 0.44 : kind.startsWith("tire") ? 0.11 : 0.16;
      const [lx, lz] = cells[c], y = 0.14 + (layer ? 0.95 : 0) + hy + 0.02;
      const p = truck.toBody(new THREE.Vector3(lx + (rnd() - 0.5) * 0.06, y, lz + (rnd() - 0.5) * 0.06));
      const q = new THREE.Quaternion().setFromRotationMatrix(kit.box.matrixWorld).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * Math.PI));
      junk.spawn(items, kind, { at: p.toArray(), q, parent: world }); void info;
    }
    items.sync(); applyTextures(); truck.weigh();
  }
  function reset(at = { x: 0, z: 2, yaw: 0 }) {
    if (truck) truck.dispose();
    run.tip = run.gate = run.eject = 0;
    for (const it of [...items.list]) items.remove(it);
    truck = createTipper(kit, { ...at, ground: { height: embankment }, items });
    window.__tipperYard = { truck, items, reset };   // (testy)
    for (let i = 0; i < 120; i++) { truck.step(1 / 60, {}); items.step(1 / 60); }   // resory siadają
    truck.sync(); fill();
    if (window.LabScripts) window.LabScripts.refresh();
  }

  lab.addMode({
    name: "Refuse truck · dumping on a bank", tabName: "Refuse truck · dumping on a bank",
    role: "The refuse truck (RoadKit) with its behaviour: it drives by forces on six springs, climbs the ramp, backs up to the bank and dumps its load — tailgate, telescopic tipping ram and an ejector plate that pushes out what stays.",
    target: [0, 2, 2], camera: [12, 7, -10],
    panel,
    kit: () => kit,   // panel Skrypty: skrypty śmieciarki i fizyka wywrotki
    async prepare() { if (!junk) junk = await itemKit(); },
    build() {
      world = new THREE.Group(); world.name = "refuse truck yard";
      world.add(groundMesh());
      items = createItems({ ground: { height: embankment } });
      kit = buildVehicle("garbage", {}); kit.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      world.add(kit.group);
      reset();
      return world;
    },
    rows() {
      const d = vehicleInfo("garbage");
      return [["Length × width × height", `${d.length} × ${d.width} × ${d.height} m`], ["Mass empty / payload", `${(d.mass / 1000).toFixed(1)} t / ${(d.cargo / 1000).toFixed(1)} t`],
        ["Wheelbase · track", `${d.wheelbase} + ${d.wheelbase2} m · ${d.trackF} / ${d.trackR} m`], ["Body", "≈ 21 m³ · tips to 50°"], ["Bank", "ramp to 3 m (up to 10.6°) · bank ≈ 54°"]];
    },
    update(dt) {
      active = true;
      if (!truck) return;
      const s = truck.drive.state, s0x = s.x, s0z = s.z;
      // przyciski: ruch do końca; klawisz przejmuje (i zatrzymuje ruch przycisku)
      const kTip = axis("ArrowUp", "ArrowDown"), kGate = axis("KeyR", "KeyF"), kEj = axis("KeyE", "KeyQ");
      if (kTip) run.tip = 0; if (kGate) run.gate = 0; if (kEj) run.eject = 0;
      const c = { throttle: axis("KeyW", "KeyS"), steer: axis("KeyA", "KeyD"), tip: kTip || run.tip, gate: kGate || run.gate, eject: kEj || run.eject, dt };
      truck.step(Math.min(dt, 0.05), c); items.step(Math.min(dt, 0.05));
      truck.sync(); items.sync();
      // koniec ruchu przycisku
      if (run.gate > 0 && truck.gate >= kit.layout.gateMax - 1e-3) run.gate = 0; if (run.gate < 0 && truck.gate <= 1e-3) run.gate = 0;
      if (run.tip > 0 && truck.tip >= kit.layout.tipMax - 1e-3) run.tip = 0; if (run.tip < 0 && truck.tip <= 1e-3) run.tip = 0;
      if (run.eject > 0 && truck.eject >= 1 - 1e-3) run.eject = 0; if (run.eject < 0 && truck.eject <= 1e-3) run.eject = 0;
      // kamera jedzie z pojazdem, słońce i cienie za nim
      const dx = s.x - s0x, dz = s.z - s0z;
      if (lab.controls) { lab.controls.target.x += dx; lab.controls.target.z += dz; lab.camera.position.x += dx; lab.camera.position.z += dz; }
      if (lab.sun) { lab.sun.position.set(s.x + 30, 40, s.z + 20); lab.sun.target.position.set(s.x, 0, s.z); lab.sun.target.updateMatrixWorld(); }
      const deg = (r) => (r * 57.2958).toFixed(1) + "°", kmh = (s.u * 3.6).toFixed(1) + " km/h", tilt = deg(truck.susp.th) + " / " + deg(truck.susp.ph);
      $("nowSpeed").textContent = kmh; $("nowTilt").textContent = tilt;
      ui.speed.textContent = kmh; ui.slope.textContent = tilt;
      ui.gate.textContent = deg(truck.gate); ui.tip.textContent = deg(truck.tip); ui.eject.textContent = Math.round(truck.eject * 100) + " %";
      ui.load.textContent = Math.round(truck.payload) + " kg · " + items.list.filter((it) => truck.inBody(it)).length + " of " + items.list.length + " items";
      const r = truck.ram; ui.ram.textContent = (r.force / 1000).toFixed(0) + " kN · " + r.pressure.toFixed(0) + " bar" + (r.stall ? " · relief valve" : "");
      const pl = truck.plate; ui.plate.textContent = (pl.force / 1000).toFixed(1) + " kN" + (pl.stall ? " · relief valve" : "");
      ui.axles.textContent = truck.axleLoads.map((f) => (f / 1000).toFixed(0)).join(" · ") + " kN";
      const back = (k) => run[k] > 0 || (run[k] === 0 && frac(k) > 0.5);
      gateBtn.textContent = back("gate") ? "CLOSE THE TAILGATE" : "OPEN THE TAILGATE";
      tipBtn.textContent = back("tip") ? "LOWER THE BODY" : "RAISE THE BODY";
      ejBtn.textContent = back("eject") ? "RETRACT THE PLATE" : "PUSH THE PLATE";
    },
    leave() { active = false; for (const k in keys) keys[k] = false; },
  });
}
if (window.vehicleLab) start(window.vehicleLab); else window.addEventListener("vehiclelab:ready", () => start(window.vehicleLab), { once: true });
