import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { CollectiblesState } from 'state/types'
import { nftSources } from 'config/constants/nfts'
import { NftType } from 'config/constants/types'
import { getAddress } from 'utils/addressHelpers'
import { getErc721Contract } from 'utils/contractHelpers'
import { getNftByTokenId } from 'utils/collectibles'

export const initialState: CollectiblesState = {
  isInitialized: false,
  isLoading: true,
  data: {},
}

export const useCollectiblesStore = create<CollectiblesState>()(devtools(() => initialState, { name: 'collectibles' }))

type NftSourceItem = [number, string]

/** Reads every NFT the account owns, from each registered source, as token ids by NFT identifier. */
const readWalletNfts = async (account: string): Promise<CollectiblesState['data']> => {
  const nftSourcePromises = Object.keys(nftSources).map(async (nftSourceType) => {
    const { address: addressObj } = nftSources[nftSourceType as NftType]
    const address = getAddress(addressObj)
    const contract = getErc721Contract(address)

    const getTokenIdAndData = async (index: number): Promise<NftSourceItem | null> => {
      try {
        const tokenIdBn: bigint = await contract.tokenOfOwnerByIndex(account, index)
        const tokenId = Number(tokenIdBn)
        const walletNft = await getNftByTokenId(address, tokenId)
        return walletNft?.identifier ? [tokenId, walletNft.identifier] : null
      } catch (error) {
        console.error('getTokenIdAndData', error)
        return null
      }
    }

    try {
      const balanceOf = Number((await contract.balanceOf(account)) as bigint)
      return await Promise.all(Array.from({ length: balanceOf }, (_, index) => getTokenIdAndData(index)))
    } catch (error) {
      console.error('Failed to fetch NFTs for source', nftSourceType, error)
      return []
    }
  })

  const items = (await Promise.all(nftSourcePromises)).flat().filter(Boolean)

  return items.reduce<CollectiblesState['data']>((accum, [tokenId, identifier]) => {
    return { ...accum, [identifier]: [...(accum[identifier] ?? []), tokenId] }
  }, {})
}

/** The wallet whose NFTs are in the store or on their way to it. */
let currentAccount: string | undefined
let lastRequest = 0

/** Reads the NFTs of the account again, for example after a transfer. */
export const fetchWalletNfts = async (account: string, readNfts = readWalletNfts): Promise<void> => {
  lastRequest += 1
  const request = lastRequest

  if (!account) {
    currentAccount = undefined
    useCollectiblesStore.setState(
      { isLoading: false, isInitialized: true, data: {} },
      false,
      'collectibles/fetchWalletNfts/skipped',
    )
    return
  }

  // Never show the NFTs of the previous wallet as those of this one
  const isNewAccount = account !== currentAccount
  currentAccount = account
  useCollectiblesStore.setState(
    isNewAccount ? initialState : { isLoading: true },
    false,
    'collectibles/fetchWalletNfts/pending',
  )

  try {
    const data = await readNfts(account)
    // The wallet changed, or a later request will have the fresher answer
    if (request !== lastRequest) return
    useCollectiblesStore.setState(
      { isLoading: false, isInitialized: true, data },
      false,
      'collectibles/fetchWalletNfts/fulfilled',
    )
  } catch (error) {
    console.error('Failed to fetch wallet NFTs', error)
    if (request !== lastRequest) return
    useCollectiblesStore.setState(
      { isLoading: false, isInitialized: true },
      false,
      'collectibles/fetchWalletNfts/rejected',
    )
  }
}

/**
 * Makes the store follow the connected wallet. Many components ask for it at once, so nothing happens
 * when the NFTs of the account are already there or on their way.
 */
export const syncWalletNfts = async (account?: string, readNfts = readWalletNfts): Promise<void> => {
  if (account === currentAccount) return
  if (account) {
    await fetchWalletNfts(account, readNfts)
    return
  }
  currentAccount = undefined
  lastRequest += 1
  useCollectiblesStore.setState(initialState, false, 'collectibles/disconnected')
}
