import * as THREE from 'three'
import { LEAF_DARK, STEM, createLeafParts, mergeParts, paint } from 'views/Home/scene/geometry'

/** Radius of the island the pond lies on. The widest pond still leaves a shore. */
export const ISLAND_RADIUS = 2.65
/** Small ponds are shallower too, or their near shore would hide the water. */
const getDepth = (pond: number): number => 0.25 + 0.32 * pond
/** Height of the water in a full pond, just under the shore. */
const FULL_HEIGHT = -0.06

const SEGMENTS = 56
const WATER_RINGS = 22

/** Ponds are not round: how far the shore lies at an angle, compared to a circle. */
export const getShore = (angle: number): number =>
  1 + 0.045 * Math.sin(angle * 2 + 0.6) + 0.035 * Math.sin(angle * 3 + 2.1) + 0.02 * Math.sin(angle * 5)

/** Height of the water in a pond of this radius, for a level from 0, the bottom, to 1. */
export const getWaterHeight = (level: number, pond: number): number =>
  -getDepth(pond) * (1 - level) + FULL_HEIGHT * level

interface Ring {
  /** Distance from the middle, for a pond of this radius. */
  reach: (pond: number, shore: number) => number
  height: (pond: number) => number
  color: string
}

/** `depth` is 0 at the shore and 1 at the bottom of the pond. */
const inPond = (part: number, depth: number, color: string): Ring => ({
  reach: (pond, shore) => pond * shore * part,
  height: (pond) => -getDepth(pond) * depth,
  color,
})
const onShore = (part: number, height: number, color: string): Ring => ({
  reach: (pond, shore) => pond * shore * part,
  height: () => height,
  color,
})

const MUD = '#6f5a43'
const WET_SAND = '#a78a5f'
const SAND = '#e2cd9a'
const SOIL = '#7d5a40'

const getRings = (grass: string, island: number): Ring[] => {
  const onIsland = (part: number, height: number, color: string): Ring => ({
    reach: () => island * part,
    height: () => height,
    color,
  })
  return [
    inPond(0, 1, MUD),
    inPond(0.3, 0.98, MUD),
    inPond(0.55, 0.86, MUD),
    inPond(0.78, 0.55, WET_SAND),
    inPond(0.95, 0.16, WET_SAND),
    onShore(1.03, 0, SAND),
    onShore(1.1, 0.03, SAND),
    onShore(1.105, 0.03, grass),
    onIsland(0.98, 0.02, grass),
    onIsland(1, -0.1, grass),
    onIsland(0.995, -0.11, SOIL),
    onIsland(0.95, -0.55, SOIL),
    onIsland(0.5, -1.1, SOIL),
  ]
}

export interface Ground {
  geometry: THREE.BufferGeometry
  /** Makes room for a pond of this radius. */
  setPondRadius: (radius: number) => void
}

/** The island with the empty basin in it. */
export const createGround = (grass: string, island = ISLAND_RADIUS): Ground => {
  const rings = getRings(grass, island)
  const geometry = new THREE.BufferGeometry()
  const positions = new THREE.Float32BufferAttribute(rings.length * SEGMENTS * 3, 3)
  const colors: number[] = []
  const indices: number[] = []
  const color = new THREE.Color()

  rings.forEach((ring, i) => {
    color.set(ring.color)
    for (let j = 0; j < SEGMENTS; j++) {
      colors.push(color.r, color.g, color.b)
      if (i === 0) continue
      const next = (j + 1) % SEGMENTS
      const [a, b] = [(i - 1) * SEGMENTS + j, (i - 1) * SEGMENTS + next]
      const [c, d] = [i * SEGMENTS + j, i * SEGMENTS + next]
      indices.push(a, b, c, b, d, c)
    }
  })
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)

  const setPondRadius = (radius: number) => {
    rings.forEach((ring, i) => {
      const height = ring.height(radius)
      for (let j = 0; j < SEGMENTS; j++) {
        const angle = (j / SEGMENTS) * Math.PI * 2
        const reach = ring.reach(radius, getShore(angle))
        positions.setXYZ(i * SEGMENTS + j, Math.cos(angle) * reach, height, Math.sin(angle) * reach)
      }
    })
    positions.needsUpdate = true
    geometry.computeVertexNormals()
  }
  setPondRadius(1)
  // The island never changes size, so one sphere fits every pond.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), island * 1.1)
  return { geometry, setPondRadius }
}

/** A flat pond of radius 1. The shader gives it its size and its waves. */
export const createWaterGeometry = (): THREE.BufferGeometry => {
  const positions: number[] = []
  const indices: number[] = []
  for (let i = 0; i <= WATER_RINGS; i++) {
    for (let j = 0; j < SEGMENTS; j++) {
      const angle = (j / SEGMENTS) * Math.PI * 2
      const reach = (i / WATER_RINGS) * getShore(angle)
      positions.push(Math.cos(angle) * reach, 0, Math.sin(angle) * reach)
      if (i === 0) continue
      const next = (j + 1) % SEGMENTS
      const [a, b] = [(i - 1) * SEGMENTS + j, (i - 1) * SEGMENTS + next]
      const [c, d] = [i * SEGMENTS + j, i * SEGMENTS + next]
      indices.push(a, b, c, b, d, c)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  return geometry
}

/** A clump of reeds, about 0.6 high. */
export const createReedGeometry = (): THREE.BufferGeometry =>
  mergeParts([
    paint(new THREE.CylinderGeometry(0.012, 0.018, 0.55, 4, 1, true), LEAF_DARK, { position: [0, 0.27, 0] }),
    paint(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 5), STEM, { position: [0, 0.56, 0] }),
    paint(new THREE.CylinderGeometry(0.012, 0.018, 0.4, 4, 1, true), LEAF_DARK, {
      position: [0.1, 0.19, 0.03],
      rotation: [0, 0, -0.15],
    }),
    paint(new THREE.CylinderGeometry(0.03, 0.03, 0.13, 5), STEM, { position: [0.13, 0.41, 0.03] }),
    ...createLeafParts(0.45, 0.09, 3, { position: [-0.04, 0, 0], rotation: [0, 0.3, 0.35] }),
    ...createLeafParts(0.38, 0.09, 3, { position: [0.06, 0, 0.04], rotation: [0, -0.4, -0.45] }),
  ])

/** A lily pad of radius 1 with a notch, lying flat. */
export const createPadGeometry = (): THREE.BufferGeometry => {
  const pad = new THREE.CylinderGeometry(1, 0.9, 0.12, 12, 1, false, 0.3, Math.PI * 2 - 0.6)
  return mergeParts([paint(pad, '#5cb85a')])
}
