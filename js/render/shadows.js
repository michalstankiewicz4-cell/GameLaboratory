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
// Lampy (reflektory i światła punktowe) — miękki cień od lampy o prawdziwej wielkości: półcień rośnie z odległością od
// przeszkody i z rozmiarem świecącej powierzchni. Włącza się osobno na każdej lampie: softLamp(light, { size }) — promień
// świecącej powierzchni w metrach; do shadera idzie jako ujemny shadow.radius (dodatni zostaje zwykłym filtrem w tekselach).
// Próbka mapy porównywana jest z płaszczyzną ścianki, na którą pada światło, a nie z głębią samego punktu — szeroki filtr
// nie zacienia ściany nią samą (bez plam na powierzchniach pochylonych do lampy). Przy ostrych cieniach (PCFShadowMap)
// ta sama lampa daje cień ostry. Wybór lamp w pobliżu kamery: js/render/lamp-shadows.js.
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

/* ---------------- shader: wspólne dla słońca i lamp ---------------- */
const COMMON = /* glsl */`
		float gameLabIGN( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
		vec2 gameLabVogel( int i, int n, float phi ) {
			float r = sqrt( ( float( i ) + 0.5 ) / float( n ) ), t = float( i ) * 2.399963229728653 + phi;
			return vec2( cos( t ), sin( t ) ) * r;
		}
`;

