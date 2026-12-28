import { PLOT_RADIUS } from 'components/FarmView/layout'
import { createStructure } from 'components/FarmView/structureGeometry'
import { getCoinSlots, getLabelHeight } from 'components/FarmView/structures'
import { FarmToken, FarmTower, FarmTowerKind, FarmTowerSize } from 'components/FarmView/types'

const token = (symbol: string): FarmToken => ({ key: symbol, symbol, imageUrl: `/${symbol}.svg` })

const tower = (overrides: Partial<FarmTower> = {}): FarmTower => ({
  id: 1,
  stakingTokens: [token('PLANT'), token('BNB')],
  rewardTokens: [token('CAKE')],
  isFinished: false,
  isStaked: false,
  hasPendingReward: false,
  size: 0,
  ...overrides,
})

const KINDS: FarmTowerKind[] = ['tower', 'field', 'bed', 'pond', 'showcase']
const SIZES: FarmTowerSize[] = [0, 1, 2]

const measure = (kind: FarmTowerKind, size: FarmTowerSize) => {
  const geometry = createStructure(kind, size, false)
  const { position } = geometry.attributes
  let reach = 0
  let top = 0
  for (let i = 0; i < position.count; i++) {
    reach = Math.max(reach, Math.hypot(position.getX(i), position.getZ(i)))
    top = Math.max(top, position.getY(i))
  }
  return { reach, top }
}

describe('createStructure', () => {
  it('keeps every structure on its own lawn and under its label', () => {
    KINDS.forEach((kind) =>
      SIZES.forEach((size) => {
        const { reach, top } = measure(kind, size)

        expect(reach).toBeLessThanOrEqual(PLOT_RADIUS)
        expect(top).toBeLessThan(getLabelHeight(tower({ kind, size })))
      }),
    )
  })

  it('grows with the value staked on the kinds that grow', () => {
    ;(['tower', 'field', 'bed'] as FarmTowerKind[]).forEach((kind) => {
      const [small, medium, large] = SIZES.map((size) => measure(kind, size).top)

      expect(small).toBeLessThan(medium)
      expect(medium).toBeLessThan(large)
    })
  })

  it('keeps the shape of a finished structure, in other colours', () => {
    const live = createStructure('bed', 1, false).attributes
    const finished = createStructure('bed', 1, true).attributes

    expect(finished.position.array).toEqual(live.position.array)
    expect(finished.color.array).not.toEqual(live.color.array)
  })
})

describe('getCoinSlots', () => {
  it('keeps every coin on its own plot and under the label', () => {
    KINDS.forEach((kind) =>
      SIZES.forEach((size) => {
        const farm = tower({ kind, size, hasPendingReward: true })
        getCoinSlots(farm).forEach((slot) => {
          expect(Math.hypot(slot.x, slot.z)).toBeLessThan(PLOT_RADIUS)
          expect(slot.y).toBeLessThan(getLabelHeight(farm))
        })
      }),
    )
  })

  it('falls back to the tower when no kind is given', () => {
    expect(getCoinSlots(tower())).toEqual(getCoinSlots(tower({ kind: 'tower' })))
  })

  it('shows what is staked and what is earned on every kind', () => {
    KINDS.forEach((kind) => {
      const symbols = new Set(getCoinSlots(tower({ kind })).map((slot) => slot.token.symbol))

      expect(symbols.has('PLANT')).toBe(true)
      expect(symbols.has('CAKE')).toBe(true)
    })
  })

  it('alternates the two tokens of a pair around the lowest tier of a tower', () => {
    const lowest = getCoinSlots(tower()).slice(0, 4)

    expect(lowest.map((slot) => slot.token.symbol)).toEqual(['PLANT', 'BNB', 'PLANT', 'BNB'])
  })

  it('shows both tokens of the pair on the board of a field', () => {
    const board = getCoinSlots(tower({ kind: 'field' })).filter((slot) => slot.motion === 'fixed')

    expect(board.map((slot) => slot.token.symbol)).toEqual(['PLANT', 'BNB'])
  })

  it('adds coins with the size and when there is something to harvest', () => {
    KINDS.forEach((kind) => {
      const small = getCoinSlots(tower({ kind, size: 0 })).length
      const large = getCoinSlots(tower({ kind, size: 2 })).length
      const harvest = getCoinSlots(tower({ kind, size: 0, hasPendingReward: true })).length

      expect(large).toBeGreaterThan(small)
      expect(harvest).toBe(small + 3)
    })
  })

  it('only wears the reward when what is staked has no coin', () => {
    KINDS.forEach((kind) => {
      const slots = getCoinSlots(tower({ kind, stakingTokens: [] }))

      expect(slots.length).toBeGreaterThan(0)
      expect(slots.every((slot) => slot.token.symbol === 'CAKE')).toBe(true)
    })
  })
})
