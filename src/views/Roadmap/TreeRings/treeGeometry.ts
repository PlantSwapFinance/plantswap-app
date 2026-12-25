import * as THREE from 'three'
import { LEAF_DARK, LEAF_LIGHT, createLeafParts, mergeParts, paint } from 'views/Home/scene/geometry'
import { createRandom } from 'views/Home/scene/forestLayout'
import { Ring, getOutline, getPoint } from './ringLayout'
import { BARK_WIDTH, getPlateAngle } from './ringView'

const TURN = Math.PI * 2
const AROUND = 192
/** From the pith of a ring to its late wood, each as [share of the width, height]. The groove is what the eye reads as a ring. */
const RING_PROFILE = [
  [0, -0.02],
  [0.12, 0.012],
  [0.85, 0.018],
  [1, -0.02],
]
/** The faces of a ring that show when it stands out. Apart from the profile, to keep the edges sharp. */
const RING_WALLS = [
  [
    [0, -0.7],
    [0, -0.02],
  ],
  [
    [1, -0.02],
    [1, -0.7],
  ],
]
/** How far the trunk goes down before the ground. */
export const TRUNK_HEIGHT = 1.7

const createIndexedGrid = (rows: number, columns: number, firstVertex: number, index: number[]) => {
  for (let row = 0; row < rows - 1; row++) {
    for (let column = 0; column < columns; column++) {
      const a = firstVertex + row * (columns + 1) + column
      const b = a + columns + 1
      index.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
}

/**
 * The cut of the trunk. Vertices lie on the edges of the rings, so the
 * material needs no list of radii: each vertex knows its ring (`aRing`), how
 * far it is through it (`aShare`) and whether that ring is unknown.
 */
export const createCutGeometry = (rings: Ring[]): THREE.BufferGeometry => {
  const positions: number[] = []
  const ringOf: number[] = []
  const shares: number[] = []
  const unknown: number[] = []
  const radii: number[] = []
  const index: number[] = []
  const addDisc = (inner: number, outer: number, ring: number, isUnknown: boolean, profile: number[][]) => {
    createIndexedGrid(profile.length, AROUND, positions.length / 3, index)
    profile.forEach(([share, height]) => {
      const radius = inner + (outer - inner) * share
      for (let step = 0; step <= AROUND; step++) {
        const { x, z } = getPoint(radius, (step / AROUND) * TURN)
        positions.push(x, height, z)
        ringOf.push(ring)
        shares.push(share)
        unknown.push(isUnknown ? 1 : 0)
        radii.push(radius)
      }
    })
  }
  // The pith belongs to no year.
  addDisc(0, rings[0].innerRadius, -1, false, [
    [0, 0],
    [1, -0.02],
  ])
  rings.forEach(({ innerRadius, outerRadius, status }, ring) =>
    [RING_PROFILE, ...RING_WALLS].forEach((profile) =>
      addDisc(innerRadius, outerRadius, ring, status === 'unknown', profile),
    ),
  )

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('aRing', new THREE.Float32BufferAttribute(ringOf, 1))
  geometry.setAttribute('aShare', new THREE.Float32BufferAttribute(shares, 1))
  geometry.setAttribute('aUnknown', new THREE.Float32BufferAttribute(unknown, 1))
  geometry.setAttribute('aRadius', new THREE.Float32BufferAttribute(radii, 1))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/** The side of the trunk under the cut, wider at the roots. */
export const createSideGeometry = (trunkRadius: number): THREE.BufferGeometry => {
  const random = createRandom(11)
  const rows = 7
  const columns = 120
  const ridges = Array.from({ length: columns }, () => random())
  const positions: number[] = []
  const index: number[] = []
  createIndexedGrid(rows, columns, 0, index)
  for (let row = 0; row < rows; row++) {
    const down = row / (rows - 1)
    for (let step = 0; step <= columns; step++) {
      const angle = (step / columns) * TURN
      const ridge = row === 0 ? 0 : ridges[step % columns] * 0.12
      const roots = down ** 3 * (0.55 + 0.3 * Math.sin(angle * 5 + 1))
      const reach = trunkRadius * getOutline(angle) + ridge + roots
      positions.push(reach * Math.sin(angle), -0.02 - down * TRUNK_HEIGHT, reach * Math.cos(angle))
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  const flat = geometry.toNonIndexed()
  geometry.dispose()
  flat.computeVertexNormals()
  return flat
}

const PLATE_STEPS = 14
const PLATE_DEPTH = 1.15
/** Share of its slice a plate covers. The gaps are the bark that is still missing. */
const PLATE_COVER = 0.9
const PLATE_TOP = new THREE.Color('#b98d60')
const PLATE_FACE = new THREE.Color('#86603f')

/** One loose plate of bark per planned entry. `aPlate` tells the material which one a vertex belongs to. */
export const createBarkGeometry = (trunkRadius: number, count: number): THREE.BufferGeometry => {
  const random = createRandom(5)
  const positions: number[] = []
  const colors: number[] = []
  const plates: number[] = []
  const color = new THREE.Color()
  const quad = (corners: THREE.Vector3[], base: THREE.Color, plate: number) => {
    const shade = 0.85 + random() * 0.3
    color.copy(base).multiplyScalar(shade)
    ;[0, 1, 2, 0, 2, 3].forEach((corner) => {
      positions.push(...corners[corner].toArray())
      colors.push(color.r, color.g, color.b)
      plates.push(plate)
    })
  }

  for (let plate = 0; plate < count; plate++) {
    const middle = getPlateAngle(plate, count)
    const span = (TURN / count) * PLATE_COVER
    // Each step across the plate: inner and outer edge at the top, outer edge at the bottom.
    const steps = Array.from({ length: PLATE_STEPS + 1 }, (_, step) => {
      const across = step / PLATE_STEPS
      const angle = middle + (across - 0.5) * span
      const outline = trunkRadius * getOutline(angle)
      const edge = Math.sin(Math.PI * across) ** 0.35
      const inner = outline + 0.1
      const outer = inner + (BARK_WIDTH - 0.14) * (0.45 + 0.55 * edge) + (random() - 0.5) * 0.12
      const top = 0.02 + random() * 0.09
      const bottom = -PLATE_DEPTH * (0.55 + 0.45 * edge) - random() * 0.25
      const at = (radius: number, y: number) => new THREE.Vector3(radius * Math.sin(angle), y, radius * Math.cos(angle))
      return [at(inner, top), at(outer, top - 0.05), at(outer + 0.05, bottom), at(inner, bottom)]
    })
    for (let step = 0; step < PLATE_STEPS; step++) {
      const [left, right] = [steps[step], steps[step + 1]]
      quad([left[0], left[1], right[1], right[0]], PLATE_TOP, plate)
      quad([left[1], left[2], right[2], right[1]], PLATE_FACE, plate)
      quad([left[3], left[0], right[0], right[3]], PLATE_FACE, plate)
    }
    const [first, last] = [steps[0], steps[PLATE_STEPS]]
    quad([first[0], first[3], first[2], first[1]], PLATE_FACE, plate)
    quad([last[1], last[2], last[3], last[0]], PLATE_FACE, plate)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('aPlate', new THREE.Float32BufferAttribute(plates, 1))
  geometry.computeVertexNormals()
  return geometry
}

const GROUND_ROWS = 14
const GROUND_COLUMNS = 72

/** A meadow around the trunk that fades out, so the page shows where the ground ends. */
export const createGroundGeometry = (trunkRadius: number): THREE.BufferGeometry => {
  const random = createRandom(3)
  const reach = trunkRadius * 2.3
  const geometry = new THREE.RingGeometry(trunkRadius * 0.8, reach, GROUND_COLUMNS, GROUND_ROWS).rotateX(-Math.PI / 2)
  const { position } = geometry.attributes
  const colors: number[] = []
  const color = new THREE.Color()
  const [light, dark] = [new THREE.Color('#8cc873'), new THREE.Color('#6fb05c')]
  // The first and last column of each circle are the same place, and must match to leave no gap.
  const bumps = Array.from({ length: position.count }, () => [random(), random()])
  for (let i = 0; i < position.count; i++) {
    const [height, tone] = bumps[i % (GROUND_COLUMNS + 1) === GROUND_COLUMNS ? i - GROUND_COLUMNS : i]
    const distance = Math.hypot(position.getX(i), position.getZ(i))
    position.setY(i, (height - 0.5) * 0.12)
    color.copy(dark).lerp(light, tone)
    const alpha = 1 - THREE.MathUtils.smoothstep(distance, trunkRadius * 1.45, reach * 0.97)
    colors.push(color.r, color.g, color.b, alpha)
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4))
  geometry.computeVertexNormals()
  return geometry
}

/** Three blades from one root, about 0.35 high. They take the light like the ground, so none turns dark. */
export const createGrassGeometry = (): THREE.BufferGeometry => {
  const geometry = mergeParts(
    [-0.35, 0.05, 0.4].map((tilt, blade) =>
      paint(new THREE.ConeGeometry(0.035, 0.34 - blade * 0.05, 3, 1, true), blade % 2 ? '#a5dc8c' : '#93cf79', {
        position: [Math.sin(tilt) * -0.14, 0.14, (blade - 1) * 0.05],
        rotation: [0, blade, tilt],
      }),
    ),
  )
  const { normal } = geometry.attributes
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0)
  return geometry
}

/** Grass on the ground around the trunk. Decoration: it stands for nothing. */
export const getGrassMatrices = (trunkRadius: number, count: number): THREE.Matrix4[] => {
  const random = createRandom(17)
  return Array.from({ length: count }, () => {
    const angle = random() * TURN
    // Thick at the foot of the trunk, thinner towards the edge of the meadow.
    const radius = trunkRadius * (1.2 + 0.55 * random() ** 1.6)
    const size = 0.7 + random() * 0.9
    return new THREE.Matrix4().compose(
      new THREE.Vector3(radius * Math.sin(angle), 0, radius * Math.cos(angle)),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, random() * TURN, 0)),
      new THREE.Vector3(size, size, size),
    )
  })
}

/** A donation: two leaves out of a cushion of moss. Origin on the cut, about 0.4 high. */
export const createSproutGeometry = (): THREE.BufferGeometry =>
  mergeParts([
    paint(new THREE.IcosahedronGeometry(0.15, 1), LEAF_DARK, { scale: [1, 0.35, 1] }),
    paint(new THREE.IcosahedronGeometry(0.08, 1), LEAF_LIGHT, { position: [0.11, 0.01, 0.07], scale: [1, 0.5, 1] }),
    paint(new THREE.CylinderGeometry(0.014, 0.022, 0.2, 5, 1, true), LEAF_DARK, { position: [0, 0.1, 0] }),
    ...createLeafParts(0.3, 0.17, 4, { position: [0, 0.18, 0], rotation: [0.1, 0, 0.75] }),
    ...createLeafParts(0.27, 0.15, 4, { position: [0, 0.18, 0], rotation: [0.1, 0, -0.8] }),
  ])

const PETALS = 5

/** A milestone: a blossom that lies open on the wood. Origin on the cut, about 0.3 wide. */
export const createBlossomGeometry = (): THREE.BufferGeometry =>
  mergeParts([
    ...Array.from({ length: PETALS }, (_, petal) => {
      const angle = (petal / PETALS) * TURN
      return paint(new THREE.IcosahedronGeometry(0.085, 1), petal % 2 ? '#fbdcea' : '#fff1f7', {
        position: [Math.sin(angle) * 0.1, 0.06, Math.cos(angle) * 0.1],
        rotation: [-0.35 * Math.cos(angle), 0, 0.35 * Math.sin(angle)],
        scale: [0.95, 0.32, 0.95],
      })
    }),
    paint(new THREE.IcosahedronGeometry(0.05, 1), '#f0b93a', { position: [0, 0.085, 0], scale: [1, 0.7, 1] }),
  ])

/** A plan: a closed bud on the bark. Origin at its foot. */
export const createBudGeometry = (): THREE.BufferGeometry =>
  mergeParts([
    paint(new THREE.CylinderGeometry(0.02, 0.035, 0.12, 6, 1, true), '#6b3f2a', { position: [0, 0.06, 0] }),
    paint(new THREE.IcosahedronGeometry(0.085, 1), '#9ccf7a', { position: [0, 0.2, 0], scale: [0.8, 1.5, 0.8] }),
    paint(new THREE.IcosahedronGeometry(0.07, 1), '#7a5a3f', { position: [0, 0.14, 0], scale: [1, 0.8, 1] }),
  ])
