import { CoinSlot, TOWER, getCoinSlots } from './layout'
import { FarmToken, FarmTower, FarmTowerKind, FarmTowerSize } from './types'

/** One box of a structure, in plot-local units with the ground at y = 0. */
export interface StructurePart {
  size: readonly [number, number, number]
  x: number
  /** Height of the centre of the box. */
  y: number
  z: number
  /** Rotation around the vertical axis, on top of the structure's own. */
  yaw?: number
  color: string
}

/** What stands on a plot. Every structure is a handful of boxes, so all of them share one instanced mesh. */
export interface Structure {
  parts: StructurePart[]
  /** Turns slowly, to show all of its sides. Flat structures stay put. */
  spins: boolean
  /** How far it sinks into the ground once finished. */
  finishedSink: number
  /** Where its label floats. */
  labelHeight: number
}

const WOOD = '#a8713d'
const DARK_WOOD = '#6f4a2a'
const LEAF = '#4f9d4a'
const LIGHT_LEAF = '#6cbb5a'
const EARTH = '#7a5230'
const PALE_WOOD = '#d9c39a'
const STONE = '#b8b2a7'
const DARK_STONE = '#8f897e'
const WATER = '#4fb3d9'
const PLINTH = '#6b6480'
const PLINTH_STEP = '#8a82a3'
const GOLD = '#e0b040'
const CARD = '#7645d9'

/** The top of the plot slab every structure stands on. */
const PLOT_TOP = 0.1

// ---- Vertical garden: the two-tier tower.
const tower: Structure = {
  parts: [
    { ...TOWER.bottom, x: 0, z: 0, color: WOOD },
    { ...TOWER.bottomSoil, x: 0, z: 0, color: LEAF },
    { ...TOWER.beam, x: 0, z: 0, color: DARK_WOOD },
    { ...TOWER.top, x: 0, z: 0, color: WOOD },
    { ...TOWER.topSoil, x: 0, z: 0, color: LEAF },
  ],
  spins: true,
  finishedSink: 0.45,
  labelHeight: 3.45,
}

// ---- Farm: a fenced field of crop rows, with the pair on a sign at the corner nearest the camera.
const FIELD_ROWS_Z = [-1.05, -0.35, 0.35, 1.05]
const FIELD_EDGE = 1.5
const SIGN = { x: FIELD_EDGE, z: FIELD_EDGE, y: 1.6, yaw: Math.PI / 4 }
const field: Structure = {
  parts: [
    { size: [2.9, 0.24, 2.9], x: 0, y: PLOT_TOP + 0.12, z: 0, color: EARTH },
    ...FIELD_ROWS_Z.map((z, i) => ({
      size: [2.5, 0.3, 0.34] as const,
      x: 0,
      y: PLOT_TOP + 0.39,
      z,
      color: i % 2 === 0 ? LEAF : LIGHT_LEAF,
    })),
    { size: [3.1, 0.1, 0.08], x: 0, y: 0.62, z: FIELD_EDGE, color: PALE_WOOD },
    { size: [3.1, 0.1, 0.08], x: 0, y: 0.62, z: -FIELD_EDGE, color: PALE_WOOD },
    { size: [0.08, 0.1, 3.1], x: FIELD_EDGE, y: 0.62, z: 0, color: PALE_WOOD },
    { size: [0.08, 0.1, 3.1], x: -FIELD_EDGE, y: 0.62, z: 0, color: PALE_WOOD },
    { size: [0.14, 0.7, 0.14], x: -FIELD_EDGE, y: 0.45, z: -FIELD_EDGE, color: PALE_WOOD },
    { size: [0.14, 0.7, 0.14], x: FIELD_EDGE, y: 0.45, z: -FIELD_EDGE, color: PALE_WOOD },
    { size: [0.14, 0.7, 0.14], x: -FIELD_EDGE, y: 0.45, z: FIELD_EDGE, color: PALE_WOOD },
    { size: [0.14, 1.3, 0.14], x: SIGN.x, y: 0.75, z: SIGN.z, color: DARK_WOOD },
    { size: [1.6, 0.8, 0.1], x: SIGN.x, y: SIGN.y, z: SIGN.z, yaw: SIGN.yaw, color: WOOD },
  ],
  spins: false,
  finishedSink: 0,
  labelHeight: 2.9,
}
/** Where crops (coins of the reward) stand in the field. Larger farms grow more of them. */
const FIELD_CROP_SPOTS: [number, number][] = [
  [-0.7, -1.05],
  [0.4, -0.35],
  [-0.3, 0.35],
  [0.9, -1.05],
  [-0.95, -0.35],
  [0.6, 0.35],
  [-0.75, 1.05],
  [0.1, -1.05],
]

