export interface SplitShares {
  trees: number
  burn: number
  treasury: number
}

export interface SplitAmounts {
  trees: bigint
  burn: bigint
  treasury: bigint
}

const BASIS_POINTS = 10000n

/**
 * Splits a raw token balance by basis-point shares. The treasury share takes the rounding
 * remainder, so the three amounts always add up to the balance and nothing is left over.
 */
export const splitBalance = (balance: bigint, shares: SplitShares): SplitAmounts => {
  if (shares.trees + shares.burn + shares.treasury !== Number(BASIS_POINTS)) {
    throw new Error('Split shares must add up to 10000 basis points')
  }
  if (balance <= 0n) {
    return { trees: 0n, burn: 0n, treasury: 0n }
  }
  const trees = (balance * BigInt(shares.trees)) / BASIS_POINTS
  const burn = (balance * BigInt(shares.burn)) / BASIS_POINTS
  return { trees, burn, treasury: balance - trees - burn }
}

export interface RouteQuote {
  path: string[]
  amountOut: bigint
}

/** The quote that buys the most, or null when no route returned anything. */
export const pickBestQuote = (quotes: (RouteQuote | null)[]): RouteQuote | null =>
  quotes.reduce<RouteQuote | null>(
    (best, quote) => (quote && quote.amountOut > 0n && (!best || quote.amountOut > best.amountOut) ? quote : best),
    null,
  )

/** The least a swap may return, given a slippage tolerance in basis points. */
export const applySlippage = (amountOut: bigint, slippageBips: number): bigint =>
  (amountOut * BigInt(10000 - slippageBips)) / 10000n
