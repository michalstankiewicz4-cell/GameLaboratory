// Basen: niecka z kaflami (światło załamane na dnie, kolor wody rosnący z głębokością, lampy pod wodą), lustro wody z falami i kręgami wokół pływaków oraz natryski.
import { THREE, hyp } from './rdzen.js';
import { lit } from './swiatlo.js';
import { Geo } from './bryly.js';
import { group, live } from './budynek.js';
import { NIECKA as N, wNiecce } from './plan.js';
import { puff } from './zniszczenia.js';
import * as D from './dzwiek.js';
const ILE = 8, kregi = Array.from({ length: ILE }, () => new THREE.Vector4(0, 0, 9, 0)); let nr = 0;
const LAMPY = [-27, -22.95, -18.9].flatMap((x) => [[x, N.z0], [x, N.z1]]);
/* fale: suma kilku kierunków i kręgi od ludzi; zwraca pochyłość lustra */
const FALE = /* glsl */`uniform float uT; uniform vec4 uKr[${ILE}]; vec2 fala(vec2 p){ vec2 g=vec2(0.); float a=.9; for(int i=0;i<6;i++){ float f=float(i),k=2.1+f*1.75,r=f*2.4+.6; vec2 d=vec2(cos(r),sin(r)); float h=dot(p,d)*k+uT*(1.1+.45*f)+sin(dot(p,d.yx)*1.3+f)*.9; g+=d*cos(h)*a*.011; a*=.82; } g+=(vec2(wetN(p*3.1+uT*.35),wetN(p*3.1+7.3-uT*.3))-.5)*.035; for(int i=0;i<${ILE};i++){ vec4 k=uKr[i]; if(k.w<.01) continue; vec2 d=p-k.xy; float r=length(d)+1e-3,w=r-k.z*1.15; g+=d/r*cos(w*11.)*exp(-w*w*5.)*k.w*.16*exp(-k.z*.9); } return g; }`;
const KAUST = /* glsl */`float kaust(vec2 x){ vec2 p=mod(x*1.9,6.28318)-250.,i=p; float c=1.,t=uT*.5+23.; for(int n=0;n<5;n++){ float s=t*(1.-3.5/float(n+1)); i=p+vec2(cos(s-i.x)+sin(s+i.y),sin(s-i.y)+cos(s+i.x)); c+=1./length(vec2(p.x/(sin(i.x+s)/.005),p.y/(cos(i.y+s)/.005))); } c=1.17-pow(c/5.,1.4); return min(pow(abs(c),8.),2.2); }`;
const un = { uKr: { value: kregi } };
export function init() {
  const q = new Geo(), { x0, x1, z0, z1, dno, woda } = N; q.col('#ffffff').quad([x0, dno, z1], [x1, dno, z1], [x1, dno, z0], [x0, dno, z0]).quad([x0, dno, z0], [x1, dno, z0], [x1, 0, z0], [x0, 0, z0]).quad([x1, dno, z1], [x0, dno, z1], [x0, 0, z1], [x1, 0, z1]).quad([x0, dno, z1], [x0, dno, z0], [x0, 0, z0], [x0, 0, z1]).quad([x1, dno, z0], [x1, dno, z1], [x1, 0, z1], [x1, 0, z0]);
  const lampy = LAMPY.map(([x, z]) => `vec3(${x.toFixed(2)},-.62,${z.toFixed(2)})`).join();
  const m = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35 }), { key: 'niecka', czyste: 1, uniforms: { ...un, uSSR: { value: 0 } }, fHead: `${FALE}${KAUST} const vec3 LP[6]=vec3[6](${lampy}); float gWd;`,
    color: `{ gWd=${woda.toFixed(3)}-vWp.y; vec3 gn=abs(normalize(cross(dFdx(vWp),dFdy(vWp)))); vec2 p=gn.y>.5?vWp.xz:gn.x>.5?vWp.zy:vWp.xy; if(gWd>0.) p+=fala(vWp.xz)*gWd*.9; vec2 k=abs(fract(p/.15)-.5)*.15; float f=max(fwidth(p.x),fwidth(p.y)),fu=smoothstep(.0735-f,.0735+f,max(k.x,k.y))*clamp(1.-f*9.,0.,1.); vec2 id=floor(p/.15); float r=wetH(id); vec3 c=mix(vec3(.50,.74,.80),vec3(.62,.83,.87),r); if(gn.y>.5){ float l=min(min(abs(p.y+8.4),abs(p.y+6.4)),abs(p.y+4.4)); if(l<.15&&p.x>${(x0 + 1.5).toFixed(2)}&&p.x<${(x1 - 1.5).toFixed(2)}||l<.45&&(abs(p.x-(${(x0 + 1.5).toFixed(2)}))<.15||abs(p.x-(${(x1 - 1.5).toFixed(2)}))<.15)) c=vec3(.035,.10,.19)*(.8+.4*r); } else if(vWp.y>-.30) c=vec3(.05,.22,.38)*(.8+.4*r); diffuseColor.rgb=mix(c,vec3(.55,.62,.62),fu*.8); }`,
    bezWody: 1, light: `if(gWd>0.){ vec3 al=diffuseColor.rgb; float ca=kaust(vWp.xz+vWp.y*.35); reflectedLight.indirectDiffuse+=E*BRDF_Lambert(al)*(ca*2.6-.45)*smoothstep(0.,.35,gWd); vec3 lp=vec3(0.); for(int i=0;i<6;i++){ vec3 d=LP[i]-vWp; float q=dot(d,d); lp+=vec3(.42,.95,1.)*.55/(.16+q)*exp(-sqrt(q)*.35); } reflectedLight.indirectDiffuse+=lp*al; float dr=gWd*(1.+1./max(wv.y,.42)); vec3 T=exp(-dr*vec3(.62,.105,.07)); reflectedLight.directDiffuse*=T; reflectedLight.indirectDiffuse*=T; reflectedLight.directSpecular=vec3(0.); reflectedLight.indirectSpecular=vec3(0.); reflectedLight.indirectDiffuse+=(vec3(.015,.16,.19)*(E.g*.16+.05))*(1.-exp(-dr*.42)); }` });
  const M = new THREE.Mesh(q.geo(), m); M.receiveShadow = true; group.add(M);
  const L = new THREE.Mesh(new THREE.CircleGeometry(.11, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 3.1, 3.3) })); for (const [x, z] of LAMPY) { const o = L.clone(); o.position.set(x, -.62, z + (z === N.z0 ? .006 : -.006)); if (z === N.z1) o.rotation.y = Math.PI; group.add(o); }
  /* lustro: prawie przezroczyste z góry, pod małym kątem odbija halę */
  const w = lit(new THREE.MeshStandardMaterial({ color: '#04181c', roughness: .03, transparent: true, depthWrite: false }), { key: 'lustroB', czyste: 1, uniforms: { ...un, uSSR: { value: 0 } /* odbicia z ekranu rozciągały liny torów */ }, fHead: FALE, normal: '{ vec2 g=fala(vWp.xz); normal=normalize(mat3(viewMatrix)*normalize(vec3(-g.x,1.,-g.y))); }', light: '{ float fs=clamp(.025+.975*pow(1.-nv,5.),0.,.96); reflectedLight.directDiffuse=reflectedLight.indirectDiffuse=vec3(0.); reflectedLight.directSpecular*=.8; reflectedLight.indirectSpecular=(S+Lp*.7)*fs/max(fs,.05); diffuseColor.a=max(fs,.05); }' });
  const P = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, woda, (z0 + z1) / 2), w); P.renderOrder = 4; P.userData.pomin = true; group.add(P);
}
/** krąg na wodzie; sila 0…1 */
export function krag(x, z, sila = .5) { if (!wNiecce(x, z)) return; kregi[nr = (nr + 1) % ILE].set(x, z, 0, sila); }
export function plusk(x, z, sila = 1) { krag(x, z, sila); puff('kropla', x, N.woda + .02, z, Math.round(16 + sila * 50), .45, [1, 1, 1], [0, sila * 1.3, 0]); D.play('chlup', x, 0, z, .5 + sila * .9); }
/** najbliższe miejsce na brzegu: [x, z] o krok od wody */
export function brzeg(x, z, d = .55) { const B = [[x - N.x0, N.x0 - d, z], [N.x1 - x, N.x1 + d, z], [z - N.z0, x, N.z0 - d], [N.z1 - z, x, N.z1 + d]].sort((a, b) => a[0] - b[0])[0]; return [B[0], [B[1], B[2]]]; }
export function krok(dt, oko) { for (const k of kregi) if (k.w > 0) { k.z += dt; if (k.z > 4) k.w = 0; } for (const n of live.natryski || []) if (n.t > 0) { n.t -= dt; if (hyp(n.x - oko.x, n.z - oko.z) < 16) puff('natrysk', n.x, n.y, n.z, Math.ceil(dt * 130), .12); } }
