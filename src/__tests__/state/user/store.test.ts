import {
  addSerializedPair,
  addSerializedToken,
  initialState,
  removeSerializedPair,
  removeSerializedToken,
  updateEffects3D,
  useUserStore,
} from 'state/user/store'

const makeToken = (address: string, chainId = 56) => ({ chainId, address, decimals: 18 })

describe('user store', () => {
  beforeEach(() => useUserStore.setState(initialState, true))

  it('turns 3D effects off and back on', () => {
    expect(useUserStore.getState().effects3D).toBe(true)
    updateEffects3D({ effects3D: false })
    expect(useUserStore.getState().effects3D).toBe(false)
    updateEffects3D({ effects3D: true })
    expect(useUserStore.getState().effects3D).toBe(true)
  })

  it('adds and removes a token', () => {
    addSerializedToken({ serializedToken: makeToken('0xa') })
    addSerializedToken({ serializedToken: makeToken('0xb') })
    expect(useUserStore.getState().tokens).toEqual({ 56: { '0xa': makeToken('0xa'), '0xb': makeToken('0xb') } })
    removeSerializedToken({ chainId: 56, address: '0xa' })
    expect(useUserStore.getState().tokens).toEqual({ 56: { '0xb': makeToken('0xb') } })
  })

  it('saves a pair under the key existing users have, and removes it in either order', () => {
    const serializedPair = { token0: makeToken('0xa'), token1: makeToken('0xb') }
    addSerializedPair({ serializedPair })
    expect(useUserStore.getState().pairs).toEqual({ 56: { '0xa;0xb': serializedPair } })
    removeSerializedPair({ chainId: 56, tokenAAddress: '0xb', tokenBAddress: '0xa' })
    expect(useUserStore.getState().pairs).toEqual({ 56: {} })
  })

  it('refuses a pair of a token with itself or with one of another chain', () => {
    addSerializedPair({ serializedPair: { token0: makeToken('0xa'), token1: makeToken('0xa') } })
    addSerializedPair({ serializedPair: { token0: makeToken('0xa'), token1: makeToken('0xb', 97) } })
    expect(useUserStore.getState().pairs).toEqual({})
  })
})
