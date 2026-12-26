import { selectNfts } from 'components/Nft/selectNfts'
import { Nft, NftType } from 'config/constants/types'

const makeNft = (name: string, sortOrder: number, variationId: number): Nft => ({
  name,
  description: '',
  images: { lg: '', md: '', sm: '', ipfs: '' },
  sortOrder,
  identifier: name,
  type: NftType.GARDENERS,
  variationId,
})

const nfts = [makeNft('Casual farmer', 11, 1), makeNft('Tractor', 14, 4), makeNft('Active Lily', 2, 91)]
const isOwned = (nft: Nft) => nft.name === 'Tractor'
const names = (options: Partial<Parameters<typeof selectNfts>[1]> = {}) =>
  selectNfts(nfts, { isOwned, ...options }).map((nft) => nft.name)

describe('selectNfts', () => {
  it('shows every NFT, the hottest first, by default', () => {
    expect(names()).toEqual(['Active Lily', 'Casual farmer', 'Tractor'])
  })

  it('sorts by name, variation and identifier', () => {
    expect(names({ sort: 'name' })).toEqual(['Active Lily', 'Casual farmer', 'Tractor'])
    expect(names({ sort: 'variantId' })).toEqual(['Active Lily', 'Tractor', 'Casual farmer'])
    expect(names({ sort: 'identifier' })).toEqual(['Tractor', 'Casual farmer', 'Active Lily'])
  })

  it('splits the NFTs the wallet holds from the ones it misses', () => {
    expect(names({ ownership: 'owned' })).toEqual(['Tractor'])
    expect(names({ ownership: 'missing' })).toEqual(['Active Lily', 'Casual farmer'])
  })

  it('searches names whatever the case', () => {
    expect(names({ query: ' FARM ' })).toEqual(['Casual farmer'])
    expect(names({ query: 'nothing' })).toEqual([])
  })

  it('combines the filters', () => {
    expect(names({ auctionOnly: true })).toEqual(['Active Lily', 'Casual farmer'])
    expect(names({ auctionOnly: true, ownership: 'missing', query: 'lily' })).toEqual(['Active Lily'])
  })

  it('leaves the source list untouched', () => {
    names({ sort: 'variantId' })
    expect(nfts[0].name).toBe('Casual farmer')
  })
})
