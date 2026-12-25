import * as THREE from 'three'
import { WAVE_GLSL } from './pondMotion'

const WATER_VERTEX = /* glsl */ `
  uniform float uRadius;
  uniform vec2 uWaves[3];
  varying vec3 vView;
  varying vec2 vPlace;
  varying float vHeight;
  ${WAVE_GLSL}
  void main() {
    vec2 place = position.xz * uRadius;
    float distance = length(place);
    float height = 0.0;
    for (int i = 0; i < 3; i++) height += waveHeight(uWaves[i], distance);
    // Waves die out before the shore, so they never wash over the grass.
    height *= 1.0 - smoothstep(0.72, 0.98, length(position.xz));
    vec4 view = viewMatrix * modelMatrix * vec4(place.x, height, place.y, 1.0);
    vView = view.xyz;
    vPlace = place;
    vHeight = height;
    gl_Position = projectionMatrix * view;
  }
`

const WATER_FRAGMENT = /* glsl */ `
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uFoam;
  uniform vec3 uSun;
  uniform float uRadius;
  uniform float uCoin;
  uniform float uShade;
  #ifdef TWO_WATERS
  uniform vec3 uDeep2;
  uniform vec3 uShallow2;
  uniform float uSplit;
  #endif
  varying vec3 vView;
  varying vec2 vPlace;
  varying float vHeight;
  void main() {
    // One normal per facet, to match the low-poly shore.
    vec3 normal = normalize(cross(dFdx(vView), dFdy(vView)));
    float distance = length(vPlace);
    float shore = smoothstep(0.15, 0.95, distance / uRadius);
    vec3 color = mix(uDeep, uShallow, shore);
    #ifdef TWO_WATERS
    // The two waters meet along a wavy line. Without any of one, the line lies outside the pond.
    float line = (uSplit * 2.0 - 1.0) * 1.2 + 0.06 * sin(vPlace.y / uRadius * 9.0);
    color = mix(color, mix(uDeep2, uShallow2, shore), smoothstep(-0.035, 0.035, vPlace.x / uRadius - line));
    #endif
    color *= 0.5 + 0.68 * max(dot(normal, uSun), 0.0);
    color += uFoam * 0.55 * pow(max(dot(reflect(-uSun, normal), normalize(-vView)), 0.0), 24.0);
    color = mix(color, uFoam, smoothstep(0.018, 0.09, vHeight) * 0.75);
    color *= 1.0 - uShade * (1.0 - smoothstep(uCoin * 0.7, uCoin * 1.15, distance));
    gl_FragColor = vec4(color, 0.86);
    #include <colorspace_fragment>
  }
`

/**
 * Made here and not in JSX: fiber copies the uniforms it is given, so later changes would not arrive.
 * With `twoWaters`, `uSplit` is the part of the pond that has the first colour, from the left.
 */
export const createWaterMaterial = ({ twoWaters = false } = {}) =>
  new THREE.ShaderMaterial({
    defines: twoWaters ? { TWO_WATERS: '' } : {},
    uniforms: {
      ...(twoWaters && {
        uDeep2: { value: new THREE.Color() },
        uShallow2: { value: new THREE.Color() },
        uSplit: { value: 0.5 },
      }),
      uRadius: { value: 1 },
      uWaves: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] },
      uDeep: { value: new THREE.Color() },
      uShallow: { value: new THREE.Color() },
      uFoam: { value: new THREE.Color() },
      uSun: { value: new THREE.Vector3() },
      uCoin: { value: 0 },
      uShade: { value: 0 },
    },
    vertexShader: WATER_VERTEX,
    fragmentShader: WATER_FRAGMENT,
    side: THREE.DoubleSide,
    transparent: true,
  })
