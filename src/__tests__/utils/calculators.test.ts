import { aprToApy, getCompoundedBalance, getImpermanentLoss, getLiquidityOutcome } from 'utils/calculators'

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
