import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

export enum Field {
  CURRENCY_A = 'CURRENCY_A',
  CURRENCY_B = 'CURRENCY_B',
}

export interface MintState {
  readonly independentField: Field
  readonly typedValue: string
  readonly otherTypedValue: string // for the case when there's no liquidity
}

export const initialState: MintState = {
  independentField: Field.CURRENCY_A,
  typedValue: '',
  otherTypedValue: '',
}

export interface TypeInputPayload {
  field: Field
  typedValue: string
  noLiquidity: boolean
}

export const useMintStore = create<MintState>()(devtools(() => initialState, { name: 'mint' }))

export const typeInput = ({ field, typedValue, noLiquidity }: TypeInputPayload): void => {
  useMintStore.setState(
    (state) => {
      // without a pool the two amounts set the price, so the one in the other field is kept
      if (!noLiquidity) return { independentField: field, typedValue, otherTypedValue: '' }
      if (field === state.independentField) return { typedValue }
      return { independentField: field, typedValue, otherTypedValue: state.typedValue }
    },
    false,
    'mint/typeInput',
  )
}
