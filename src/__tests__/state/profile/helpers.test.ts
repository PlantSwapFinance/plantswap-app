import nfts from 'config/constants/nfts'
import { getAvatarUrl } from 'state/profile/helpers'

describe('getAvatarUrl', () => {
  it('links to the small image of the NFT', () => {
    expect(getAvatarUrl(nfts[0])).toBe(`https://plantswap.finance/images/nfts/${nfts[0].images.sm}`)
  })

  it.each([[undefined], [null]])('has no picture when the NFT is %p', (nft) => {
    expect(getAvatarUrl(nft)).toBeUndefined()
  })
})