// ---- Garden: a raised bed with a tree, the reward hanging in it as fruit.
const CANOPY = { size: [1.5, 0.75, 1.5], y: 2.1 } as const
const BED = { size: [2.2, 0.6, 2.2], y: PLOT_TOP + 0.3 } as const
const bed: Structure = {
  parts: [
    { ...BED, x: 0, z: 0, color: WOOD },
    { size: [2, 0.1, 2], x: 0, y: 0.72, z: 0, color: EARTH },
    { size: [0.36, 1, 0.36], x: 0, y: 1.25, z: 0, color: DARK_WOOD },
    { ...CANOPY, x: 0, z: 0, color: LEAF },
    { size: [0.95, 0.5, 0.95], x: 0, y: 2.72, z: 0, color: LIGHT_LEAF },
    { size: [0.42, 0.3, 0.42], x: 0.65, y: 0.9, z: -0.65, color: LIGHT_LEAF },
    { size: [0.42, 0.3, 0.42], x: -0.65, y: 0.9, z: 0.65, color: LIGHT_LEAF },
  ],
  spins: true,
  finishedSink: 0,
  labelHeight: 3.75,
}

// ---- Pool: a stone basin of water with a fountain.
const pond: Structure = {
  parts: [
    { size: [2.8, 0.36, 2.8], x: 0, y: PLOT_TOP + 0.18, z: 0, color: STONE },
    { size: [2.4, 0.1, 2.4], x: 0, y: 0.44, z: 0, color: WATER },
    { size: [0.6, 0.5, 0.6], x: 0, y: 0.7, z: 0, color: DARK_STONE },
    { size: [0.3, 0.7, 0.3], x: 0, y: 1.2, z: 0, color: STONE },
    { size: [0.7, 0.14, 0.7], x: 0, y: 1.62, z: 0, color: DARK_STONE },
    { size: [0.42, 0.04, 0.42], x: 0.75, y: 0.51, z: -0.7, color: LIGHT_LEAF },
    { size: [0.34, 0.04, 0.34], x: -0.8, y: 0.51, z: 0.55, color: LEAF },
  ],
  spins: false,
  finishedSink: 0,
  labelHeight: 3.2,
}

// ---- Collectibles farm: a framed card on a plinth.
const CARD_Y = 1.85
const showcase: Structure = {
  parts: [
    { size: [1.9, 0.4, 1.9], x: 0, y: PLOT_TOP + 0.2, z: 0, color: PLINTH },
    { size: [1.4, 0.3, 1.4], x: 0, y: 0.65, z: 0, color: PLINTH_STEP },
    { size: [1.5, 1.9, 0.16], x: 0, y: CARD_Y, z: 0, color: GOLD },
    { size: [1.26, 1.66, 0.2], x: 0, y: CARD_Y, z: 0, color: CARD },
  ],
  spins: true,
  finishedSink: 0,
  labelHeight: 3.6,
}

export const STRUCTURES: Record<FarmTowerKind, Structure> = { tower, field, bed, pond, showcase }

export const getKind = (farmTower: FarmTower): FarmTowerKind => farmTower.kind ?? 'tower'
export const getStructure = (farmTower: FarmTower): Structure => STRUCTURES[getKind(farmTower)]

const AMOUNT_BY_SIZE: Record<FarmTowerSize, number> = { 0: 3, 1: 5, 2: 8 }

const ring = (
  tokens: FarmToken[],
  count: number,
  options: { distance: number; y: number; radius: number; motion: CoinSlot['motion']; startAngle?: number },
): CoinSlot[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = (options.startAngle ?? 0) + (i * Math.PI * 2) / count
    return {
      token: tokens[i % tokens.length],
      x: Math.sin(angle) * options.distance,
      y: options.y,
      z: Math.cos(angle) * options.distance,
      // A fixed coin lies flat against the face it is on.
      yaw: options.motion === 'fixed' ? angle : 0,
      radius: options.radius,
      motion: options.motion,
      phase: i * 1.9,
    }
  })

/** Coins of the reward bobbing above a structure while the wallet has something to harvest. */
const harvestCoins = (farmTower: FarmTower, rewards: FarmToken[], y: number): CoinSlot[] =>
  farmTower.hasPendingReward ? ring(rewards, 3, { distance: 0.42, y, radius: 0.2, motion: 'bob' }) : []

