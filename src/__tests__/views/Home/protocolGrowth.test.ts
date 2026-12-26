import {
  BUD_SHARE,
  DEFAULT_GROWTH,
  STAGE_BURNS,
  getNextStageBurn,
  getProtocolGrowth,
} from 'views/Home/land/protocolGrowth'

describe('the plant that grows with the PLANT burned', () => {
  it('is the plant of the logo until the number is known', () => {
    expect(getProtocolGrowth(undefined)).toBe(DEFAULT_GROWTH)
    expect(getProtocolGrowth(NaN)).toBe(DEFAULT_GROWTH)
  })

  it('reaches a new stage at each threshold', () => {
    expect(STAGE_BURNS.slice(1).map(getProtocolGrowth)).toEqual([1, 2, 3, 4])
  })

  it('never shrinks when more is burned', () => {
    const amounts = Array.from({ length: 121 }, (_, i) => i * 1000)
    amounts.slice(1).forEach((burned, i) => {
      expect(getProtocolGrowth(burned)).toBeGreaterThanOrEqual(getProtocolGrowth(amounts[i]))
    })
  })

  it('only buds before a stage begins', () => {
    expect(getProtocolGrowth(49_999)).toBeGreaterThan(2)
    expect(getProtocolGrowth(49_999)).toBeLessThanOrEqual(2 + BUD_SHARE)
  })

  it('names the next goal, and none after the last stage', () => {
    expect(getNextStageBurn(0)).toBe(10_000)
    expect(getNextStageBurn(35_687)).toBe(50_000)
    expect(getNextStageBurn(100_000)).toBeUndefined()
  })
})
