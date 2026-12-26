import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { LEAF_VEINS, LOGO_COLORS, getLeafReach } from 'components/Brand/logoGeometry'

/**
 * Low-poly building blocks. Shapes are painted with vertex colours and merged,
 * so each object costs one draw call however many parts it has.
 */

export interface PartTransform {
  position?: [number, number, number]
  rotation?: [number, number, number]
  scale?: number | [number, number, number]
}

const toMatrix = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }: PartTransform): THREE.Matrix4 => {
  const size: [number, number, number] = typeof scale === 'number' ? [scale, scale, scale] : scale
  return new THREE.Matrix4().compose(
    new THREE.Vector3(...position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
    new THREE.Vector3(...size),
  )
}

/** Places a shape and gives it one flat colour. Consumes `geometry`. */
export const paint = (geometry: THREE.BufferGeometry, color: string, transform: PartTransform = {}) => {
  const part = geometry.index ? geometry.toNonIndexed() : geometry
  if (part !== geometry) geometry.dispose()
  part.applyMatrix4(toMatrix(transform))
  part.deleteAttribute('uv')
  const { r, g, b } = new THREE.Color(color)
  const colors = new Float32Array(part.attributes.position.count * 3)
  for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i)
  part.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return part
}

export const mergeParts = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
  const merged = mergeGeometries(parts)
  parts.forEach((part) => part.dispose())
  return merged
}

export const LEAF_LIGHT = LOGO_COLORS.light
export const LEAF_DARK = LOGO_COLORS.dark
export const STEM = '#6b3f2a'
/** The outline of the logo, for the plants that are the logo itself. */
export const OUTLINE = LOGO_COLORS.line

/** The widest reach of either half of the logo's leaf, as a share of its length. */
const WIDEST = Math.max(
  ...Array.from({ length: 24 }, (_, i) => Math.max(getLeafReach(i / 24, 'light'), getLeafReach(i / 24, 'dark'))),
)

/**
 * Half of a pointed leaf in the outline of the logo's, that grows along +y from the origin and faces +z,
 * folded along its middle. `side` is 1 or -1.
 */
const createLeafHalf = (length: number, width: number, segments: number, side: number): THREE.BufferGeometry => {
  const point = (step: number, edge: boolean): [number, number, number] => {
    const t = step / segments
    const reach = edge ? (getLeafReach(t, side < 0 ? 'light' : 'dark') / WIDEST) * (width / 2) : 0
    // The leaf arches back towards its tip, and its edges fold forward.
    return [side * reach, t * length, reach * 0.45 - t * t * length * 0.18]
  }
  const positions: number[] = []
  for (let step = 0; step < segments; step++) {
    const a = point(step, false)
    const b = point(step, true)
    const c = point(step + 1, true)
    const d = point(step + 1, false)
    const quad = side > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]
    quad.forEach((corner) => positions.push(...corner))
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  return geometry
}

/** The two-tone leaf of the PlantSwap logo. */
export const createLeafParts = (
  length: number,
  width: number,
  segments: number,
  transform?: PartTransform,
): THREE.BufferGeometry[] => [
  paint(createLeafHalf(length, width, segments, -1), LEAF_LIGHT, transform),
  paint(createLeafHalf(length, width, segments, 1), LEAF_DARK, transform),
]

interface BrandLeafOptions {
  /** Bare stem between the origin and the leaf. */
  stalk?: number
  /** The left leaf of the logo has its light half on the right. */
  mirror?: boolean
  /** The brown outline of the logo. */
  outlined?: boolean
}

const BRAND_LEAF_ROWS = 22
const BRAND_LEAF_COLUMNS = 5

/**
 * The leaf of the logo in full detail, growing along +y from the origin: a
 * smooth blade in its two greens, its four veins, and its brown outline.
 */
