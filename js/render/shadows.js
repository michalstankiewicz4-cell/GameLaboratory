// Cienie słońca: kaskady (SunLight z Three r186 — dwie mapy: ostra przy kamerze, druga dalej, dopasowane do widoku
// kamery) i miękki półcień, który rośnie z odległością od przeszkody (PCSS — cień ostry przy styku, rozmyty dalej, jak
// od prawdziwego słońca, tarcza 0,53°). Wspólne dla sceny bazowej (js/labs/shared/stage.js: edytor, gra, laboratoria
// na scenie bazowej) i laboratoriów z własnym słońcem.
//
// createSun(color, intensity) → słońce zgodne z DirectionalLight w tym, czego używa kod (position, target,
//   castShadow, shadow.mapSize, shadow.bias, shadow.normalBias): kierunek = position − target.position; shadow.camera.far
//   to tu zasięg cieni od kamery [m] (left/right/top/bottom nie mają znaczenia — kaskady dopasowują się same)
// SHADOW_LEVELS — jakość cieni gracza (js/core/settings.js, settings.gfx.shadowQuality): mapa na kaskadę, zasięg
// applyShadows({ renderer, scene, sun }, { level, soft }) — jakość i miękkie cienie (miękkie: renderer.shadowMap.type
//   = BasicShadowMap — próbki głębi z mapy do PCSS; bez: PCFShadowMap — filtr stałej szerokości); przełączenie typu
//   przelicza materiały oświetlone
// Odczyty mapy cieni w pętlach (PCSS, cień ostry) z jawnym poziomem 0 (textureLod): mapa nie ma mipmap, a zwykły odczyt
// w pętli o zmiennej liczbie przejść (kaskady) daje na Windows (ANGLE, Direct3D) ostrzeżenie X3595 o pochodnych.
// Daleka kaskada rysuje tylko rzucających cień o promieniu od ~2 tekseli (userData.farMinR); drobne — tylko bliska.
// Bias liczony w metrach z rozdzielczości każdej kaskady (shadow.bias z laboratorium nie jest tu potrzebny — kaskady
// mają inną skalę głębi niż jedna mapa); normalBias — metry wzdłuż normalnej, jak dotąd.
import * as THREE from '../../vendor/three/three.module.js';
import { SunLight } from '../../vendor/three/addons/lights/SunLight.js';

export const SHADOW_LEVELS = {
  low: { map: 1024, dist: 120, label: 'Low' },
  medium: { map: 2048, dist: 220, label: 'Medium' },
  high: { map: 2048, dist: 400, label: 'High' },
  ultra: { map: 4096, dist: 650, label: 'Very high' },
};
export const SHADOW_DEFAULT = { level: 'high', soft: true };

// półcień: szerokość = odległość od przeszkody × SPREAD (tarcza słońca 0,53° → 0,0093; × 1,5 — rozpraszanie w powietrzu)
const SPREAD = 0.014, SEARCH = 1.2, MAX_TEXELS = 24;

