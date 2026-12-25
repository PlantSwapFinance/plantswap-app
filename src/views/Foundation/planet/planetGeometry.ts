import * as THREE from 'three'
import { createRandom } from 'views/Home/scene/forestLayout'
import { Direction, Patch } from './patches'
import { FACET_DIVISIONS } from './scale'

/** How far the middle of a patch rises above the bare ground. The planet has a radius of 1. */
const PATCH_LIFT = 0.045
const RELIEF = 0.016

const BARE_COLORS = ['#b98a5e', '#c79a6b', '#d6ae80', '#e2c096'].map((color) => new THREE.Color(color))
const GREEN_COLORS = ['#399349', '#40a552', '#47b85b', '#5cc66a'].map((color) => new THREE.Color(color))
const HIGHLIGHT = new THREE.Color('#a8f06a')

/** The facets of the planet as a flat list of corners, three per facet. */
export const createFacets = (): THREE.BufferGeometry => {
  const geometry = new THREE.IcosahedronGeometry(1, FACET_DIVISIONS - 1)
  geometry.deleteAttribute('uv')
  return geometry
}

export const getFacetCenters = (facets: THREE.BufferGeometry): Direction[] => {
  const { position } = facets.attributes
  const corner = new THREE.Vector3()
  const center = new THREE.Vector3()
  return Array.from({ length: position.count / 3 }, (_, facet) => {
    center.set(0, 0, 0)
    for (let i = 0; i < 3; i++) center.add(corner.fromBufferAttribute(position, facet * 3 + i))
    return center.normalize().toArray() as Direction
  })
}

/** Low hills and dips, so the bare ground is not a perfect ball. */
const getRelief = ({ x, y, z }: THREE.Vector3): number =>
  (RELIEF * (Math.sin(x * 9.1 + y * 3.7 + 1.3) + Math.sin(y * 10.3 + z * 4.2) + Math.sin(z * 9.7 - x * 5.1 + 0.6))) / 2

/** How far each patch has grown (0 to 1), and how strongly it is highlighted (0 to 1). */
export interface PatchLook {
  growth: number
  highlight: number
}

/** The part of a patch's growth in which one facet turns green. */
const FACET_GROWTH = 0.35

/** Patches spread from their middle: facet `order` of `count` starts later than the ones before it. */
export const getFacetGrowth = (order: number, count: number, patchGrowth: number): number => {
  const start = (order / count) * (1 - FACET_GROWTH)
  return THREE.MathUtils.smoothstep(patchGrowth, start, start + FACET_GROWTH)
}

export interface PlanetSurface {
  geometry: THREE.BufferGeometry
  /** Index of the patch each facet belongs to, or -1 on bare ground. */
  patchOfFacet: Int16Array
  /** Redraws the patches after their growth or highlight changed. */
  update: (looks: PatchLook[]) => void
}

/**
 * The whole planet as one mesh. Patches are not separate objects: their facets
 * change colour and rise, so more donations do not cost more draw calls.
 */
