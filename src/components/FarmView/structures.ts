import { CoinMotion, CoinSlot, FarmToken, FarmTower, FarmTowerKind, FarmTowerSize } from './types'

/**
 * Where things are on each kind of plot, in plot-local units with the ground
 * at y = 0 and the visitor at +z. `structureGeometry.ts` builds the shapes
 * from the same numbers.
 */

/** Rows of crops in a fence, with the pair on a board at the front. */
export const FIELD = {
  half: 1.5,
  rows: [-1.05, -0.4, 0.25, 0.9],
  board: { y: 0.6, z: 1.72, width: 1.75, height: 0.86 },
} as const

/** A raised bed with a fruit tree. */
export const BED = { width: 2.5, depth: 2.2, height: 0.62, trunk: 1.3 } as const

/** Planters on top of each other. The more is staked, the more of them. */
export const TOWER = { firstWidth: 2.1, narrowing: 0.32, height: 0.5, step: 0.98, base: 0.1 } as const
export const TIERS_BY_SIZE: Record<FarmTowerSize, number> = { 0: 2, 1: 3, 2: 4 }
export const getTier = (index: number) => ({
  width: TOWER.firstWidth - index * TOWER.narrowing,
  y: TOWER.base + index * TOWER.step + TOWER.height / 2,
})

/** A pond in a ring of stones, with a fountain. */
export const POND = { radius: 1.65, water: 0.3, fountain: 1.35 } as const

/** A framed card on a plinth. */
export const CARD = { y: 2.05, width: 1.5, height: 1.9, depth: 0.16 } as const

/** How much a crop, a tree or a pond's planting grows with the value staked. */
export const GROWTH_BY_SIZE: Record<FarmTowerSize, number> = { 0: 0.8, 1: 1, 2: 1.2 }

export const getKind = (tower: FarmTower): FarmTowerKind => tower.kind ?? 'tower'

/** Where the label floats: just above the structure. */
export const getLabelHeight = (tower: FarmTower): number => {
  const growth = GROWTH_BY_SIZE[tower.size]
  switch (getKind(tower)) {
    case 'field':
      return 0.9 + growth * 0.95
    case 'bed':
      return 1 + growth * 3
    case 'pond':
      return 2.75
    case 'showcase':
      return 3.6
    default:
      return getTier(TIERS_BY_SIZE[tower.size] - 1).y + 1.25
  }
}

/** Towers and cards turn slowly to show all of their sides. */
export const isTurning = (kind: FarmTowerKind): boolean => kind === 'tower' || kind === 'showcase'

/** Coins of the reward (hopping, hanging or floating) by value staked. */
const AMOUNT_BY_SIZE: Record<FarmTowerSize, number> = { 0: 3, 1: 5, 2: 7 }

interface RingOptions {
  distance: number
  y: number
  radius: number
  motion: CoinMotion
  startAngle?: number
}

const ring = (tokens: FarmToken[], count: number, { startAngle = 0, distance, ...slot }: RingOptions): CoinSlot[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = startAngle + (i * Math.PI * 2) / count
    return {
      ...slot,
      token: tokens[i % tokens.length],
      x: Math.sin(angle) * distance,
      z: Math.cos(angle) * distance,
      // A fixed coin lies flat against the face it is on.
      yaw: slot.motion === 'fixed' ? angle : 0,
      phase: i / count,
    }
  })

/** Coins of the reward above a structure while the wallet has something to harvest. */
const harvestCoins = (tower: FarmTower, rewards: FarmToken[]): CoinSlot[] =>
  tower.hasPendingReward
    ? ring(rewards, 3, { distance: 0.5, y: getLabelHeight(tower) - 0.4, radius: 0.24, motion: 'bob' })
    : []

type GetSlots = (tower: FarmTower, staked: FarmToken[], rewards: FarmToken[]) => CoinSlot[]

const getFieldSlots: GetSlots = (tower, staked, rewards) => {
  const { board, half, rows } = FIELD
  const pair = staked.slice(0, 2)
  const amount = AMOUNT_BY_SIZE[tower.size]
  return [
    ...pair.map((token, i) => ({
      token,
      x: pair.length === 1 ? 0 : (i - 0.5) * 0.82,
      y: board.y,
      z: board.z + 0.08,
      yaw: 0,
      radius: 0.34,
      motion: 'fixed' as const,
      phase: 0,
    })),
    // They hop out of the crops, as in the page's header.
    ...Array.from({ length: amount }, (_, i) => ({
      token: rewards[i % rewards.length],
      x: (((i * 3) % amount) / (amount - 1) - 0.5) * (half * 1.6),
      y: 0.7,
      z: rows[i % rows.length],
      yaw: 0,
      radius: 0.25,
      motion: 'hop' as const,
      phase: i / amount,
    })),
  ]
}

