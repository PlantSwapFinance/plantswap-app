import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

export interface ApplicationState {
  readonly blockNumber: { readonly [chainId: number]: number }
}

const initialState: ApplicationState = {
  blockNumber: {},
}

export interface UpdateBlockNumberPayload {
  chainId: number
  blockNumber: number
}

export const useApplicationStore = create<ApplicationState>()(devtools(() => initialState, { name: 'application' }))

/** Records the latest block of a chain. Nodes can lag, so it never goes back. */
export const updateBlockNumber = ({ chainId, blockNumber }: UpdateBlockNumberPayload): void => {
  useApplicationStore.setState(
    (state) => ({
      blockNumber: { ...state.blockNumber, [chainId]: Math.max(blockNumber, state.blockNumber[chainId] ?? 0) },
    }),
    false,
    'application/updateBlockNumber',
  )
}
