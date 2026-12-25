import * as THREE from 'three'
import { LEAF_DARK, LEAF_LIGHT, STEM, createTreeGeometry, mergeParts, paint } from 'views/Home/scene/geometry'
import { createRandom } from 'views/Home/scene/forestLayout'
import { createChest, createGold } from 'views/Home/scene/stops/FundSplitStop'
import { createGardenGeometry, createTowerGeometry } from 'views/Home/scene/LandCrops'
import {
  CREAM,
  GOLD,
  RED,
  ROOF,
  SOIL,
  STONE,
  STONE_DARK,
  WOOD,
  WOOD_DARK,
  at,
  ball,
  box,
  bush,
  crop,
  fence,
  house,
  post,
  roundTree,
} from './shapes'

/**
 * One set per place, around its own origin and seen from +z. What stands tall
 * is on the right (x from 2 to 10): the page's text lies over the left, where
 * everything stays low. Each set is one mesh.
 */

type Parts = THREE.BufferGeometry[]

/** Copies of a low thing in rows, for the left side. */
const rows = (
  create: () => THREE.BufferGeometry,
  { from, to, step, zs, size = 1 }: { from: number; to: number; step: number; zs: number[]; size?: number },
): Parts => {
  const random = createRandom(9)
  const source = create()
  const parts: Parts = []
  zs.forEach((z, row) => {
    for (let x = from + (row % 2) * step * 0.4; x <= to; x += step) {
      const grown = size * (0.85 + random() * 0.3)
      parts.push(...at([source.clone()], x, z, (random() - 0.5) * 0.8, grown))
    }
  })
  source.dispose()
  return parts
}

/** Raised beds, fruit trees and an arch with climbing plants. */
export const createGardens = () => {
  const bed = (width: number): Parts => [
    box([width, 0.5, 1.5], [0, 0.25, 0], WOOD),
    box([width - 0.24, 0.1, 1.26], [0, 0.5, 0], SOIL),
    ...Array.from({ length: Math.floor(width / 0.8) }, (_, i) =>
      crop(0.95).translate((i + 0.5) * 0.8 - width / 2, 0.52, i % 2 ? 0.25 : -0.25),
    ),
  ]
  const arch: Parts = [
    post(0.09, 2.7, -1, 0, CREAM),
    post(0.09, 2.7, 1, 0, CREAM),
    paint(new THREE.TorusGeometry(1, 0.09, 5, 12, Math.PI), CREAM, { position: [0, 2.7, 0] }),
    ...Array.from({ length: 11 }, (_, i) => {
      const angle = (i / 10) * Math.PI
      return ball(0.3, [Math.cos(angle) * 1.05, 2.7 + Math.sin(angle) * 1.05, 0.05], i % 2 ? LEAF_LIGHT : LEAF_DARK, 0)
    }),
    ...[0.6, 1.3, 2].flatMap((y) => [ball(0.24, [-1, y, 0.05], LEAF_DARK, 0), ball(0.24, [1, y, 0.05], LEAF_LIGHT, 0)]),
  ]
  return mergeParts([
    ...at(arch, 2, -2.6),
    ...at(roundTree(RED), 5.6, -3.4, 0, 1.15),
    ...at(roundTree('#f2a33a'), 9, -4.4, 1, 1.05),
    ...at(bed(4), 4.4, 0.6, -0.08),
    ...at(bed(3.2), 8.6, 0, 0.1),
    ...rows(createGardenGeometry, { from: -17, to: -1.4, step: 1.7, zs: [1.6, -0.6, -2.8, -5], size: 1.1 }),
    ...fence(-18, 0, -7),
  ])
}

/** The wooden frame of the greenhouses and the planters inside and around them. */
export const GREENHOUSES = [
  { x: 3.4, z: -3.6, yaw: 0.12 },
  { x: 8.6, z: -4.4, yaw: -0.06 },
]
const HOUSE = { width: 4, wall: 2.2, roof: 1.4, depth: 4.6 }

