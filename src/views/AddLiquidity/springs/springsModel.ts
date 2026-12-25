import type { Currency, Token } from '@pancakeswap/sdk'
import { CurrencyAmount, Pair, Route, Trade, TradeType } from '@pancakeswap/sdk'
import { REACTIONS, Reaction, clamp01, getPoolSize, logPosition } from 'components/Pond/pondModel'
import { computeTradePriceBreakdown } from 'utils/prices'

/** A deposit, turned into two springs that feed a pond. No three.js here. */

/** Amounts for a gate that is barely open and for one that is all the way up. */
export interface GateScale {
  min: number
  max: number
}

/** The lowest gate that still lets water through, so a tiny deposit does not look like none. */
const CRACK = 0.05
export const GATE_STEP = 0.005

/**
 * Pools go from a few hundred dollars to tens of millions, so a gate works in powers of ten: from a
 * millionth of what the pool holds to as much again. A new pool holds nothing to compare with.
 */
export const getGateScale = (reserve: number | undefined): GateScale =>
  reserve ? { min: reserve * 1e-6, max: reserve } : { min: 1e-3, max: 1e6 }

/** How far a gate is up for an amount, 0 to 1. Larger amounts than the scale's leave it all the way up. */
export const getOpening = (amount: number, { min, max }: GateScale): number => {
  if (!(amount > 0)) return 0
  return CRACK + (1 - CRACK) * clamp01(Math.log(amount / min) / Math.log(max / min))
}

/** The amount for a gate, as someone would type it: three digits, and no more decimals than the token has. */
export const getTypedAmount = (opening: number, { min, max }: GateScale, decimals: number): string => {
  if (opening <= 0) return ''
  const lift = clamp01((opening - CRACK) / (1 - CRACK))
  const amount = min * (max / min) ** lift
  const places = Math.min(Math.max(2 - Math.floor(Math.log10(amount)), 0), decimals, 100)
  const rounded = Number(amount.toPrecision(3)).toFixed(places)
  return Number(rounded) > 0 ? rounded.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') : ''
}

/** The amount after someone moved a gate. Below the crack there is only shut, or the way back up from it. */
export const getMovedAmount = (next: number, current: number, scale: GateScale, decimals: number): string =>
  next < CRACK - GATE_STEP / 2 && next < current ? '' : getTypedAmount(next, scale, decimals)

export const LILY_COUNT = 8
/** The first lily starts to open at a 0.01% share of the pool, the last one is open at 100%. */
const SHARE_POWERS = [-4, 0] as const

/** How many lilies are open for a share of the pool, 0 to 1. Each one stands for about three times the share before. */
export const getOpenLilies = (share: number): number => LILY_COUNT * logPosition(share, ...SHARE_POWERS)

/** How far one lily is open. They open one after the other. */
export const getLilyOpening = (openLilies: number, index: number): number => clamp01(openLilies - index)

/** Even a small pool needs room for its lilies, so these ponds differ less than those of the swap page. */
export const getDepositPondRadius = (poolUsd: number | undefined): number => 1.4 + 0.6 * getPoolSize(poolUsd)

/** Water in a pool before the deposit. The rest of the pond is room for the deposit to show. */
const POOL_LEVEL = 0.62

/** Water in the pond, 0 to 1. A new pool has none, and fills with what its first provider adds. */
export const getLevel = (isNew: boolean, share: number, openings: [number, number]): number => {
  if (!isNew) return POOL_LEVEL + (1 - POOL_LEVEL) * logPosition(share, ...SHARE_POWERS)
  const [first, second] = openings
  return first || second ? 0.3 + 0.35 * (first + second) : 0
}

/**
 * The part of the water that is the first token, once its price against the second one became `ratio`
 * times what it is. Half of it today, by value: the pool sells the token that rises.
 */
export const getSplit = (ratio: number, openings: [number, number], isNew: boolean): number => {
  const [first, second] = openings
  if (isNew && Boolean(first) !== Boolean(second)) return first ? 1 : 0
  return 1 / (1 + ratio)
}