/* ---------------- shader: getSunShadow podmieniony w ShaderChunk (raz, przy imporcie) ---------------- */
const SUN_SHADOW = /* glsl */`
	#if NUM_SUN_LIGHT_SHADOWS > 0
		// GameLaboratory (js/render/shadows.js): skala kaskady z jej macierzy — uv na metr (x, y) i głębia na metr (z)
		vec3 gameLabCascadeScale( mat4 m ) {
			return vec3( length( vec3( m[ 0 ][ 0 ], m[ 1 ][ 0 ], m[ 2 ][ 0 ] ) ), length( vec3( m[ 0 ][ 1 ], m[ 1 ][ 1 ], m[ 2 ][ 1 ] ) ), length( vec3( m[ 0 ][ 2 ], m[ 1 ][ 2 ], m[ 2 ][ 2 ] ) ) );
		}
		float gameLabIGN( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
		vec2 gameLabVogel( int i, int n, float phi ) {
			float r = sqrt( ( float( i ) + 0.5 ) / float( n ) ), t = float( i ) * 2.399963229728653 + phi;
			return vec2( cos( t ), sin( t ) ) * r;
		}
		#if defined( SHADOWMAP_TYPE_BASIC )
		// miękki cień (PCSS): szukanie przeszkód wokół punktu, półcień z odległości przeszkoda → punkt, filtr tej szerokości
		float gameLabSunPCSS( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, vec4 coord, vec3 sc, float biasM ) {
			coord.xyz /= coord.w;
			if ( coord.x < 0.0 || coord.x > 1.0 || coord.y < 0.0 || coord.y > 1.0 || coord.z > 1.0 ) return 1.0;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				coord.z += biasM * sc.z;
			#else
				coord.z -= biasM * sc.z;
			#endif
			float texM = 1.0 / ( shadowMapSize.y * sc.y );                     // metry na teksel
			float phi = gameLabIGN( gl_FragCoord.xy ) * PI2;
			float searchM = clamp( GL_SEARCH, 2.0 * texM, GL_MAX_TEXELS * texM );
			float sum = 0.0, n = 0.0;
			for ( int i = 0; i < 12; i ++ ) {
				float d = textureLod( shadowMap, coord.xy + gameLabVogel( i, 12, phi ) * searchM * sc.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					if ( d > coord.z ) { sum += d; n += 1.0; }
				#else
					if ( d < coord.z ) { sum += d; n += 1.0; }
				#endif
			}
			if ( n < 0.5 ) return 1.0;
			float gap = abs( coord.z - sum / n ) / sc.z;                         // metry od przeszkody do punktu wzdłuż promienia
			float rM = clamp( gap * GL_SPREAD, 1.2 * texM, GL_MAX_TEXELS * texM );
			float lit = 0.0;
			for ( int i = 0; i < 16; i ++ ) {
				float d = textureLod( shadowMap, coord.xy + gameLabVogel( i, 16, phi + 1.7 ) * rM * sc.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					lit += step( d, coord.z );
				#else
					lit += step( coord.z, d );
				#endif
			}
			return mix( 1.0, lit / 16.0, shadowIntensity );
		}
		#endif
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					mat4 m = sunShadowMatrix[ cascadeOffset + i ];
					vec3 sc = gameLabCascadeScale( m );
					float biasM = 0.02 + 1.5 / ( sunLightShadow.shadowMapSize.y * sc.y );   // 2 cm + półtora teksela
					#if defined( SHADOWMAP_TYPE_BASIC )
						float cascadeShadow = gameLabSunPCSS( shadowMap, sunLightShadow.shadowMapSize, sunLightShadow.shadowIntensity, m * shadowWorldPosition, sc, biasM );
					#else
						float cascadeShadow = getShadow( shadowMap, sunLightShadow.shadowMapSize, sunLightShadow.shadowIntensity, - biasM * sc.z, 1.5, m * shadowWorldPosition );
					#endif
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
`.replace(/GL_SEARCH/g, SEARCH.toFixed(3)).replace(/GL_SPREAD/g, SPREAD.toFixed(4)).replace(/GL_MAX_TEXELS/g, MAX_TEXELS.toFixed(1));

// cień ostry (BasicShadowMap) dla świateł innych niż słońce przy miękkich cieniach: 5 próbek zamiast jednej (bez schodków)
const BASIC_SHADOW = /* glsl */`
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			if ( inFrustum && shadowCoord.z <= 1.0 ) {
				vec2 t = max( 1.0, shadowRadius ) / shadowMapSize;
				shadow = 0.0;
				for ( int i = 0; i < 5; i ++ ) {
					vec2 o = i == 0 ? vec2( 0.0 ) : vec2( i == 1 ? 1.0 : i == 2 ? - 1.0 : 0.0, i == 3 ? 1.0 : i == 4 ? - 1.0 : 0.0 ) * t;
					float depth = textureLod( shadowMap, shadowCoord.xy + o, 0.0 ).r;
					#ifdef USE_REVERSED_DEPTH_BUFFER
						shadow += step( depth, shadowCoord.z );
					#else
						shadow += step( shadowCoord.z, depth );
					#endif
				}
				shadow *= 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
`;

