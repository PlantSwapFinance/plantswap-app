import { fetchWalletNfts, initialState, syncWalletNfts, useCollectiblesStore } from 'state/collectibles/store'

const ALICE = '0xa11ce'
const BOB = '0xb0b'

type WalletNfts = Record<string, number[]>

/** Reads that answer when the test says so. */
const createReads = () => {
  const reads: { account: string; answer: (data: WalletNfts) => void; fail: () => void }[] = []
  const read = (account: string) =>
    new Promise<WalletNfts>((resolve, reject) => {
      reads.push({ account, answer: resolve, fail: () => reject(new Error('offline')) })
    })
  return { reads, read }
}

const getState = () => useCollectiblesStore.getState()

describe('collectibles store', () => {
  beforeEach(() => syncWalletNfts(undefined))

  it('reads a wallet once for all the components that show it', async () => {
    const { reads, read } = createReads()
    const pending = [syncWalletNfts(ALICE, read), syncWalletNfts(ALICE, read)]
    expect(getState()).toMatchObject({ isLoading: true, isInitialized: false })
    reads[0].answer({ rose: [1, 2] })
    await Promise.all(pending)
    await syncWalletNfts(ALICE, read)

    expect(reads).toHaveLength(1)
    expect(getState()).toEqual({ isLoading: false, isInitialized: true, data: { rose: [1, 2] } })
  })

  it('reads again when the wallet changes, and ignores the late answer for the old one', async () => {
    const { reads, read } = createReads()
    const alice = syncWalletNfts(ALICE, read)
    const bob = syncWalletNfts(BOB, read)
    reads[1].answer({ tulip: [9] })
    await bob
    reads[0].answer({ rose: [1] })
    await alice

    expect(reads.map(({ account }) => account)).toEqual([ALICE, BOB])
    expect(getState().data).toEqual({ tulip: [9] })
  })

  it('hides the NFTs of the previous wallet while the new one loads', async () => {
    const { reads, read } = createReads()
    const alice = syncWalletNfts(ALICE, read)
    reads[0].answer({ rose: [1] })
    await alice

    syncWalletNfts(BOB, read)
    expect(getState()).toEqual(initialState)
  })

  it('keeps the NFTs on screen while the same wallet is read again', async () => {
    const { reads, read } = createReads()
    const first = syncWalletNfts(ALICE, read)
    reads[0].answer({ rose: [1] })
    await first

    const refresh = fetchWalletNfts(ALICE, read)
    expect(getState()).toEqual({ isLoading: true, isInitialized: true, data: { rose: [1] } })
    reads[1].answer({})
    await refresh
    expect(getState().data).toEqual({})
  })

  it('forgets the NFTs when the wallet disconnects', async () => {
    const { reads, read } = createReads()
    const alice = syncWalletNfts(ALICE, read)
    reads[0].answer({ rose: [1] })
    await alice
    await syncWalletNfts(undefined)
    expect(getState()).toEqual(initialState)
  })
})
