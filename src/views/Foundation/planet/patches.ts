import { FACET_COUNT } from './scale'

export type Direction = [number, number, number]

export interface Patch {
  /** Unit vector from the middle of the planet to the middle of the patch. */
  center: Direction
  /** Indexes of the facets of the patch, from its middle outwards. */
  facets: number[]
}

/** Where the first patch goes, and the side of the planet a visitor sees first. */
export const FRONT: Direction = [0, Math.sin(0.15), Math.cos(0.15)]

/** Bare ground kept between two patches, in radians. */
const GAP = 0.16
/** Patches stay near the equator while there is room, so turning the planet sideways shows them all. */
const MAX_LATITUDE = 0.7
const SPOT_COUNT = 800
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

const dot = (a: Direction, b: Direction): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const angleBetween = (a: Direction, b: Direction): number => Math.acos(Math.min(1, Math.max(-1, dot(a, b))))

/** Evenly spread places for a patch, the closest to the front first. */
const SPOTS: Direction[] = [
  FRONT,
  ...Array.from({ length: SPOT_COUNT }, (_, i): Direction => {
    const y = 1 - (2 * (i + 0.5)) / SPOT_COUNT
    const ring = Math.sqrt(1 - y * y)
    return [Math.sin(i * GOLDEN_ANGLE) * ring, y, Math.cos(i * GOLDEN_ANGLE) * ring]
  }).sort((a, b) => dot(b, FRONT) - dot(a, FRONT)),
]

/** Angle from the middle to the edge of a round patch that covers this many facets. */
export const getPatchRadius = (facetCount: number): number => Math.acos(1 - 2 * Math.min(1, facetCount / FACET_COUNT))

const pickCenter = (radius: number, placed: { center: Direction; radius: number }[]): Direction => {
  const room = (spot: Direction) =>
    Math.min(...placed.map((other) => angleBetween(spot, other.center) - other.radius - radius))
  const free = SPOTS.filter((spot) => room(spot) >= GAP)
  const nearEquator = free.find((spot) => Math.abs(Math.asin(spot[1])) <= MAX_LATITUDE)
  if (nearEquator) return nearEquator
  if (free.length > 0) return free[0]
  // Crowded planet: the roomiest spot, even if the patch has to squeeze in between others.
  return SPOTS.reduce((best, spot) => (room(spot) > room(best) ? spot : best))
}

/**
 * Gives every donation its own patch of facets. Places carry no meaning: they
 * only follow the order of `facetCounts`. Pass the oldest donation first, so a
 * new donation leaves the patches that are already there where they are.
 */
export const getPatches = (facetCounts: number[], facetCenters: Direction[]): Patch[] => {
  const taken = new Set<number>()
  const placed: { center: Direction; radius: number }[] = []

  return facetCounts.map((count) => {
    const radius = getPatchRadius(count)
    const center = pickCenter(radius, placed)
    placed.push({ center, radius })
    const facets = facetCenters
      .map((facet, index) => ({ index, closeness: dot(facet, center) }))
      .filter(({ index }) => !taken.has(index))
      .sort((a, b) => b.closeness - a.closeness)
      .slice(0, count)
      .map(({ index }) => index)
    facets.forEach((index) => taken.add(index))
    return { center, facets }
  })
}
