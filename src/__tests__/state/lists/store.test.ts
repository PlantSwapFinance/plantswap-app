import { TokenList } from '@uniswap/token-lists'
import { DEFAULT_LIST_OF_LISTS } from 'config/constants/lists'
import {
  acceptListUpdate,
  enableList,
  fetchTokenListFulfilled,
  fetchTokenListPending,
  fetchTokenListRejected,
  initialState,
  removeList,
  updateListsVersion,
  useListsStore,
} from 'state/lists/store'

const url = 'https://example.com/list.json'
const makeList = (major: number): TokenList => ({
  name: 'Test',
  timestamp: '2026-01-01T00:00:00Z',
  version: { major, minor: 0, patch: 0 },
  tokens: [],
})
const EMPTY = { current: null, pendingUpdate: null, loadingRequestId: null, error: null }
const getList = () => useListsStore.getState().byUrl[url]

describe('lists store', () => {
  beforeEach(() => useListsStore.setState(initialState, true))

  it('loads a list, then keeps a new version aside until it is accepted', () => {
    fetchTokenListPending({ url, requestId: '1' })
    expect(getList()).toEqual({ ...EMPTY, loadingRequestId: '1' })
    fetchTokenListFulfilled({ url, requestId: '1', tokenList: makeList(1) })
    expect(getList()).toEqual({ ...EMPTY, current: makeList(1) })

    fetchTokenListPending({ url, requestId: '2' })
    fetchTokenListFulfilled({ url, requestId: '2', tokenList: makeList(2) })
    expect(getList()).toEqual({ ...EMPTY, current: makeList(1), pendingUpdate: makeList(2) })
    acceptListUpdate(url)
    expect(getList()).toEqual({ ...EMPTY, current: makeList(2) })
    expect(() => acceptListUpdate(url)).toThrow()
  })

  it('ignores the answers of a request that is not the last one', () => {
    fetchTokenListPending({ url, requestId: '1' })
    fetchTokenListFulfilled({ url, requestId: '1', tokenList: makeList(1) })
    fetchTokenListPending({ url, requestId: '2' })
    fetchTokenListFulfilled({ url, requestId: 'old', tokenList: makeList(3) })
    fetchTokenListRejected({ url, requestId: 'old', errorMessage: 'failed' })
    expect(getList()).toEqual({ ...EMPTY, current: makeList(1), loadingRequestId: '2' })
  })

  it('records why a list could not be loaded', () => {
    fetchTokenListPending({ url, requestId: '1' })
    fetchTokenListRejected({ url, requestId: '1', errorMessage: 'failed' })
    expect(getList()).toEqual({ ...EMPTY, error: 'failed' })
  })

  it('enables a list once and removes it', () => {
    enableList(url)
    enableList(url)
    expect(useListsStore.getState().activeListUrls).toEqual([url])
    removeList(url)
    expect(useListsStore.getState().activeListUrls).toEqual([])
    expect(getList()).toBeUndefined()
  })

  it('drops the retired default lists and keeps those the user added', () => {
    useListsStore.setState({
      lastInitializedDefaultListOfLists: ['https://retired.example'],
      byUrl: { 'https://retired.example': EMPTY, [url]: EMPTY },
    })
    updateListsVersion()
    const { byUrl, lastInitializedDefaultListOfLists } = useListsStore.getState()
    expect(Object.keys(byUrl)).toEqual([url, ...DEFAULT_LIST_OF_LISTS])
    expect(lastInitializedDefaultListOfLists).toEqual(DEFAULT_LIST_OF_LISTS)
  })
})
