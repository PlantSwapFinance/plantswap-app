/**
 * Value of a 50/50 liquidity position compared with holding the two tokens, after the price of one
 * token against the other changes by `priceRatio` (2 = doubled). Fees and farm rewards are not included.
 * Returns a fraction that is zero or negative: -0.057 means 5.7% less than holding.
 */
export const getImpermanentLoss = (priceRatio: number): number => {
  if (!Number.isFinite(priceRatio) || priceRatio <= 0) return NaN
  return (2 * Math.sqrt(priceRatio)) / (1 + priceRatio) - 1
}

/** Network fee, in BNB, of a transaction that uses `gas` at a gas price in gwei. */
export const getGasFee = (gas: number, gasPriceGwei: number): number => (gas * gasPriceGwei) / 1e9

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

/** Fee of a PancakeSwap V2 pair, as a fraction of the amount sold. */
export const PANCAKE_V2_FEE = 0.0025

export interface SwapOutcome {
  /** How far the trade itself moves the price it gets, as a fraction. The pair fee is not included. */
  priceImpact: number
  /** Value received at the price before the trade, after fee and price impact */
  received: number
  /** The least the trade can return before it reverts */
  minimumReceived: number
}

/**
 * Outcome of selling `amount` into one constant product pair. `poolValue` is the value of both sides
 * of the pair together, in the same unit as `amount`; `slippage` is the tolerance in percent.
 */
export const getSwapOutcome = (amount: number, poolValue: number, slippage: number): SwapOutcome => {
  const side = poolValue / 2
  const sold = amount * (1 - PANCAKE_V2_FEE)
  const priceImpact = side > 0 && amount >= 0 ? sold / (side + sold) : NaN
  const received = sold * (1 - priceImpact)
  return { priceImpact, received, minimumReceived: received / (1 + slippage / 100) }
}

/** Largest amount that keeps the price impact of one trade at or below `maxImpact` (a fraction). */
export const getMaxTrade = (poolValue: number, maxImpact: number): number =>
  ((poolValue / 2) * maxImpact) / (1 - maxImpact) / (1 - PANCAKE_V2_FEE)

export interface FarmingOutcome extends LiquidityOutcome {
  /** Rewards and fees earned over the period, without compounding */
  rewards: number
  /** Value at the end: the position plus rewards */
  finalValue: number
  /** Days of rewards needed to make up for impermanent loss; Infinity when the rate is zero */
  breakEvenDays: number
}

/** Outcome of a 50/50 farm position: impermanent loss against rewards at a constant yearly rate `apr` (percent). */
export const getFarmingOutcome = (
  deposit: number,
  apr: number,
  days: number,
  changeA: number,
  changeB: number,
): FarmingOutcome => {
  const outcome = getLiquidityOutcome(deposit, changeA, changeB)
  const rewardsPerDay = (deposit * apr) / 100 / 365
  const loss = outcome.holdValue - outcome.poolValue
  const rewards = rewardsPerDay * days
  return {
    ...outcome,
    rewards,
    finalValue: outcome.poolValue + rewards,
    // Rounding can leave a loss of a few billionths when both tokens move together.
    breakEvenDays: loss < 1e-9 ? 0 : loss / rewardsPerDay,
  }
}
