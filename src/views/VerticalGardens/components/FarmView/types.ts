/** A token as the farm scene needs it: enough to draw its coin. */
export interface FarmToken {
  /** Stable id, used to share one texture and one instanced mesh per token. */
  key: string
  symbol: string
  imageUrl: string
}

/** 0 = small, 1 = medium, 2 = large. Decides how many coins float on a tower. */
export type FarmTowerSize = 0 | 1 | 2

/**
 * Everything the 3D scene knows about one garden. Kept free of BigNumber and
 * of three.js so it can be built outside the lazy scene chunk and compared
 * cheaply.
 */
export interface FarmTower {
  id: number
  stakingToken: FarmToken
  rewardTokens: FarmToken[]
  isFinished: boolean
  /** The connected wallet has a stake here. */
  isStaked: boolean
  /** The connected wallet has rewards to harvest here. */
  hasPendingReward: boolean
  size: FarmTowerSize
}

/** One line of the billboard. */
export interface FarmStat {
  label: string
  value: string
}
