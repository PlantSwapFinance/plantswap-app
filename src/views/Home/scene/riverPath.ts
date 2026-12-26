import * as THREE from 'three'
import { LANES } from './coinFlow'
import { smoothRamp } from './journeyMap'
import { CHEST, FARM, BURN_BASIN, FORK, RIVER_WIDTH, TREES_LANE_END } from './world'

/** From the crop rows of the farm, up and over the field, down to the fork. Shared by the three lanes. */
const TRUNK: [number, number, number][] = [
  [FARM.x - 1.5, 0.5, FARM.z + 0.6],
  [FARM.x + 2.2, 2.6, FARM.z - 0.6],
  [FARM.x + 7, 3.6, -4.4],
  [FARM.x + 12, 2.8, -9.6],
  [FORK.x - 2.1, 1.5, -11],
  [FORK.x - 0.1, 0.7, -8.9],
  [FORK.x, 0.5, FORK.z],
]

const BRANCHES: Record<(typeof LANES)[number]['id'], [number, number, number][]> = {
  trees: [
    [FORK.x - 1.1, 0.45, FORK.z + 1.7],
    [TREES_LANE_END.x + 0.35, 0.45, FORK.z + 3.7],
    [TREES_LANE_END.x, 0.45, TREES_LANE_END.z],
  ],
  burn: [
    [FORK.x, 0.45, FORK.z + 1.7],
    [FORK.x, 0.45, FORK.z + 3.7],
    [BURN_BASIN.x, 0.55, BURN_BASIN.z - 1],
  ],
  treasury: [
    [FORK.x + 1.3, 0.45, FORK.z + 1.7],
    [CHEST.x - 0.2, 0.45, FORK.z + 3.7],
    [CHEST.x, 0.6, CHEST.z - 1],
  ],
}

export const LANE_CURVES = LANES.map(
  (lane) =>
    new THREE.CatmullRomCurve3(
      [...TRUNK, ...BRANCHES[lane.id]].map((point) => new THREE.Vector3(...point)),
      false,
      'centripetal',
    ),
)

const SAMPLES = 240

/** Curves measured once: finding a point by distance on a spline is too slow for 300 coins a frame. */
const tables = LANE_CURVES.map((curve) => {
  const centers = curve.getSpacedPoints(SAMPLES)
  const sides = centers.map((_, i) => {
    const tangent = curve.getTangentAt(i / SAMPLES)
    // Points to the right of the current, along the ground.
    return new THREE.Vector3(tangent.z, 0, -tangent.x).normalize()
  })
  return { centers, sides }
})

/** Where the lanes leave the river, as a share of the trip. */
const forkTrip = (() => {
  const { centers } = tables[1]
  const index = centers.findIndex((point) => point.z >= FORK.z && point.x > FORK.x - 0.5)
  return index / SAMPLES
})()

const side = new THREE.Vector3()

/**
 * The point of a lane at `trip` (0 to 1 along the way) and `across` (0 to 1
 * over the width of the lane). Up to the fork the lanes run side by side as
 * bands of one river. Past it each is centred on its own branch, and keeps
 * its width, so 45, 45 and 10 percent stay visible as widths.
 */
export const getRiverPoint = (lane: number, trip: number, across: number, target: THREE.Vector3): THREE.Vector3 => {
  const { centers, sides } = tables[lane]
  const position = Math.min(Math.max(trip, 0), 1) * SAMPLES
  const index = Math.min(Math.floor(position), SAMPLES - 1)
  const mix = position - index
  const { bandStart, bandEnd } = LANES[lane]
  const own = (bandEnd - bandStart) * (across - 0.5)
  const beside = (bandStart + bandEnd) / 2 - 0.5
  const offset = (own + beside * (1 - smoothRamp(trip, forkTrip, forkTrip + 0.1))) * RIVER_WIDTH
  const from = sides[index]
  const to = sides[index + 1]
  return target
    .lerpVectors(centers[index], centers[index + 1], mix)
    .add(side.lerpVectors(from, to, mix).multiplyScalar(offset))
}

export const RIVER_SAMPLES = SAMPLES