export const createGreenhouseFrame = () => {
  const { width, wall, roof, depth } = HOUSE
  const slope = Math.atan2(roof, width / 2)
  const length = Math.hypot(roof, width / 2)
  const frame = (): Parts => {
    const parts: Parts = [
      box([width + 0.2, 0.3, depth + 0.2], [0, 0.15, 0], STONE),
      box([0.12, 0.12, depth], [0, wall + roof, 0], CREAM),
    ]
    ;[-depth / 2, -depth / 6, depth / 6, depth / 2].forEach((z) => {
      ;[-1, 1].forEach((side) => {
        parts.push(box([0.1, wall, 0.1], [(side * width) / 2, wall / 2, z], CREAM))
        parts.push(box([length, 0.1, 0.1], [(side * width) / 4, wall + roof / 2, z], CREAM, [0, 0, -side * slope]))
      })
    })
    ;[-1, 1].forEach((side) => parts.push(box([0.1, 0.1, depth], [(side * width) / 2, wall, 0], CREAM)))
    ;[-depth / 2, depth / 2].forEach((z) => parts.push(box([width, 0.1, 0.1], [0, wall, z], CREAM)))
    // The door stands open.
    parts.push(
      box([0.1, wall, 0.1], [-0.6, wall / 2, depth / 2], CREAM),
      box([0.1, wall, 0.1], [0.6, wall / 2, depth / 2], CREAM),
    )
    ;[-1.2, 0, 1.2].forEach((x) =>
      [-1.3, 0.4].forEach((z) =>
        parts.push(...at([createTowerGeometry()], x, z, 0, 1.55).map((part) => part.translate(0, 0.3, 0))),
      ),
    )
    return parts
  }
  return mergeParts([
    ...GREENHOUSES.flatMap(({ x, z, yaw }) => at(frame(), x, z, yaw)),
    ...rows(createTowerGeometry, { from: -17, to: 0, step: 1.75, zs: [1.8, -0.6, -3, -5.4], size: 1.05 }),
    ...rows(createTowerGeometry, { from: 2.4, to: 10, step: 1.9, zs: [1.6], size: 1.2 }),
  ])
}

export const createGreenhouseGlass = () => {
  const { width, wall, roof, depth } = HOUSE
  const slope = Math.atan2(roof, width / 2)
  const length = Math.hypot(roof, width / 2)
  const panes = (): Parts => [
    ...[-1, 1].flatMap((side) => [
      box([0.02, wall, depth], [(side * width) / 2, wall / 2, 0], '#ffffff'),
      box([length, 0.02, depth], [(side * width) / 4, wall + roof / 2, 0], '#ffffff', [0, 0, -side * slope]),
    ]),
    box([width, wall, 0.02], [0, wall / 2, -depth / 2], '#ffffff'),
  ]
  return mergeParts(GREENHOUSES.flatMap(({ x, z, yaw }) => at(panes(), x, z, yaw)))
}

export const POND = { x: 6, z: -1.6, width: 6.4, depth: 3.6 }

/** Stones, reeds, a jetty and lily pads around the water. */
export const createPondShore = () => {
  const random = createRandom(5)
  const parts: Parts = []
  const around = (count: number, reach: number, place: (x: number, z: number, i: number) => Parts) => {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2
      const x = POND.x + Math.cos(angle) * POND.width * reach
      const z = POND.z + Math.sin(angle) * POND.depth * reach
      parts.push(...place(x, z, i))
    }
  }
  around(34, 1.02, (x, z, i) => [
    ball(0.28 + random() * 0.24, [x, 0.08, z], i % 2 ? STONE : STONE_DARK, 0, [1.2, 0.8, 1]),
  ])
  around(26, 1.13, (x, z, i) => {
    // Reeds at the back and the sides only, so the water stays in view.
    if (z > POND.z + 1) return []
    const height = 1 + random() * 0.8
    return [
      post(0.035, height, x, z, LEAF_DARK),
      post(0.08, 0.3, x, z, i % 2 ? WOOD_DARK : LEAF_LIGHT, height),
      post(0.03, height * 0.7, x + 0.2, z + 0.1, LEAF_LIGHT),
    ]
  })
  const jetty: Parts = [
    ...Array.from({ length: 9 }, (_, i) => box([0.36, 0.08, 1.2], [i * 0.4, 0.5, 0], i % 2 ? WOOD : '#c99a68')),
    ...[0, 3.2].flatMap((x) => [post(0.09, 0.95, x, 0.6, WOOD_DARK), post(0.09, 0.95, x, -0.6, WOOD_DARK)]),
  ]
  return mergeParts([
    ...parts,
    ...at(jetty, POND.x - POND.width - 0.6, POND.z + 0.4, -0.05),
    ...at(roundTree(), POND.x + 5.6, POND.z - 5.4, 0, 1.3),
    ...at(roundTree(), POND.x - 3.6, POND.z - 6, 1, 1.1),
    ...rows(() => mergeParts(bush(0.9)), { from: -20, to: -3, step: 2.3, zs: [0.6, -2.4, -5.4] }),
    ...rows(() => mergeParts(bush(0.8)), { from: 14.5, to: 20, step: 2.2, zs: [0.4, -3] }),
  ])
}

