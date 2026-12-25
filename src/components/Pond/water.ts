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
  varying vec3 vView;
  varying vec2 vPlace;
  varying float vHeight;
  void main() {
    // One normal per facet, to match the low-poly shore.
    vec3 normal = normalize(cross(dFdx(vView), dFdy(vView)));
    float distance = length(vPlace);
    vec3 color = mix(uDeep, uShallow, smoothstep(0.15, 0.95, distance / uRadius));
    color *= 0.5 + 0.68 * max(dot(normal, uSun), 0.0);
    color += uFoam * 0.55 * pow(max(dot(reflect(-uSun, normal), normalize(-vView)), 0.0), 24.0);
    color = mix(color, uFoam, smoothstep(0.018, 0.09, vHeight) * 0.75);
    color *= 1.0 - uShade * (1.0 - smoothstep(uCoin * 0.7, uCoin * 1.15, distance));
    gl_FragColor = vec4(color, 0.86);
    #include <colorspace_fragment>
  }
`

/** Made here and not in JSX: fiber copies the uniforms it is given, so later changes would not arrive. */
export const createWaterMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: {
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

export const WATER_COLORS = {
  light: { deep: '#1f86b8', shallow: '#6fd0dc', foam: '#ffffff' },
  dark: { deep: '#12506f', shallow: '#3d93a3', foam: '#dff4f7' },
}
