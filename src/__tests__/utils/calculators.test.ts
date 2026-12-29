import {
  aprToApy,
  getCompoundedBalance,
  getFarmingOutcome,
  getGasFee,
  getImpermanentLoss,
  getLiquidityOutcome,
  getMaxTrade,
  getSwapOutcome,
} from 'utils/calculators'

describe('getImpermanentLoss', () => {
  it.each([
    [1, 0],
    [2, -0.0572],
    [0.5, -0.0572],
    [4, -0.2],
    [5, -0.2546],
  ])('price ratio %d gives %d', (ratio, expected) => {
    expect(getImpermanentLoss(ratio)).toBeCloseTo(expected, 4)
  })

  it('has no value for a price that is zero or negative', () => {
    expect(getImpermanentLoss(0)).toBeNaN()
    expect(getImpermanentLoss(-1)).toBeNaN()
  })
})

describe('getGasFee', () => {
  it('multiplies the gas by the gas price and converts gwei to BNB', () => {
    expect(getGasFee(150000, 0.05)).toBeCloseTo(0.0000075, 12)
    expect(getGasFee(1e9, 1)).toBe(1)
  })
})

describe('getLiquidityOutcome', () => {
  it('has no impermanent loss when both tokens move together', () => {
    const { impermanentLoss, holdValue, poolValue } = getLiquidityOutcome(1000, 50, 50)
    expect(impermanentLoss).toBeCloseTo(0)
    expect(holdValue).toBeCloseTo(1500)
    expect(poolValue).toBeCloseTo(1500)
  })

  it('compares the pool with holding when one token doubles', () => {
    const { holdValue, poolValue } = getLiquidityOutcome(1000, 100, 0)
    expect(holdValue).toBeCloseTo(1500)
    expect(poolValue).toBeCloseTo(1414.21, 2)
  })
})

describe('aprToApy', () => {
  it.each([
    [10, 1, 10],
    [10, 12, 10.4713],
    [100, 365, 171.4567],
    [50, 0, 50],
  ])('APR %d compounded %d times gives %d', (apr, times, expected) => {
    expect(aprToApy(apr, times)).toBeCloseTo(expected, 3)
  })
})

describe('getCompoundedBalance', () => {
  it('matches simple interest when rewards are never re-staked', () => {
    expect(getCompoundedBalance(1000, 50, 0, 365)).toBeCloseTo(1500)
  })

  it('matches the APY after a year', () => {
    expect(getCompoundedBalance(1000, 10, 12, 365)).toBeCloseTo(1104.713, 2)
  })
})

describe('getSwapOutcome', () => {
  it('matches the constant product formula with the 0.25% fee', () => {
    // 1,000 sold into a pair with 50,000 on each side
    const { priceImpact, received, minimumReceived } = getSwapOutcome(1000, 100000, 0.5)
    expect(priceImpact).toBeCloseTo(997.5 / 50997.5, 8)
    expect(received).toBeCloseTo((50000 * 997.5) / 50997.5, 6)
    expect(minimumReceived).toBeCloseTo(received / 1.005, 6)
  })

  it('has no price impact on an amount of zero, and no answer for an empty pool', () => {
    expect(getSwapOutcome(0, 1000, 0.5).priceImpact).toBe(0)
    expect(getSwapOutcome(10, 0, 0.5).priceImpact).toBeNaN()
  })
})

describe('getMaxTrade', () => {
  it.each([0.01, 0.05, 0.15])('is the amount that gives a price impact of %d', (impact) => {
    expect(getSwapOutcome(getMaxTrade(20000, impact), 20000, 0).priceImpact).toBeCloseTo(impact, 8)
  })
})

describe('getFarmingOutcome', () => {
  it('breaks even when the rewards equal the impermanent loss', () => {
    const { breakEvenDays, holdValue } = getFarmingOutcome(1000, 50, 365, 100, 0)
    expect(getFarmingOutcome(1000, 50, breakEvenDays, 100, 0).finalValue).toBeCloseTo(holdValue, 6)
  })

  it('needs no time to break even without impermanent loss, and never does without rewards', () => {
    expect(getFarmingOutcome(1000, 50, 30, 20, 20).breakEvenDays).toBe(0)
    expect(getFarmingOutcome(1000, 0, 30, 100, 0).breakEvenDays).toBe(Infinity)
  })
})
