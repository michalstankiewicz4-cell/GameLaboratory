// Potok kamery na WebGPU (TSL) — ten sam wygląd co LookPipeline (js/render/sea/look.js): scena do bufora half-float
// z MSAA i mipmapami, potem jeden shader na cały ekran. Próba: przepisane to, czego używa laboratorium minerałów —
// ekspozycja, poświata z mipmap, mapowanie tonów (ACES, AgX, Hable), balans bieli, nasycenie, kontrast, winieta, ziarno.
// Jeszcze nie ma: soczewki (dystorsja, aberracja, krople, brud, blask słońca), wyostrzania, ekspozycji automatycznej,
// cienia kontaktowego, przyciemnienia zakamarków, głębi ostrości i podziału A/B — set() z taką wartością zgłasza błąd.
// GpuLook(renderer): set(parametry), setAA(tak | nie), setScale(k), resize(w, h), render(scena, kamera, cel)
import { RenderTarget, QuadMesh, NodeMaterial, HalfFloatType, LinearMipmapLinearFilter, Vector2, NoBlending } from '../../../vendor/three/three.webgpu.js';
import { Fn, If, clamp, dot, float, fract, length, log2, mat3, max, min, mix, pow, screenUV, select, sin, smoothstep, texture, uniform, vec2, vec3, vec4 } from '../../../vendor/three/three.tsl.js';
import { LOOK_DEFAULTS } from '../sea/look.js';

const DONE = new Set(['exposure', 'tone', 'contrast', 'saturation', 'vibrance', 'temperature', 'tint', 'bloom', 'vignette', 'grain', 'autoTarget']);
const hash = (p) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
const aces = (x) => clamp(x.mul(x.mul(2.51).add(0.03)).div(x.mul(x.mul(2.43).add(0.59)).add(0.14)), 0, 1);
const hable1 = (x) => x.mul(x.mul(0.15).add(0.05)).add(0.004).div(x.mul(x.mul(0.15).add(0.5)).add(0.06)).sub(0.0667);
const hable = (x) => clamp(hable1(x.mul(2)).div(hable1(vec3(11.2))), 0, 1);
const agx = Fn(([c0]) => {   // te same macierze i wielomian co w look.js
  const inM = mat3(vec3(0.842479, 0.0423282, 0.0423756), vec3(0.0784336, 0.878468, 0.0784336), vec3(0.0792237, 0.0791661, 0.879142));
  const outM = mat3(vec3(1.19688, -0.0528968, -0.0529716), vec3(-0.0980209, 1.15190, -0.0980435), vec3(-0.0990297, -0.0989612, 1.15107));
  const c = clamp(log2(inM.mul(max(c0, 1e-6))).add(12.47393).div(16.5), 0, 1).toVar(), x2 = c.mul(c).toVar(), x4 = x2.mul(x2).toVar();
  const p = x4.mul(x2).mul(15.5).sub(x4.mul(c).mul(40.14)).add(x4.mul(31.96)).sub(x2.mul(c).mul(6.868)).add(x2.mul(0.4298)).add(c.mul(0.1191)).sub(0.00232);
  return clamp(pow(max(outM.mul(p), 0), vec3(2.2)), 0, 1);
});