/* ---------------- shader: getSunShadow podmieniony w ShaderChunk (raz, przy imporcie) ---------------- */
const SUN_SHADOW = /* glsl */`
	#if NUM_SUN_LIGHT_SHADOWS > 0
		// GameLaboratory (js/render/shadows.js): skala kaskady z jej macierzy — uv na metr (x, y) i głębia na metr (z)
		vec3 gameLabCascadeScale( mat4 m ) {
			return vec3( length( vec3( m[ 0 ][ 0 ], m[ 1 ][ 0 ], m[ 2 ][ 0 ] ) ), length( vec3( m[ 0 ][ 1 ], m[ 1 ][ 1 ], m[ 2 ][ 1 ] ) ), length( vec3( m[ 0 ][ 2 ], m[ 1 ][ 2 ], m[ 2 ][ 2 ] ) ) );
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

/* ---------------- shader: miękki cień lamp (reflektor, światło punktowe) ---------------- */
// N — normalna ścianki (świat), size — promień świecącej powierzchni (m). Szukanie przeszkód w stożku od lampy do punktu,
// półcień = size × (odległość punktu − przeszkody) / przeszkody — jak z tarczy tej wielkości. LAMP_MAX — największy kąt filtru (rad).
const LAMP_MAX = 0.16, LAMP_SEARCH = 16, LAMP_TAPS = 24;
const LAMP_SHADOW = /* glsl */`
	#if defined( SHADOWMAP_TYPE_BASIC ) && NUM_SPOT_LIGHT_SHADOWS > 0
		uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
		float gameLabSpotShadow( sampler2D shadowMap, mat4 m, vec2 mapSize, float intensity, float size, vec4 coord, vec3 N ) {
			if ( coord.w <= 0.0 ) return 1.0;
			vec2 uv = coord.xy / coord.w;
			if ( uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0 || coord.z > coord.w ) return 1.0;
			// z macierzy lampy: osie, skala (uv na radian w osi) i zapis głębi d = A + B / z
			vec4 r0 = vec4( m[ 0 ][ 0 ], m[ 1 ][ 0 ], m[ 2 ][ 0 ], m[ 3 ][ 0 ] ), r1 = vec4( m[ 0 ][ 1 ], m[ 1 ][ 1 ], m[ 2 ][ 1 ], m[ 3 ][ 1 ] );
			vec4 r2 = vec4( m[ 0 ][ 2 ], m[ 1 ][ 2 ], m[ 2 ][ 2 ], m[ 3 ][ 2 ] ), r3 = vec4( m[ 0 ][ 3 ], m[ 1 ][ 3 ], m[ 2 ][ 3 ], m[ 3 ][ 3 ] );
			float A = dot( r2.xyz, r3.xyz ), B = r2.w - A * r3.w;
			vec3 X = r0.xyz - 0.5 * r3.xyz, Y = r1.xyz - 0.5 * r3.xyz;
			vec2 k = vec2( length( X ), length( Y ) );
			float z = coord.w;
			vec3 n = vec3( dot( N, X ) / k.x, dot( N, Y ) / k.y, dot( N, r3.xyz ) );   // normalna w układzie lampy
			vec2 q0 = ( uv - 0.5 ) / k;
			float den0 = dot( n, vec3( q0, 1.0 ) );                                       // płaszczyzna: z(q) = z · den0 / den(q)
			float cs = clamp( abs( den0 ) / length( vec3( q0, 1.0 ) ), 0.2, 1.0 ), texel = 1.0 / ( k.x * mapSize.x );
			float bias = ( 0.0008 + texel * ( 0.4 + 0.8 * sqrt( 1.0 - cs * cs ) / cs ) ) * z;   // teksel mapy na pochyłej ściance
			float phi = gameLabIGN( gl_FragCoord.xy ) * PI2;
			float search = clamp( 1.3 * size / z, 2.0 * texel, GL_LAMP_MAX );   // przeszkody od ok. 0,45 odległości do punktu
			float sum = 0.0, cnt = 0.0;
			for ( int i = 0; i < GL_LAMP_SEARCH; i ++ ) {
				vec2 o = gameLabVogel( i, GL_LAMP_SEARCH, phi ) * search;
				float den = dot( n, vec3( q0 + o, 1.0 ) ), zp = abs( den ) > 1e-4 ? z * clamp( den0 / den, 0.6, 1.6 ) : z;
				float zs = B / ( textureLod( shadowMap, uv + o * k, 0.0 ).r - A );
				if ( zs < zp - bias ) { sum += zs; cnt += 1.0; }
			}
			if ( cnt < 0.5 ) return 1.0;
			float zb = sum / cnt, pen = clamp( size * ( z - zb ) / ( zb * z ), 1.2 * texel, GL_LAMP_MAX ), lit = 0.0;
			for ( int i = 0; i < GL_LAMP_TAPS; i ++ ) {
				vec2 o = gameLabVogel( i, GL_LAMP_TAPS, phi + 1.7 ) * pen;
				float den = dot( n, vec3( q0 + o, 1.0 ) ), zp = abs( den ) > 1e-4 ? z * clamp( den0 / den, 0.6, 1.6 ) : z;
				float zs = B / ( textureLod( shadowMap, uv + o * k, 0.0 ).r - A );
				lit += step( zp - bias, zs );
			}
			return mix( 1.0, lit / float( GL_LAMP_TAPS ), intensity );
		}
	#endif
	#if defined( SHADOWMAP_TYPE_BASIC ) && NUM_POINT_LIGHT_SHADOWS > 0
		// odległość od lampy (m) zapisana w mapie sześciennej w kierunku dir (jednostkowym)
		float gameLabCubeDist( samplerCube shadowMap, vec3 dir, float n, float f ) {
			float d = textureLod( shadowMap, dir, 0.0 ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				d = 1.0 - d;
			#endif
			vec3 a = abs( dir );
			return n * f / ( f - d * ( f - n ) ) / max( a.x, max( a.y, a.z ) );
		}
		float gameLabPointShadow( samplerCube shadowMap, vec2 mapSize, float intensity, float size, vec3 P, float n, float f, vec3 N ) {
			float r = length( P );
			if ( r >= f || r <= n ) return 1.0;
			vec3 dir = P / r, t = normalize( cross( dir, abs( dir.y ) < 0.9 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ) ) ), b = cross( dir, t );
			float dn = dot( dir, N ), cs = clamp( abs( dn ), 0.2, 1.0 ), texel = 2.0 / mapSize.x;
			float bias = ( 0.0008 + texel * ( 0.4 + 0.8 * sqrt( 1.0 - cs * cs ) / cs ) ) * r;
			float phi = gameLabIGN( gl_FragCoord.xy ) * PI2;
			float search = clamp( 1.3 * size / r, 2.0 * texel, GL_LAMP_MAX );
			float sum = 0.0, cnt = 0.0;
			for ( int i = 0; i < GL_LAMP_SEARCH; i ++ ) {
				vec2 o = gameLabVogel( i, GL_LAMP_SEARCH, phi ) * search;
				vec3 d = normalize( dir + t * o.x + b * o.y );
				float den = dot( d, N ), rp = abs( den ) > 1e-4 ? r * clamp( dn / den, 0.6, 1.6 ) : r;   // odległość do płaszczyzny ścianki
				float rs = gameLabCubeDist( shadowMap, d, n, f );
				if ( rs < rp - bias ) { sum += rs; cnt += 1.0; }
			}
			if ( cnt < 0.5 ) return 1.0;
			float rb = sum / cnt, pen = clamp( size * ( r - rb ) / ( rb * r ), 1.2 * texel, GL_LAMP_MAX ), lit = 0.0;
			for ( int i = 0; i < GL_LAMP_TAPS; i ++ ) {
				vec2 o = gameLabVogel( i, GL_LAMP_TAPS, phi + 1.7 ) * pen;
				vec3 d = normalize( dir + t * o.x + b * o.y );
				float den = dot( d, N ), rp = abs( den ) > 1e-4 ? r * clamp( dn / den, 0.6, 1.6 ) : r;
				lit += step( rp - bias, gameLabCubeDist( shadowMap, d, n, f ) );
			}
			return mix( 1.0, lit / float( GL_LAMP_TAPS ), intensity );
		}
	#endif
