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
