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

const getMiddle = (directions: Direction[]): Direction | null => {
  const sum = directions.reduce<Direction>(([x, y, z], d) => [x + d[0], y + d[1], z + d[2]], [0, 0, 0])
  const length = Math.hypot(...sum)
  return length > 1e-6 ? [sum[0] / length, sum[1] / length, sum[2] / length] : null
}

/** A coast can push a patch out of its round shape by this much, and no further. */
const getMaxReach = (radius: number): number => radius * 1.12 + 0.04

const pickCenter = (
  count: number,
  placed: { center: Direction; reach: number }[],
  landCenters: Direction[],
): Direction => {
  const reach = getMaxReach(getPatchRadius(count))
  const room = (spot: Direction) =>
    Math.min(...placed.map((other) => angleBetween(spot, other.center) - other.reach - reach))
  const minCloseness = Math.cos(reach)
  const hasLand = (spot: Direction) => {
    let land = 0
    return landCenters.some((facet) => {
      if (dot(facet, spot) >= minCloseness) land++
      return land >= count
    })
  }
  const isFree = (spot: Direction) => room(spot) >= GAP && hasLand(spot)
  const isNearEquator = (spot: Direction) => Math.abs(Math.asin(spot[1])) <= MAX_LATITUDE
  return (
    SPOTS.find((spot) => isNearEquator(spot) && isFree(spot)) ??
    SPOTS.find(isFree) ??
    // Crowded planet: the roomiest spot, even if the patch has to squeeze in between others.
    SPOTS.reduce((best, spot) => (room(spot) > room(best) ? spot : best))
  )
}

/**
 * Gives every donation its own patch of land. Places carry no meaning: they
 * only follow the order of `facetCounts`. Pass the oldest donation first, so a
 * new donation leaves the patches that are already there where they are.
 * `landCenters` leaves the water out, so no patch can grow on it.
 */
export const getPatches = (facetCounts: number[], landCenters: Direction[]): Patch[] => {
  const taken = new Set<number>()
  const placed: { center: Direction; reach: number }[] = []

  return facetCounts.map((count) => {
    const center = pickCenter(count, placed, landCenters)
    const facets = landCenters
      .map((facet, index) => ({ index, closeness: dot(facet, center) }))
      .filter(({ index }) => !taken.has(index))
      .sort((a, b) => b.closeness - a.closeness)
      .slice(0, count)
      .map(({ index }) => index)
    facets.forEach((index) => taken.add(index))
    placed.push({ center, reach: Math.max(0, ...facets.map((index) => angleBetween(landCenters[index], center))) })
    return { center: getMiddle(facets.map((index) => landCenters[index])) ?? center, facets }
  })
}