export const createLilies = () =>
  mergeParts(
    [
      [-3.2, 0.9, 0.55],
      [-2.2, -0.9, 0.45],
      [0.6, 1.7, 0.6],
      [1.8, 0.2, 0.42],
      [3.6, 1, 0.55],
      [3.1, -1.4, 0.45],
      [-0.6, -1.7, 0.4],
    ].flatMap(([x, z, size], i) => [
      paint(
        new THREE.CylinderGeometry(size, size, 0.05, 10, 1, false, i, Math.PI * 1.8),
        i % 2 ? LEAF_LIGHT : LEAF_DARK,
        {
          position: [x, 0, z],
        },
      ),
      ...(i % 3 === 0 ? [ball(0.18, [x, 0.13, z], '#f6c6d6', 0), ball(0.09, [x, 0.27, z], GOLD, 0)] : []),
    ]),
  )

/** Market stalls on the right, a row of easels with framed plants on the left of them. */
export const createFair = () => {
  const stall = (stripe: string): Parts => [
    ...[-1.4, 1.4].flatMap((x) => [post(0.07, 2.3, x, 0.8, WOOD_DARK), post(0.07, 2.9, x, -0.8, WOOD_DARK)]),
    box([3, 0.9, 0.9], [0, 0.45, 0.5], WOOD),
    box([3.2, 0.1, 1.1], [0, 0.94, 0.5], CREAM),
    ...Array.from({ length: 8 }, (_, i) =>
      box([0.42, 0.08, 2.2], [(i - 3.5) * 0.42, 2.62, 0.05], i % 2 ? CREAM : stripe, [0.3, 0, 0]),
    ),
    ...[-1.1, -0.4, 0.3, 1].flatMap((x, i) => [
      box([0.5, 0.22, 0.6], [x, 1.1, 0.5], WOOD_DARK),
      ball(0.16, [x - 0.1, 1.3, 0.55], [RED, GOLD, LEAF_LIGHT, '#f2a33a'][i]),
      ball(0.16, [x + 0.12, 1.3, 0.42], [RED, GOLD, LEAF_LIGHT, '#f2a33a'][i]),
    ]),
  ]
  const easel = (back: string): Parts => [
    box([0.08, 2.2, 0.08], [-0.5, 1.05, 0], WOOD_DARK, [0, 0, -0.12]),
    box([0.08, 2.2, 0.08], [0.5, 1.05, 0], WOOD_DARK, [0, 0, 0.12]),
    box([0.08, 2.1, 0.08], [0, 1, -0.45], WOOD_DARK, [0.4, 0, 0]),
    box([1.5, 1.7, 0.1], [0, 1.55, 0.1], GOLD),
    box([1.26, 1.46, 0.06], [0, 1.55, 0.15], back),
    crop(1.35).translate(0, 1, 0.2),
  ]
  const flags = Array.from({ length: 16 }, (_, i) => {
    const t = i / 15
    return paint(new THREE.ConeGeometry(0.17, 0.4, 3), [RED, GOLD, ROOF, CREAM][i % 4], {
      position: [2 + t * 12, 3.75 - Math.sin(t * Math.PI) * 0.6, -1.9],
      rotation: [Math.PI, 0, 0],
    })
  })
  return mergeParts([
    ...at(stall(ROOF), 5.2, -1.6, 0.06),
    ...at(stall(RED), 9.6, -2, -0.08),
    post(0.08, 3.9, 2, -1.9, WOOD_DARK),
    post(0.08, 3.9, 14, -1.9, WOOD_DARK),
    ...flags,
    ...at(easel('#cfe8f3'), -4.6, -2, 0.16),
    ...at(easel('#fbe3c2'), -2.1, -2.4, 0.06),
    ...at(easel('#e4d5f0'), 0.4, -2, -0.1),
    ...rows(() => mergeParts(bush(0.8)), { from: -24, to: -7, step: 2.2, zs: [0.8, -2.2, -5.2] }),
  ])
}

