import * as THREE from 'three'
import { LEAF_DARK, LEAF_LIGHT, STEM, mergeParts, paint } from 'views/Home/scene/geometry'
import { CREAM, GOLD, RED, STONE, WOOD, WOOD_DARK, ball, box, post } from './shapes'

/**
 * The collectibles, as low-poly figures: the farmer, the gardener, the pickup
 * and the tractor. They live all over the valley. One draw call each.
 */

type Parts = THREE.BufferGeometry[]

const SKIN = '#f5d58f'
const NAVY = '#22324f'
const GLASS = '#8cc4dc'
const HAIR = '#ee6a2c'
const BLUE = '#2f8fc0'

interface Outfit {
  shirt: string
  overalls?: string
  /** The farmer wears a cap and a beard, the gardener a ponytail. */
  kind?: 'farmer' | 'gardener'
  /** Where the right hand is. */
  arm?: 'down' | 'up' | 'front'
}

/** About 2.1 high, feet at the origin, facing +z. */
export const createPerson = ({ shirt, overalls = BLUE, kind = 'farmer', arm = 'down' }: Outfit) => {
  const limb = (length: number) => new THREE.CylinderGeometry(0.1, 0.12, length, 6)
  const rightArm: Record<NonNullable<Outfit['arm']>, Parts> = {
    down: [
      paint(limb(0.66), shirt, { position: [0.42, 1.1, 0], rotation: [0, 0, 0.2] }),
      ball(0.11, [0.5, 0.74, 0], SKIN),
    ],
    up: [
      paint(limb(0.66), shirt, { position: [0.48, 1.66, 0], rotation: [0, 0, -0.4] }),
      ball(0.12, [0.63, 2.04, 0], SKIN),
    ],
    front: [
      paint(limb(0.62), shirt, { position: [0.36, 1.22, 0.3], rotation: [Math.PI / 2 - 0.2, 0, 0] }),
      ball(0.11, [0.36, 1.28, 0.64], SKIN),
    ],
  }
  const head: Parts =
    kind === 'farmer'
      ? [
          paint(new THREE.SphereGeometry(0.32, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), RED, { position: [0, 1.86, 0] }),
          ball(0.09, [-0.3, 1.88, -0.12], RED, 0),
          box([0.2, 0.08, 0.06], [-0.4, 1.8, -0.14], RED, [0, 0, 0.5]),
          ball(0.27, [0, 1.64, 0.07], NAVY, 1, [1, 0.75, 0.95]),
        ]
      : [
          paint(new THREE.SphereGeometry(0.33, 9, 5, 0, Math.PI * 2, 0, Math.PI / 1.8), HAIR, {
            position: [0, 1.85, -0.03],
            rotation: [-0.35, 0, 0],
          }),
          ball(0.15, [0, 1.72, -0.36], HAIR, 0, [0.8, 1.7, 0.8]),
        ]
  return mergeParts([
    ...[-0.17, 0.17].flatMap((x) => [
      box([0.27, 0.62, 0.3], [x, 0.42, 0], overalls),
      box([0.28, 0.16, 0.44], [x, 0.08, 0.06], NAVY),
    ]),
    paint(new THREE.CylinderGeometry(0.33, 0.41, 0.56, 9), overalls, { position: [0, 0.94, 0] }),
    paint(new THREE.CylinderGeometry(0.22, 0.33, 0.36, 9), shirt, { position: [0, 1.38, 0] }),
    ...[-0.15, 0.15].map((x) => box([0.09, 0.4, 0.05], [x, 1.36, 0.27], overalls, [-0.25, 0, 0])),
    box([0.3, 0.24, 0.05], [0, 1.08, 0.36], '#246a95'),
    paint(limb(0.66), shirt, { position: [-0.42, 1.1, 0], rotation: [0, 0, -0.2] }),
    ball(0.11, [-0.5, 0.74, 0], SKIN),
    ...rightArm[arm],
    ball(0.29, [0, 1.8, 0], SKIN),
    ...[-0.1, 0.1].map((x) => box([0.05, 0.07, 0.04], [x, 1.84, 0.28], NAVY)),
    ...head,
  ])
}

/** A wheel 1 high that rolls along x. */
export const createWheel = () =>
  mergeParts([
    paint(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 12), NAVY, { rotation: [Math.PI / 2, 0, 0] }),
    paint(new THREE.CylinderGeometry(0.28, 0.28, 0.38, 8), CREAM, { rotation: [Math.PI / 2, 0, 0] }),
    // Off-centre, so one can see it turn.
    ...[0, 1, 2].map((i) =>
      box([0.1, 0.26, 0.4], [Math.sin(i * 2.1) * 0.13, Math.cos(i * 2.1) * 0.13, 0], RED, [0, 0, -i * 2.1]),
    ),
  ])

