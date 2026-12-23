/**
 * Value of a 50/50 liquidity position compared with holding the two tokens, after the price of one
 * token against the other changes by `priceRatio` (2 = doubled). Fees and farm rewards are not included.
 * Returns a fraction that is zero or negative: -0.057 means 5.7% less than holding.
 */
export const getImpermanentLoss = (priceRatio: number): number => {
  if (!Number.isFinite(priceRatio) || priceRatio <= 0) return NaN
  return (2 * Math.sqrt(priceRatio)) / (1 + priceRatio) - 1
}

export interface LiquidityOutcome {
  /** Price of token A against token B, relative to the price at deposit */
  priceRatio: number
  impermanentLoss: number
  /** Value of the deposit if both tokens had been held, in the unit of `deposit` */
  holdValue: number
  /** Value of the liquidity position before fees and rewards */
  poolValue: number
}

/** Outcome of a 50/50 position given the price change, in percent, of each token. */
export const getLiquidityOutcome = (deposit: number, changeA: number, changeB: number): LiquidityOutcome => {
  const a = 1 + changeA / 100
  const b = 1 + changeB / 100
  const priceRatio = b > 0 ? a / b : NaN
  const impermanentLoss = getImpermanentLoss(priceRatio)
  const holdValue = (deposit * (a + b)) / 2
  return { priceRatio, impermanentLoss, holdValue, poolValue: holdValue * (1 + impermanentLoss) }
}

/** Yearly yield, in percent, of a simple rate `apr` (percent) compounded `compoundsPerYear` times. */
export const aprToApy = (apr: number, compoundsPerYear: number): number => {
  if (compoundsPerYear <= 0) return apr
  return ((1 + apr / 100 / compoundsPerYear) ** compoundsPerYear - 1) * 100
}

/** Balance after `days`, with rewards re-staked `compoundsPerYear` times a year (0 = never). */
export const getCompoundedBalance = (
  principal: number,
  apr: number,
  compoundsPerYear: number,
  days: number,
): number => {
  const years = days / 365
  if (compoundsPerYear <= 0) return principal * (1 + (apr / 100) * years)
  return principal * (1 + apr / 100 / compoundsPerYear) ** (compoundsPerYear * years)
}
