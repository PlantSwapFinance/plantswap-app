export interface TreeSpot {
  x: number
  z: number
}

/** Small seeded random generator (mulberry32), so the forest is the same on every visit. */
export const createRandom = (seed: number): (() => number) => {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

export interface ForestArea {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  /** Spots the forest must leave free, such as the river. */
  isFree: (x: number, z: number) => boolean
}

const ATTEMPTS_PER_TREE = 400

/**
 * Poisson-disc sampling by dart throwing: random spots that keep a minimum
 * distance. When the area is too full for `count` trees the distance shrinks
 * a little, so the result always has `count` spots.
 */
export const getForestSpots = (count: number, area: ForestArea, minDistance: number, seed = 45): TreeSpot[] => {
  const random = createRandom(seed)
  const spots: TreeSpot[] = []
  let distance = minDistance
  while (spots.length < count) {
    let placed = false
    for (let attempt = 0; attempt < ATTEMPTS_PER_TREE && !placed; attempt++) {
      const x = area.minX + random() * (area.maxX - area.minX)
      const z = area.minZ + random() * (area.maxZ - area.minZ)
      const reach = distance
      if (area.isFree(x, z) && spots.every((spot) => Math.hypot(spot.x - x, spot.z - z) >= reach)) {
        spots.push({ x, z })
        placed = true
      }
    }
    if (!placed) distance *= 0.92
  }
  return spots
}
