import { ChainId } from '@pancakeswap/sdk'
import { BASES_TO_CHECK_TRADES_AGAINST, BASES_TO_TRACK_LIQUIDITY_FOR } from 'config/constants'

const WBNB = '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c'

// WETH9 of the SDK is bridged ETH on BSC. With it in the place of WBNB, no trade was routed through a BNB pool.
describe('the tokens trades are routed through', () => {
  it('include wrapped BNB', () => {
    expect(BASES_TO_CHECK_TRADES_AGAINST[ChainId.BSC].map(({ address }) => address)).toContain(WBNB)
    expect(BASES_TO_TRACK_LIQUIDITY_FOR[ChainId.BSC].map(({ address }) => address)).toContain(WBNB)
  })

  it('has every token once', () => {
    const addresses = BASES_TO_CHECK_TRADES_AGAINST[ChainId.BSC].map(({ address }) => address)
    expect(new Set(addresses).size).toBe(addresses.length)
  })
})
