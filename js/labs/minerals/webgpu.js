// Laboratorium minerałów na WebGPU (próba, labs/minerals.html?renderer=webgpu): to samo co webgl.js, ale renderer WebGPU,
// potok kamery w TSL (js/render/gpu/look.js) i przekrój agatu w TSL (js/models/rocks/agate-gpu.js). Model bez zmian.
// &backend=webgl2 — ten sam kod na WebGL2 (tak działa w przeglądarce bez WebGPU). Opis: docs/tools/webgpu.md.
import { PMREMGenerator } from '../../../vendor/three/three.webgpu.js';
import { createGpuRenderer } from '../../render/gpu/renderer.js';
import { GpuLook } from '../../render/gpu/look.js';
import { agateFaceGpu } from '../../models/rocks/agate-gpu.js';

export async function create() {
  const { renderer, name, finish } = await createGpuRenderer({ webgl2: new URLSearchParams(location.search).get('backend') === 'webgl2' });
  return { renderer, look: new GpuLook(renderer), pmrem: new PMREMGenerator(renderer), skin: agateFaceGpu, name, finish };
}
