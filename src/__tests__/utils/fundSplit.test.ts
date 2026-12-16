import { applySlippage, pickBestQuote, splitBalance } from 'utils/fundSplit'

const shares = { trees: 4500, burn: 4500, treasury: 1000 }

describe('splitBalance', () => {
  it('splits 45/45/10', () => {
    expect(splitBalance(1000n, shares)).toEqual({ trees: 450n, burn: 450n, treasury: 100n })
  })

  it('gives the rounding remainder to the treasury', () => {
    const { trees, burn, treasury } = splitBalance(7n, shares)
    expect(trees).toBe(3n)
    expect(burn).toBe(3n)
    expect(treasury).toBe(1n)
    expect(trees + burn + treasury).toBe(7n)
  })

  it('returns zeros for an empty balance', () => {
    expect(splitBalance(0n, shares)).toEqual({ trees: 0n, burn: 0n, treasury: 0n })
  })

  it('rejects shares that do not add up to 100%', () => {
    expect(() => splitBalance(100n, { trees: 5000, burn: 5000, treasury: 1000 })).toThrow()
  })
})

describe('pickBestQuote', () => {
  it('picks the route that buys the most', () => {
    const best = pickBestQuote([
      { path: ['A', 'P'], amountOut: 10n },
      null,
      { path: ['A', 'W', 'P'], amountOut: 12n },
    ])
    expect(best?.path).toEqual(['A', 'W', 'P'])
  })

  it('returns null when no route has an output', () => {
    expect(pickBestQuote([null, { path: ['A', 'P'], amountOut: 0n }])).toBeNull()
  })
})

describe('applySlippage', () => {
  it('lowers the output by the tolerance', () => {
    expect(applySlippage(1000n, 50)).toBe(995n)
  })
})
