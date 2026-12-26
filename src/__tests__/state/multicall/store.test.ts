import { toCallKey } from 'state/multicall/actions'
import {
  addMulticallListeners,
  errorFetchingMulticallResults,
  fetchingMulticallResults,
  removeMulticallListeners,
  updateMulticallResults,
  useMulticallStore,
} from 'state/multicall/store'

const chainId = 56
const call = { address: '0x58BA5Bd8872ec18BD360a9592149daed2fC57c69', callData: '0xabcd' }
const key = toCallKey(call)
const getResult = () => useMulticallStore.getState().callResults[chainId]?.[key]

describe('multicall store', () => {
  beforeEach(() => useMulticallStore.setState({ callListeners: undefined, callResults: {} }, true))

  it('counts the listeners of a call by the age of the data they accept', () => {
    const getListeners = () => useMulticallStore.getState().callListeners[chainId]
    addMulticallListeners({ chainId, calls: [call] })
    addMulticallListeners({ chainId, calls: [call] })
    addMulticallListeners({ chainId, calls: [call], options: { blocksPerFetch: 5 } })
    expect(getListeners()).toEqual({ [key]: { 1: 2, 5: 1 } })
    removeMulticallListeners({ chainId, calls: [call] })
    removeMulticallListeners({ chainId, calls: [call], options: { blocksPerFetch: 5 } })
    expect(getListeners()).toEqual({ [key]: { 1: 1 } })
    removeMulticallListeners({ chainId, calls: [call] })
    removeMulticallListeners({ chainId, calls: [call] })
    expect(getListeners()).toEqual({})
  })

  it('keeps the result of the latest block', () => {
    updateMulticallResults({ chainId, blockNumber: 5, results: { [key]: '0x05' } })
    updateMulticallResults({ chainId, blockNumber: 4, results: { [key]: '0x04' } })
    expect(getResult()).toEqual({ data: '0x05', blockNumber: 5 })
  })

  it('keeps the old result while a later block is read, and marks a failure', () => {
    updateMulticallResults({ chainId, blockNumber: 5, results: { [key]: '0x05' } })
    fetchingMulticallResults({ chainId, calls: [call], fetchingBlockNumber: 7 })
    fetchingMulticallResults({ chainId, calls: [call], fetchingBlockNumber: 6 })
    expect(getResult()).toEqual({ data: '0x05', blockNumber: 5, fetchingBlockNumber: 7 })
    errorFetchingMulticallResults({ chainId, calls: [call], fetchingBlockNumber: 6 })
    expect(getResult().data).toBe('0x05')
    errorFetchingMulticallResults({ chainId, calls: [call], fetchingBlockNumber: 7 })
    expect(getResult()).toEqual({ data: null, blockNumber: 7 })
  })
})
