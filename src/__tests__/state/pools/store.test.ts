import { setPoolsUserData, updatePoolsUserData, usePoolsStore } from 'state/pools/store'

const ACCOUNT = '0x0000000000000000000000000000000000000001'
const OTHER_ACCOUNT = '0x0000000000000000000000000000000000000002'

const { sousId } = usePoolsStore.getState().data[0]
const getUserData = () => usePoolsStore.getState().data.find((pool) => pool.sousId === sousId).userData

describe('pools store', () => {
  beforeEach(() => {
    setPoolsUserData([{ sousId, stakedBalance: '5' }], ACCOUNT)
  })

  it('remembers whose wallet data it has', () => {
    expect(usePoolsStore.getState()).toMatchObject({ userDataLoaded: true, userDataAccount: ACCOUNT })
  })

  it('updates the wallet data', () => {
    updatePoolsUserData({ sousId, field: 'stakedBalance', value: '6', account: ACCOUNT })
    expect(getUserData()).toMatchObject({ stakedBalance: '6' })
  })

  it('ignores a late update of the previous wallet', () => {
    updatePoolsUserData({ sousId, field: 'stakedBalance', value: '9', account: OTHER_ACCOUNT })
    expect(getUserData()).toMatchObject({ stakedBalance: '5' })
  })
})
