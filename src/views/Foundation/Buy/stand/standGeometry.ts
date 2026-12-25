import * as THREE from 'three'
import { STEM, createLeafParts, mergeParts, paint } from 'views/Home/scene/geometry'
import {
  BEAM_REACH,
  CHAIN_LENGTH,
  COUNTER_FRONT,
  COUNTER_WIDTH,
  COUNTER_Y,
  CRATE,
  JAR,
  PAN_RADIUS,
  PIVOT,
  SACK_HEIGHT,
  jitter,
} from './standLayout'

const WOOD = ['#b9804f', '#ad7444', '#c28b5a']
const WOOD_DARK = '#8a5a36'
const WOOD_PALE = '#d3a673'
const BRASS = '#d9a441'
const BRASS_DARK = '#b98225'
const STRAW = '#e3c56e'
const BURLAP = '#d8b583'
const BURLAP_DARK = '#c19a66'
const AWNING = ['#3f9f52', '#fff4dc']

const box = (width: number, height: number, depth: number) => new THREE.BoxGeometry(width, height, depth)

/** A round piece of ground with soil under it. */
export const createIsland = (grass: string): THREE.BufferGeometry => {
  const parts = [
    paint(new THREE.CylinderGeometry(3.4, 3.36, 0.12, 48), grass, { position: [0, -0.06, 0] }),
    paint(new THREE.CylinderGeometry(3.34, 2.8, 0.3, 48), '#7d5a40', { position: [0, -0.27, 0] }),
  ]
  return mergeParts(parts)
}

/** The counter, its posts, the awning and the sign with the leaf. */
export const createStand = (): THREE.BufferGeometry => {
  const parts: THREE.BufferGeometry[] = []
  const backZ = -0.75
  const middleZ = (COUNTER_FRONT + backZ) / 2

  // Counter: a top that sticks out over upright planks.
  parts.push(
    paint(box(COUNTER_WIDTH + 0.16, 0.1, COUNTER_FRONT - backZ), WOOD_PALE, {
      position: [0, COUNTER_Y - 0.05, middleZ],
    }),
    paint(box(COUNTER_WIDTH, 0.09, 0.05), WOOD_DARK, { position: [0, COUNTER_Y - 0.2, COUNTER_FRONT - 0.09] }),
    paint(box(COUNTER_WIDTH, 0.09, 0.05), WOOD_DARK, { position: [0, 0.16, COUNTER_FRONT - 0.09] }),
  )
  const planks = 14
  for (let i = 0; i < planks; i++) {
    const width = COUNTER_WIDTH / planks
    parts.push(
      paint(box(width - 0.02, COUNTER_Y - 0.1, 0.06), WOOD[i % 3], {
        position: [(i - (planks - 1) / 2) * width, (COUNTER_Y - 0.1) / 2, COUNTER_FRONT - 0.15],
      }),
    )
  }
  for (const side of [-1, 1]) {
    const x = side * (COUNTER_WIDTH / 2 - 0.03)
    parts.push(
      paint(box(0.06, COUNTER_Y - 0.1, 1.35), WOOD[1], { position: [x, (COUNTER_Y - 0.1) / 2, middleZ] }),
      paint(box(0.13, 4.3, 0.13), WOOD_DARK, { position: [x, 2.15, backZ + 0.1] }),
      paint(box(0.13, 3.86, 0.13), WOOD_DARK, { position: [x, 1.93, COUNTER_FRONT - 0.13] }),
    )
  }

  // Awning: striped cloth that falls to the front, with a scalloped edge.
  const back = { y: 4.42, z: backZ - 0.05 }
  const front = { y: 3.86, z: COUNTER_FRONT + 0.3 }
  const slope = Math.atan2(back.y - front.y, front.z - back.z)
  const length = Math.hypot(back.y - front.y, front.z - back.z)
  const stripes = 11
  const width = (COUNTER_WIDTH + 0.5) / stripes
  for (let i = 0; i < stripes; i++) {
    const x = (i - (stripes - 1) / 2) * width
    const color = AWNING[i % 2]
    parts.push(
      paint(box(width, 0.05, length), color, {
        position: [x, (back.y + front.y) / 2, (back.z + front.z) / 2],
        rotation: [slope, 0, 0],
      }),
      paint(new THREE.CylinderGeometry(width / 2, width / 2, 0.04, 10, 1, false, -Math.PI / 2, Math.PI), color, {
        position: [x, front.y - 0.02, front.z],
        rotation: [Math.PI / 2, 0, 0],
      }),
    )
  }

  // Sign: a slice of wood with the leaves of the logo.
  const sign: [number, number, number] = [0, 4.12, front.z + 0.08]
  parts.push(
    paint(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 20), WOOD_DARK, {
      position: sign,
      rotation: [Math.PI / 2, 0, 0],
    }),
    paint(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 20), '#fff4dc', {
      position: sign,
      rotation: [Math.PI / 2, 0, 0],
    }),
    paint(box(0.035, 0.36, 0.03), STEM, { position: [0, sign[1] - 0.1, sign[2] + 0.07] }),
    ...createLeafParts(0.34, 0.2, 3, { position: [0, sign[1] - 0.04, sign[2] + 0.07], rotation: [0, 0, 0.75] }),
    ...createLeafParts(0.34, 0.2, 3, { position: [0, sign[1] - 0.04, sign[2] + 0.07], rotation: [0, 0, -0.75] }),
  )
  return mergeParts(parts)
}