/**
 * The level that is left when the position is worth less than holding. A square root, because the
 * difference is small for everyday prices: the gap is drawn larger than it is, and the page says so.
 */
export const getLevelAfterLoss = (level: number, loss: number): number => level * (1 - 0.9 * Math.sqrt(Math.abs(loss)))

/** Part of the pool the test trade sells: enough to splash. */
export const SAMPLE_SHARE = 0.05

const withDeposit = (pair: Pair, deposit: CurrencyAmount<Token>[]): Pair => {
  const [a, b] = deposit.map((amount) => pair.reserveOf(amount.currency).add(amount))
  return new Pair(a, b)
}

const isFilled = (pair: Pair): boolean => pair.reserve0.quotient > 0n && pair.reserve1.quotient > 0n

export interface SampleTrade {
  /** What the trade sells. */
  sold: CurrencyAmount<Token>
  /** Price impact in percent, worked out as on the swap page. `null` when there is no pool to trade in yet. */
  before: number | null
  after: number
}

const getImpact = (pair: Pair, sold: CurrencyAmount<Token>): number | null => {
  const bought = pair.token0.equals(sold.currency) ? pair.token1 : pair.token0
  const trade = new Trade(new Route([pair], sold.currency, bought), sold, TradeType.EXACT_INPUT)
  const { priceImpactWithoutFee } = computeTradePriceBreakdown(trade as Trade<Currency, Currency, TradeType>)
  return priceImpactWithoutFee ? Number(priceImpactWithoutFee.toFixed(4)) : null
}

/** 123456 becomes 120000, so the page can name the amount in full. */
const roundDown = (raw: bigint): bigint => {
  const unit = 10n ** BigInt(Math.max(raw.toString().length - 2, 0))
  return (raw / unit) * unit
}

/** The same trade before and after a deposit: more liquidity, less price impact. */
export const getSampleTrade = (
  pair: Pair | null | undefined,
  deposit: [CurrencyAmount<Token>, CurrencyAmount<Token>],
): SampleTrade | null => {
  const [first] = deposit
  const hasPool = Boolean(pair && isFilled(pair))
  const after = pair && hasPool ? withDeposit(pair, deposit) : new Pair(...deposit)
  const base = pair && hasPool ? pair : after
  const sold = CurrencyAmount.fromRawAmount(
    first.currency,
    roundDown((base.reserveOf(first.currency).quotient * BigInt(SAMPLE_SHARE * 1000)) / 1000n),
  )
  if (sold.quotient <= 0n) return null
  try {
    const impact = getImpact(after, sold)
    return impact === null ? null : { sold, before: pair && hasPool ? getImpact(pair, sold) : null, after: impact }
  } catch {
    // Dust: the trade would return less than one unit of the other token.
    return null
  }
}

/** The price impacts, in percent, at which the swap page changes its warning. */
const IMPACT_STEPS = [0, 1, 3, 5, 15]

/**
 * How the water takes the test trade. The swap page has five steps; here the size of the splash
 * follows the number between them, or a small change of the impact would not show.
 */
export const getSampleReaction = (impact: number): Reaction => {
  const next = IMPACT_STEPS.findIndex((step) => step > impact)
  if (next < 0) return { ...REACTIONS[4], level: 1 }
  const from = REACTIONS[(next - 1) as keyof typeof REACTIONS]
  const to = REACTIONS[next as keyof typeof REACTIONS]
  const part = (impact - IMPACT_STEPS[next - 1]) / (IMPACT_STEPS[next] - IMPACT_STEPS[next - 1])
  const mix = (a: number, b: number) => a + (b - a) * part
  return {
    wave: mix(from.wave, to.wave),
    drops: Math.round(mix(from.drops, to.drops)),
    splash: mix(from.splash, to.splash),
    // The test only compares two splashes. The level already stands for the pool.
    level: 1,
  }
}
