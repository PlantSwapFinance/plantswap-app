import { Field, initialState, selectCurrency, switchCurrencies, typeInput, useSwapStore } from 'state/swap/store'

const { INPUT, OUTPUT } = Field

describe('swap store', () => {
  beforeEach(() => useSwapStore.setState(initialState))

  it('selects the currency of a field', () => {
    selectCurrency({ field: OUTPUT, currencyId: '0x0000' })
    expect(useSwapStore.getState()).toEqual({ ...initialState, [OUTPUT]: { currencyId: '0x0000' } })
  })

  it('switches the currencies when the one of the other field is selected', () => {
    selectCurrency({ field: INPUT, currencyId: 'BNB' })
    selectCurrency({ field: OUTPUT, currencyId: '0x0000' })
    selectCurrency({ field: OUTPUT, currencyId: 'BNB' })
    expect(useSwapStore.getState()).toEqual({
      ...initialState,
      independentField: OUTPUT,
      [INPUT]: { currencyId: '0x0000' },
      [OUTPUT]: { currencyId: 'BNB' },
    })
  })

  it('keeps the typed amount with its currency when they are switched', () => {
    selectCurrency({ field: INPUT, currencyId: 'BNB' })
    typeInput({ field: INPUT, typedValue: '1' })
    switchCurrencies()
    const { independentField, typedValue, [OUTPUT]: output } = useSwapStore.getState()
    expect({ independentField, typedValue, output }).toEqual({
      independentField: OUTPUT,
      typedValue: '1',
      output: { currencyId: 'BNB' },
    })
  })
})
