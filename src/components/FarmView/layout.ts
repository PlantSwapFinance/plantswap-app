import { FarmToken, FarmTower, FarmTowerSize } from './types'

/** Distance between two plot centres, in world units. A tower is 2 units wide. */
export const PLOT_SPACING = 4.6
/** Side of the soil square under a tower. */
export const PLOT_SIZE = 3.2
/** Depth of the strip behind the plots where the barn and the billboard stand. */
export const BACK_STRIP_DEPTH = 5.5
/** Height the camera has to fit: a tower with coins bobbing above it. */
export const SCENE_HEIGHT = 4.2
/** Height of a label anchor above the ground. */
export const LABEL_ANCHOR_HEIGHT = 3.45
const GROUND_MARGIN = 1.2
const MIN_GROUND_WIDTH = 11
const MAX_COLUMNS = 6

/** Total value staked (USD) from which a tower counts as medium, then large. */
export const SIZE_THRESHOLDS_USD = [1000, 25000]

export const getTowerSize = (totalStakedUsd: number): FarmTowerSize => {
  if (totalStakedUsd >= SIZE_THRESHOLDS_USD[1]) return 2
  if (totalStakedUsd >= SIZE_THRESHOLDS_USD[0]) return 1
  return 0
}

export interface FarmPlot {
  id: number
  x: number
  z: number
}

export interface FarmLayout {
  /** In the order of the ids given. */
  plots: FarmPlot[]
  ground: { width: number; depth: number }
  barn: { x: number; z: number }
  billboard: { x: number; z: number }
  /** Radius of the circle around the ground, to fit the camera whatever the rotation. */
  radius: number
}

/**
 * Places towers on a grid. Everything is centred on the middle of the ground
 * tile, which is the origin: the scene rotates around it. The camera looks
 * from +x/+z, so the first row is at the front and the barn at the back (-z).
 *
 * Plots are handed out by ascending id, so a garden keeps its plot when the
 * list is sorted differently.
 */
export const getFarmLayout = (ids: number[]): FarmLayout => {
  const count = ids.length
  const columns = Math.max(1, Math.min(MAX_COLUMNS, Math.ceil(Math.sqrt(count))))
  const rows = Math.max(1, Math.ceil(count / columns))

  const width = Math.max(columns * PLOT_SPACING, MIN_GROUND_WIDTH) + GROUND_MARGIN
  const depth = rows * PLOT_SPACING + BACK_STRIP_DEPTH + GROUND_MARGIN
  // The plots sit in front of the back strip, so their centre is forward of the ground centre.
  const gridCentreZ = BACK_STRIP_DEPTH / 2

  const rankById = new Map<number, number>()
  ;[...ids].sort((a, b) => a - b).forEach((id, rank) => rankById.set(id, rank))

  const plots = ids.map((id) => {
    const rank = rankById.get(id) ?? 0
    const column = rank % columns
    const row = Math.floor(rank / columns)
    return {
      id,
      x: (column - (columns - 1) / 2) * PLOT_SPACING,
      // Row 0 is the front row.
      z: gridCentreZ + ((rows - 1) / 2 - row) * PLOT_SPACING,
    }
  })

  const backZ = gridCentreZ - (rows * PLOT_SPACING) / 2 - BACK_STRIP_DEPTH / 2 + 0.3

  return {
    plots,
    ground: { width, depth },
    barn: { x: -2.6, z: backZ },
    billboard: { x: 2.8, z: backZ - 0.4 },
    radius: Math.hypot(width, depth) / 2,
  }
}

// Tower dimensions, in tower-local units with the base on the ground. They
// reproduce the old `verticalGarden.glb` model, which was three boxes: a wide
// grow box, a support beam and a narrower grow box on top.
export const TOWER = {
  bottom: { size: [2, 0.94, 2], y: 0.47 },
  beam: { size: [0.4, 1.2, 0.4], y: 1.17 },
  top: { size: [1.5, 0.54, 1.5], y: 2.03 },
  bottomSoil: { size: [1.8, 0.1, 1.8], y: 0.97 },
  topSoil: { size: [1.3, 0.1, 1.3], y: 2.33 },
} as const

export type CoinMotion = 'fixed' | 'spin' | 'bob'

export interface CoinSlot {
  token: FarmToken
  /** Position in tower-local space. */
  x: number
  y: number
  z: number
  /** Rotation around the vertical axis. A coin's faces look along its local z. */
  yaw: number
  radius: number
  motion: CoinMotion
  /** Offsets the animation so coins do not move in unison. */
  phase: number
}

const FLOATING_COINS_BY_SIZE: Record<FarmTowerSize, number> = { 0: 3, 1: 5, 2: 8 }
const QUARTER_TURNS = [0, 1, 2, 3].map((i) => (i * Math.PI) / 2)

/**
 * Coins of one tower:
 * - four coins of the staked token (alternating both tokens of a pair) on the faces of the lower box
 * - four coins of the reward tokens on the faces of the upper box
 * - coins of the staked token spinning on the lower deck, more of them the more is staked
 * - coins of the reward tokens bobbing above the tower while the user has rewards to harvest
 */
export const getCoinSlots = (tower: FarmTower): CoinSlot[] => {
  const slots: CoinSlot[] = []
  // What is staked is not always a token (NFTs): the tower then wears its reward all over.
  const staked = tower.stakingTokens.length > 0 ? tower.stakingTokens : tower.rewardTokens
  const rewards = tower.rewardTokens.length > 0 ? tower.rewardTokens : staked
  if (staked.length === 0) return slots

  QUARTER_TURNS.forEach((angle, i) => {
    slots.push({
      token: staked[i % staked.length],
      x: Math.sin(angle) * 1.06,
      y: TOWER.bottom.y,
      z: Math.cos(angle) * 1.06,
      yaw: angle,
      radius: 0.36,
      motion: 'fixed',
      phase: 0,
    })
  })

  QUARTER_TURNS.forEach((angle, i) => {
    slots.push({
      token: rewards[i % rewards.length],
      x: Math.sin(angle) * 0.81,
      y: TOWER.top.y,
      z: Math.cos(angle) * 0.81,
      yaw: angle,
      radius: 0.22,
      motion: 'fixed',
      phase: 0,
    })
  })

  const floating = FLOATING_COINS_BY_SIZE[tower.size]
  for (let i = 0; i < floating; i++) {
    // Start on a diagonal so the first coins stand on the corners of the deck.
    const angle = Math.PI / 4 + (i * Math.PI * 2) / floating
    slots.push({
      token: staked[i % staked.length],
      x: Math.sin(angle) * 0.86,
      y: 1.3,
      z: Math.cos(angle) * 0.86,
      yaw: 0,
      radius: 0.16,
      motion: 'spin',
      phase: i * 1.7,
    })
  }

  if (tower.hasPendingReward) {
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3
      slots.push({
        token: rewards[i % rewards.length],
        x: Math.sin(angle) * 0.42,
        y: 3.05,
        z: Math.cos(angle) * 0.42,
        yaw: 0,
        radius: 0.2,
        motion: 'bob',
        phase: i * 2.1,
      })
    }
  }

  return slots
}
