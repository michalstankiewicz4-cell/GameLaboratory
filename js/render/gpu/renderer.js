// Renderer WebGPU silnika (próba przejścia z WebGL, docs/tools/webgpu.md). Three.js sam przechodzi na WebGL2, gdy
// przeglądarka nie ma WebGPU — te same shadery TSL działają na obu.
// createGpuRenderer({ webgl2 }) → { renderer (gotowy, po init), name: 'WebGPU' | 'WebGL2', finish() — czeka, aż karta skończy }
// Obraz wychodzi z potoku kamery (look.js) już w sRGB i po mapowaniu tonów, więc renderer niczego nie dokłada.
import { WebGPURenderer, HemisphereLight, HemisphereLightNode, LinearSRGBColorSpace, NoToneMapping } from '../../../vendor/three/three.webgpu.js';
import { mix, normalWorld } from '../../../vendor/three/three.tsl.js';

// światło nieba tylko rozproszone: odbicia daje mapa otoczenia (odpowiednik js/render/env-reflections.js)
class SkyLightNode extends HemisphereLightNode {
  setup(builder) { builder.context.irradiance.addAssign(mix(this.groundColorNode, this.colorNode, normalWorld.dot(this.lightDirectionNode).mul(0.5).add(0.5))); }
}

export async function createGpuRenderer({ webgl2 = false } = {}) {
  HemisphereLight.registerNode(SkyLightNode);
  const renderer = new WebGPURenderer({ antialias: false, powerPreference: 'high-performance', forceWebGL: webgl2 });
  renderer.outputColorSpace = LinearSRGBColorSpace; renderer.toneMapping = NoToneMapping;
  await renderer.init();
  const b = renderer.backend, gpu = !!b.isWebGPUBackend, px = new Uint8Array(4);
  const finish = gpu ? () => b.device.queue.onSubmittedWorkDone() : async () => { b.gl.readPixels(0, 0, 1, 1, b.gl.RGBA, b.gl.UNSIGNED_BYTE, px); };
  return { renderer, name: gpu ? 'WebGPU' : 'WebGL2', finish };
}