export const WINDMILL = { x: 5.4, y: 5.1, z: -2.2 }

export const createWindmill = () => {
  const { x, z } = WINDMILL
  return mergeParts([
    // A hill under the mill.
    ball(1, [x, -0.2, z - 1.2], '#6db95a', 2, [6.6, 1.2, 4.6]),
    paint(new THREE.CylinderGeometry(0.95, 1.6, 4.6, 8), CREAM, { position: [x, 2.9, z - 1.3] }),
    paint(new THREE.ConeGeometry(1.25, 1.2, 8), ROOF, { position: [x, 5.8, z - 1.3] }),
    box([0.75, 1.3, 0.2], [x, 1.55, z + 0.12], WOOD_DARK, [-0.14, 0, 0]),
    box([0.5, 0.5, 0.2], [x, 3.4, z - 0.12], '#9fd0dc', [-0.14, 0, 0]),
    paint(new THREE.CylinderGeometry(0.12, 0.12, 1, 7), WOOD_DARK, {
      position: [x, WINDMILL.y, z - 0.4],
      rotation: [Math.PI / 2, 0, 0],
    }),
    ...at(house([2.8, 1.7, 2.2], '#e7d3b1', '#a5573c'), 11, -3.6, -0.25),
    ...at(roundTree(), 13.6, -5, 0, 0.9),
    ...rows(() => crop(1.05), { from: -18, to: 0.4, step: 1.15, zs: [1.5, 0, -1.5, -3, -4.5, -6] }),
  ])
}

export const createBlades = () =>
  mergeParts([
    ball(0.24, [0, 0, 0.05], WOOD_DARK),
    ...[0, 1, 2, 3].flatMap((i) => {
      const turn = new THREE.Matrix4().makeRotationZ((i * Math.PI) / 2)
      return [
        box([0.1, 2.5, 0.08], [0, 1.25, 0], WOOD_DARK),
        box([0.62, 1.9, 0.04], [0.32, 1.45, 0], '#fbf6ea'),
        ...[0.7, 1.3, 1.9].map((y) => box([0.62, 0.05, 0.07], [0.32, y, 0], WOOD)),
      ].map((part) => part.applyMatrix4(turn))
    }),
  ])

/** A signpost, two cabins and a letter box. */
export const createVillage = () => {
  const signpost: Parts = [
    post(0.1, 3, 0, 0, WOOD_DARK),
    box([1.7, 0.4, 0.1], [0.45, 2.6, 0.08], CREAM, [0, 0.15, 0.03]),
    box([1.5, 0.4, 0.1], [-0.4, 2.05, 0.08], ROOF, [0, -0.2, -0.04]),
    box([1.3, 0.4, 0.1], [0.4, 1.5, 0.08], GOLD, [0, 0.1, 0.02]),
  ]
  const letterBox: Parts = [
    post(0.09, 1.1, 0, 0, WOOD_DARK),
    box([0.6, 0.5, 0.9], [0, 1.35, 0], RED),
    paint(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10), RED, { position: [0, 1.6, 0], rotation: [Math.PI / 2, 0, 0] }),
    box([0.4, 0.06, 0.02], [0, 1.45, 0.46], CREAM),
    box([0.05, 0.5, 0.05], [0.34, 1.75, 0.1], GOLD),
    box([0.05, 0.2, 0.3], [0.34, 1.95, 0.22], GOLD),
  ]
  return mergeParts([
    ...at(signpost, 2.2, -0.4, 0, 1.1),
    ...at(house([3.6, 2.2, 3], '#e7d3b1', ROOF), 6, -3.6, 0.12),
    ...at(house([3, 1.9, 2.6], CREAM, '#a5573c'), 10.6, -4.6, -0.2),
    ...at(letterBox, 8.4, 0.2, -0.25, 1.2),
    ...at(roundTree(), 14, -5.4, 0, 1.1),
    ...rows(() => mergeParts(bush(0.75)), { from: -17, to: 0, step: 2.1, zs: [0.4, -2.6, -5.6] }),
  ])
}