/** Places for fruit on a crown of radius 1, best first: the side of the visitor. */
const FRUIT_SPOTS: [number, number][] = [
  [-0.45, 0.1],
  [0.5, 0.28],
  [0.05, -0.32],
  [0, 0.62],
  [-0.75, -0.3],
  [0.78, -0.2],
  [-0.5, 0.62],
]
/** The crown of the tree of a bed: see `createBed`. */
export const getCrown = (size: FarmTowerSize) => {
  const growth = GROWTH_BY_SIZE[size]
  return { y: BED.height + (BED.trunk + 0.55) * growth, radius: 1.02 * growth }
}

const getBedSlots: GetSlots = (tower, staked, rewards) => {
  const crown = getCrown(tower.size)
  return [
    {
      token: staked[0],
      x: 0,
      y: BED.height / 2 + 0.06,
      z: BED.depth / 2 + 0.09,
      yaw: 0,
      radius: 0.33,
      motion: 'fixed',
      phase: 0,
    },
    ...FRUIT_SPOTS.slice(0, AMOUNT_BY_SIZE[tower.size]).map(([x, y], i) => {
      const forward = Math.sqrt(Math.max(0, 1 - x * x - y * y))
      return {
        token: rewards[i % rewards.length],
        x: x * crown.radius * 1.08,
        y: crown.y + y * crown.radius,
        z: forward * crown.radius * 1.08 + 0.08,
        yaw: Math.atan2(x, forward + 0.4),
        radius: 0.25,
        motion: 'fixed' as const,
        phase: 0,
      }
    }),
  ]
}

const getTowerSlots: GetSlots = (tower, staked, rewards) =>
  Array.from({ length: TIERS_BY_SIZE[tower.size] }, (_, tier) => {
    const { width, y } = getTier(tier)
    // What is staked is at the bottom, what is earned grows on it.
    return ring(tier === 0 ? staked : rewards, 4, {
      distance: width / 2 + 0.06,
      y,
      radius: tier === 0 ? 0.3 : 0.23,
      motion: 'fixed',
    })
  }).flat()

const getPondSlots: GetSlots = (tower, staked, rewards) => [
  // The reward turns on top of the fountain, what is staked floats in the water.
  { token: rewards[0], x: 0, y: POND.fountain + 0.5, z: 0, yaw: 0, radius: 0.38, motion: 'spin', phase: 0 },
  ...ring(staked, AMOUNT_BY_SIZE[tower.size], {
    distance: 1.08,
    y: POND.water + 0.32,
    radius: 0.24,
    motion: 'bob',
    startAngle: Math.PI / 4,
  }),
]

const getShowcaseSlots: GetSlots = (tower, staked, rewards) => [
  ...ring(rewards, 2, { distance: CARD.depth / 2 + 0.07, y: CARD.y, radius: 0.5, motion: 'fixed' }),
  ...ring(staked, AMOUNT_BY_SIZE[tower.size], {
    distance: 1.2,
    y: 1.05,
    radius: 0.18,
    motion: 'spin',
    startAngle: Math.PI / 4,
  }),
]

const SLOTS: Record<FarmTowerKind, GetSlots> = {
  tower: getTowerSlots,
  field: getFieldSlots,
  bed: getBedSlots,
  pond: getPondSlots,
  showcase: getShowcaseSlots,
}

/** The coins of a structure, in plot-local positions. They show what is staked and what is earned. */
export const getCoinSlots = (tower: FarmTower): CoinSlot[] => {
  // What is staked is not always a token (NFTs): the structure then only wears its reward.
  const staked = tower.stakingTokens.length > 0 ? tower.stakingTokens : tower.rewardTokens
  const rewards = tower.rewardTokens.length > 0 ? tower.rewardTokens : staked
  if (staked.length === 0) return []
  return [...SLOTS[getKind(tower)](tower, staked, rewards), ...harvestCoins(tower, rewards)]
}
