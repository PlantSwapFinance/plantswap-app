import type { Pair, Token } from '@pancakeswap/sdk'

/**
 * The fixed price against the market, as plain numbers. Every amount is a raw
 * bigint of the stablecoin or of the sale token, as the chain gives it.
 */

/** Costs closer than this count as equal: a market quote moves by more than that between two blocks. */
export const EVEN_RATIO = 0.0025

export type Winner = 'sale' | 'market' | 'even'

export interface CostComparison {
  winner: Winner
  /** Market cost minus the sale's, in the stablecoin. Positive when the sale is cheaper. */
  difference: bigint
  /** What the cheaper one saves, as a part of the dearer one. Positive when the sale is cheaper. */
  ratio: number
}

export const compareCosts = (saleCost: bigint, marketCost: bigint): CostComparison => {
  const difference = marketCost - saleCost
  const dearer = marketCost > saleCost ? marketCost : saleCost
  const ratio = dearer > 0n ? Number(difference) / Number(dearer) : 0
  let winner: Winner = 'even'
  if (Math.abs(ratio) >= EVEN_RATIO) winner = ratio > 0 ? 'sale' : 'market'
  return { winner, difference, ratio }
}

/** PancakeSwap v2 keeps 0.25% of what goes into a pool. */
const FEE_BASE = 10000n
const FEE_LEFT = 9975n
const MAX_HOPS = 3

interface Hop {
  reserveIn: bigint
  reserveOut: bigint
}

/** Every way to buy a token through the pools, the last pool of the route first. */
export type Routes = Hop[][]

/** The routes `Trade.bestTradeExactOut` looks at, listed once so that many amounts can be priced quickly. */
export const getRoutes = (pairs: Pair[], tokenIn: Token, tokenOut: Token, maxHops = MAX_HOPS): Routes => {
  const routes: Routes = []
  const search = (wanted: Token, left: Pair[], route: Hop[]) => {
    left.forEach((pair) => {
      if (!pair.involvesToken(wanted)) return
      const given = pair.token0.equals(wanted) ? pair.token1 : pair.token0
      const hop = { reserveIn: pair.reserveOf(given).quotient, reserveOut: pair.reserveOf(wanted).quotient }
      if (hop.reserveIn === 0n || hop.reserveOut === 0n) return
      const longer = [...route, hop]
      if (given.equals(tokenIn)) routes.push(longer)
      else if (longer.length < maxHops) {
        search(
          given,
          left.filter((other) => other !== pair),
          longer,
        )
      }
    })
  }
  search(tokenOut, pairs, [])
  return routes
}

const getRouteCost = (route: Hop[], amountOut: bigint): bigint | null => {
  let amount = amountOut
  for (const { reserveIn, reserveOut } of route) {
    if (amount >= reserveOut) return null
    amount = (reserveIn * amount * FEE_BASE) / ((reserveOut - amount) * FEE_LEFT) + 1n
  }
  return amount
}

/** What the market asks for an amount, or `null` when no pool holds enough. The same choice as `useTradeExactOut`. */
export const getMarketCost = (routes: Routes, amountOut: bigint): bigint | null => {
  let best: bigint | null = null
  for (let hops = 1; hops <= MAX_HOPS; hops++) {
    let cheapest: bigint | null = null
    routes.forEach((route) => {
      if (route.length > hops) return
      const cost = getRouteCost(route, amountOut)
      if (cost !== null && (cheapest === null || cost < cheapest)) cheapest = cost
    })
    // A longer route has to be 0.5% better, as on the swap page (BETTER_TRADE_LESS_HOPS_THRESHOLD).
    if (cheapest !== null && (best === null || cheapest * 10050n < best * 10000n)) best = cheapest
  }
  return best
}

/**
 * Whether the fixed price is worth it, whatever the amount:
 * - `always`: the sale is cheaper from the first token on
 * - `from`: the market is cheaper below `breakEven`, the sale above it
 * - `never`: the market is cheaper, even for the most the sale can deliver
 */
export type Deal = { kind: 'always' } | { kind: 'from'; breakEven: bigint } | { kind: 'never' }

const WHOLE_TOKEN = 10n ** 18n
/** Halving the range this often finds the amount to within a thousandth of it. */
const SEARCH_STEPS = 24

/**
 * Buying pushes the pools' price up, so the market's price per token only
 * rises with the amount and crosses the fixed price at most once.
 *
 * `max` is the most the buyer can take from the sale. `getSaleCost` and the
 * routes must use the same stablecoin. `null` when the market has no price.
 */
export const getDeal = (routes: Routes, getSaleCost: (amount: bigint) => bigint, max: bigint): Deal | null => {
  if (max <= 0n) return null
  const isSaleCheaper = (amount: bigint): boolean => {
    const market = getMarketCost(routes, amount)
    return market === null || market > getSaleCost(amount)
  }
  let low = max < WHOLE_TOKEN ? max : WHOLE_TOKEN
  if (getMarketCost(routes, low) === null) return null
  if (isSaleCheaper(low)) return { kind: 'always' }
  if (!isSaleCheaper(max)) return { kind: 'never' }
  let high = max
  for (let i = 0; i < SEARCH_STEPS; i++) {
    const middle = (low + high) / 2n
    if (isSaleCheaper(middle)) high = middle
    else low = middle
  }
  return { kind: 'from', breakEven: high }
}

/** price() is in USD with 18 decimals for one whole token of 18 decimals; the sale takes one stablecoin as one USD. */
export const getSaleCost = (rawPrice: bigint, paymentDecimals: number, amount: bigint): bigint =>
  (amount * rawPrice * 10n ** BigInt(paymentDecimals)) / 10n ** 36n