/** What of the scale does not move. */
export const createScaleFoot = (): THREE.BufferGeometry =>
  mergeParts([
    paint(new THREE.CylinderGeometry(0.4, 0.46, 0.08, 20), WOOD_DARK, { position: [0, COUNTER_Y + 0.04, PIVOT[2]] }),
    paint(new THREE.CylinderGeometry(0.14, 0.26, 0.12, 16), BRASS_DARK, { position: [0, COUNTER_Y + 0.14, PIVOT[2]] }),
    paint(new THREE.CylinderGeometry(0.045, 0.07, PIVOT[1] - COUNTER_Y - 0.1, 12), BRASS, {
      position: [0, (PIVOT[1] + COUNTER_Y + 0.1) / 2, PIVOT[2]],
    }),
    paint(new THREE.SphereGeometry(0.1, 14, 10), BRASS_DARK, { position: [0, PIVOT[1] + 0.13, PIVOT[2]] }),
  ])

/** The beam, with the point it turns around as its origin. */
export const createBeam = (): THREE.BufferGeometry => {
  const half = (side: number) =>
    paint(new THREE.CylinderGeometry(0.03, 0.065, BEAM_REACH, 8), BRASS, {
      position: [(side * BEAM_REACH) / 2, 0, 0.08],
      rotation: [0, 0, (-side * Math.PI) / 2],
    })
  return mergeParts([
    half(-1),
    half(1),
    paint(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 16), BRASS_DARK, {
      position: [0, 0, 0.08],
      rotation: [Math.PI / 2, 0, 0],
    }),
    paint(new THREE.ConeGeometry(0.035, 0.42, 6), BRASS_DARK, { position: [0, -0.26, 0.1], rotation: [Math.PI, 0, 0] }),
    ...[-1, 1].map((side) =>
      paint(new THREE.SphereGeometry(0.055, 10, 8), BRASS_DARK, { position: [side * BEAM_REACH, 0, 0.08] }),
    ),
  ])
}

/** A pan and its chains, with the hook it hangs from as its origin. */
export const createPan = (): THREE.BufferGeometry => {
  const parts = [
    paint(new THREE.CylinderGeometry(PAN_RADIUS, PAN_RADIUS * 0.72, 0.1, 24), BRASS, {
      position: [0, -CHAIN_LENGTH - 0.05, 0],
    }),
    paint(new THREE.TorusGeometry(PAN_RADIUS, 0.025, 6, 28), BRASS_DARK, {
      position: [0, -CHAIN_LENGTH, 0],
      rotation: [Math.PI / 2, 0, 0],
    }),
  ]
  const top = new THREE.Vector3(0, 0, 0)
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 - Math.PI / 2
    const end = new THREE.Vector3(Math.cos(angle) * PAN_RADIUS, -CHAIN_LENGTH, Math.sin(angle) * PAN_RADIUS)
    const chain = new THREE.CylinderGeometry(0.011, 0.011, end.length(), 4, 1, true)
    chain.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(end).normalize()),
    )
    parts.push(paint(chain, BRASS_DARK, { position: [end.x / 2, end.y / 2, end.z / 2] }))
  }
  return mergeParts(parts)
}