export class GpuLook {
  constructor(renderer) {
    this.r = renderer; this.scale = 1; this.samples = 4; this.rt = null; this.u = {};
    for (const k of DONE) this.u[k] = uniform(LOOK_DEFAULTS[k]);
    this.time = uniform(0); this.res = uniform(new Vector2(1, 1)); this.tex = texture(new RenderTarget(1, 1).texture);
    const u = this.u, tex = this.tex, W = vec3(0.2126, 0.7152, 0.0722);
    this.mat = new NodeMaterial(); Object.assign(this.mat, { depthTest: false, depthWrite: false, blending: NoBlending, fog: false, lights: false });
    this.mat.fragmentNode = Fn(() => {
      const uv = screenUV, q = uv.sub(0.5), ex = u.exposure, col = tex.sample(uv).rgb.mul(ex).toVar();
      If(u.bloom.greaterThan(0), () => {   // z rozmytych poziomów mipmap bufora sceny
        const at = (l, cut, k) => max(tex.sample(uv).level(l).rgb.mul(ex).sub(vec3(cut)), 0).mul(k);
        col.addAssign(at(3, 0.85, 0.45).add(at(4.5, 0.8, 0.35)).add(at(6, 0.75, 0.2)).mul(1.4).mul(u.bloom));
      });
      col.mulAssign(vec3(u.temperature.mul(0.6).add(1), u.tint.mul(-0.4).add(1), u.temperature.mul(-0.6).add(1)));
      col.assign(select(u.tone.lessThan(0.5), aces(col.mul(1.05)), select(u.tone.lessThan(1.5), agx(col), hable(col))));
      col.assign(pow(col, vec3(1 / 2.2)));
      const l = dot(col, W).toVar(); col.assign(mix(vec3(l), col, u.saturation));
      const mx = max(col.r, max(col.g, col.b)), mn = min(col.r, min(col.g, col.b)), cs = mx.sub(mn).div(max(mx, 1e-4));
      col.assign(mix(vec3(l), col, u.vibrance.mul(cs.oneMinus()).add(1)));
      col.assign(col.sub(0.5).mul(u.contrast).add(0.5));
      col.mulAssign(smoothstep(0.25, 1.05, length(q.mul(vec2(1, 0.85))).mul(1.25)).mul(u.vignette).mul(0.75).oneMinus());
      // wiersze liczone od dołu, jak w WebGL — to samo ziarno w tym samym miejscu
      col.addAssign(hash(vec2(uv.x, uv.y.oneMinus()).mul(this.res).add(fract(this.time).mul(91))).sub(0.5).mul(u.grain).mul(0.09).mul(float(1.2).sub(l)));
      return vec4(clamp(col, 0, 1), 1);
    })();
    this.quad = new QuadMesh(this.mat); this.resize(innerWidth, innerHeight);
  }
  set(params) {
    for (const [k, v] of Object.entries(params)) {
      if (DONE.has(k)) this.u[k].value = v; else if (Object.hasOwn(LOOK_DEFAULTS, k) && v) throw new Error(`GpuLook: "${k}" is not ported to WebGPU yet`);
    }
  }
  setScale(s) { if (Math.abs(s - this.scale) > 1e-3) { this.scale = s; this.resize(this.w, this.h); } }
  setAA(on) { const n = on ? 4 : 0; if (n !== this.samples) { this.samples = n; this.resize(this.w, this.h); } }   // WebGPU zna tylko 4 próbki
  resize(w, h) {
    this.w = w; this.h = h; const k = this.scale * this.r.getPixelRatio(), rw = Math.max(2, Math.round(w * k)), rh = Math.max(2, Math.round(h * k));
    if (this.rt && this.rt.width === rw && this.rt.height === rh && this.rt.samples === this.samples) return;
    if (this.rt) this.rt.dispose();
    this.rt = new RenderTarget(rw, rh, { samples: this.samples, type: HalfFloatType, depthBuffer: true });
    this.rt.texture.generateMipmaps = true; this.rt.texture.minFilter = LinearMipmapLinearFilter;
    this.tex.value = this.rt.texture; this.res.value.set(rw, rh);
  }
  render(scene, camera, target = null) {
    const r = this.r, was = r.getRenderTarget(); this.time.value = performance.now() / 1000;
    try { r.setRenderTarget(this.rt); r.render(scene, camera); r.setRenderTarget(target); this.quad.render(r); } finally { r.setRenderTarget(was); }
  }
  dispose() { if (this.rt) this.rt.dispose(); this.mat.dispose(); }
}
