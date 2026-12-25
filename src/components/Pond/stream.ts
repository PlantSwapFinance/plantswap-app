import * as THREE from 'three'
import { mergeParts, paint } from 'views/Home/scene/geometry'

/** Water on its way in or out of a pond, and the wood it runs through. */

export const WOOD = '#9a6a42'
export const WOOD_LIGHT = '#c08f5c'

/** The wooden channel for a stream, from x = 0 to 1. The scene stretches it to its length. */
export const createChannelGeometry = (): THREE.BufferGeometry =>
  mergeParts([
    paint(new THREE.BoxGeometry(1, 0.05, 0.56), WOOD, { position: [0.5, 0, 0] }),
    ...[-1, 1].map((side) =>
      paint(new THREE.BoxGeometry(1, 0.17, 0.05), WOOD_LIGHT, { position: [0.5, 0.07, side * 0.28] }),
    ),
  ])

const STREAM_STEPS = 16
/** The part of the steps that lie in the channel. The others fall. */
const CHANNEL_STEPS = 10

export interface Stream {
  geometry: THREE.BufferGeometry
  /** `from` and `lip` are the ends of the channel, as distance and height; the water falls from the lip to `surface`. */
  setPath: (from: [number, number], lip: [number, number], surface: number, width: number) => void
}

/** A ribbon of water. Its uv.y is the distance along it, for the shader. */
export const createStream = (): Stream => {
  const count = (STREAM_STEPS + 1) * 2
  const geometry = new THREE.BufferGeometry()
  const positions = new THREE.Float32BufferAttribute(count * 3, 3)
  const uvs = new THREE.Float32BufferAttribute(count * 2, 2)
  const indices: number[] = []
  for (let i = 0; i < STREAM_STEPS; i++) {
    const a = i * 2
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
  }
  geometry.setAttribute('position', positions)
  geometry.setAttribute('uv', uvs)
  geometry.setIndex(indices)

  const setPath: Stream['setPath'] = (from, lip, surface, width) => {
    const fall = Math.max(lip[1] - surface, 0)
    let length = 0
    let last = from
    for (let i = 0; i <= STREAM_STEPS; i++) {
      let point: [number, number]
      if (i <= CHANNEL_STEPS) {
        const part = i / CHANNEL_STEPS
        point = [from[0] + (lip[0] - from[0]) * part, from[1] + (lip[1] - from[1]) * part]
      } else {
        const part = (i - CHANNEL_STEPS) / (STREAM_STEPS - CHANNEL_STEPS)
        point = [lip[0] - 0.28 * part, lip[1] - fall * part * part]
      }
      length += Math.hypot(point[0] - last[0], point[1] - last[1])
      last = point
      ;[-1, 1].forEach((side, j) => {
        positions.setXYZ(i * 2 + j, point[0], point[1], (side * width) / 2)
        uvs.setXY(i * 2 + j, j, length)
      })
    }
    positions.needsUpdate = true
    uvs.needsUpdate = true
  }
  return { geometry, setPath }
}

const STREAM_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const STREAM_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uFoam;
  uniform float uFlow;
  varying vec2 vUv;
  void main() {
    float lane = floor(vUv.x * 5.0);
    float along = fract(vUv.y * 1.6 - uFlow * 1.7 + fract(lane * 0.618) * 1.0);
    float streak = step(0.62, along) * step(0.2, fract(lane * 0.37 + 0.3));
    gl_FragColor = vec4(mix(uColor, uFoam, streak * 0.55), 0.94);
    #include <colorspace_fragment>
  }
`

export const createStreamMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color() }, uFoam: { value: new THREE.Color() }, uFlow: { value: 0 } },
    vertexShader: STREAM_VERTEX,
    fragmentShader: STREAM_FRAGMENT,
    side: THREE.DoubleSide,
    transparent: true,
  })
