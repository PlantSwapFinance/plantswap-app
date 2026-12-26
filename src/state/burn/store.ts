import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

export enum Field {
  LIQUIDITY_PERCENT = 'LIQUIDITY_PERCENT',
  LIQUIDITY = 'LIQUIDITY',
  CURRENCY_A = 'CURRENCY_A',
  CURRENCY_B = 'CURRENCY_B',
}

export interface BurnState {
  readonly independentField: Field
  readonly typedValue: string
}

export const initialState: BurnState = {
  independentField: Field.LIQUIDITY_PERCENT,
  typedValue: '0',
}

export interface TypeInputPayload {
  field: Field
  typedValue: string
}

export const useBurnStore = create<BurnState>()(devtools(() => initialState, { name: 'burn' }))

export const typeInput = ({ field, typedValue }: TypeInputPayload): void => {
  useBurnStore.setState({ independentField: field, typedValue }, false, 'burn/typeInput')
}
