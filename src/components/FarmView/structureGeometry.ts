import * as THREE from 'three'
import { createBlossom } from 'components/World/valley/figures'
import {
  CREAM,
  GOLD,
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
  post,
} from 'components/World/valley/shapes'
import { addSway } from 'components/World/valley/wind'
import { createRandom } from 'views/Home/scene/forestLayout'
import { LEAF_DARK, LEAF_LIGHT, STEM, mergeParts, paint } from 'views/Home/scene/geometry'
import { PLOT_RADIUS } from './layout'
import { BED, CARD, FIELD, GROWTH_BY_SIZE, POND, TIERS_BY_SIZE, TOWER, getCrown, getTier } from './structures'
import { FarmTowerKind, FarmTowerSize } from './types'

type Parts = THREE.BufferGeometry[]

const WATER = '#5fb7d4'
const WATER_LIGHT = '#8fd3e6'
const PETALS = ['#f6b6cf', '#ffffff', '#f7d34a', '#c9a6f2']

const lift = (parts: Parts, y: number): Parts => parts.map((part) => part.translate(0, y, 0))

/** A flower. Its petals are white in the figure, so they can be told from the rest and painted. */
const flower = (petals: string, size: number): THREE.BufferGeometry => {
  const geometry = createBlossom().scale(size, size, size)
  const { color } = geometry.attributes
  const paintColor = new THREE.Color(petals)
  for (let i = 0; i < color.count; i++) {
    if (color.getX(i) > 0.99 && color.getY(i) > 0.99 && color.getZ(i) > 0.99) {
      color.setXYZ(i, paintColor.r, paintColor.g, paintColor.b)
    }
  }
  return geometry
}

const createField = (size: FarmTowerSize): Parts => {
  const { half, rows, board } = FIELD
  const random = createRandom(11)
  const plants = 4 + size
  const rail = (y: number): Parts => [
    ...[-half, half].map((x) => box([0.07, 0.09, half * 2], [x, y, 0], WOOD)),
    box([half * 2, 0.09, 0.07], [0, y, -half], WOOD),
    // Open at the front, where the board is.
    ...[-1, 1].map((side) => box([0.5, 0.09, 0.07], [side * (half - 0.25), y, half], WOOD)),
  ]
  return [
    box([half * 2 - 0.1, 0.14, half * 2 - 0.1], [0, 0.09, 0], SOIL),
    ...rows.map((z) =>
      paint(new THREE.CylinderGeometry(0.24, 0.24, half * 2 - 0.4, 6), '#8f6245', {
        position: [0, 0.15, z],
        rotation: [0, 0, Math.PI / 2],
        scale: [0.45, 1, 1],
      }),
    ),
    ...rows.flatMap((z, row) =>
      Array.from({ length: plants }, (_, i) => {
        const x = ((i + 0.5) / plants - 0.5) * (half * 2 - 0.35) + (row % 2 ? 0.08 : -0.08)
        const grown = GROWTH_BY_SIZE[size] * (0.86 + random() * 0.28)
        return at([crop(grown)], x, z, (random() - 0.5) * 1.4).map((part) => part.translate(0, 0.2, 0))
      }).flat(),
    ),
    ...rail(0.36),
    ...rail(0.62),
    ...[-half, 0, half].flatMap((z) => [-half, half].map((x) => box([0.13, 0.84, 0.13], [x, 0.42, z], WOOD_DARK))),
    ...[-0.5, 0.5].map((x) => box([0.13, 0.84, 0.13], [x * half, 0.42, -half], WOOD_DARK)),
    ...[-1, 1].map((side) => box([0.12, 0.74, 0.1], [side * 0.62, 0.36, board.z - 0.06], WOOD_DARK)),
    box([board.width, board.height, 0.08], [0, board.y, board.z], WOOD),
    box([board.width - 0.16, board.height - 0.16, 0.1], [0, board.y, board.z + 0.005], CREAM),
  ]
}

