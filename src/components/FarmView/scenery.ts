import * as THREE from 'three'
import { createTractor, createScarecrow } from 'components/World/valley/figures'
import { greenhouseFrame } from 'components/World/valley/greenhouse'
import {
  CREAM,
  RED,
  WOOD_DARK,
  at,
  ball,
  bush,
  crop,
  fence,
  hayBales,
  post,
  roundTree,
  silo,
} from 'components/World/valley/shapes'
import { addSway } from 'components/World/valley/wind'
import { createRandom } from 'views/Home/scene/forestLayout'
import { LEAF_DARK, LEAF_LIGHT, mergeParts } from 'views/Home/scene/geometry'
import { createGardenGeometry, createTowerGeometry } from 'views/Home/scene/LandCrops'
import type { Blob } from 'views/Home/scene/BlobShadows'
import { FarmLayout, LANDMARK_REACH } from './layout'
import type { FarmTowerKind } from './types'

type Parts = THREE.BufferGeometry[]

/** Where the houses of the vertical gardens stand, from their landmark. */
export const GREENHOUSE_SPOTS = [
  { x: -2.6, z: -0.8, yaw: 0.14 },
  { x: 2.6, z: -1.4, yaw: -0.06 },
]
/** The barn of the farms, from their landmark. */
export const BARN_SPOT = { x: 0, z: -0.6, yaw: Math.PI / 2 - 0.3, scale: 1.75 }

const gardenArch = (): Parts => [
  post(0.09, 2.3, -1, 0, CREAM),
  post(0.09, 2.3, 1, 0, CREAM),
  ...Array.from({ length: 11 }, (_, i) => {
    const angle = (i / 10) * Math.PI
    return ball(0.32, [Math.cos(angle) * 1.05, 2.3 + Math.sin(angle), 0.05], i % 2 ? LEAF_LIGHT : LEAF_DARK)
  }),
  ...[0.5, 1.1, 1.7].flatMap((y) => [ball(0.25, [-1, y, 0.05], LEAF_DARK), ball(0.25, [1, y, 0.05], LEAF_LIGHT)]),
]

const reeds = (): Parts =>
  Array.from({ length: 9 }, (_, i) => [
    post(0.045, 1.2 + (i % 3) * 0.35, (i - 4) * 0.28, (i % 2) * 0.3, LEAF_DARK),
    post(0.09, 0.32, (i - 4) * 0.28, (i % 2) * 0.3, WOOD_DARK, 1.2 + (i % 3) * 0.35),
  ]).flat()

/** What the header of the page shows on its right, around the landmark's own origin. */
const LANDMARKS: Record<FarmTowerKind, () => Parts> = {
  field: () => [...at(silo(), 3.4, -1), ...at(hayBales(), 3.2, 2)],
  bed: () => [
    ...at(gardenArch(), -3.4, 0),
    ...at(roundTree(RED), 0, -0.6, 0, 1.15),
    ...at(roundTree('#f2a33a'), 3.5, -1.4, 1, 1.05),
  ],
  tower: () => GREENHOUSE_SPOTS.flatMap(({ x, z, yaw }) => at(greenhouseFrame(), x, z, yaw)),
  pond: () => [
    ...at(roundTree(), -1.6, -0.8, 0, 1.2),
    ...at(roundTree(), 2.4, -1.6, 1, 1.35),
    ...at(reeds(), 0.4, 1),
    ...at(bush(1.3), 4, 0.6),
  ],
  showcase: () => [
    ...at([createTractor()], 0.4, 0.2, -0.45, 1.25),
    ...at([createScarecrow()], -3, -0.6, 0.2, 1.15),
    ...at(hayBales(), 3.6, -0.8, 0, 1.2),
  ],
}

/** What grows in the rows behind the plots: more of what the page is about. */
const FIELD_PLANTS: Record<FarmTowerKind, () => THREE.BufferGeometry> = {
  field: () => crop(1.5),
  bed: () => createGardenGeometry().scale(1.4, 1.4, 1.4),
  tower: () => createTowerGeometry().scale(1.3, 1.3, 1.3),
  pond: () => mergeParts(bush(0.9)),
  showcase: () => crop(1.4),
}

const ROW_STEP = 1.55

/** Everything around the plots that stands still but for the wind. */
export const createScenery = (kind: FarmTowerKind, { halfWidth, frontZ, backZ, landmark }: FarmLayout) => {
  const random = createRandom(9)
  const parts: Parts = at(LANDMARKS[kind](), landmark.x, landmark.z)

  const plant = FIELD_PLANTS[kind]()
  const left = -halfWidth - 14
  ;[-2, -4, -6].forEach((offset, row) => {
    for (let x = left; x < landmark.x - LANDMARK_REACH - 0.4; x += ROW_STEP) {
      const grown = 0.85 + random() * 0.3
      parts.push(...at([plant.clone()], x + (row % 2) * 0.7, backZ + offset, (random() - 0.5) * 0.8, grown))
    }
  })
  plant.dispose()
  parts.push(...at(fence(0, 13.5, 0), landmark.x + 5.6, backZ - 2))
  parts.push(...at(fence(0, 13.5 + halfWidth, 0), left, backZ - 0.6))

  // Trees and bushes frame the picture on both sides, clear of the plots.
  ;[-1, 1].forEach((side) => {
    ;[0, 1, 2].forEach((i) => {
      const x = side * (halfWidth + 5.5 + i * 3.4 + random() * 1.4)
      const z = THREE.MathUtils.lerp(frontZ - 3, backZ - 4, i / 2)
      parts.push(...at(roundTree(), x, z, random() * 3, 0.95 + random() * 0.4))
    })
    ;[0, 1, 2, 3].forEach((i) => {
      const x = side * (halfWidth + 2.6 + random() * 2.4)
      parts.push(...at(bush(0.8 + random() * 0.6), x, frontZ - 1.5 - (i / 3) * (frontZ - backZ - 4), random() * 3))
    })
  })
  return addSway(mergeParts(parts))
}

/** The soft shadows under what is large, for where the sun casts none. */
export const getSceneryShadows = (kind: FarmTowerKind, { landmark, billboard }: FarmLayout): Blob[] => {
  const under = (x: number, z: number, width: number, depth: number): Blob => ({
    x: landmark.x + x,
    z: landmark.z + z,
    width,
    depth,
  })
  const sign = { x: billboard.x, z: billboard.z, width: 5, depth: 1.8 }
  if (kind === 'tower') return [sign, ...GREENHOUSE_SPOTS.map(({ x, z }) => under(x, z, 6.4, 6.8))]
  if (kind === 'field') return [sign, under(0, -0.6, 7, 6), under(3.4, -0.9, 2.8, 2.6), under(3.2, 2, 2.8, 1.8)]
  return [sign, under(0, -0.5, 5, 3.4), under(3.2, -1.2, 4.4, 3.2)]
}
