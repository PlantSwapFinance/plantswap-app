import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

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

export const LEAF_LIGHT = '#47b85b'
export const LEAF_DARK = '#399349'
export const STEM = '#6b3f2a'

/**
 * Half of a pointed leaf that grows along +y from the origin and faces +z,
 * folded along its middle. `side` is 1 or -1.
 */
const createLeafHalf = (length: number, width: number, segments: number, side: number): THREE.BufferGeometry => {
  const point = (step: number, edge: boolean): [number, number, number] => {
    const t = step / segments
    const reach = edge ? Math.sin(Math.PI * t ** 0.85) * (width / 2) : 0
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
