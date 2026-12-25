import type { CurrencyAmount, Pair, Token } from '@pancakeswap/sdk'
import { ChainId } from '@pancakeswap/sdk'
import { BASES_TO_CHECK_TRADES_AGAINST } from 'config/constants'
import type { warningSeverity } from 'utils/prices'

/** What a pool holds and what a trade does to it, turned into a pond. No three.js here. */

export type Severity = ReturnType<typeof warningSeverity>

/** The part of a reserve that an amount stands for, 0 to 1 for what a trade takes out. */
export const getReserveShare = (pair: Pair, amount: CurrencyAmount<Token>): number => {
  const reserve = pair.reserveOf(amount.currency).quotient
  return reserve > 0n ? Number(amount.quotient) / Number(reserve) : 0
}

/** The part of a pool that LP tokens in the wallet and in farms stand for, 0 to 1. */
export const getPositionShare = (
  held: bigint | undefined,
  staked: bigint,
  supply: bigint | undefined,
): number | undefined => {
  if (held === undefined || !supply) return undefined
  // A balance can be newer than the supply for a moment.
  return Math.min(Number(held + staked) / Number(supply), 1)
}

export const hasLiquidity = (pair: Pair | null | undefined): pair is Pair =>
  Boolean(pair && pair.reserve0.quotient > 0n && pair.reserve1.quotient > 0n)

/** The token with the most trustworthy price: one that routes go through, rather than one with a single small pool. */
export const getPricedToken = (pair: Pair | null | undefined): Token | undefined => {
  if (!pair) return undefined
  const bases = BASES_TO_CHECK_TRADES_AGAINST[pair.chainId as ChainId] ?? []
  return [pair.token0, pair.token1].find((token) => bases.some((base) => base.equals(token))) ?? pair.token0
}

export const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1)

/** Where `value` lies between two powers of ten, 0 to 1. */
export const logPosition = (value: number, from: number, to: number): number =>
  value > 0 ? clamp01((Math.log10(value) - from) / (to - from)) : 0

export const POND_RADIUS = { min: 0.85, max: 1.95 }
/** Pools go from a few hundred dollars to tens of millions, so the pond grows with the power of ten. */
const POOL_USD_POWERS = [2.5, 7.5] as const

/** Where the dollar value of a pool lies between small and large, 0 to 1. A pool nobody can value is in the middle. */
export const getPoolSize = (poolUsd: number | undefined): number =>
  poolUsd === undefined ? 0.5 : logPosition(poolUsd, ...POOL_USD_POWERS)

/** Radius of the pond for the dollar value of a pool. */
export const getPondRadius = (poolUsd: number | undefined): number =>
  POND_RADIUS.min + (POND_RADIUS.max - POND_RADIUS.min) * getPoolSize(poolUsd)

export const COIN_RADIUS = { min: 0.17, max: 0.58 }
/** From a millionth of the reserve to a third of it. */
const TRADE_SHARE_POWERS = [-6, -0.5] as const

/** Radius of the coin for the part of the reserve it adds. */
export const getCoinRadius = (share: number): number =>
  COIN_RADIUS.min + (COIN_RADIUS.max - COIN_RADIUS.min) * logPosition(share, ...TRADE_SHARE_POWERS)

export interface Reaction {
  /** Height of the waves, in scene units. */
  wave: number
  /** Drops thrown up, and how fast. */
  drops: number
  splash: number
  /** Water left in the pond, 1 when full. */
  level: number
}

/** What the water does at each step of the swap page's own price impact warnings. */
export const REACTIONS: Record<Severity, Reaction> = {
  0: { wave: 0.075, drops: 0, splash: 0, level: 1 },
  1: { wave: 0.1, drops: 8, splash: 1.5, level: 0.95 },
  2: { wave: 0.13, drops: 18, splash: 2.1, level: 0.82 },
  3: { wave: 0.17, drops: 34, splash: 2.8, level: 0.62 },
  4: { wave: 0.22, drops: 56, splash: 3.4, level: 0.36 },
}

export const MAX_DROPS = REACTIONS[4].drops