/** An open crate of slats, half full of straw. Its origin is the middle of its bottom. */
export const createCrate = (): THREE.BufferGeometry => {
  const { width, height, depth } = CRATE
  const parts: THREE.BufferGeometry[] = [
    paint(box(width - 0.08, 0.05, depth - 0.08), STRAW, { position: [0, 0.16, 0] }),
  ]
  const slat = 0.115
  const slats = 3
  for (let i = 0; i < slats; i++) {
    const y = slat / 2 + (i * (height - slat)) / (slats - 1)
    const color = WOOD[i % 3]
    for (const side of [-1, 1]) {
      parts.push(
        paint(box(width, slat, 0.04), color, { position: [0, y, side * (depth / 2)] }),
        paint(box(0.04, slat, depth), color, { position: [side * (width / 2), y, 0] }),
      )
    }
  }
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      parts.push(
        paint(box(0.09, height + 0.03, 0.05), WOOD_DARK, {
          position: [x * (width / 2 - 0.05), height / 2, z * (depth / 2 + 0.03)],
        }),
      )
    }
  }
  // Loose straw on top.
  for (let i = 0; i < 14; i++) {
    parts.push(
      paint(box(0.26, 0.015, 0.02), i % 2 ? STRAW : '#cfae55', {
        position: [jitter(i, 1) * (width - 0.3), 0.19 + i * 0.001, jitter(i, 2) * (depth - 0.2)],
        rotation: [0, jitter(i, 3) * 6, jitter(i, 4) * 0.4],
      }),
    )
  }
  return mergeParts(parts)
}

/** A tied sack with a leaf printed on it. Its origin is its foot. */
export const createSack = (): THREE.BufferGeometry => {
  const profile: [number, number][] = [
    [0, 0],
    [0.13, 0.005],
    [0.17, 0.06],
    [0.175, 0.15],
    [0.15, 0.24],
    [0.09, 0.3],
    [0.045, 0.325],
  ]
  const body = new THREE.LatheGeometry(
    profile.map(([x, y]) => new THREE.Vector2(x, y)),
    10,
  )
  return mergeParts([
    paint(body, BURLAP),
    paint(new THREE.CylinderGeometry(0.052, 0.052, 0.03, 8), '#7a4a2a', { position: [0, 0.33, 0] }),
    paint(new THREE.CylinderGeometry(0.1, 0.045, SACK_HEIGHT - 0.34, 8, 1, true), BURLAP_DARK, {
      position: [0, (SACK_HEIGHT + 0.34) / 2, 0],
    }),
    ...createLeafParts(0.13, 0.08, 2, { position: [0, 0.085, 0.176], rotation: [-0.03, 0, 0.6] }),
    ...createLeafParts(0.13, 0.08, 2, { position: [0, 0.085, 0.176], rotation: [-0.03, 0, -0.6] }),
  ])
}

/** The glass of a jar, open at the top. */
export const createJarGlass = (): THREE.BufferGeometry =>
  mergeParts([
    paint(new THREE.CylinderGeometry(JAR.radius, JAR.radius, JAR.height, 20, 1, true), '#ffffff', {
      position: [0, JAR.height / 2, 0],
    }),
  ])

/** The solid parts of a jar: its bottom and its rim. */
export const createJarRim = (): THREE.BufferGeometry =>
  mergeParts([
    paint(new THREE.CylinderGeometry(JAR.radius, JAR.radius, 0.02, 20), '#cfe6e2', { position: [0, 0.01, 0] }),
    paint(new THREE.TorusGeometry(JAR.radius, 0.018, 6, 24), '#e9f6f3', {
      position: [0, JAR.height, 0],
      rotation: [Math.PI / 2, 0, 0],
    }),
  ])