const createBed = (size: FarmTowerSize): Parts => {
  const { width, depth, height, trunk } = BED
  const growth = GROWTH_BY_SIZE[size]
  const crown = getCrown(size)
  const { radius } = crown
  const random = createRandom(23)
  const flowers = 4 + size * 2
  return [
    box([width, height - 0.06, depth], [0, height / 2, 0], WOOD),
    box([width + 0.1, 0.1, 0.16], [0, height, depth / 2], WOOD_DARK),
    box([width + 0.1, 0.1, 0.16], [0, height, -depth / 2], WOOD_DARK),
    ...[-1, 1].map((side) => box([0.16, 0.1, depth], [(side * width) / 2, height, 0], WOOD_DARK)),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].map((z) => box([0.18, height + 0.08, 0.18], [(x * width) / 2, height / 2, (z * depth) / 2], WOOD_DARK)),
    ),
    box([width - 0.1, 0.06, depth - 0.1], [0, height, 0], SOIL),
    // The board for the coin of what is staked.
    box([0.92, 0.5, 0.05], [0, height / 2 + 0.02, depth / 2 + 0.02], CREAM),
    paint(new THREE.CylinderGeometry(0.13 * growth, 0.22 * growth, trunk * growth, 7), STEM, {
      position: [0, height + (trunk * growth) / 2, 0],
    }),
    ball(radius, [0, crown.y, 0], LEAF_LIGHT, 2, [1, 0.94, 1]),
    ball(radius * 0.72, [-radius * 0.62, crown.y - radius * 0.3, 0.05], LEAF_DARK, 1),
    ball(radius * 0.68, [radius * 0.66, crown.y - radius * 0.26, -0.05], LEAF_DARK, 1),
    ball(radius * 0.6, [radius * 0.2, crown.y + radius * 0.56, -0.1], LEAF_LIGHT, 1),
    ...Array.from({ length: flowers }, (_, i) => {
      // Around the trunk, on both sides of it.
      const x = ((i + 0.5) / flowers - 0.5) * (width - 0.5)
      const z = (i % 2 ? 0.72 : 0.42) + random() * 0.12
      return at([flower(PETALS[i % PETALS.length], 0.75)], x, z, random() * 3).map((part) =>
        part.translate(0, height, 0),
      )
    }).flat(),
    ...at(lift(bush(0.55), height), -width / 2 + 0.45, -0.45),
    ...at(lift(bush(0.5), height), width / 2 - 0.45, -0.5, 1),
  ]
}

const createTower = (size: FarmTowerSize): Parts => {
  const tiers = TIERS_BY_SIZE[size]
  const random = createRandom(37)
  const top = getTier(tiers - 1).y
  const parts: Parts = [post(0.16, top, 0, 0, WOOD_DARK)]
  for (let tier = 0; tier < tiers; tier++) {
    const { width, y } = getTier(tier)
    const rim = y + TOWER.height / 2
    parts.push(
      box([width, TOWER.height, width], [0, y, 0], WOOD),
      ...[-1, 1].flatMap((side) => [
        box([width + 0.12, 0.09, 0.12], [0, rim, (side * width) / 2], WOOD_DARK),
        box([0.12, 0.09, width], [(side * width) / 2, rim, 0], WOOD_DARK),
      ]),
      box([width - 0.08, 0.05, width - 0.08], [0, rim, 0], SOIL),
    )
    // Leaves all around the rim: the next tier covers the middle. The last one is full.
    const tufts = 12 - tier
    for (let i = 0; i < tufts; i++) {
      const angle = (i / tufts) * Math.PI * 2
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)]
      const reach = (width / 2 - 0.14) / Math.max(Math.abs(sin), Math.abs(cos))
      const radius = 0.17 + random() * 0.09
      parts.push(ball(radius, [sin * reach, rim + 0.13, cos * reach], i % 2 ? LEAF_LIGHT : LEAF_DARK, 1))
      // Some of it hangs over the edge, next to the coin on each side.
      if (i % 3 === 1) {
        parts.push(
          ball(0.12, [sin * (reach + 0.2), rim - 0.08, cos * (reach + 0.2)], LEAF_DARK, 0),
          ball(0.09, [sin * (reach + 0.22), rim - 0.24, cos * (reach + 0.22)], LEAF_LIGHT, 0),
        )
      }
    }
    if (tier === tiers - 1) {
      parts.push(
        ball(0.36, [0, rim + 0.26, 0], LEAF_LIGHT, 1),
        ...at([flower(PETALS[0], 0.8)], 0.3, 0.32).map((part) => part.translate(0, rim, 0)),
        ...at([flower(PETALS[2], 0.8)], -0.3, 0.2).map((part) => part.translate(0, rim, 0)),
        ...at([flower(PETALS[1], 0.8)], -0.1, -0.36).map((part) => part.translate(0, rim, 0)),
      )
    }
  }
  return parts
}

