// Kit check (tools/kitcheck.html): builds every kit's models and compares their geometry with the last run.
(() => {
"use strict";
const $ = (id) => document.getElementById(id);
// ?labs=a.html,b.html checks only those (e.g. to try the checker itself)
// the labs to open: ?labs=a.html,b.html — or every lab page in the catalog (ui/data/catalog.js), so a green result covers
// all of them
const CATALOG_LABS = ((window.GameLabCatalog && window.GameLabCatalog.labs) || []).map((l) => l.file).filter((f) => typeof f === "string" && f.startsWith("labs/"));
const LABS = new URLSearchParams(location.search).get("labs") ? new URLSearchParams(location.search).get("labs").split(",") : [...new Set(CATALOG_LABS)];
const r3 = (v) => Math.round(v * 1000) / 1000;

// a model's fingerprint: what a refactor must not change
function fingerprint(group) {
  const st = ShipKit.modelStats(group);
  group.updateMatrixWorld(true);
  const box = new THREE.Box3();
  group.traverse((o) => { if (o.isMesh && !(o.material && o.material.blending === THREE.AdditiveBlending)) box.union(new THREE.Box3().setFromObject(o)); });
  const size = box.isEmpty() ? [0, 0, 0] : box.getSize(new THREE.Vector3()).toArray().map(r3);
  return { tris: st.triangles, verts: st.vertices, meshes: st.meshes, materials: st.materials.size, textures: st.textures.size, size };
}
function safe(fn) { try { return fn(); } catch (e) { return { error: String(e && e.message || e) }; } }
// build → odcisk → zwolnienie; zwolnienie także wtedy, gdy odcisk rzuci (model nie zostaje w pamięci na następne)
const measure = (build, fp, free) => safe(() => { const m = build(); try { return fp(m); } finally { free(m); } });
function collect() {
  const out = {};
  for (const d of ShipKit.SHIP_DEFS) {
    out["ship/" + d.id] = measure(() => ShipKit.buildShipModel(d.id, { detail: 1 }), (m) => fingerprint(m.group), (m) => ShipKit.disposeShipModel(m));
    out["ship/" + d.id + "/merged"] = measure(() => ShipKit.buildShipModel(d.id, { detail: 1, merge: true }), (m) => fingerprint(m.group), (m) => ShipKit.disposeShipModel(m));
  }
  for (const g of BodyKit.GROUPS) for (const b of g.bodies)
    out["body/" + g.id + "/" + b.id] = measure(() => BodyKit.buildBody(g.id, b.id, { detail: 1 }), (m) => fingerprint(m.group), (m) => BodyKit.disposeBody(m));
  for (const d of BaseKit.MODULES)
    out["base/" + d.id] = measure(() => BaseKit.buildModule(d.id, { detail: 1 }), (m) => fingerprint(m.solid), (m) => BaseKit.disposeModule(m));
  for (const d of VehicleKit.VEHICLES)
    out["vehicle/" + d.id] = measure(() => VehicleKit.buildVehicle(d.id, { detail: 1 }), (m) => fingerprint(m.group), (m) => VehicleKit.disposeVehicle(m));
  for (const d of MarineKit.VESSELS)
    out["vessel/" + d.id] = measure(() => MarineKit.buildVessel(d.id, { detail: 1 }), (m) => fingerprint(m.group), (m) => MarineKit.disposeVessel(m));
  for (const d of LifeKit.CREATURES)
    out["life/" + d.id] = measure(() => LifeKit.build(d.id, {}, { detail: 1 }), (c) => fingerprint(c.group), (c) => c.dispose());
  for (const p of SystemKit.PRESETS)
    out["system/" + p.id] = measure(() => SystemKit.build(p.make(), { detail: 0.5 }), (h) => ({ bodies: h.bodies.length, roles: h.bodies.map((x) => x.role[0]).join("") }), (h) => h.dispose());
  return out;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// each lab in a hidden frame, one at a time: its errors in the first seconds
function checkLab(url) {
  return new Promise((resolve) => {
    const f = document.createElement("iframe"), errs = [];
    f.src = "../" + url;
    // listen from the start (a same-origin frame keeps its first window
    // through the first load), so errors while the page's own scripts run count
    f.addEventListener("load", () => setTimeout(() => {
      resolve({ url, errors: [...new Set(errs)] });
      f.remove();
    }, 4500));
    document.body.appendChild(f);
    const w = f.contentWindow;
    w.addEventListener("error", (e) => errs.push(e.message));
    w.addEventListener("unhandledrejection", (e) => errs.push("promise: " + (e.reason && e.reason.message || e.reason)));
    const ce = w.console.error.bind(w.console);
    w.console.error = (...a) => { errs.push(a.map(String).join(" ").slice(0, 200)); ce(...a); };
  });
}

let current = null, running = false;
// jeden przebieg naraz (przycisk wyłączony na czas pracy); wyjątek poza safe() — komunikat FAIL zamiast „running…”
async function run() {
  if (running) return;
  running = true; $("run").disabled = true;
  try { await runOnce(); }
  catch (e) {
    $("sum").textContent = ""; const s = document.createElement("span"); s.className = "bad"; s.textContent = "FAIL — the check stopped: " + (e && e.message || e); $("sum").appendChild(s);
    window.kitcheck = { done: true, pass: false, error: String(e && e.message || e) };
  } finally { running = false; $("run").disabled = false; }
}
async function runOnce() {
  $("sum").textContent = "running…"; $("out").textContent = "";
  let golden = {};
  try { golden = await (await fetch("kitcheck.golden.json", { cache: "no-store" })).json(); } catch (e) { golden = null; }
  const got = collect();
  current = got;
  const rows = [], fails = [];
  for (const k of Object.keys(Object.assign({}, golden || {}, got))) {
    const a = golden && golden[k], b = got[k];
    const ok = golden && same(a, b);
    if (!ok) fails.push(k);
    rows.push([k, ok, a, b]);
  }
  const labs = [];
  for (const url of LABS) labs.push(await checkLab(url));
  const labFails = labs.filter((l) => l.errors.length);
  const pass = golden && labs.length && !fails.length && !labFails.length;
  $("sum").innerHTML = "";
  const s = document.createElement("span");
  s.className = pass ? "ok" : "bad";
  s.textContent = !golden ? "NO GOLDEN FILE — copy the new JSON into tools/kitcheck.golden.json" :
    !labs.length ? "FAIL — no labs to open (catalog not loaded?)" :
    pass ? `PASS — ${rows.length} models match, ${labs.length} labs without errors` :
    `FAIL — ${fails.length} model(s) differ, ${labFails.length} lab(s) with errors`;
  $("sum").appendChild(s);
  // the table: the differing ones first
  const t = document.createElement("table");
  t.innerHTML = "<tr><th>model</th><th></th><th>golden</th><th>now</th></tr>";
  rows.sort((x, y) => (x[1] === y[1] ? 0 : x[1] ? 1 : -1));
  for (const [k, ok, a, b] of rows) {
    const tr = document.createElement("tr");
    for (const [txt, cls] of [[k, ""], [ok ? "ok" : "DIFF", ok ? "ok" : "bad"], [ok ? "" : JSON.stringify(a), "dim"], [JSON.stringify(b), ok ? "dim" : ""]]) {
      const td = document.createElement("td"); td.textContent = txt; if (cls) td.className = cls; tr.appendChild(td);
    }
    t.appendChild(tr);
  }
  const lt = document.createElement("table");
  lt.innerHTML = "<tr><th>lab</th><th>errors</th></tr>";
  for (const l of labs) {
    const tr = document.createElement("tr"), a = document.createElement("td"), b = document.createElement("td");
    a.textContent = l.url; b.textContent = l.errors.length ? l.errors.join(" | ") : "none"; b.className = l.errors.length ? "bad" : "ok";
    tr.append(a, b); lt.appendChild(tr);
  }
  $("out").append(lt, t);
  window.kitcheck = { done: true, pass: !!pass, fails, labs, got };
}
$("run").addEventListener("click", run);
$("copy").addEventListener("click", async () => {
  const text = JSON.stringify(current, null, 1);
  try { await navigator.clipboard.writeText(text); $("copied").textContent = "copied — paste into tools/kitcheck.golden.json"; }
  catch (e) { const pre = document.createElement("pre"); pre.textContent = text; $("out").prepend(pre); $("copied").textContent = "below — copy it by hand"; }
});
run();
})();
