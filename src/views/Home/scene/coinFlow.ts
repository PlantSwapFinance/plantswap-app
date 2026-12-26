import { DEVELOPMENT_FUND_SPLIT } from 'config/constants/fundWallets'
import { STOPS, clamp01, ramp } from './journeyMap'

/**
 * How the river of coins moves and splits. Everything the fund stop shows
 * (coins, trees, flakes, the chest) is a pure function of one number, the
 * `flow`, so running the flow backwards undoes all of it exactly.
 *
 * A coin starts its first trip when the flow reaches its phase, and each trip
 * lasts one unit of flow.
 */

export type LaneId = keyof typeof DEVELOPMENT_FUND_SPLIT

/** From left to right on screen. */
export const LANE_IDS: LaneId[] = ['trees', 'burn', 'treasury']

const TOTAL_BASIS_POINTS = 10000

export interface Lane {
  id: LaneId
  /** Share of the fund, 0 to 1. */
  share: number
  /** The part of the river's width that becomes this lane, 0 to 1. */
  bandStart: number
  bandEnd: number
}

export const LANES: Lane[] = LANE_IDS.map((id, i) => {
  const before = LANE_IDS.slice(0, i).reduce((sum, other) => sum + DEVELOPMENT_FUND_SPLIT[other], 0)
  return {
    id,
    share: DEVELOPMENT_FUND_SPLIT[id] / TOTAL_BASIS_POINTS,
    bandStart: before / TOTAL_BASIS_POINTS,
    bandEnd: (before + DEVELOPMENT_FUND_SPLIT[id]) / TOTAL_BASIS_POINTS,
  }
})

/** Coins are dealt to the lanes in rounds of 20, the smallest round that gives 45/45/10 exactly. */
export const LANE_ROUND = 20

/** Coin counts are multiples of LANE_ROUND, so the split is exact and not an average. */
export const COIN_COUNT = { full: 300, lite: 80 }

/** The lane of a coin, as an index in LANES. */
export const getLaneIndex = (coin: number): number => {
  const slot = ((coin % LANE_ROUND) + 0.5) / LANE_ROUND
  return LANES.findIndex((lane) => slot < lane.bandEnd)
}

const GOLDEN_RATIO = 0.6180339887498949

/** Spreads coins evenly along the river, and evenly within each lane too. */
export const getCoinPhase = (coin: number): number => (coin * GOLDEN_RATIO) % 1

/** A second even spread, for the coin's place across the width of its lane. */
export const getCoinAcross = (coin: number): number => (coin * 0.7548776662466927 + 0.5) % 1

/** Where a coin is on its trip, 0 to 1, or -1 when it has not left the farm yet. */
export const getCoinTrip = (coin: number, flow: number): number => {
  const travelled = flow - getCoinPhase(coin)
  return travelled < 0 ? -1 : travelled % 1
}

/** Coins of the trees lane, in order. The nth one plants the nth tree. */
export const getTreeCoins = (count: number): number[] =>
  Array.from({ length: count }, (_, coin) => coin).filter((coin) => LANES[getLaneIndex(coin)].id === 'trees')

/** How long after its coin landed a tree has been growing, in units of flow. Negative before that. */
export const getTreeAge = (coin: number, flow: number): number => flow - getCoinPhase(coin) - 1

/** Units of flow per second while the visitor stays in the section. */
export const FLOW_SPEED = 1 / 14

/** From this flow on, every tree is grown and the chest is full. Only the coins keep moving. */
export const FLOW_SETTLED = 2.4

/** The story of a coin follows the river out of the farm, and reaching the fund section takes it to the end of its lanes. */
const getScrolledFlow = (progress: number): number =>
  ramp(progress, 0.58, STOPS.fundStart + 0.02) + 0.25 * ramp(progress, STOPS.fundStart + 0.02, STOPS.fundEnd)

/**
 * Advances the part of the flow that comes from staying in the section.
 * Leaving the section upwards takes it back to zero by the time the camera
 * has returned to the farm.
 */
export const stepDwell = (dwell: number, progress: number, delta: number): number => {
  const next = progress > STOPS.fundStart ? dwell + delta * FLOW_SPEED : dwell
  // A whole unit of flow later every coin is back in the same place. Dropping
  // it once everything has settled keeps the way back short.
  const wrapped = next > FLOW_SETTLED + 1 ? next - 1 : next
  return Math.min(wrapped, (FLOW_SETTLED + 1) * ramp(progress, STOPS.storyEnd - 0.05, STOPS.fundStart + 0.05))
}

export const getFlow = (progress: number, dwell: number): number => getScrolledFlow(progress) + dwell

/** How full the chest is, 0 to 1. */
export const getChestFill = (flow: number): number => clamp01((flow - 1) / (FLOW_SETTLED - 1))

/** How many flakes rise from the basin where PLANT is burned, 0 to 1: they start with the first coins. */
export const getBurnStrength = (flow: number): number => ramp(flow, 0.95, 1.2)