`.replace(/GL_LAMP_MAX/g, LAMP_MAX.toFixed(3)).replace(/GL_LAMP_SEARCH/g, String(LAMP_SEARCH)).replace(/GL_LAMP_TAPS/g, String(LAMP_TAPS));

// wywołania w pętli świateł: lampa z rozmiarem (ujemny shadowRadius) idzie do miękkiego cienia, reszta — jak dotąd
const POINT_CALL = 'getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar )';
const SPOT_CALL = 'getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] )';
const LAMP_NORMAL = /* glsl */`
#if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_BASIC ) && ( NUM_POINT_LIGHT_SHADOWS > 0 || NUM_SPOT_LIGHT_SHADOWS > 0 )
	// normalna ścianki z pochodnych położenia (poza warunkami i pętlami)
	vec3 gameLabFaceNormal = inverseTransformDirection( normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ), viewMatrix );
#endif
IncidentLight directLight;`;
const lampCalls = `
#if defined( SHADOWMAP_TYPE_BASIC )
	#define GAMELAB_POINT_SHADOW( i, s ) ( s.shadowRadius < 0.0 ? gameLabPointShadow( pointShadowMap[ i ], s.shadowMapSize, s.shadowIntensity, - s.shadowRadius, vPointShadowCoord[ i ].xyz, s.shadowCameraNear, s.shadowCameraFar, gameLabFaceNormal ) : getPointShadow( pointShadowMap[ i ], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vPointShadowCoord[ i ], s.shadowCameraNear, s.shadowCameraFar ) )
	#define GAMELAB_SPOT_SHADOW( i, s ) ( s.shadowRadius < 0.0 ? gameLabSpotShadow( spotShadowMap[ i ], spotLightMatrix[ i ], s.shadowMapSize, s.shadowIntensity, - s.shadowRadius, vSpotLightCoord[ i ], gameLabFaceNormal ) : getShadow( spotShadowMap[ i ], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vSpotLightCoord[ i ] ) )
#else
	#define GAMELAB_POINT_SHADOW( i, s ) getPointShadow( pointShadowMap[ i ], s.shadowMapSize, s.shadowIntensity, s.shadowBias, max( s.shadowRadius, 0.5 ), vPointShadowCoord[ i ], s.shadowCameraNear, s.shadowCameraFar )
	#define GAMELAB_SPOT_SHADOW( i, s ) getShadow( spotShadowMap[ i ], s.shadowMapSize, s.shadowIntensity, s.shadowBias, max( s.shadowRadius, 0.5 ), vSpotLightCoord[ i ] )
