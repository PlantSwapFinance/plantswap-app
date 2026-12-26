import { updateCollectiblesFarmsUserData, useCollectiblesFarmsStore } from 'state/collectiblesFarms/store'

const getUserData = (cfId: number) =>
  useCollectiblesFarmsStore.getState().data.find((farm) => farm.cfId === cfId).userData

describe('collectibles farms store', () => {
  it.each([[0], ['0']])('updates the wallet data of the farm with id %p', (cfId) => {
    const value = `balance for ${typeof cfId}`
    updateCollectiblesFarmsUserData({ cfId, field: 'nftBalance', value })
    expect(getUserData(0)).toMatchObject({ nftBalance: value })
  })

  it('leaves the farms alone for an unknown id', () => {
    const { data } = useCollectiblesFarmsStore.getState()
    updateCollectiblesFarmsUserData({ cfId: 999, field: 'nftBalance', value: '1' })
    expect(useCollectiblesFarmsStore.getState().data).toBe(data)
  })
})