/** The wheels of the tractor: where they are, and how big. */
export const TRACTOR_WHEELS = [
  { x: -0.75, z: 0.68, size: 1.45 },
  { x: -0.75, z: -0.68, size: 1.45 },
  { x: 0.95, z: 0.56, size: 0.9 },
  { x: 0.95, z: -0.56, size: 0.9 },
]

/** Without its wheels, facing +x. */
export const createTractorBody = () =>
  mergeParts([
    box([1.9, 0.62, 0.72], [0.55, 1.02, 0], RED),
    box([0.08, 0.5, 0.56], [1.52, 1, 0], NAVY),
    ...[-0.18, 0.18].map((z) => ball(0.09, [1.55, 1.2, z * 1.5], CREAM, 0)),
    box([1.1, 0.9, 0.95], [-0.65, 1.1, 0], '#c0392f'),
    box([0.95, 0.75, 0.86], [-0.65, 1.9, 0], GLASS),
    ...[-1.1, -0.2].flatMap((x) => [-0.42, 0.42].map((z) => box([0.08, 0.8, 0.08], [x, 1.9, z], RED))),
    box([1.2, 0.12, 1.08], [-0.65, 2.33, 0], RED),
    ...[-0.72, 0.72].map((z) => box([1.2, 0.12, 0.4], [-0.75, 1.5, z], RED)),
    post(0.06, 0.8, 0.85, 0.2, STONE, 1.3),
  ])

export const createTractor = () => {
  const wheel = createWheel()
  const wheels = TRACTOR_WHEELS.map(({ x, z, size }) =>
    wheel
      .clone()
      .scale(size, size, size)
      .translate(x, size / 2, z),
  )
  wheel.dispose()
  return mergeParts([createTractorBody(), ...wheels])
}

/** Facing +x. */
export const createPickup = (color: string, dark: string) => {
  const wheel = createWheel()
  const wheels = [-0.95, 0.95].flatMap((x) =>
    [-0.6, 0.6].map((z) => wheel.clone().scale(0.72, 0.72, 0.72).translate(x, 0.36, z)),
  )
  wheel.dispose()
  return mergeParts([
    box([3, 0.5, 1.24], [0, 0.72, 0], color),
    box([1, 0.62, 1.1], [0.2, 1.26, 0], GLASS),
    box([1.06, 0.12, 1.2], [0.18, 1.62, 0], color),
    ...[-0.32, 0.7].flatMap((x) => [-0.54, 0.54].map((z) => box([0.1, 0.62, 0.08], [x, 1.26, z], color))),
    ...[-0.58, 0.58].map((z) => box([1.2, 0.34, 0.08], [-0.92, 1.1, z], dark)),
    box([0.08, 0.34, 1.2], [-1.48, 1.1, 0], dark),
    box([0.14, 0.2, 1.34], [1.55, 0.55, 0], '#3f6fa8'),
    ...[-0.42, 0.42].map((z) => ball(0.12, [1.5, 0.82, z], CREAM, 0)),
    // What it carries.
    ...[-1.2, -0.7].flatMap((x, i) => [
      ball(0.24, [x, 1.2, -0.2], i ? GOLD : LEAF_LIGHT, 0),
      ball(0.22, [x + 0.1, 1.2, 0.24], i ? LEAF_DARK : RED, 0),
    ]),
    ...wheels,
  ])
}

export const createScarecrow = () =>
  mergeParts([
    post(0.07, 2.2, 0, 0, WOOD_DARK),
    box([2, 0.09, 0.09], [0, 1.5, 0], WOOD_DARK),
    box([0.7, 0.85, 0.4], [0, 1.3, 0], '#3f6fa8'),
    ...[-0.66, 0.66].map((x) => box([0.62, 0.26, 0.26], [x, 1.52, 0], '#ee8a3c')),
    ...[-1.04, 1.04].map((x) => paint(new THREE.ConeGeometry(0.17, 0.3, 5), GOLD, { position: [x, 1.46, 0] })),
    ball(0.28, [0, 2.05, 0], '#efd9a0'),
    ...[-0.1, 0.1].map((x) => box([0.06, 0.06, 0.04], [x, 2.1, 0.26], NAVY)),
    paint(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 10), GOLD, { position: [0, 2.25, 0] }),
    paint(new THREE.ConeGeometry(0.28, 0.42, 8), GOLD, { position: [0, 2.46, 0] }),
  ])

/** Wings spread along x. Narrowing it along x is a wing beat. */
export const createButterfly = (color = '#ffffff') =>
  mergeParts([
    box([0.05, 0.05, 0.3], [0, 0, 0], NAVY),
    ...[-1, 1].flatMap((side) => [
      paint(new THREE.CircleGeometry(0.2, 6), color, {
        position: [side * 0.2, 0, 0.08],
        rotation: [-Math.PI / 2, 0, 0],
      }),
      paint(new THREE.CircleGeometry(0.14, 6), CREAM, {
        position: [side * 0.16, 0.01, -0.14],
        rotation: [-Math.PI / 2, 0, 0],
      }),
    ]),
  ])

