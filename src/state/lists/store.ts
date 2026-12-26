import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import { getVersionUpgrade, VersionUpgrade } from '@uniswap/token-lists'
import { TokenList } from '@uniswap/token-lists/dist/types'
import { DEFAULT_ACTIVE_LIST_URLS, UNSUPPORTED_LIST_URLS, DEFAULT_LIST_OF_LISTS } from '../../config/constants/lists'
import { createPersistConfig } from '../persistence/persist'

export interface ListsState {
  readonly byUrl: {
    readonly [url: string]: {
      readonly current: TokenList | null
      readonly pendingUpdate: TokenList | null
      readonly loadingRequestId: string | null
      readonly error: string | null
    }
  }
  readonly lastInitializedDefaultListOfLists?: string[]
  readonly activeListUrls: string[] | undefined
}

type ListState = ListsState['byUrl'][string]

const NEW_LIST_STATE: ListState = {
  error: null,
  current: null,
  loadingRequestId: null,
  pendingUpdate: null,
}

export const initialState: ListsState = {
  lastInitializedDefaultListOfLists: DEFAULT_LIST_OF_LISTS,
  byUrl: Object.fromEntries([...DEFAULT_LIST_OF_LISTS, ...UNSUPPORTED_LIST_URLS].map((url) => [url, NEW_LIST_STATE])),
  activeListUrls: DEFAULT_ACTIVE_LIST_URLS,
}

export const useListsStore = create<ListsState>()(
  devtools(
    persist(() => initialState, createPersistConfig<ListsState>('lists')),
    { name: 'lists' },
  ),
)

const withList = (state: ListsState, url: string, changes: Partial<ListState>): Pick<ListsState, 'byUrl'> => ({
  byUrl: { ...state.byUrl, [url]: { ...NEW_LIST_STATE, ...state.byUrl[url], ...changes } },
})

export const fetchTokenListPending = ({ url, requestId }: { url: string; requestId: string }): void => {
  useListsStore.setState(
    (state) => withList(state, url, { loadingRequestId: requestId, error: null }),
    false,
    'lists/fetchTokenList/pending',
  )
}

export const fetchTokenListFulfilled = ({
  url,
  tokenList,
  requestId,
}: {
  url: string
  tokenList: TokenList
  requestId: string
}): void => {
  useListsStore.setState(
    (state) => {
      const { current, loadingRequestId } = state.byUrl[url] ?? NEW_LIST_STATE
      if (!current) {
        const activeListUrls = state.activeListUrls ?? []
        const isDefaultActive = DEFAULT_ACTIVE_LIST_URLS.includes(url)
        return {
          ...withList(state, url, { current: tokenList, pendingUpdate: null, loadingRequestId: null, error: null }),
          activeListUrls: isDefaultActive ? [...new Set([...activeListUrls, url])] : activeListUrls,
        }
      }
      // the same version again, or the answer of a request that is not the last one
      if (getVersionUpgrade(current.version, tokenList.version) === VersionUpgrade.NONE) return state
      if (loadingRequestId !== null && loadingRequestId !== requestId) return state
      return withList(state, url, { pendingUpdate: tokenList, loadingRequestId: null, error: null })
    },
    false,
    'lists/fetchTokenList/fulfilled',
  )
}

export const fetchTokenListRejected = ({
  url,
  errorMessage,
  requestId,
}: {
  url: string
  errorMessage: string
  requestId: string
}): void => {
  useListsStore.setState(
    (state) =>
      state.byUrl[url]?.loadingRequestId === requestId
        ? withList(state, url, { ...NEW_LIST_STATE, error: errorMessage })
        : state,
    false,
    'lists/fetchTokenList/rejected',
  )
}

// lodash `omit` would read the dots of a URL as a path
const omitUrl = (byUrl: ListsState['byUrl'], removed: string): ListsState['byUrl'] =>
  Object.fromEntries(Object.entries(byUrl).filter(([url]) => url !== removed))

export const addList = (url: string): void => {
  useListsStore.setState((state) => (state.byUrl[url] ? state : withList(state, url, {})), false, 'lists/addList')
}

export const removeList = (url: string): void => {
  useListsStore.setState(
    (state) => ({
      byUrl: omitUrl(state.byUrl, url),
      activeListUrls: state.activeListUrls?.filter((activeUrl) => activeUrl !== url),
    }),
    false,
    'lists/removeList',
  )
}

export const enableList = (url: string): void => {
  useListsStore.setState(
    (state) => ({
      ...withList(state, url, {}),
      activeListUrls: [...new Set([...(state.activeListUrls ?? []), url])],
    }),
    false,
    'lists/enableList',
  )
}

export const disableList = (url: string): void => {
  useListsStore.setState(
    (state) => ({ activeListUrls: state.activeListUrls?.filter((activeUrl) => activeUrl !== url) }),
    false,
    'lists/disableList',
  )
}

export const acceptListUpdate = (url: string): void => {
  useListsStore.setState(
    (state) => {
      const pendingUpdate = state.byUrl[url]?.pendingUpdate
      if (!pendingUpdate) {
        throw new Error('accept list update called without pending update')
      }
      return withList(state, url, { pendingUpdate: null, current: pendingUpdate })
    },
    false,
    'lists/acceptListUpdate',
  )
}

/** Sync persisted byUrl with DEFAULT_LIST_OF_LISTS (add new defaults, drop removed). */
export const updateListsVersion = (): void => {
  useListsStore.setState(
    (state) => {
      const { lastInitializedDefaultListOfLists: lastDefaults } = state
      const activeListUrls = (lastDefaults ? state.activeListUrls : undefined) ?? DEFAULT_ACTIVE_LIST_URLS
      if (!lastDefaults) {
        return { byUrl: initialState.byUrl, activeListUrls, lastInitializedDefaultListOfLists: DEFAULT_LIST_OF_LISTS }
      }
      const kept = Object.entries(state.byUrl).filter(
        ([url]) => !lastDefaults.includes(url) || DEFAULT_LIST_OF_LISTS.includes(url),
      )
      const added = DEFAULT_LIST_OF_LISTS.filter((url) => !lastDefaults.includes(url))
      return {
        byUrl: { ...Object.fromEntries(kept), ...Object.fromEntries(added.map((url) => [url, NEW_LIST_STATE])) },
        activeListUrls,
        lastInitializedDefaultListOfLists: DEFAULT_LIST_OF_LISTS,
      }
    },
    false,
    'global/updateVersion',
  )
}

// After localStorage rehydration, drop obsolete default list URLs (e.g. the
// retired tokens.plantswap.finance host) and add any new defaults.
useListsStore.persist.onFinishHydration(() => {
  updateListsVersion()
})
// Also run immediately when already hydrated (HMR / sync storage).
if (useListsStore.persist.hasHydrated()) {
  updateListsVersion()
}