export const createPlanetSurface = (geometry: THREE.BufferGeometry, patches: Patch[]): PlanetSurface => {
  const { position } = geometry.attributes
  const patchOfFacet = new Int16Array(position.count / 3).fill(-1)
  patches.forEach((patch, i) => patch.facets.forEach((facet) => patchOfFacet.set([i], facet)))

  // Facets do not share corners in the geometry, but corners in the same place have to move together.
  const facetsByPlace = new Map<string, number[]>()
  const corner = new THREE.Vector3()
  const places = Array.from({ length: position.count }, (_, i) => {
    corner.fromBufferAttribute(position, i)
    const key = corner
      .toArray()
      .map((value) => Math.round(value * 1e4))
      .join()
    const facets = facetsByPlace.get(key) ?? []
    facets.push(Math.floor(i / 3))
    facetsByPlace.set(key, facets)
    return facets
  })

  const random = createRandom(7)
  const bareColors: THREE.Color[] = []
  const greenColors: THREE.Color[] = []
  const directions = Float32Array.from(position.array)
  const heights = new Float32Array(position.count)
  const colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    corner.fromBufferAttribute(position, i)
    heights[i] = 1 + getRelief(corner)
    corner.multiplyScalar(heights[i])
    position.setXYZ(i, corner.x, corner.y, corner.z)
  }
  for (let facet = 0; facet < patchOfFacet.length; facet++) {
    const height = (heights[facet * 3] + heights[facet * 3 + 1] + heights[facet * 3 + 2]) / 3
    // Lighter on the hills, with some variation from facet to facet.
    const tone = THREE.MathUtils.clamp(0.5 + (height - 1) / (RELIEF * 3) + (random() - 0.5) * 0.35, 0, 0.999)
    bareColors.push(BARE_COLORS[Math.floor(tone * BARE_COLORS.length)])
    greenColors.push(GREEN_COLORS[Math.floor(random() * GREEN_COLORS.length)])
    for (let i = 0; i < 3; i++) bareColors[facet].toArray(colors, (facet * 3 + i) * 3)
  }
  const color = new THREE.BufferAttribute(colors, 3)
  geometry.setAttribute('color', color)
  geometry.computeBoundingSphere()

  // Only corners surrounded by their own patch rise, so a patch slopes down to the bare ground at its edge.
  const isInside = places.map((facets) =>
    facets.every((facet) => patchOfFacet[facet] >= 0 && patchOfFacet[facet] === patchOfFacet[facets[0]]),
  )

  const growthOfFacet = new Float32Array(patchOfFacet.length)
  const mixed = new THREE.Color()
  const update = (looks: PatchLook[]) => {
    patches.forEach((patch, i) =>
      patch.facets.forEach((facet, order) => {
        growthOfFacet[facet] = getFacetGrowth(order, patch.facets.length, looks[i].growth)
      }),
    )
    patches.forEach((patch, i) =>
      patch.facets.forEach((facet) => {
        mixed
          .copy(greenColors[facet])
          .lerp(HIGHLIGHT, looks[i].highlight * 0.45)
          .lerp(bareColors[facet], 1 - growthOfFacet[facet])
        for (let vertex = facet * 3; vertex < facet * 3 + 3; vertex++) {
          mixed.toArray(colors, vertex * 3)
          const lift = isInside[vertex] ? Math.min(...places[vertex].map((other) => growthOfFacet[other])) : 0
          const height = heights[vertex] + lift * PATCH_LIFT
          position.setXYZ(
            vertex,
            directions[vertex * 3] * height,
            directions[vertex * 3 + 1] * height,
            directions[vertex * 3 + 2] * height,
          )
        }
      }),
    )
    position.needsUpdate = true
    color.needsUpdate = true
  }

  return { geometry, patchOfFacet, update }
}

/**
 * Three blades of grass from one root, growing along +y. Every blade has two
 * sides that both take the light like the ground below, so no blade turns dark.
 */
export const createTuftGeometry = (): THREE.BufferGeometry => {
  const positions: number[] = []
  for (let blade = 0; blade < 3; blade++) {
    const angle = (blade / 3) * Math.PI * 2
    const [x, z] = [Math.cos(angle), Math.sin(angle)]
    const left = [-z * 0.22, 0, x * 0.22]
    const right = [z * 0.22, 0, -x * 0.22]
    const tip = [x * 0.55, 1, z * 0.55]
    positions.push(...left, ...right, ...tip, ...right, ...left, ...tip)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  const up = positions.map((_, i) => (i % 3 === 1 ? 1 : 0))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3))
  return geometry
}

export interface Tuft {
  patch: number
  /** Place of its facet in the patch, for when it grows. */
  order: number
  matrix: THREE.Matrix4
}

const UP = new THREE.Vector3(0, 1, 0)

/** Grass on every green facet of a fully grown surface. Decoration: a blade stands for nothing. */
export const getTufts = (surface: PlanetSurface, patches: Patch[], perFacet: number): Tuft[] => {
  const random = createRandom(23)
  const { position } = surface.geometry.attributes
  const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  return patches.flatMap((patch, i) =>
    patch.facets.flatMap((facet, order) => {
      corners.forEach((corner, c) => corner.fromBufferAttribute(position, facet * 3 + c))
      return Array.from({ length: perFacet }, () => {
        const weights = [0.15 + random(), 0.15 + random(), 0.15 + random()]
        const sum = weights[0] + weights[1] + weights[2]
        const root = new THREE.Vector3()
        corners.forEach((corner, c) => root.addScaledVector(corner, weights[c] / sum))
        const rotation = new THREE.Quaternion()
          .setFromUnitVectors(UP, root.clone().normalize())
          .multiply(new THREE.Quaternion().setFromAxisAngle(UP, random() * Math.PI * 2))
        const size = 0.045 + random() * 0.03
        const matrix = new THREE.Matrix4().compose(root, rotation, new THREE.Vector3(size * 0.6, size, size * 0.6))
        return { patch: i, order, matrix }
      })
    }),
  )
}