#endif
`;

function patch() {
  const C = THREE.ShaderChunk, src = C.shadowmap_pars_fragment;
  if (src.includes('gameLabCascadeScale')) return true;
  const a = src.indexOf('\t#if NUM_SUN_LIGHT_SHADOWS > 0\n\t\tfloat getSunShadow('), b = src.indexOf('\t#if NUM_POINT_LIGHT_SHADOWS > 0', a);
  // ostatnia (zwykła) wersja getShadow — dla BasicShadowMap
  const e = src.lastIndexOf('\t#else\n\t\tfloat getShadow( sampler2D shadowMap', a), f = src.indexOf('\t#endif\n\t#if NUM_SUN_LIGHT_SHADOWS > 0\n\t\tfloat getSunShadow(', e);
  if (a < 0 || b < 0 || e < 0 || f < 0) { console.warn('shadows.js: Three shadow chunk changed — soft sun shadows off'); return false; }
  C.shadowmap_pars_fragment = src.slice(0, e) + '\t#else\n' + BASIC_SHADOW + src.slice(f, a) + COMMON + SUN_SHADOW + LAMP_SHADOW + src.slice(b);
  return true;
}
export const SOFT_SHADOWS_READY = patch();
function patchLamps() {
  const C = THREE.ShaderChunk, s = C.lights_fragment_begin;
  if (s.includes('gameLabFaceNormal')) return true;
  if (!SOFT_SHADOWS_READY || !s.includes(POINT_CALL) || !s.includes(SPOT_CALL) || !s.includes('IncidentLight directLight;')) { console.warn('shadows.js: Three light chunk changed — soft lamp shadows off'); return false; }
  C.lights_fragment_begin = lampCalls + s.replace('IncidentLight directLight;', LAMP_NORMAL).replace(POINT_CALL, 'GAMELAB_POINT_SHADOW( UNROLLED_LOOP_INDEX, pointLightShadow )').replace(SPOT_CALL, 'GAMELAB_SPOT_SHADOW( UNROLLED_LOOP_INDEX, spotLightShadow )');
  return true;
}
export const LAMP_SHADOWS_READY = patchLamps();

// dropShadowMap(light, renderer) — zwalnia mapę cienia światła. Three r186 przy zwalnianiu mapy światła punktowego nie
// usuwa z karty jej sześciennej tekstury głębi (setupDepthTexture tworzy ją poza rejestrem tekstur) — przy boku 512 to
// ok. 6 MB na lampę za każdym razem; tu usuwana wprost.
export function dropShadowMap(light, renderer = null) {
  const s = light && light.shadow; if (!s || !s.map) return;
  const dt = s.map.depthTexture, raw = renderer && light.isPointLight && dt ? renderer.properties.get(dt).__webglTexture : null;
  s.map.dispose(); s.map = null;
  if (raw) { const gl = renderer.getContext(); if (gl.isTexture(raw)) gl.deleteTexture(raw); renderer.resetState(); }
}

// softLamp(light, { size, map, near, far, still }) — cień lampy (SpotLight, PointLight): size — promień świecącej
//   powierzchni [m], map — bok mapy (światło punktowe: ściana sześcianu), near — najbliższa przeszkoda [m], far — zasięg
//   cienia [m] (domyślnie zasięg światła albo 30 m), renderer — do zwolnienia poprzedniej mapy, still — mapa liczona tylko na żądanie (light.shadow.needsUpdate = true)
export function softLamp(light, { size = 0.05, map = light.isPointLight ? 512 : 1024, near = 0.05, far = 0, still = false, renderer = null } = {}) {
  if (!light || !(light.isSpotLight || light.isPointLight)) throw new Error('softLamp: a SpotLight or a PointLight');
  for (const [k, v, lo, hi] of [['size', size, 0.0005, 2], ['map', map, 64, 4096], ['near', near, 0.0005, 5], ['far', far, 0, 2000]]) if (!(Number.isFinite(v) && v >= lo && v <= hi)) throw new Error(`softLamp: ${k} — a number from ${lo} to ${hi}`);
  const s = light.shadow; light.castShadow = true;
  s.radius = -size; s.bias = -0.0012 * near; s.normalBias = 0.004;   // bias (tylko ostry cień): zapis głębi zależy od near — ok. 1 cm na 3 m
  s.camera.near = near; s.camera.far = far || light.distance || 30; s.camera.updateProjectionMatrix();
  if (s.mapSize.x !== map) { s.mapSize.set(map, map); dropShadowMap(light, renderer); }
  s.autoUpdate = !still; s.needsUpdate = true;
  return light;
}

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
    if (sun.shadow.mapSize.x !== L.map) { sun.shadow.mapSize.set(L.map, L.map); dropShadowMap(sun, renderer); }
    sun.userData.shadowDist = L.dist; sun.userData.farMinR = farMinR(L);
    sun.shadow.camera.far = L.dist;
    sun.shadow.radius = useSoft ? MAX_TEXELS + 1 : 2;   // wcięcie kafelków kaskad w mapie: filtr nie czyta sąsiedniej kaskady
  }
  if (renderer) {
    const type = useSoft ? THREE.BasicShadowMap : THREE.PCFShadowMap;
    if (renderer.shadowMap.type !== type) {
      renderer.shadowMap.type = type; renderer.shadowMap.needsUpdate = true;
      dropShadowMap(sun, renderer);
      if (scene) scene.traverse((o) => {
        // mapy lamp liczone na żądanie mają inny rodzaj tekstury przy cieniu ostrym i miękkim — od nowa
        if (o.isLight && o.shadow && o.shadow.map && o !== sun) { dropShadowMap(o, renderer); o.shadow.needsUpdate = true; }
        const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { x.needsUpdate = true; });
      });
    }
  }
}