/** A ring of stones and logs around the stump where the gardeners vote. */
export const createCouncil = () => {
  const centre = { x: 6, z: -2.4 }
  const stones = Array.from({ length: 9 }, (_, i) => {
    // Open towards the visitor.
    const angle = Math.PI * 0.94 + (i / 8) * Math.PI * 1.12
    const height = 1.9 + (i % 3) * 0.35
    return box(
      [0.85, height, 0.5],
      [centre.x + Math.cos(angle) * 4.4, height / 2 - 0.05, centre.z + Math.sin(angle) * 3],
      i % 2 ? STONE : STONE_DARK,
      [0, Math.PI / 2 - angle, (i % 2 ? 1 : -1) * 0.04],
    )
  })
  const seat = (x: number, z: number, yaw: number) =>
    paint(new THREE.CylinderGeometry(0.28, 0.28, 1.9, 8), WOOD_DARK, {
      position: [centre.x + x, 0.28, centre.z + z],
      rotation: [0, yaw, Math.PI / 2],
    })
  return mergeParts([
    ...stones,
    paint(new THREE.CylinderGeometry(0.75, 0.95, 0.8, 9), STEM, { position: [centre.x, 0.4, centre.z] }),
    paint(new THREE.CylinderGeometry(0.7, 0.7, 0.04, 9), '#d9b382', { position: [centre.x, 0.82, centre.z] }),
    box([0.95, 0.75, 0.7], [centre.x, 1.2, centre.z], CREAM),
    box([1.05, 0.1, 0.8], [centre.x, 1.6, centre.z], ROOF),
    box([0.5, 0.03, 0.08], [centre.x, 1.66, centre.z], '#24401f'),
    box([0.42, 0.5, 0.03], [centre.x, 1.85, centre.z], '#ffffff', [0, 0, 0.08]),
    seat(-2.6, 1.5, 0.5),
    seat(2.6, 1.5, -0.5),
    seat(-2.3, -0.7, -0.5),
    seat(2.3, -0.7, 0.5),
    ...at(roundTree(), 13, -6, 0, 1.2),
    ...rows(() => mergeParts(bush(0.85)), { from: -19, to: -0.6, step: 2.2, zs: [0.8, -2.2, -5.2] }),
  ])
}

/** The oldest tree of the valley, with a swing and a ring of saplings. */
export const createGreatTree = () => {
  const x = 6.2
  const z = -3
  const crown: [number, number, number, number, string][] = [
    [0, 5.1, 0, 1.75, LEAF_LIGHT],
    [-1.9, 4.4, 0.3, 1.35, LEAF_DARK],
    [1.95, 4.5, 0.1, 1.4, LEAF_DARK],
    [-0.9, 5.7, -0.6, 1.2, LEAF_DARK],
    [1, 5.8, 0.2, 1.1, LEAF_LIGHT],
    [-0.8, 4.2, 1.1, 1.05, LEAF_LIGHT],
    [0.95, 4.1, 1.15, 0.95, LEAF_LIGHT],
  ]
  return mergeParts([
    paint(new THREE.CylinderGeometry(0.55, 1, 3.8, 9), STEM, { position: [x, 1.9, z] }),
    ...[0.4, 1.7, 2.9, 4.2, 5.5].map((angle) =>
      ball(0.45, [x + Math.cos(angle) * 1, 0.08, z + Math.sin(angle) * 1], STEM, 0, [1.5, 0.6, 1.1]),
    ),
    ...crown.map(([dx, y, dz, radius, color]) => ball(radius, [x + dx, y, z + dz], color)),
    // Swing.
    box([0.03, 2.5, 0.03], [x + 1.75, 2.3, z + 0.9], CREAM),
    box([0.03, 2.5, 0.03], [x + 2.45, 2.3, z + 0.9], CREAM),
    box([0.9, 0.08, 0.36], [x + 2.1, 1.05, z + 0.9], WOOD),
    ...rows(() => crop(0.9), { from: -18, to: 1.4, step: 1.4, zs: [1.4, -0.4, -2.2, -4, -5.8] }),
    ...at(bush(0.9), 11.4, -2.4),
    ...at(bush(0.7), 13.4, -3.4),
    ...fence(-18, 0.9, -7.4),
  ])
}

