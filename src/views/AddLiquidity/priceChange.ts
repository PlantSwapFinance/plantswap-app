import type { Currency } from '@pancakeswap/sdk'
import { BTCB, BUSD, DAI, ETH, USDC, USDT, WBNB } from 'config/constants/tokens'
import { getImpermanentLoss } from 'utils/calculators'

/** What a price change would do to a deposit. A "what if", never a forecast, and before fees. */

/** The stops of the control, in percent. Today's price is in the middle, and a doubling is one of them. */
export const PRICE_CHANGES = [
  -90, -80, -70, -60, -50, -40, -30, -20, -10, -5, 0, 5, 10, 25, 50, 75, 100, 200, 300, 400, 900,
]
export const TODAY = PRICE_CHANGES.indexOf(0)

/** The new price as a multiple of today's: 2 when it doubles. */
export const getPriceRatio = (change: number): number => 1 + change / 100

/** Tokens people measure others in, best first: dollars, then the coins most pools are paired with. */
const QUOTES = [[...Object.values(BUSD), USDT, USDC, DAI], [WBNB], [BTCB, ETH]]

const getQuoteRank = (currency: Currency): number => {
  const rank = QUOTES.findIndex((tokens) => tokens.some((token) => token.equals(currency.wrapped)))
  return rank < 0 ? QUOTES.length : rank
}

/** Whether the first token is the one whose price is asked about. The other one is what it is priced in. */
export const isPricedFirst = (first: Currency, second: Currency): boolean => getQuoteRank(first) >= getQuoteRank(second)

export interface PriceChangeOutcome {
  /** How the position compares with holding both tokens: -0.057 is 5.7% less. */
  loss: number
  /** Both values are in the token that prices are given in. */
  holdValue: number
  poolValue: number
  /** What the position would hold. */
  pricedAmount: number
  quoteAmount: number
}

/**
 * A deposit after the price of one of its tokens became `ratio` times what it is. The pool keeps both
 * sides worth the same, so it sells some of the token that rises for the other one.
 */
export const getPriceChangeOutcome = (pricedAmount: number, quoteAmount: number, ratio: number): PriceChangeOutcome => {
  const loss = getImpermanentLoss(ratio)
  // Both sides of a deposit are worth the same, so the priced side is worth `quoteAmount` today.
  const holdValue = quoteAmount * (1 + ratio)
  return {
    loss,
    holdValue,
    poolValue: holdValue * (1 + loss),
    pricedAmount: pricedAmount / Math.sqrt(ratio),
    quoteAmount: quoteAmount * Math.sqrt(ratio),
  }
}

/** "5.7", or "0.03" where one decimal would round to nothing. */
export const formatLoss = (loss: number): string => {
  const percent = Math.abs(loss) * 100
  return percent.toLocaleString(undefined, { maximumFractionDigits: percent < 1 ? 2 : 1 })
}
