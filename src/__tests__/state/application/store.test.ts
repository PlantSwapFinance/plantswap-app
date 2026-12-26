import { ChainId } from '@pancakeswap/sdk'
import { updateBlockNumber, useApplicationStore } from 'state/application/store'

const { BSC, BSC_TESTNET } = ChainId

describe('application store', () => {
  beforeEach(() => useApplicationStore.setState({ blockNumber: { [BSC]: 3 } }))

  it('moves to a later block', () => {
    updateBlockNumber({ chainId: BSC, blockNumber: 4 })
    expect(useApplicationStore.getState().blockNumber).toEqual({ [BSC]: 4 })
  })

  it('does not go back to an earlier block', () => {
    updateBlockNumber({ chainId: BSC, blockNumber: 2 })
    expect(useApplicationStore.getState().blockNumber).toEqual({ [BSC]: 3 })
  })

  it('counts the blocks of each chain apart', () => {
    updateBlockNumber({ chainId: BSC_TESTNET, blockNumber: 2 })
    expect(useApplicationStore.getState().blockNumber).toEqual({ [BSC]: 3, [BSC_TESTNET]: 2 })
  })
})
