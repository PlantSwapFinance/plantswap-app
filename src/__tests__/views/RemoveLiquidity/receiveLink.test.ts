import { ChainId, WNATIVE } from '@pancakeswap/sdk'
import { Ether } from 'constants/ether'
import { ETH, PLANT } from 'config/constants/tokens'
import isWrappedNative from 'utils/isWrappedNative'
import { getReceiveLink } from 'views/RemoveLiquidity/receiveLink'

const WBNB_ADDRESS = '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c'
const wbnb = WNATIVE[ChainId.BSC]
const plant = PLANT[ChainId.BSC]

describe('the link to receive the other form of BNB', () => {
  it('leads from BNB to WBNB, on either side', () => {
    expect(getReceiveLink(Ether, plant, ChainId.BSC)).toEqual({
      receives: 'WBNB',
      to: `/remove/${WBNB_ADDRESS}/${plant.address}`,
    })
    expect(getReceiveLink(plant, Ether, ChainId.BSC)).toEqual({
      receives: 'WBNB',
      to: `/remove/${plant.address}/${WBNB_ADDRESS}`,
    })
  })

  it('leads from WBNB to BNB, on either side', () => {
    expect(getReceiveLink(wbnb, plant, ChainId.BSC)).toEqual({ receives: 'BNB', to: `/remove/BNB/${plant.address}` })
    expect(getReceiveLink(plant, wbnb, ChainId.BSC)).toEqual({ receives: 'BNB', to: `/remove/${plant.address}/BNB` })
  })

  it('keeps bridged ETH as it is', () => {
    expect(getReceiveLink(ETH, wbnb, ChainId.BSC)?.to).toBe(`/remove/${ETH.address}/BNB`)
    expect(getReceiveLink(ETH, Ether, ChainId.BSC)?.to).toBe(`/remove/${ETH.address}/${WBNB_ADDRESS}`)
  })

  it('is absent for a pool without BNB, or before the tokens are known', () => {
    expect(getReceiveLink(ETH, plant, ChainId.BSC)).toBeUndefined()
    expect(getReceiveLink(undefined, wbnb, ChainId.BSC)).toBeUndefined()
    expect(getReceiveLink(plant, wbnb, undefined)).toBeUndefined()
  })
})

describe('isWrappedNative', () => {
  it('is true for WBNB only', () => {
    expect(isWrappedNative(wbnb, ChainId.BSC)).toBe(true)
    expect(isWrappedNative(ETH, ChainId.BSC)).toBe(false)
    expect(isWrappedNative(Ether, ChainId.BSC)).toBe(false)
    expect(isWrappedNative(undefined, ChainId.BSC)).toBe(false)
  })
})
