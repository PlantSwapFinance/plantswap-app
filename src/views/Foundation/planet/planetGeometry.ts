import * as THREE from 'three'
import { createRandom } from 'views/Home/scene/forestLayout'
import { Direction, Patch } from './patches'
import { FACET_COUNT, FACET_DIVISIONS, LAND_FACET_COUNT } from './scale'
import { getElevation, getMountains, isIce } from './terrain'

/** Water lies below the land. Without mountains, the land stays within 1. */
const SEA_LEVEL = 0.975
const SHORE = 0.006
/** How far the middle of a patch rises above the bare ground. */
const PATCH_LIFT = 0.03

const toColors = (colors: string[]) => colors.map((color) => new THREE.Color(color))
/** Dry ground, from the beach to the hills. */
const LAND_COLORS = toColors(['#f3dfb4', '#e3c08e', '#d3a672', '#c4915f', '#b47d52'])
/** From the shallows to the deep. */
const WATER_COLORS = toColors(['#6fd6dc', '#45b5d8', '#2f8fd0', '#2873bd'])
const GREEN_COLORS = toColors(['#4da84f', '#58b557', '#66c160'])
const ICE = new THREE.Color('#f2f8fb')
const HIGHLIGHT = new THREE.Color('#a8f06a')

const pickColor = (colors: THREE.Color[], tone: number): THREE.Color => {
  const step = THREE.MathUtils.clamp(tone, 0, 0.999) * (colors.length - 1)
  const lower = Math.floor(step)
  return new THREE.Color().lerpColors(colors[lower], colors[lower + 1], step - lower)
}

const getCenters = (facets: THREE.BufferGeometry): Direction[] => {
  const { position } = facets.attributes
  const corner = new THREE.Vector3()
  const center = new THREE.Vector3()
  return Array.from({ length: position.count / 3 }, (_, facet) => {
    center.set(0, 0, 0)
    for (let i = 0; i < 3; i++) center.add(corner.fromBufferAttribute(position, facet * 3 + i))
    return center.normalize().toArray() as Direction
  })
}

/**
 * The facets of the planet as a flat list of corners, three per facet. The
 * highest `LAND_FACET_COUNT` come first and are land; the others are water.
 */
export const createFacets = (): THREE.BufferGeometry => {
  const geometry = new THREE.IcosahedronGeometry(1, FACET_DIVISIONS - 1)
  geometry.deleteAttribute('uv')
  const { array } = geometry.attributes.position
  const highestFirst = getCenters(geometry)
    .map((center, facet) => ({ facet, elevation: getElevation(center) }))
    .sort((a, b) => b.elevation - a.elevation)
  const sorted = new Float32Array(array.length)
  highestFirst.forEach(({ facet }, i) => sorted.set(array.slice(facet * 9, facet * 9 + 9), i * 9))
  geometry.setAttribute('position', new THREE.BufferAttribute(sorted, 3))
  geometry.computeVertexNormals()
  geometry.clearGroups()
  geometry.addGroup(0, LAND_FACET_COUNT * 3, 0)
  geometry.addGroup(LAND_FACET_COUNT * 3, (FACET_COUNT - LAND_FACET_COUNT) * 3, 1)
  return geometry
}

export const isLand = (facet: number): boolean => facet < LAND_FACET_COUNT

/** The middle of every land facet, by facet. */
export const getLandCenters = (facets: THREE.BufferGeometry): Direction[] =>
  getCenters(facets).slice(0, LAND_FACET_COUNT)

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
  /** Index of the patch each facet belongs to, or -1 on bare ground and water. */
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
  const centers = getCenters(geometry)
  const coast = getElevation(centers[LAND_FACET_COUNT - 1])
  const bareColors: THREE.Color[] = []
  const greenColors: THREE.Color[] = []
  const directions = Float32Array.from(position.array)
  const heights = new Float32Array(position.count)
  const colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    corner.fromBufferAttribute(position, i)
    const direction = corner.toArray() as Direction
    const touchesWater = places[i].some((facet) => !isLand(facet))
    if (!places[i].some(isLand)) heights[i] = SEA_LEVEL
    else if (touchesWater) heights[i] = SEA_LEVEL + SHORE
    else {
      const inland = THREE.MathUtils.clamp((getElevation(direction) - coast) / 0.4, 0, 1)
      heights[i] = SEA_LEVEL + SHORE + 0.008 + inland * 0.012 + getMountains(direction) * 0.03 + random() * 0.002
    }
  }
  // The random part must not tear corners in the same place apart.
  const heightOfPlace = new Map<number[], number>()
  places.forEach((facets, i) => {
    if (!heightOfPlace.has(facets)) heightOfPlace.set(facets, heights[i])
    heights[i] = heightOfPlace.get(facets)!
    corner.fromBufferAttribute(position, i).multiplyScalar(heights[i])
    position.setXYZ(i, corner.x, corner.y, corner.z)
  })
  centers.forEach((center, facet) => {
    const above = getElevation(center) - coast
    // A little variation, so the facets stay visible.
    const jitter = (random() - 0.5) * 0.14
    let bare = isLand(facet)
      ? pickColor(LAND_COLORS, above / 0.55 + getMountains(center) * 0.35 + jitter)
      : pickColor(WATER_COLORS, -above / 0.5 + jitter)
    if (isIce(center)) bare = ICE.clone().multiplyScalar(1 - Math.abs(jitter))
    bareColors.push(bare)
    greenColors.push(GREEN_COLORS[Math.floor(random() * GREEN_COLORS.length)])
    for (let i = 0; i < 3; i++) bare.toArray(colors, (facet * 3 + i) * 3)
  })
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
          .lerp(HIGHLIGHT, looks[i].highlight * 0.35)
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
