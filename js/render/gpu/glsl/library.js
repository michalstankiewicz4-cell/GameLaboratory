// Funkcje GLSL do użycia w kodzie TSL (cienie, światła): glslLibrary(tekst, makra) → Program; potem .fn('nazwa')(…)
// Nazwy spoza tekstu — jak w zwykłym shaderze (gl_FragCoord, cameraPosition…). Każdy shader buduje swoją kopię.
import { tokens } from './preprocess.js';
import { parse } from './parse.js';
import { Program } from './build.js';
import { symbols } from './symbols.js';

const trees = new Map();
export function glslLibrary(text, defines = {}, extra = {}) {
  const key = text + JSON.stringify(defines); let ast = trees.get(key); if (!ast) trees.set(key, ast = parse(tokens(text, { defines: { GPU_RENDERER: 1, 'DEPTH_NDC(d)': '(d)', ...defines } })));
  return new Program(ast, { stage: 'fragment', name: 'GLSL library', resolve: symbols({ ast, stage: 'fragment', uniforms: () => ({}), material: null, extra }) });
}
