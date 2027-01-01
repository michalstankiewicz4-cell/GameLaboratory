// Przekrój agatu na WebGPU: ten sam wygląd co materiał „agateFace” z agate.js (łatka GLSL), zapisany w TSL. Model zostaje
// bez zmian — agateFaceGpu(makeAgate(…)) podmienia tylko materiał przekroju, liczby bierze z built.uniforms.
// Komentarze o tym, co jest czym w kamieniu, są w agate.js; zmiana wyglądu tam = zmiana tutaj.
import { MeshPhysicalNodeMaterial, FrontSide } from '../../../vendor/three/three.webgpu.js';
import { Discard, Fn, If, attribute, clamp, cos, diffuseColor, dot, float, floor, fract, max, mix, modelViewMatrix, normalize, positionLocal, positionViewDirection, pow, property, sin, smoothstep, sqrt, texture, uniform, varying, vec2, vec3, vec4 } from '../../../vendor/three/three.tsl.js';

const agH = (p) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
const agN = Fn(([p]) => {
  const i = floor(p).toVar(), f = fract(p).toVar(), u = f.mul(f).mul(f.mul(-2).add(3)).toVar();
  return mix(mix(agH(i), agH(i.add(vec2(1, 0))), u.x), mix(agH(i.add(vec2(0, 1))), agH(i.add(vec2(1, 1))), u.x), u.y);
});
const agF = (p) => { let s = float(0); for (let i = 0; i < 5; i++) s = s.add(agN(p.mul(2.03 ** i)).mul(0.5 ** (i + 1))); return s; };

export function agateFaceGpu(built) {
  const face = built.group.getObjectByName('face'), old = face.material, V = built.uniforms, straight = V.agStraight.value > 0.5;
  const m = new MeshPhysicalNodeMaterial({ color: 0xffffff, roughness: old.roughness, clearcoat: 1, clearcoatRoughness: old.clearcoatRoughness, side: FrontSide });
  const num = (k) => uniform(V[k].value), band = V.agBand.value, Umax = num('agUmax'), rind = num('agRind'), wall = num('agWall'), level = num('agLevel'), Y = num('agY'), glow = num('agGlow'), chat = num('agChat');
  const lightV = uniform(V.agLightV.value);   // ten sam wektor, który co klatkę ustawia built.tick
  const d = varying(attribute('aD', 'float')), xy = varying(positionLocal.xy);
  // prześwit, wypolerowanie i pas światła liczy barwa, a czytają: chropowatość, lakier i światło własne
  const gTr = property('float', 'agTr'), gPol = property('float', 'agPol'), gChat = property('float', 'agChatK');
  m.colorNode = Fn(() => {
    gChat.assign(0);
    const w = agF(xy.mul(260)).sub(0.5).mul(0.0011).add(agF(xy.mul(1500)).sub(0.5).mul(0.00012)).toVar();
    const dd = max(0, d.add(w.mul(smoothstep(0, 0.004, d)))).toVar(), b = vec4(0).toVar();
    If(d.greaterThan(wall), () => {
      Discard(xy.y.greaterThan(level.add(w.mul(0.2))));
      b.assign(texture(V.agLayer.value).sample(vec2(clamp(xy.y.sub(Y.x).add(w.mul(0.04)).div(Y.y.sub(Y.x)), 0, 1), 0.5)).level(0));
    }).Else(() => {
      if (!straight) { b.assign(texture(band).sample(vec2(dd.div(Umax), 0.5)).level(0)); return; }
      const ph = xy.x.mul(45).add(agF(xy.mul(30)).mul(4)).toVar(), cy = xy.y.sub(Y.x).add(0.01).add(sin(ph).mul(0.006)).add(agF(xy.mul(120)).sub(0.5).mul(0.003)).toVar();
      b.assign(texture(band).sample(vec2(clamp(cy.div(Y.y.sub(Y.x).add(0.02)), 0, 1), 0.5)).level(0));
      const T0 = normalize(vec2(cos(ph).mul(-0.006 * 45), 1)).toVar(), a = agN(vec2(cy.mul(420), 3)).sub(0.5).mul(0.9).toVar();
      const T = vec2(T0.x.mul(cos(a)).sub(T0.y.mul(sin(a))), T0.x.mul(sin(a)).add(T0.y.mul(cos(a)))).toVar();
      const bx = normalize(modelViewMatrix.mul(vec4(1, 0, 0, 0)).xyz), by = normalize(modelViewMatrix.mul(vec4(0, 1, 0, 0)).xyz);
      const Tv = normalize(bx.mul(T.x).add(by.mul(T.y))), H = normalize(positionViewDirection.add(lightV)), th = dot(Tv, H).toVar();
      gChat.assign(pow(sqrt(max(0, th.mul(th).oneMinus())), 36));
      b.rgb.mulAssign(sin(dot(xy, vec2(T.y, T.x.negate())).mul(9000).add(agN(xy.mul(700)).mul(6))).mul(0.1).add(0.9));
      dd.assign(d);
    });
    const rim = smoothstep(rind.mul(0.75), rind.mul(1.15), dd).toVar(), rindC = mix(vec3(0.07, 0.055, 0.04), vec3(0.17, 0.12, 0.08), agN(xy.mul(4000)));
    const g = agF(xy.mul(9000)).mul(0.1).add(0.93).toVar(); if (!straight) g.mulAssign(sin(dd.mul(52000).add(agN(xy.mul(900)).mul(5))).mul(0.05).add(0.95));
    gTr.assign(b.a.mul(rim)); gPol.assign(rim);
    return vec4(mix(rindC, b.rgb.mul(g), rim).mul(gTr.mul(-0.3).add(1)), 1);
  })();
  m.roughnessNode = mix(0.88, 0.14, gPol);
  m.clearcoatNode = gPol;
  m.emissiveNode = diffuseColor.rgb.mul(gTr.mul(glow).add(gChat.mul(chat).mul(gPol)));
  face.material = m; old.dispose();
  return built;
}
