import type { Currency, Pair, Token, Trade, TradeType } from '@pancakeswap/sdk'
import { CurrencyAmount } from '@pancakeswap/sdk'

/** Which pool of a trade the pond on the swap page shows. No three.js here. */

export type AnyTrade = Trade<Currency, Currency, TradeType>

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
