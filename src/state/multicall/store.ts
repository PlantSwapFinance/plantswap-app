import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { Call, ListenerOptions, toCallKey } from './actions'

export interface MulticallState {
  callListeners?: {
    [chainId: number]: {
      [callKey: string]: {
        [blocksPerFetch: number]: number
      }
    }
  }

  callResults: {
    [chainId: number]: {
      [callKey: string]: {
        data?: string | null
        blockNumber?: number
        fetchingBlockNumber?: number
      }
    }
  }
}

export const initialState: MulticallState = {
  callResults: {},
}

export const useMulticallStore = create<MulticallState>()(devtools(() => initialState, { name: 'multicall' }))

/* eslint-disable no-param-reassign -- the callbacks change a copy, as immer does */

type ListenersPayload = { chainId: number; calls: Call[]; options?: ListenerOptions }
type FetchPayload = { chainId: number; calls: Call[]; fetchingBlockNumber: number }
type CallListeners = MulticallState['callListeners'][number]
type CallResults = MulticallState['callResults'][number]

/** Changes a copy of the listeners of a chain. */
const updateListeners = (chainId: number, change: (listeners: CallListeners) => void, actionName: string): void => {
  useMulticallStore.setState(
    ({ callListeners }) => {
      const listeners = { ...callListeners?.[chainId] }
      change(listeners)
      return { callListeners: { ...callListeners, [chainId]: listeners } }
    },
    false,
    actionName,
  )
}

/** Changes a copy of the results of a chain. */
const updateResults = (chainId: number, change: (results: CallResults) => void, actionName: string): void => {
  useMulticallStore.setState(
    ({ callResults }) => {
      const results = { ...callResults[chainId] }
      change(results)
      return { callResults: { ...callResults, [chainId]: results } }
    },
    false,
    actionName,
  )
}

/** Counts one more listener for each call, by how many blocks old its data can be. */
export const addMulticallListeners = ({ chainId, calls, options }: ListenersPayload): void => {
  const blocksPerFetch = options?.blocksPerFetch ?? 1
  updateListeners(
    chainId,
    (listeners) =>
      calls.map(toCallKey).forEach((callKey) => {
        const counts = listeners[callKey]
        listeners[callKey] = { ...counts, [blocksPerFetch]: (counts?.[blocksPerFetch] ?? 0) + 1 }
      }),
    'multicall/addMulticallListeners',
  )
}

export const removeMulticallListeners = ({ chainId, calls, options }: ListenersPayload): void => {
  const blocksPerFetch = options?.blocksPerFetch ?? 1
  updateListeners(
    chainId,
    (listeners) =>
      calls.map(toCallKey).forEach((callKey) => {
        if (!listeners[callKey]?.[blocksPerFetch]) return
        const counts = { ...listeners[callKey], [blocksPerFetch]: listeners[callKey][blocksPerFetch] - 1 }
        if (counts[blocksPerFetch] === 0) delete counts[blocksPerFetch]
        if (Object.keys(counts).length === 0) delete listeners[callKey]
        else listeners[callKey] = counts
      }),
    'multicall/removeMulticallListeners',
  )
}

export const fetchingMulticallResults = ({ chainId, calls, fetchingBlockNumber }: FetchPayload): void => {
  updateResults(
    chainId,
    (results) =>
      calls.map(toCallKey).forEach((callKey) => {
        if ((results[callKey]?.fetchingBlockNumber ?? 0) < fetchingBlockNumber) {
          results[callKey] = { ...results[callKey], fetchingBlockNumber }
        }
      }),
    'multicall/fetchingMulticallResults',
  )
}

/** Marks the calls as failed, except those a later block is being fetched for. */
export const errorFetchingMulticallResults = ({ chainId, calls, fetchingBlockNumber }: FetchPayload): void => {
  updateResults(
    chainId,
    (results) =>
      calls.map(toCallKey).forEach((callKey) => {
        if (results[callKey]?.fetchingBlockNumber === fetchingBlockNumber) {
          results[callKey] = { data: null, blockNumber: fetchingBlockNumber }
        }
      }),
    'multicall/errorFetchingMulticallResults',
  )
}

/** Stores the results, except where one of a later block is already there. */
export const updateMulticallResults = ({
  chainId,
  blockNumber,
  results: newResults,
}: {
  chainId: number
  blockNumber: number
  results: { [callKey: string]: string | null }
}): void => {
  updateResults(
    chainId,
    (results) =>
      Object.entries(newResults).forEach(([callKey, data]) => {
        if ((results[callKey]?.blockNumber ?? 0) <= blockNumber) results[callKey] = { data, blockNumber }
      }),
    'multicall/updateMulticallResults',
  )
}
