import * as THREE from 'three'
import { LEAF_DARK, LEAF_LIGHT, STEM, createCropGeometry, paint } from 'views/Home/scene/geometry'
import type { Vector } from '../views'

export const WOOD = '#b98a5a'
export const WOOD_DARK = '#8d6240'
export const SOIL = '#7a5138'
export const CREAM = '#efe6d2'
export const STONE = '#a5a19a'
export const STONE_DARK = '#8d8a85'
export const ROOF = '#2f7d42'
export const RED = '#d9533b'
export const GOLD = '#e5bd57'

type Parts = THREE.BufferGeometry[]

export const box = (size: Vector, position: Vector, color: string, rotation?: Vector) =>
  paint(new THREE.BoxGeometry(...size), color, { position, rotation })

export const post = (radius: number, height: number, x: number, z: number, color: string, y = 0) =>
  paint(new THREE.CylinderGeometry(radius, radius * 1.1, height, 7), color, { position: [x, y + height / 2, z] })

export const ball = (radius: number, position: Vector, color: string, detail = 1, scale?: Vector) =>
  paint(new THREE.IcosahedronGeometry(radius, detail), color, { position, scale })

/** Moves finished shapes to their place. */
export const at = (parts: Parts, x: number, z: number, yaw = 0, size = 1): Parts => {
  const matrix = new THREE.Matrix4().compose(
    new THREE.Vector3(x, 0, z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
    new THREE.Vector3(size, size, size),
  )
  return parts.map((part) => part.applyMatrix4(matrix))
}

export const crop = (size = 1) => createCropGeometry().scale(size, size, size)

export const bush = (size = 1): Parts => [
  ball(0.5 * size, [0, 0.42 * size, 0], LEAF_LIGHT),
  ball(0.36 * size, [-0.38 * size, 0.3 * size, 0.12 * size], LEAF_DARK),
  ball(0.32 * size, [0.4 * size, 0.28 * size, 0.08 * size], LEAF_DARK),
]

/** A round tree, about 3.6 high. With `fruit`, some of it is ripe. */
export const roundTree = (fruit?: string): Parts => {
  const spots: Vector[] = [
    [0.7, 2.5, 0.95],
    [-0.6, 2.2, 1],
    [0.1, 3.1, 0.95],
    [-0.95, 2.8, 0.6],
    [0.25, 1.95, 1.1],
  ]
  return [
    paint(new THREE.CylinderGeometry(0.16, 0.26, 1.6, 7), STEM, { position: [0, 0.8, 0] }),
    ball(1.1, [0, 2.5, 0], LEAF_LIGHT),
    ball(0.8, [-0.75, 2.2, 0.1], LEAF_DARK),
    ball(0.75, [0.8, 2.25, -0.1], LEAF_DARK),
    ...(fruit ? spots.map((spot) => ball(0.14, spot, fruit)) : []),
  ]
}

/** A fence along x. */
export const fence = (from: number, to: number, z: number): Parts => {
  const parts: Parts = [
    box([to - from, 0.09, 0.06], [(from + to) / 2, 0.62, z], WOOD),
    box([to - from, 0.09, 0.06], [(from + to) / 2, 0.34, z], WOOD),
  ]
  for (let x = from; x <= to + 0.01; x += 1.35) parts.push(box([0.12, 0.8, 0.12], [x, 0.4, z], WOOD))
  return parts
}

/** Walls of `size`, with a gable roof that runs along z. The front faces +z. */
export const house = ([width, height, depth]: Vector, wall: string, roof: string): Parts => {
  const slope = Math.PI / 5
  const run = width / 2 + 0.35
  const length = run / Math.cos(slope)
  const top = height + Math.tan(slope) * (width / 2)
  const gable = new THREE.Shape()
    .moveTo(-width / 2, 0)
    .lineTo(width / 2, 0)
    .lineTo(0, top - height)
    .closePath()
  return [
    box([width, height, depth], [0, height / 2, 0], wall),
    paint(new THREE.ExtrudeGeometry(gable, { depth, bevelEnabled: false }), wall, {
      position: [0, height, -depth / 2],
    }),
    ...[-1, 1].map((side) =>
      box([length, 0.16, depth + 0.7], [side * (run / 2), top + 0.08 - Math.tan(slope) * (run / 2), 0], roof, [
        0,
        0,
        -side * slope,
      ]),
    ),
    // Door, step and window.
    box([0.8, 1.35, 0.08], [-width * 0.18, 0.68, depth / 2 + 0.03], WOOD_DARK),
    box([1.1, 0.12, 0.5], [-width * 0.18, 0.06, depth / 2 + 0.25], STONE),
    box([0.85, 0.75, 0.08], [width * 0.24, height * 0.58, depth / 2 + 0.03], '#9fd0dc'),
    box([1, 0.1, 0.16], [width * 0.24, height * 0.58 - 0.42, depth / 2 + 0.06], CREAM),
  ]
}

/** A silo, about 4.3 high. */
export const silo = (): Parts => [
  paint(new THREE.CylinderGeometry(0.85, 0.85, 3.4, 12), '#e8e3d3', { position: [0, 1.7, 0] }),
  paint(new THREE.SphereGeometry(0.88, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), LEAF_DARK, { position: [0, 3.4, 0] }),
  paint(new THREE.CylinderGeometry(0.87, 0.87, 0.16, 12), LEAF_LIGHT, { position: [0, 2.5, 0] }),
]

/** Three round bales of hay, one on top of the others. */
export const hayBales = (): Parts =>
  [
    [-0.45, 0.42, 0.15, 0.1],
    [0.45, 0.42, -0.15, 0.4],
    [0, 1.1, 0, 0.25],
  ].map(([x, y, z, turn]) =>
    paint(new THREE.CylinderGeometry(0.42, 0.42, 0.8, 9), GOLD, {
      position: [x, y, z],
      rotation: [Math.PI / 2, turn, 0],
    }),
  )