/** The camp of the gardener teams: one tent and flag each, around a table. */
export const createCamp = () => {
  const tent = (color: string): Parts => [
    paint(new THREE.ConeGeometry(1.3, 1.9, 4), color, { position: [0, 0.95, 0], rotation: [0, Math.PI / 4, 0] }),
    paint(new THREE.ConeGeometry(0.42, 1.2, 3), WOOD_DARK, { position: [0, 0.58, 0.72], rotation: [-0.42, 0, 0] }),
    post(0.04, 2.7, 0, 0, WOOD_DARK),
    box([0.6, 0.36, 0.03], [0.32, 2.5, 0], color),
  ]
  const table: Parts = [
    box([2.2, 0.1, 0.9], [0, 0.8, 0], WOOD),
    ...[-0.9, 0.9].map((x) => box([0.12, 0.8, 0.7], [x, 0.4, 0], WOOD_DARK)),
    ...[-0.8, 0.8].map((z) => box([2.2, 0.1, 0.32], [0, 0.45, z], WOOD)),
    ball(0.16, [-0.5, 0.98, 0], RED),
    ball(0.16, [0.1, 0.98, 0.1], GOLD),
    ball(0.16, [0.6, 0.98, -0.1], LEAF_LIGHT),
  ]
  return mergeParts([
    ...at(tent('#4c9fc4'), 2.2, -3, 0.2, 1.35),
    ...at(tent(GOLD), 6, -4.2, 0, 1.35),
    ...at(tent(RED), 9.8, -3, -0.25, 1.35),
    ...at(table, 6, -0.4, 0.1),
    ...at(roundTree(), 13.4, -5.6, 0, 1.1),
    ...rows(() => mergeParts(bush(0.75)), { from: -18, to: -0.6, step: 2.1, zs: [0.4, -2.6, -5.6] }),
  ])
}

/** The trees the Development Fund plants, and its chest. No fire here: the burn is told in words. */
export const createGrove = () => {
  const random = createRandom(31)
  const trees: Parts = []
  ;[-3.4, -5, -6.8, -8.6].forEach((z, row) => {
    for (let x = 1.4 + (row % 2) * 0.9; x < 15; x += 1.8) {
      trees.push(
        ...at([createTreeGeometry()], x + random() * 0.5, z - random() * 0.6, random() * 6, 1.15 + random() * 0.7),
      )
    }
  })
  return mergeParts([
    ...trees,
    ...at([createChest()], 6.4, 0, -0.12, 1.25),
    ...at([createGold().translate(0, 0.62, 0)], 6.4, 0, -0.12, 1.25),
    // A sapling ready to go into the soil, and what it takes.
    paint(new THREE.CylinderGeometry(0.42, 0.32, 0.55, 9), '#b5654a', { position: [3.4, 0.28, 0.2] }),
    ...at([createTreeGeometry().translate(0, 0.5, 0)], 3.4, 0.2),
    paint(new THREE.CylinderGeometry(0.36, 0.36, 0.6, 9), '#6fa3b8', { position: [9.6, 0.3, 0.2] }),
    box([0.7, 0.08, 0.08], [9.05, 0.42, 0.2], '#6fa3b8', [0, 0, -0.5]),
    paint(new THREE.TorusGeometry(0.3, 0.04, 5, 10, Math.PI), '#6fa3b8', { position: [9.6, 0.6, 0.2] }),
    ...rows(createTreeGeometry, { from: -18, to: 0, step: 1.9, zs: [0.8, -1.4, -3.6, -5.8], size: 0.8 }),
  ])
}