/** Flies towards +x. Its wings beat as it is squeezed along y. */
export const createBird = (color = '#ffffff') =>
  mergeParts([
    ball(0.17, [0, 0, 0], color, 0, [1.7, 0.8, 0.8]),
    ball(0.12, [0.26, 0.07, 0], color, 0),
    paint(new THREE.ConeGeometry(0.05, 0.15, 4), GOLD, { position: [0.42, 0.06, 0], rotation: [0, 0, -Math.PI / 2] }),
    ...[-1, 1].map((side) => box([0.2, 0.04, 0.6], [-0.02, 0.17, side * 0.32], '#b9d3dc', [-side * 0.5, 0, 0])),
  ])

/** Faces +x. */
export const createDuck = () =>
  mergeParts([
    ball(0.34, [0, 0.2, 0], '#ffffff', 1, [1.35, 0.72, 0.9]),
    paint(new THREE.ConeGeometry(0.15, 0.32, 5), '#ffffff', { position: [-0.46, 0.34, 0], rotation: [0, 0, 0.8] }),
    ball(0.2, [0.34, 0.56, 0], LEAF_DARK),
    box([0.22, 0.07, 0.16], [0.56, 0.52, 0], '#f2a33a'),
    box([0.04, 0.05, 0.3], [0.44, 0.62, 0], NAVY),
  ])

/** Faces +x. */
export const createFish = () =>
  mergeParts([
    ball(0.24, [0, 0, 0], '#ee8a3c', 1, [1.6, 0.9, 0.55]),
    paint(new THREE.ConeGeometry(0.2, 0.3, 4), '#ee8a3c', { position: [-0.45, 0, 0], rotation: [0, 0, -Math.PI / 2] }),
    ball(0.12, [-0.02, 0.04, 0], CREAM, 0, [1, 1.5, 1.3]),
  ])

/** Faces +x. */
export const createSheep = () =>
  mergeParts([
    ...[
      [0, 0.72, 0, 0.42],
      [-0.32, 0.7, 0.05, 0.34],
      [0.28, 0.76, -0.04, 0.34],
      [0, 0.92, 0.04, 0.3],
    ].map(([x, y, z, radius]) => ball(radius, [x, y, z], '#fbf6ea')),
    ball(0.2, [0.62, 0.86, 0], NAVY, 1, [1.1, 1, 0.8]),
    ...[-0.28, 0.24].flatMap((x) => [-0.18, 0.18].map((z) => post(0.05, 0.45, x, z, NAVY))),
  ])

/** A can that pours towards -x, with its spout at (-0.75, 0.3). */
export const createWateringCan = () =>
  mergeParts([
    paint(new THREE.CylinderGeometry(0.32, 0.34, 0.56, 9), '#5f9fc0', { position: [0, 0, 0] }),
    box([0.66, 0.09, 0.09], [-0.48, 0.12, 0], '#5f9fc0', [0, 0, -0.5]),
    paint(new THREE.CylinderGeometry(0.16, 0.07, 0.14, 7), '#467f9e', {
      position: [-0.76, 0.3, 0],
      rotation: [0, 0, 1],
    }),
    paint(new THREE.TorusGeometry(0.28, 0.04, 5, 9, Math.PI), '#467f9e', { position: [0.1, 0.26, 0] }),
  ])

/** A coin with a leaf on it, facing +z. */
export const createToken = () =>
  mergeParts([
    paint(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 14), GOLD, { rotation: [Math.PI / 2, 0, 0] }),
    ...[-1, 1].map((side) => ball(0.12, [0, 0.01, side * 0.04], LEAF_DARK, 0, [0.7, 1.2, 0.3])),
  ])

/** A flower in white, to be tinted, on its stem. */
export const createBlossom = () =>
  mergeParts([
    paint(new THREE.CylinderGeometry(0.025, 0.03, 0.5, 4), LEAF_DARK, { position: [0, 0.25, 0] }),
    ...[0, 1, 2, 3, 4].map((i) =>
      ball(0.11, [Math.cos(i * 1.257) * 0.14, 0.54, Math.sin(i * 1.257) * 0.14], '#ffffff', 0, [1, 0.6, 1]),
    ),
    ball(0.09, [0, 0.6, 0], GOLD, 0),
  ])

export const createWheelbarrow = () =>
  mergeParts([
    box([1.1, 0.42, 0.7], [0.1, 0.68, 0], '#5f9fc0'),
    ...[-0.24, 0.24].map((z) => box([1.5, 0.07, 0.07], [-0.55, 0.56, z], WOOD, [0, 0, -0.12])),
    paint(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 9), NAVY, {
      position: [0.72, 0.26, 0],
      rotation: [Math.PI / 2, 0, 0],
    }),
    ...[-0.2, 0.15, 0.45].map((x, i) => ball(0.24, [x, 0.98, (i - 1) * 0.12], i % 2 ? LEAF_LIGHT : LEAF_DARK, 0)),
    post(0.03, 0.4, -0.35, 0.2, STEM),
  ])
