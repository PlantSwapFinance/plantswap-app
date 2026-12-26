/**
 * How the protocol itself makes the hero's plant grow: each PLANT burned
 * counts. Nothing here touches the DOM or three.js.
 */

/** PLANT burned at which each stage begins. Tune them here: nothing else knows the numbers. */
export const STAGE_BURNS = [0, 10_000, 25_000, 50_000, 100_000]

/**
 * What the plant looks like, as the `growth` Sprout takes: 0 is a seed and 1
 * the plant of the logo. Each step past it adds leaves, up to a small tree.
 */
const STAGE_GROWTH = [0.55, 1, 2, 3, 4]

/** While the number is loading, or cannot be read, the plant is the one of the logo. */
export const DEFAULT_GROWTH = STAGE_GROWTH[1]

/** How far the leaves of the next stage come out before it begins. They open for real when it does. */
export const BUD_SHARE = 0.35

/** From 0 for the first stage. */
const getStage = (burned: number): number => Math.max(STAGE_BURNS.filter((from) => burned >= from).length - 1, 0)

/** The PLANT burned that brings the next leaves. Undefined for the last stage. */
export const getNextStageBurn = (burned: number): number | undefined => STAGE_BURNS[getStage(burned) + 1]

export const getProtocolGrowth = (burned: number | undefined): number => {
  if (burned === undefined || !Number.isFinite(burned)) return DEFAULT_GROWTH
  const stage = getStage(burned)
  const next = getNextStageBurn(burned)
  if (next === undefined) return STAGE_GROWTH[stage]
  const share = Math.max(burned - STAGE_BURNS[stage], 0) / (next - STAGE_BURNS[stage])
  return STAGE_GROWTH[stage] + (STAGE_GROWTH[stage + 1] - STAGE_GROWTH[stage]) * share * BUD_SHARE
}

export const formatBurned = (amount: number): string => Math.floor(amount).toLocaleString()
