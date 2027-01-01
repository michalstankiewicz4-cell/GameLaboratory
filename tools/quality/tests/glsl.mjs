// Próby tłumacza GLSL → TSL (js/render/gpu/glsl/): makra, drzewo programu i to, że radzi sobie z shaderami Three.js.
// Obraz po tłumaczeniu porównuje w przeglądarce tools/webgpu.html (WebGL i WebGPU obok siebie).
export default async function tests(env) {
  const { imp } = env, { tokens } = await imp('js/render/gpu/glsl/preprocess.js'), { parse } = await imp('js/render/gpu/glsl/parse.js'), text = (s, o) => tokens(s, o).map((w) => w.v).join(' ');
  return [
    { id: 'TG-01', name: 'tłumacz shaderów: makra z parametrami, warunki i #include jak w GLSL', run(t) {
      t.ok(text('#define SQ(a) ((a)*(a))\n#define N 3\nfloat x = SQ(N + 1.);') === 'float x = ( ( 3 + 1. ) * ( 3 + 1. ) ) ;', text('#define SQ(a) ((a)*(a))\n#define N 3\nfloat x = SQ(N + 1.);'));
      t.ok(text('#if defined(A) && B > 1\na\n#elif defined B\nb\n#else\nc\n#endif', { defines: { B: 1 } }) === 'b' && text('#ifdef A\na\n#else\nc\n#endif') === 'c', 'warunki');
      t.ok(text('#include <x>\n#include <y>', { chunks: { x: 'vec3 a;' }, native: (n) => n === 'y' }) === 'vec3 a ; y', 'fragmenty');
      t.ok(text('v = DEPTH_NDC(d);', { defines: { 'DEPTH_NDC(d)': '(d)' } }) === 'v = ( d ) ;', 'makro z zewnątrz');
      t.throws ? t.throws(() => tokens('#ifdef A\nx')) : t.ok((() => { try { tokens('#ifdef A\nx'); return false; } catch { return true; } })(), 'niedomknięty warunek to błąd');
    } },
    { id: 'TG-02', name: 'tłumacz shaderów: kolejność działań, pętle, struktury, parametry out', run(t) {
      const p = parse(tokens('struct H { float d; vec3 c; }; uniform vec4 uA[4]; varying vec2 vUv; const float K = 2.;\nfloat f(vec2 p, out float q){ q = p.x + p.y * K - 1.; for (int i = 0; i < 4; i++) { if (i == 2) continue; q += float(i); } return q > 0. ? q : -q; }\nvoid main(){ H h = H(1., vec3(0.)); h.c.xy *= 2.; }'));
      const f = p.functions[0], e = f.body[0].e.b; t.ok(p.structs.H.length === 2 && p.globals.map((g) => g.qual).join() === 'uniform,varying,const' && p.globals[0].size.v === 4, 'deklaracje');
      t.ok(f.params[1].dir === 'out' && e.op === '-' && e.a.op === '+' && e.a.b.op === '*' && f.body[1].k === 'for' && f.body[2].e.k === 'tern', 'drzewo funkcji');
    } },
    { id: 'TG-03', name: 'tłumacz shaderów: czyta wszystkie shadery Three.js (łatki doklejamy do nich)', async run(t) {
      const { ShaderLib, ShaderChunk } = await imp('vendor/three/three.module.js'); let n = 0;
      for (const k of ['standard', 'physical', 'basic', 'lambert', 'phong', 'depth', 'points', 'sprite']) for (const s of ['vertexShader', 'fragmentShader']) { const p = parse(tokens(ShaderLib[k][s], { chunks: ShaderChunk, defines: { USE_MAP: '', MAP_UV: 'uv', USE_NORMALMAP_TANGENTSPACE: '', NUM_DIR_LIGHTS: 0 } })); if (p.functions.some((f) => f.name === 'main')) n++; }
      t.ok(n === 16, `${n} z 16`);
    } },
  ];
}