export const createBrandLeaf = (
  length: number,
  { stalk = 0, mirror = false, outlined = true }: BrandLeafOptions = {},
): THREE.BufferGeometry => {
  const flip = mirror ? -1 : 1
  /** A point of the blade, from its place in the flat logo. */
  const lift = (x: number, share: number, above = 0): THREE.Vector3 => {
    const side = x * length
    // The blade is a shallow bowl that arches back towards its tip.
    const z = Math.abs(side) * 0.34 + (side * side * 0.5) / length - share * share * length * 0.2
    return new THREE.Vector3(side * flip, stalk + share * length, z + above)
  }

  const createHalf = (half: 'light' | 'dark') => {
    const side = half === 'light' ? -1 : 1
    const positions: number[] = []
    const indices: number[] = []
    for (let row = 0; row <= BRAND_LEAF_ROWS; row++) {
      const share = row / BRAND_LEAF_ROWS
      for (let column = 0; column <= BRAND_LEAF_COLUMNS; column++) {
        const { x, y, z } = lift((side * getLeafReach(share, half) * column) / BRAND_LEAF_COLUMNS, share)
        positions.push(x, y, z)
        if (row > 0 && column > 0) {
          const at = row * (BRAND_LEAF_COLUMNS + 1) + column
          const below = at - BRAND_LEAF_COLUMNS - 1
          const quad = [below - 1, below, at, below - 1, at, at - 1]
          indices.push(...(side * flip > 0 ? quad : quad.reverse()))
        }
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    return paint(geometry, half === 'light' ? LEAF_LIGHT : LEAF_DARK)
  }

  const createLine = (points: THREE.Vector3[], radius: number, segments: number) =>
    paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segments, radius, 5), OUTLINE)

  const thickness = length * 0.021
  const parts = [createHalf('light'), createHalf('dark')]
  LEAF_VEINS.forEach((vein, i) => {
    parts.push(
      createLine(
        vein.map(([x, share]) => lift(x, share, thickness * 0.3)),
        thickness * (i === 0 ? 1 : 0.85),
        i === 0 ? 14 : 3,
      ),
    )
  })
  if (outlined) {
    ;(['light', 'dark'] as const).forEach((half) => {
      const side = half === 'light' ? -1 : 1
      const edge = Array.from({ length: BRAND_LEAF_ROWS + 1 }, (_, row) => {
        const share = row / BRAND_LEAF_ROWS
        return lift(side * getLeafReach(share, half), share)
      })
      parts.push(createLine(edge, thickness, 40))
    })
    parts.push(paint(new THREE.SphereGeometry(thickness, 6, 5), OUTLINE, { position: lift(0, 1).toArray() }))
  }
  if (stalk > 0) {
    parts.push(
      paint(new THREE.CylinderGeometry(thickness * 1.15, thickness * 1.5, stalk + 0.04, 7), OUTLINE, {
        position: [0, stalk / 2, 0],
      }),
    )
  }
  return mergeParts(parts)
}

/** A young tree of logo leaves in four tiers. Origin at the foot of the trunk, about 1.7 high. */
export const createLeafTreeGeometry = (): THREE.BufferGeometry => {
  const tiers = [
    { y: 0.34, leaves: 7, length: 0.78, droop: 1.42, turn: 0 },
    { y: 0.62, leaves: 7, length: 0.72, droop: 1.18, turn: 0.45 },
    { y: 0.9, leaves: 6, length: 0.62, droop: 0.95, turn: 0.2 },
    { y: 1.12, leaves: 5, length: 0.52, droop: 0.62, turn: 0.7 },
  ]
  const blades = tiers.flatMap(({ y, leaves, length, droop, turn }) =>
    Array.from({ length: leaves }, (_, i) =>
      createLeafParts(length, length * 0.62, 3, { rotation: [-droop, 0, 0] }).map((half) =>
        half.rotateY(turn + (i / leaves) * Math.PI * 2).translate(0, y, 0),
      ),
    ).flat(),
  )
  return mergeParts([
    paint(new THREE.CylinderGeometry(0.03, 0.09, 1.2, 6, 1, true), STEM, { position: [0, 0.6, 0] }),
    ...blades,
    ...createLeafParts(0.46, 0.28, 3, { position: [0, 1.2, 0], rotation: [0.1, 0.4, 0.12] }),
  ])
}

/** A cone and a trunk, 21 triangles. Origin at the foot of the trunk, about 1.6 high. */
export const createTreeGeometry = (): THREE.BufferGeometry =>
  mergeParts([
    paint(new THREE.CylinderGeometry(0.07, 0.1, 0.45, 5, 1, true), STEM, { position: [0, 0.22, 0] }),
    paint(new THREE.ConeGeometry(0.5, 0.85, 7), LEAF_DARK, { position: [0, 0.75, 0] }),
    paint(new THREE.ConeGeometry(0.36, 0.7, 7), LEAF_LIGHT, { position: [0, 1.22, 0], rotation: [0, 0.4, 0] }),
  ])

/** A small version of the logo's plant, for the rows of the field. */
export const createCropGeometry = (): THREE.BufferGeometry =>
  mergeParts([
    paint(new THREE.CylinderGeometry(0.02, 0.03, 0.55, 4, 1, true), STEM, { position: [0, 0.27, 0] }),
    ...createLeafParts(0.55, 0.32, 3, { position: [0, 0.5, 0], rotation: [0, 0, 0.6] }),
    ...createLeafParts(0.48, 0.28, 3, { position: [0, 0.3, 0], rotation: [0, 0.3, -0.75] }),
  ])

/** Material settings shared by every painted shape. */
export const PAINTED = { vertexColors: true, flatShading: true, side: THREE.DoubleSide } as const
