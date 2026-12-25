import type { Currency, Pair, Token, Trade, TradeType } from '@pancakeswap/sdk'
import { CurrencyAmount } from '@pancakeswap/sdk'
import type { warningSeverity } from 'utils/prices'

/** What the swap page shows as pool data, turned into a pond. No three.js here. */

export type AnyTrade = Trade<Currency, Currency, TradeType>

export type Severity = ReturnType<typeof warningSeverity>

/** One pool of a route, and what the trade does to it. */
export interface Hop {
  pair: Pair
  /** Place in the route, from 0. */
  index: number
  input: CurrencyAmount<Token>
  output: CurrencyAmount<Token>
}

const getHops = (trade: AnyTrade): Hop[] => {
  let input = CurrencyAmount.fromRawAmount<Token>(trade.route.path[0], trade.inputAmount.quotient)
  return trade.route.pairs.map((pair, index) => {
    const [output] = pair.getOutputAmount(input)
    const hop = { pair, index, input, output }
    input = output
    return hop
  })
}

/**
 * The pool of the route that the trade moves most. In a constant product pool
 * the price impact only depends on how much is added compared to the reserve,
 * so comparing those shares ranks the pools without computing an impact.
 */
export const getMostMovedHop = (trade: AnyTrade): Hop =>
  getHops(trade).reduce((most, hop) => {
    const share = hop.input.quotient * most.pair.reserveOf(most.input.currency).quotient
    const mostShare = most.input.quotient * hop.pair.reserveOf(hop.input.currency).quotient
    return share > mostShare ? hop : most
  })

/** The part of a reserve that an amount stands for, 0 to 1 for what a trade takes out. */
export const getReserveShare = (pair: Pair, amount: CurrencyAmount<Token>): number => {
  const reserve = pair.reserveOf(amount.currency).quotient
  return reserve > 0n ? Number(amount.quotient) / Number(reserve) : 0
}

export const hasLiquidity = (pair: Pair | null | undefined): pair is Pair =>
  Boolean(pair && pair.reserve0.quotient > 0n && pair.reserve1.quotient > 0n)

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1)

/** Where `value` lies between two powers of ten, 0 to 1. */
const logPosition = (value: number, from: number, to: number): number =>
  value > 0 ? clamp01((Math.log10(value) - from) / (to - from)) : 0

export const POND_RADIUS = { min: 0.85, max: 1.95 }
/** Pools go from a few hundred dollars to tens of millions, so the pond grows with the power of ten. */
const POOL_USD_POWERS = [2.5, 7.5] as const

/** Radius of the pond for the dollar value of a pool. A pool nobody can value gets a middling pond. */
export const getPondRadius = (poolUsd: number | undefined): number => {
  const size = poolUsd === undefined ? 0.5 : logPosition(poolUsd, ...POOL_USD_POWERS)
  return POND_RADIUS.min + (POND_RADIUS.max - POND_RADIUS.min) * size
}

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
