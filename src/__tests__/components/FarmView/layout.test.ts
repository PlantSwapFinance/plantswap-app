import {
  PLOT_SPACING,
  SIZE_THRESHOLDS_USD,
  getCoinSlots,
  getFarmLayout,
  getTowerSize,
} from 'components/FarmView/layout'
import { FarmToken, FarmTower } from 'components/FarmView/types'

const token = (symbol: string): FarmToken => ({ key: symbol, symbol, imageUrl: `/${symbol}.svg` })

const tower = (overrides: Partial<FarmTower> = {}): FarmTower => ({
  id: 1,
  stakingTokens: [token('CAKE')],
  rewardTokens: [token('PLANT'), token('CAKE')],
  isFinished: false,
  isStaked: false,
  hasPendingReward: false,
  size: 0,
  ...overrides,
})

describe('getFarmLayout', () => {
  it('gives every garden its own plot, in the order of the ids', () => {
    const ids = [8, 1, 5, 3, 2]
    const { plots } = getFarmLayout(ids)

    expect(plots.map((plot) => plot.id)).toEqual(ids)
    const positions = new Set(plots.map((plot) => `${plot.x}:${plot.z}`))
    expect(positions.size).toBe(ids.length)
  })

  it('keeps a garden on its plot when the list is sorted differently', () => {
    const byId = (ids: number[]) => new Map(getFarmLayout(ids).plots.map((plot) => [plot.id, plot]))
    const a = byId([1, 2, 3, 4])
    const b = byId([4, 2, 1, 3])

    ;[1, 2, 3, 4].forEach((id) => expect(b.get(id)).toEqual(a.get(id)))
  })

  it('keeps every plot, the barn and the billboard on the ground', () => {
    ;[0, 1, 2, 7, 30].forEach((count) => {
      const { plots, ground, barn, billboard } = getFarmLayout(Array.from({ length: count }, (_, i) => i))
      ;[...plots, barn, billboard].forEach(({ x, z }) => {
        expect(Math.abs(x)).toBeLessThan(ground.width / 2)
        expect(Math.abs(z)).toBeLessThan(ground.depth / 2)
      })
    })
  })

  it('puts neighbouring plots one spacing apart and the barn behind them', () => {
    const { plots, barn } = getFarmLayout([1, 2, 3, 4])

    expect(plots[1].x - plots[0].x).toBeCloseTo(PLOT_SPACING)
    // The second row is further from the camera than the first.
    expect(plots[2].z).toBeLessThan(plots[0].z)
    plots.forEach((plot) => expect(barn.z).toBeLessThan(plot.z))
  })

  it('grows the ground with the number of gardens', () => {
    expect(getFarmLayout(Array.from({ length: 30 }, (_, i) => i)).radius).toBeGreaterThan(getFarmLayout([1]).radius)
  })
})

describe('getTowerSize', () => {
  it('buckets the value staked into three sizes', () => {
    expect(getTowerSize(0)).toBe(0)
    expect(getTowerSize(SIZE_THRESHOLDS_USD[0] - 1)).toBe(0)
    expect(getTowerSize(SIZE_THRESHOLDS_USD[0])).toBe(1)
    expect(getTowerSize(SIZE_THRESHOLDS_USD[1])).toBe(2)
  })
})

describe('getCoinSlots', () => {
  const count = (slots: ReturnType<typeof getCoinSlots>, motion: string) =>
    slots.filter((slot) => slot.motion === motion).length

  it('rings the lower tier with the staked token and the upper tier with the reward tokens', () => {
    const fixed = getCoinSlots(tower()).filter((slot) => slot.motion === 'fixed')

    expect(fixed).toHaveLength(8)
    expect(fixed.slice(0, 4).map((slot) => slot.token.symbol)).toEqual(['CAKE', 'CAKE', 'CAKE', 'CAKE'])
    expect(fixed.slice(4).map((slot) => slot.token.symbol)).toEqual(['PLANT', 'CAKE', 'PLANT', 'CAKE'])
  })

  it('alternates the two tokens of a liquidity pair around the lower tier', () => {
    const fixed = getCoinSlots(tower({ stakingTokens: [token('PLANT'), token('BNB')] })).filter(
      (slot) => slot.motion === 'fixed',
    )

    expect(fixed.slice(0, 4).map((slot) => slot.token.symbol)).toEqual(['PLANT', 'BNB', 'PLANT', 'BNB'])
  })

  it('wears the reward token all over when what is staked has no coin', () => {
    const slots = getCoinSlots(tower({ stakingTokens: [], rewardTokens: [token('PLANT')] }))

    expect(slots.length).toBeGreaterThan(0)
    expect(slots.every((slot) => slot.token.symbol === 'PLANT')).toBe(true)
  })

  it('floats more coins on larger towers', () => {
    const small = count(getCoinSlots(tower({ size: 0 })), 'spin')
    const medium = count(getCoinSlots(tower({ size: 1 })), 'spin')
    const large = count(getCoinSlots(tower({ size: 2 })), 'spin')

    expect(small).toBeLessThan(medium)
    expect(medium).toBeLessThan(large)
  })

  it('shows bobbing coins only while there are rewards to harvest', () => {
    expect(count(getCoinSlots(tower()), 'bob')).toBe(0)
    expect(count(getCoinSlots(tower({ hasPendingReward: true })), 'bob')).toBe(3)
  })
})
