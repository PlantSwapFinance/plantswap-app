import * as THREE from 'three'
import { STEM, mergeParts, paint } from 'views/Home/scene/geometry'

const WOOD = '#9a6a42'
const WOOD_LIGHT = '#c08f5c'
const ROCK = '#a9aba3'
const ROCK_DARK = '#8d9088'

/*
 * A spring and its gate stand around their own origin on the ground. +x leads away from the pond,
 * so the water comes from +x, passes under the gate at 0 and leaves towards -x.
 */

/** Height of the water in the basin of a spring, and where its middle is. */
export const BASIN = { x: 0.42, y: 0.5, radius: 0.27 }

/** The rocks around the spring and the frame its gate slides in. */
export const createSpringGeometry = (): THREE.BufferGeometry => {
  const rock = (x: number, y: number, z: number, size: number, color: string) =>
    paint(new THREE.DodecahedronGeometry(size, 0), color, { position: [x, y, z], rotation: [x * 5, z * 7, y * 3] })
  return mergeParts([
    paint(new THREE.CylinderGeometry(0.34, 0.5, 0.46, 9), ROCK_DARK, { position: [BASIN.x, 0.22, 0] }),
    rock(0.72, 0.36, 0.1, 0.26, ROCK),
    rock(0.62, 0.34, -0.3, 0.24, ROCK_DARK),
    rock(0.55, 0.3, 0.36, 0.22, ROCK),
    rock(0.24, 0.24, 0.46, 0.18, ROCK_DARK),
    rock(0.26, 0.24, -0.46, 0.18, ROCK),
    ...[-1, 1].map((side) =>
      paint(new THREE.BoxGeometry(0.13, 1.95, 0.13), WOOD, { position: [0, 0.95, side * 0.42] }),
    ),
    paint(new THREE.BoxGeometry(0.17, 0.13, 1.1), WOOD_LIGHT, { position: [0, 1.93, 0] }),
  ])
}

/** The plank that is lifted, with its middle at the origin. */
export const createGateGeometry = (): THREE.BufferGeometry =>
  mergeParts([
    ...[-1, 0, 1].map((row) =>
      paint(new THREE.BoxGeometry(0.08, 0.17, 0.72), row ? WOOD_LIGHT : '#b28250', { position: [0, row * 0.18, 0] }),
    ),
    ...[-1, 1].map((side) =>
      paint(new THREE.BoxGeometry(0.11, 0.54, 0.07), STEM, { position: [-0.01, 0, side * 0.2] }),
    ),
  ])

/** The wooden channel to the pond, from x = 0 to 1. The scene stretches it to the shore. */
export const createChannelGeometry = (): THREE.BufferGeometry =>
  mergeParts([
    paint(new THREE.BoxGeometry(1, 0.05, 0.56), WOOD, { position: [0.5, 0, 0] }),
    ...[-1, 1].map((side) =>
      paint(new THREE.BoxGeometry(1, 0.17, 0.05), WOOD_LIGHT, { position: [0.5, 0.07, side * 0.28] }),
    ),
  ])

const STREAM_STEPS = 16
/** The part of the steps that lie in the channel. The others fall into the pond. */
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

/** An open water lily of radius 1. The scene squeezes it into a bud. */
export const createLilyGeometry = (): THREE.BufferGeometry => {
  const petal = (angle: number, tilt: number, size: number, color: string) => {
    const shape = new THREE.ConeGeometry(0.27 * size, size, 4)
    // The foot of the petal goes to the origin, so it opens around it.
    shape.scale(1, 1, 0.35)
    shape.translate(0, size / 2, 0)
    shape.rotateX(tilt)
    return paint(shape, color, { rotation: [0, angle, 0] })
  }
  const ring = (count: number, tilt: number, size: number, color: string, turn = 0) =>
    Array.from({ length: count }, (_, i) => petal(turn + (i / count) * Math.PI * 2, tilt, size, color))
  return mergeParts([
    ...ring(7, 1.15, 1, '#f7c3dc'),
    ...ring(5, 0.65, 0.8, '#fde6f0', 0.4),
    paint(new THREE.IcosahedronGeometry(0.2, 0), '#f6d04d', { position: [0, 0.25, 0] }),
  ])
}

export const createCloudGeometry = (): THREE.BufferGeometry =>
  mergeParts(
    (
      [
        [0, 0, 0, 0.3],
        [0.32, -0.05, 0.02, 0.22],
        [-0.32, -0.04, 0, 0.23],
        [0.12, 0.17, -0.04, 0.2],
      ] as const
    ).map(([x, y, z, size]) => paint(new THREE.IcosahedronGeometry(size, 1), '#ffffff', { position: [x, y, z] })),
  )
