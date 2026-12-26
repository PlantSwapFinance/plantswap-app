import { CollectiblesFarm } from 'state/types'
import { acceptsVariant, getPendingReward, getStakedNfts } from 'views/CollectiblesFarms/helpers'

describe('acceptsVariant', () => {
  it('takes every variant without a range', () => {
    expect(acceptsVariant({}, 12)).toBe(true)
    expect(acceptsVariant({ variantIdStart: 0, variantIdEnd: 0 }, 12)).toBe(true)
  })

  it('takes the variants in the range, ends included', () => {
    const farm = { variantIdStart: 1, variantIdEnd: 5 }
    expect([0, 1, 5, 6].map((id) => acceptsVariant(farm, id))).toEqual([false, true, true, false])
  })
})

describe('getStakedNfts', () => {
  const record = (cfId: string, tokenId: string, variationId: string) => ({ data: { cfId, tokenId, variationId } })

  it('lists each collectible of the farm once', () => {
    const records = [record('0', '7', '1'), record('0', '7', '1'), record('0', '8', '1'), record('1', '9', '2')]

    expect(getStakedNfts(records, 0)).toEqual([
      { tokenId: 7, variationId: 1 },
      { tokenId: 8, variationId: 1 },
    ])
  })

  it('has none without records', () => {
    expect(getStakedNfts([], 0)).toEqual([])
  })
})

describe('getPendingReward', () => {
  it('is what the store has, and zero until it is read', () => {
    const userData = { pendingReward: '270049300060787' } as unknown as CollectiblesFarm['userData']
    expect(getPendingReward({ userData }).toFixed()).toBe('270049300060787')
    expect(getPendingReward({}).toFixed()).toBe('0')
  })
})
