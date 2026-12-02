import { PLOT_SPACING, getCoinSlots } from 'components/FarmView/layout'
import { STRUCTURES, getStructure, getStructureCoinSlots } from 'components/FarmView/structures'
import { FarmToken, FarmTower, FarmTowerKind } from 'components/FarmView/types'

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

const KINDS = Object.keys(STRUCTURES) as FarmTowerKind[]

describe('structures', () => {
  it('gives every kind its own shape', () => {
    const shapes = KINDS.map((kind) => JSON.stringify(STRUCTURES[kind].parts))

    expect(new Set(shapes).size).toBe(KINDS.length)
  })

  it('keeps every box and coin of a structure on its own plot and under its label', () => {
    KINDS.forEach((kind) => {
      const structure = STRUCTURES[kind]
      structure.parts.forEach((part) => {
        // Half the gap to the next plot is the most a box may reach, whichever way it is turned.
        const widest = Math.max(part.size[0], part.size[2])
        const [reachX, reachZ] = part.yaw ? [widest, widest] : [part.size[0], part.size[2]]
        expect(Math.abs(part.x) + reachX / 2).toBeLessThanOrEqual(PLOT_SPACING / 2)
        expect(Math.abs(part.z) + reachZ / 2).toBeLessThanOrEqual(PLOT_SPACING / 2)
        expect(part.y + part.size[1] / 2).toBeLessThan(structure.labelHeight)
      })
      getStructureCoinSlots(tower({ kind, size: 2, hasPendingReward: true })).forEach((slot) => {
        expect(Math.hypot(slot.x, slot.z)).toBeLessThan(PLOT_SPACING / 2)
        expect(slot.y).toBeLessThan(structure.labelHeight)
      })
    })
  })

  it('falls back to the tower when no kind is given', () => {
    expect(getStructure(tower())).toBe(STRUCTURES.tower)
    expect(getStructureCoinSlots(tower())).toEqual(getCoinSlots(tower()))
  })

  it('shows what is staked and what is earned on every kind', () => {
    KINDS.forEach((kind) => {
      const symbols = new Set(getStructureCoinSlots(tower({ kind })).map((slot) => slot.token.symbol))

      expect(symbols.has('PLANT')).toBe(true)
      expect(symbols.has('CAKE')).toBe(true)
    })
  })

  it('shows both tokens of the pair on the sign of a field', () => {
    const sign = getStructureCoinSlots(tower({ kind: 'field' })).filter((slot) => slot.motion === 'fixed')

    expect(sign.map((slot) => slot.token.symbol)).toEqual(['PLANT', 'BNB'])
  })

  it('adds coins with the size and when there is something to harvest', () => {
    KINDS.forEach((kind) => {
      const small = getStructureCoinSlots(tower({ kind, size: 0 })).length
      const large = getStructureCoinSlots(tower({ kind, size: 2 })).length
      const harvest = getStructureCoinSlots(tower({ kind, size: 0, hasPendingReward: true })).length

      expect(large).toBeGreaterThan(small)
      expect(harvest).toBe(small + 3)
    })
  })

  it('only wears the reward when what is staked has no coin', () => {
    KINDS.forEach((kind) => {
      const slots = getStructureCoinSlots(tower({ kind, stakingTokens: [] }))

      expect(slots.length).toBeGreaterThan(0)
      expect(slots.every((slot) => slot.token.symbol === 'CAKE')).toBe(true)
    })
  })
})
