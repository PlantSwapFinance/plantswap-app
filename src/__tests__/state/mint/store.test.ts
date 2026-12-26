import { Field, initialState, typeInput, useMintStore } from 'state/mint/store'

const { CURRENCY_A, CURRENCY_B } = Field

describe('mint store', () => {
  beforeEach(() => useMintStore.setState(initialState))

  it('keeps one amount when there is a pool, as the other follows from it', () => {
    typeInput({ field: CURRENCY_A, typedValue: '1.0', noLiquidity: false })
    typeInput({ field: CURRENCY_B, typedValue: '2.0', noLiquidity: false })
    expect(useMintStore.getState()).toEqual({ independentField: CURRENCY_B, typedValue: '2.0', otherTypedValue: '' })
  })

  it('keeps both amounts without a pool, as they set the price', () => {
    typeInput({ field: CURRENCY_A, typedValue: '1.0', noLiquidity: true })
    typeInput({ field: CURRENCY_B, typedValue: '2.0', noLiquidity: true })
    typeInput({ field: CURRENCY_B, typedValue: '2.5', noLiquidity: true })
    expect(useMintStore.getState()).toEqual({
      independentField: CURRENCY_B,
      typedValue: '2.5',
      otherTypedValue: '1.0',
    })
  })
})
