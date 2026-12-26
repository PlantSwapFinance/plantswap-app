import {
  setCollectiblesFarmsUserData,
  updateCollectiblesFarmsUserData,
  useCollectiblesFarmsStore,
} from 'state/collectiblesFarms/store'

const ACCOUNT = '0x0000000000000000000000000000000000000001'
const OTHER_ACCOUNT = '0x0000000000000000000000000000000000000002'

const getUserData = (cfId: number) =>
  useCollectiblesFarmsStore.getState().data.find((farm) => farm.cfId === cfId).userData

describe('collectibles farms store', () => {
  beforeEach(() => {
    setCollectiblesFarmsUserData([{ cfId: 0, nftBalance: '0' }], ACCOUNT)
  })

  it('remembers whose wallet data it has', () => {
    expect(useCollectiblesFarmsStore.getState()).toMatchObject({ userDataLoaded: true, userDataAccount: ACCOUNT })
  })

  it.each([[0], ['0']])('updates the wallet data of the farm with id %p', (cfId) => {
    const value = `balance for ${typeof cfId}`
    updateCollectiblesFarmsUserData({ cfId, field: 'nftBalance', value, account: ACCOUNT })
    expect(getUserData(0)).toMatchObject({ nftBalance: value })
  })

  it('leaves the farms alone for an unknown id', () => {
    const { data } = useCollectiblesFarmsStore.getState()
    updateCollectiblesFarmsUserData({ cfId: 999, field: 'nftBalance', value: '1', account: ACCOUNT })
    expect(useCollectiblesFarmsStore.getState().data).toBe(data)
  })

  it('ignores a late update of the previous wallet', () => {
    updateCollectiblesFarmsUserData({ cfId: 0, field: 'nftBalance', value: '9', account: OTHER_ACCOUNT })
    expect(getUserData(0)).toMatchObject({ nftBalance: '0' })
  })
})