function patch() {
  const C = THREE.ShaderChunk, src = C.shadowmap_pars_fragment;
  if (src.includes('gameLabCascadeScale')) return true;
  const a = src.indexOf('\t#if NUM_SUN_LIGHT_SHADOWS > 0\n\t\tfloat getSunShadow('), b = src.indexOf('\t#if NUM_POINT_LIGHT_SHADOWS > 0', a);
  // ostatnia (zwykła) wersja getShadow — dla BasicShadowMap
  const e = src.lastIndexOf('\t#else\n\t\tfloat getShadow( sampler2D shadowMap', a), f = src.indexOf('\t#endif\n\t#if NUM_SUN_LIGHT_SHADOWS > 0\n\t\tfloat getSunShadow(', e);
  if (a < 0 || b < 0 || e < 0 || f < 0) { console.warn('shadows.js: Three shadow chunk changed — soft sun shadows off'); return false; }
  C.shadowmap_pars_fragment = src.slice(0, e) + '\t#else\n' + BASIC_SHADOW + src.slice(f, a) + SUN_SHADOW + src.slice(b);
  return true;
}
export const SOFT_SHADOWS_READY = patch();

/* ---------------- słońce: SunLight z celem (target), jak DirectionalLight ---------------- */
const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _s = new THREE.Sphere();
// daleka kaskada bez drobiazgów: rzucający cień o promieniu poniżej minR [m] rysuje się tylko w bliskiej kaskadzie —
// w dalekiej jego cień miałby kilka tekseli (minR = 2 teksele dalekiej kaskady, 0,3–1,5 m; applyShadows)
function farOnlyBig(shadow, sun) {
  const fr = shadow.getFrustum(1); if (!fr) return;
  const base = fr.intersectsObject.bind(fr);
  fr.intersectsObject = (o) => {
    const minR = sun.userData.farMinR || 0;
    if (minR > 0) {
      if (o.boundingSphere !== undefined) { if (o.boundingSphere === null) o.computeBoundingSphere(); _s.copy(o.boundingSphere); }
      else if (o.geometry) { if (o.geometry.boundingSphere === null) o.geometry.computeBoundingSphere(); _s.copy(o.geometry.boundingSphere); }
      if (_s.radius * o.matrixWorld.getMaxScaleOnAxis() < minR) return false;
    }
    return base(o);
  };
}
class StageSun extends SunLight {
  constructor(color, intensity) {
    super(color, intensity);
    this.target = new THREE.Object3D();
    this.shadow.bias = 0; this.shadow.normalBias = 0.05;
    this.shadow.camera.far = SHADOW_LEVELS.high.dist;
    this.userData.farMinR = farMinR(SHADOW_LEVELS.high);
    farOnlyBig(this.shadow, this);
  }
  // SunLight świeci od swojej pozycji ku początkowi układu: w macierzy świata zostaje kierunek (position − target)
  updateMatrixWorld(force) { super.updateMatrixWorld(force); this._aim(); }
  updateWorldMatrix(parents, children) { super.updateWorldMatrix(parents, children); this._aim(); }
  _aim() {
    this.target.updateWorldMatrix(true, false);
    _p.setFromMatrixPosition(this.matrixWorld); _t.setFromMatrixPosition(this.target.matrixWorld);
    _p.sub(_t); if (_p.lengthSq() < 1e-12) _p.set(0, 1, 0);
    this.matrixWorld.setPosition(_p);
  }
}
const farMinR = (L) => Math.min(1.5, Math.max(0.3, 2 * L.dist / (L.map / 2)));
export function createSun(color = 0xffffff, intensity = 1) { return new StageSun(color, intensity); }

export function applyShadows({ renderer, scene, sun }, { level = SHADOW_DEFAULT.level, soft = SHADOW_DEFAULT.soft } = {}) {
  const L = SHADOW_LEVELS[level] || SHADOW_LEVELS.high, useSoft = soft && SOFT_SHADOWS_READY;
  if (sun && sun.isSunLight) {
    if (sun.shadow.mapSize.x !== L.map) { sun.shadow.mapSize.set(L.map, L.map); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    sun.userData.shadowDist = L.dist; sun.userData.farMinR = farMinR(L);
    sun.shadow.camera.far = L.dist;
    sun.shadow.radius = useSoft ? MAX_TEXELS + 1 : 2;   // wcięcie kafelków kaskad w mapie: filtr nie czyta sąsiedniej kaskady
  }
  if (renderer) {
    const type = useSoft ? THREE.BasicShadowMap : THREE.PCFShadowMap;
    if (renderer.shadowMap.type !== type) {
      renderer.shadowMap.type = type; renderer.shadowMap.needsUpdate = true;
      if (sun && sun.shadow && sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      if (scene) scene.traverse((o) => { const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { x.needsUpdate = true; }); });
    }
  }
}
