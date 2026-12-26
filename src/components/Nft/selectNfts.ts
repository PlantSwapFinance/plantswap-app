import orderBy from 'lodash/orderBy'
import { Nft } from 'config/constants/types'
import { latinise } from 'utils/latinise'

/** The page an NFT is shown on. The market adds what is for sale, collectibles add what can be claimed. */
export type NftVariant = 'collectibles' | 'market'

export type NftSort = 'hot' | 'name' | 'variantId' | 'identifier'

export type NftOwnership = 'all' | 'owned' | 'missing'

/** What a card or a table row needs to know about one NFT. */
export interface NftItemProps {
  nft: Nft
  /** Ids of the tokens of this NFT held by the wallet. */
  tokenIds?: number[]
  isProfilePic: boolean
  variant: NftVariant
  /** Reads the wallet again after a claim or a transfer. */
  refresh: () => void
}

/** Stand-in until the market reads its listings from the contract. */
export const isOnAuction = (nft: Nft): boolean => nft.variationId % 2 === 1

const sorters: Record<NftSort, (nfts: Nft[]) => Nft[]> = {
  hot: (nfts) => orderBy(nfts, 'sortOrder', 'asc'),
  name: (nfts) => orderBy(nfts, 'name', 'asc'),
  variantId: (nfts) => orderBy(nfts, 'variationId', 'desc'),
  identifier: (nfts) => orderBy(nfts, 'identifier', 'desc'),
}

const normalize = (text: string) => latinise(text.trim().toLowerCase())

interface NftSelection {
  isOwned: (nft: Nft) => boolean
  ownership?: NftOwnership
  auctionOnly?: boolean
  query?: string
  sort?: NftSort
}

/** The NFTs that match the filters of the list, in the chosen order. */
export const selectNfts = (
  nfts: Nft[],
  { isOwned, ownership = 'all', auctionOnly = false, query = '', sort = 'hot' }: NftSelection,
): Nft[] => {
  const search = normalize(query)

  const matches = nfts.filter(
    (nft) =>
      (ownership === 'all' || isOwned(nft) === (ownership === 'owned')) &&
      (!auctionOnly || isOnAuction(nft)) &&
      normalize(nft.name).includes(search),
  )

  return sorters[sort](matches)
}