const getFieldCoinSlots = (farmTower: FarmTower, staked: FarmToken[], rewards: FarmToken[]): CoinSlot[] => {
  // The pair, side by side on the sign.
  const across = { x: Math.cos(SIGN.yaw), z: -Math.sin(SIGN.yaw) }
  const forward = { x: Math.sin(SIGN.yaw), z: Math.cos(SIGN.yaw) }
  const pair = staked.slice(0, 2)
  const signCoins = pair.map((token, i) => {
    const offset = pair.length === 1 ? 0 : (i - 0.5) * 0.74
    return {
      token,
      x: SIGN.x + across.x * offset + forward.x * 0.09,
      y: SIGN.y,
      z: SIGN.z + across.z * offset + forward.z * 0.09,
      yaw: SIGN.yaw,
      radius: 0.33,
      motion: 'fixed' as const,
      phase: 0,
    }
  })
  const crops = FIELD_CROP_SPOTS.slice(0, AMOUNT_BY_SIZE[farmTower.size]).map(([x, z], i) => ({
    token: rewards[i % rewards.length],
    x,
    y: 0.95,
    z,
    yaw: 0,
    radius: 0.22,
    motion: 'spin' as const,
    phase: i * 1.7,
  }))
  return [...signCoins, ...crops, ...harvestCoins(farmTower, rewards, 2.1)]
}

const getBedCoinSlots = (farmTower: FarmTower, staked: FarmToken[], rewards: FarmToken[]): CoinSlot[] => [
  ...ring(staked, 4, { distance: BED.size[0] / 2 + 0.02, y: BED.y, radius: 0.25, motion: 'fixed' }),
  ...ring(rewards, 4, { distance: CANOPY.size[0] / 2 + 0.02, y: CANOPY.y, radius: 0.27, motion: 'fixed' }),
  ...ring(staked, AMOUNT_BY_SIZE[farmTower.size], {
    distance: 0.78,
    y: 1.02,
    radius: 0.15,
    motion: 'spin',
    startAngle: Math.PI / 4,
  }),
  ...harvestCoins(farmTower, rewards, 3.45),
]

const getPondCoinSlots = (farmTower: FarmTower, staked: FarmToken[], rewards: FarmToken[]): CoinSlot[] => [
  // The reward turns on top of the fountain, what is staked floats in the water.
  { token: rewards[0], x: 0, y: 2.08, z: 0, yaw: 0, radius: 0.34, motion: 'spin', phase: 0 },
  ...ring(staked, AMOUNT_BY_SIZE[farmTower.size], {
    distance: 0.85,
    y: 0.74,
    radius: 0.2,
    motion: 'bob',
    startAngle: Math.PI / 4,
  }),
  ...harvestCoins(farmTower, rewards, 2.95),
]

const getShowcaseCoinSlots = (farmTower: FarmTower, staked: FarmToken[], rewards: FarmToken[]): CoinSlot[] => [
  { token: rewards[0], x: 0, y: CARD_Y, z: 0.11, yaw: 0, radius: 0.42, motion: 'fixed', phase: 0 },
  { token: rewards[0], x: 0, y: CARD_Y, z: -0.11, yaw: Math.PI, radius: 0.42, motion: 'fixed', phase: 0 },
  ...ring(staked, AMOUNT_BY_SIZE[farmTower.size], {
    distance: 0.82,
    y: 1.05,
    radius: 0.15,
    motion: 'spin',
    startAngle: Math.PI / 4,
  }),
  ...harvestCoins(farmTower, rewards, 3.25),
]

/** The coins of a structure, in plot-local positions. They show what is staked and what is earned. */
export const getStructureCoinSlots = (farmTower: FarmTower): CoinSlot[] => {
  const kind = getKind(farmTower)
  if (kind === 'tower') return getCoinSlots(farmTower)

  // What is staked is not always a token (NFTs): the structure then only wears its reward.
  const staked = farmTower.stakingTokens.length > 0 ? farmTower.stakingTokens : farmTower.rewardTokens
  const rewards = farmTower.rewardTokens.length > 0 ? farmTower.rewardTokens : staked
  if (staked.length === 0) return []

  if (kind === 'field') return getFieldCoinSlots(farmTower, staked, rewards)
  if (kind === 'bed') return getBedCoinSlots(farmTower, staked, rewards)
  if (kind === 'pond') return getPondCoinSlots(farmTower, staked, rewards)
  return getShowcaseCoinSlots(farmTower, staked, rewards)
}