const createPond = (size: FarmTowerSize): Parts => {
  const { radius, water, fountain } = POND
  const random = createRandom(5)
  const stones = 18
  const reeds = 5 + size * 3
  return [
    paint(new THREE.CylinderGeometry(radius, radius, water, 28), WATER, { position: [0, water / 2, 0] }),
    paint(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, 0.02, 24), WATER_LIGHT, {
      position: [0, water + 0.005, 0],
    }),
    ...Array.from({ length: stones }, (_, i) => {
      const angle = (i / stones) * Math.PI * 2
      return ball(
        0.29 + random() * 0.07,
        [Math.cos(angle) * radius, 0.17, Math.sin(angle) * radius],
        i % 2 ? STONE : STONE_DARK,
        0,
        [1, 0.95, 1],
      )
    }),
    // Reeds at the back only, so the water stays in view.
    ...Array.from({ length: reeds }, (_, i) => {
      const angle = Math.PI * (1.15 + (0.7 * i) / (reeds - 1))
      const [x, z] = [Math.cos(angle) * 1.5, Math.sin(angle) * 1.5]
      const height = 1 + random() * 0.7
      return [post(0.035, height, x, z, LEAF_DARK), post(0.075, 0.28, x, z, i % 2 ? WOOD_DARK : LEAF_LIGHT, height)]
    }).flat(),
    ...[
      [0.75, 0.85, 0.27],
      [-0.95, 0.5, 0.23],
      [-0.35, 1.15, 0.2],
    ].flatMap(([x, z, pad], i) => [
      paint(
        new THREE.CylinderGeometry(pad, pad, 0.04, 10, 1, false, i, Math.PI * 1.8),
        i % 2 ? LEAF_LIGHT : LEAF_DARK,
        {
          position: [x, water + 0.03, z],
        },
      ),
      ...(i % 2 ? [] : [ball(0.1, [x, water + 0.12, z], PETALS[0], 0)]),
    ]),
    post(0.32, 0.45, 0, 0, STONE_DARK, 0.1),
    post(0.14, fountain - 0.5, 0, 0, STONE, 0.5),
    paint(new THREE.CylinderGeometry(0.52, 0.26, 0.2, 14), STONE, { position: [0, fountain - 0.1, 0] }),
    paint(new THREE.CylinderGeometry(0.44, 0.44, 0.03, 14), WATER_LIGHT, { position: [0, fountain + 0.01, 0] }),
  ]
}

const createShowcase = (size: FarmTowerSize): Parts => {
  const { y, width, height, depth } = CARD
  const foot = y - height / 2
  return [
    paint(new THREE.CylinderGeometry(1.35, 1.45, 0.34, 20), STONE, { position: [0, 0.2, 0] }),
    paint(new THREE.CylinderGeometry(1, 1.08, 0.3, 20), CREAM, { position: [0, 0.5, 0] }),
    post(0.16, foot - 0.6, 0, 0, WOOD_DARK, 0.62),
    box([width, height, depth], [0, y, 0], GOLD),
    box([width - 0.22, height - 0.22, depth + 0.06], [0, y, 0], '#2f7d42'),
    ...[-1, 1].flatMap((side) => [
      box([width - 0.6, 0.07, depth + 0.1], [0, y + side * (height / 2 - 0.24), 0], CREAM),
      ball(0.13, [(side * width) / 2, y + height / 2, 0], GOLD),
    ]),
    // A hedge that closes as the farm fills up.
    ...Array.from({ length: 8 + size * 3 }, (_, i) => {
      const angle = (i / (8 + size * 3)) * Math.PI * 2
      return ball(0.24, [Math.sin(angle) * 1.5, 0.24, Math.cos(angle) * 1.5], i % 2 ? LEAF_LIGHT : LEAF_DARK)
    }),
  ]
}

const CREATE: Record<FarmTowerKind, (size: FarmTowerSize) => Parts> = {
  field: createField,
  bed: createBed,
  tower: createTower,
  pond: createPond,
  showcase: createShowcase,
}

const STRAW = new THREE.Color('#d8c79a')

/** A finished farm is a harvested one: it keeps its shape, dry and pale. */
const dryOut = (geometry: THREE.BufferGeometry) => {
  const { color } = geometry.attributes
  for (let i = 0; i < color.count; i++) {
    const light = 0.35 + (color.getX(i) * 0.3 + color.getY(i) * 0.5 + color.getZ(i) * 0.2) * 0.85
    color.setXYZ(
      i,
      THREE.MathUtils.lerp(color.getX(i), STRAW.r * light, 0.82),
      THREE.MathUtils.lerp(color.getY(i), STRAW.g * light, 0.82),
      THREE.MathUtils.lerp(color.getZ(i), STRAW.b * light, 0.82),
    )
  }
}

/** Everything that stands on a plot but its coins, as one mesh. */
export const createStructure = (kind: FarmTowerKind, size: FarmTowerSize, isFinished: boolean) => {
  // The wind goes by the colour of leaves, so it comes before they dry.
  const geometry = addSway(mergeParts(CREATE[kind](size)))
  if (isFinished) dryOut(geometry)
  return geometry
}

/** The lawn a structure stands on. */
export const createLawn = () =>
  new THREE.CylinderGeometry(PLOT_RADIUS, PLOT_RADIUS + 0.08, 0.06, 36).translate(0, 0.02, 0)
