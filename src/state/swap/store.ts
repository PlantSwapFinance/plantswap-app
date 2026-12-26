import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

export enum Field {
  INPUT = 'INPUT',
  OUTPUT = 'OUTPUT',
}

export interface SwapState {
  readonly independentField: Field
  readonly typedValue: string
  readonly [Field.INPUT]: {
    readonly currencyId: string | undefined
  }
  readonly [Field.OUTPUT]: {
    readonly currencyId: string | undefined
  }
  // the typed recipient address or ENS name, or null if swap should go to sender
  readonly recipient: string | null
}

export const initialState: SwapState = {
  independentField: Field.INPUT,
  typedValue: '',
  [Field.INPUT]: {
    currencyId: '',
  },
  [Field.OUTPUT]: {
    currencyId: '',
  },
  recipient: null,
}

export interface SelectCurrencyPayload {
  field: Field
  currencyId: string
}
export interface TypeInputPayload {
  field: Field
  typedValue: string
}
export interface ReplaceSwapStatePayload {
  field: Field
  typedValue: string
  inputCurrencyId?: string
  outputCurrencyId?: string
  recipient: string | null
}
export interface SetRecipientPayload {
  recipient: string | null
}

/**
 * The NFT swap in `state/market` writes to this store too: `FieldNft` has the same values as `Field`.
 */
export const useSwapStore = create<SwapState>()(devtools(() => initialState, { name: 'swap' }))

const getOtherField = (field: Field): Field => (field === Field.INPUT ? Field.OUTPUT : Field.INPUT)

const switchFields = (state: SwapState): Partial<SwapState> => ({
  independentField: getOtherField(state.independentField),
  [Field.INPUT]: state[Field.OUTPUT],
  [Field.OUTPUT]: state[Field.INPUT],
})

export const selectCurrency = ({ field, currencyId }: SelectCurrencyPayload): void => {
  useSwapStore.setState(
    // choosing the currency of the other field switches the two
    (state) =>
      currencyId === state[getOtherField(field)].currencyId ? switchFields(state) : { [field]: { currencyId } },
    false,
    'swap/selectCurrency',
  )
}

export const switchCurrencies = (): void => {
  useSwapStore.setState(switchFields, false, 'swap/switchCurrencies')
}

export const typeInput = ({ field, typedValue }: TypeInputPayload): void => {
  useSwapStore.setState({ independentField: field, typedValue }, false, 'swap/typeInput')
}

export const replaceSwapState = ({
  field,
  typedValue,
  recipient,
  inputCurrencyId,
  outputCurrencyId,
}: ReplaceSwapStatePayload): void => {
  useSwapStore.setState(
    {
      [Field.INPUT]: { currencyId: inputCurrencyId },
      [Field.OUTPUT]: { currencyId: outputCurrencyId },
      independentField: field,
      typedValue,
      recipient,
    },
    false,
    'swap/replaceSwapState',
  )
}

export const setRecipient = ({ recipient }: SetRecipientPayload): void => {
  useSwapStore.setState({ recipient }, false, 'swap/setRecipient')
}
