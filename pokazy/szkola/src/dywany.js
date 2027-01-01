// Dywany: każdy dzieli się na pola ok. 75 cm, które zajmują się ogniem, palą nisko i zostawiają zwęgloną plamę. Ogień idzie z pola na pole i przechodzi na meble.
import { THREE, clamp } from './rdzen.js';
import { lit } from './swiatlo.js';
import { Geo } from './bryly.js';
import { group, DYWANY } from './budynek.js';
import { POLA, BURN } from './zniszczenia.js';
const BOK = .75;
function mapa(d) { const t = d.tex.image.data; for (const p of d.pola) { const i = p.i * 4; t[i] = Math.round(255 * clamp(p.dead ? 1 : 1 - p.left / p.fuel)); t[i + 1] = Math.round(255 * clamp(p.fire)); } d.tex.needsUpdate = true; }
/** wołane, gdy pole się pali albo gaśnie */
export const maluj = (p) => { p.dyw.brud = true; };
export function init() {
  DYWANY.forEach((d, n) => { const { x0, z0, x1, z1, y, lv } = d, nx = Math.max(1, Math.round((x1 - x0) / BOK)), nz = Math.max(1, Math.round((z1 - z0) / BOK)), sx = (x1 - x0) / nx, sz = (z1 - z0) / nz; d.n = n; d.nx = nx;
    d.tex = new THREE.DataTexture(new Uint8Array(nx * nz * 4), nx, nz, THREE.RGBAFormat); d.tex.minFilter = d.tex.magFilter = THREE.LinearFilter; d.tex.needsUpdate = true;
    const m = lit(new THREE.MeshStandardMaterial({ color: d.col, roughness: 1 }), { key: 'dywan', uniforms: { uPal: { value: d.tex }, uRog: { value: new THREE.Vector4(x0, z0, x1 - x0, z1 - z0) } }, fHead: 'uniform sampler2D uPal; uniform vec4 uRog; float gZar;',
      color: 'diffuseColor.rgb*=.86+.2*step(.5,fract(vWp.x*160.+vWp.y*90.))*step(.5,fract(vWp.z*160.-vWp.y*90.)); { vec2 b=texture(uPal,(vWp.xz-uRog.xy)/uRog.zw).rg; float n=wetN(vWp.xz*7.)*.6+wetN(vWp.xz*23.)*.3+wetN(vWp.xz*70.)*.1, k=b.x<.004?0.:smoothstep(.42,.58,b.x*1.5-.18+(n-.5)*.9), br=b.x<.004?0.:smoothstep(.15,.5,b.x*1.5+(n-.5)*.9); diffuseColor.rgb*=mix(vec3(1.),vec3(.34,.25,.18),br); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.011,.010,.010)*(.5+1.6*n)+vec3(.05)*smoothstep(.72,.85,n),k); gZar=k*(1.-k)*4.*b.y*(.5+n); }', light: 'reflectedLight.indirectDiffuse+=E*diffuseColor.rgb*.12*pow(1.-nv,3.)+vec3(7.,1.7,.22)*gZar;' });
    const q = new Geo(); q.col('#ffffff').box(x0, y + .002, z0, x1, y + .014, z1); d.mesh = new THREE.Mesh(q.geo(), m); d.mesh.receiveShadow = true; group.add(d.mesh);
    d.pola = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + .5) * sx, z = z0 + (j + .5) * sz; const p = { kind: 'dywan', x, y, z, ry: 0, lv, i: j * nx + i, dyw: d, parts: [], col: d.col, box: [x - sx / 2, y, z - sz / 2, x + sx / 2, y + .03, z + sz / 2], heat: 0, fire: 0, dead: false, fuel: BURN.dywan, left: BURN.dywan }; d.pola.push(p); POLA.push(p); } });
}
export function krok() { for (const d of DYWANY) if (d.brud) { d.brud = false; mapa(d); } }
export const spalony = (d) => d.pola.reduce((k, p) => k + (p.dead ? 1 : 1 - p.left / p.fuel), 0) / d.pola.length;
/** nowy dywan w miejsce spalonego */
export function nowy(d) { for (const p of d.pola) { p.dead = false; p.fire = p.heat = 0; p.left = p.fuel; } d.mesh.visible = true; mapa(d); }
export const zapisz = () => DYWANY.flatMap((d, n) => d.mesh.visible ? d.pola.flatMap((p) => p.dead || p.left < p.fuel ? [[n, p.i, Math.round(100 * (p.dead ? 1 : 1 - p.left / p.fuel))]] : []) : [[n, -1, 0]]);
export function wczytaj(L) { for (const e of Array.isArray(L) ? L : []) { if (!Array.isArray(e) || !e.every(Number.isInteger)) continue; const d = DYWANY[e[0]]; if (!d) continue; if (e[1] === -1) { d.mesh.visible = false; for (const p of d.pola) p.dead = true; continue; } const p = d.pola[e[1]], k = clamp(e[2] / 100); if (!p) continue; p.left = p.fuel * (1 - k); p.dead = k >= 1; } for (const d of DYWANY) mapa(d); }
