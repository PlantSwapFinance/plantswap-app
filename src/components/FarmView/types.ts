/** A token as the farm scene needs it: enough to draw its coin. */
export interface FarmToken {
  /** Stable id, used to share one texture and one instanced mesh per token. */
  key: string
  symbol: string
  imageUrl: string
}

/**
 * What stands on the plot. Each earn page has its own, so the pages do not look alike:
 * a tower (vertical gardens), a crop field (farms), a raised bed with a tree (gardens),
 * a basin with a fountain (pools) or a framed card (collectibles farms).
 */
export type FarmTowerKind = 'tower' | 'field' | 'bed' | 'pond' | 'showcase'

/** 0 = small, 1 = medium, 2 = large. Decides how much has grown on a plot, and how many coins it carries. */
export type FarmTowerSize = 0 | 1 | 2

/**
 * Everything the 3D scene knows about one tower. Kept free of BigNumber and
 * of three.js so it can be built outside the lazy scene chunk and compared
 * cheaply.
 */
export interface FarmTower {
  id: number
  /** Defaults to the tower. */
  kind?: FarmTowerKind
  /** One token for a single-token stake, two for a liquidity pair. */
  stakingTokens: FarmToken[]
  rewardTokens: FarmToken[]
  isFinished: boolean
  /** The connected wallet has a stake here. */
  isStaked: boolean
  /** The connected wallet has rewards to harvest here. */
  hasPendingReward: boolean
  size: FarmTowerSize
}

/** A coin that is part of the structure, turns in place, floats up and down, or hops out of the crops. */
export type CoinMotion = 'fixed' | 'spin' | 'bob' | 'hop'

export interface CoinSlot {
  token: FarmToken
  /** Position in plot-local space. */
  x: number
  y: number
  z: number
  /** Rotation around the vertical axis. A coin's faces look along its local z. */
  yaw: number
  radius: number
  motion: CoinMotion
  /** 0 to 1. Offsets the animation so coins do not move in unison. */
  phase: number
}

/** One line of the billboard. */
export interface FarmStat {
  label: string
  value: string
}

/**
 * One tower and the text of its label. Pages map their own data (farms,
 * gardens, vertical gardens) to this, so the farm view knows none of them.
 */
export interface FarmViewItem {
  id: number
  tower: FarmTower
  /** First line of the label, e.g. the pair. */
  title: string
  /** Second line, e.g. the APR. */
  subtitle: string
  /** The single line shown when the farm is too crowded for full labels. */
  compactText: string
  /** The wallet's stake, when it has one. */
  stakeText?: string
  /** Extra rows shown while the label is hovered or focused. */
  details: { label: string; value: string }[]
}
