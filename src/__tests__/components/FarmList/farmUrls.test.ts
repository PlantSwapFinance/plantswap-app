import tokens from 'config/constants/tokens'
import { FarmConfig } from 'config/constants/types'
import { getFarmInfoUrl, getFarmTokenPath } from 'components/FarmList/farmUrls'

const lpAddress = '0x79268898de0f8c67ad73d9e33534d9874411aaaa'

const farm: FarmConfig = {
  pid: 12,
  lpSymbol: 'PLANT-CAKE LP V2',
  lpAddresses: { 56: lpAddress, 97: lpAddress },
  isTokenOnly: false,
  token: tokens.plant,
  quoteToken: tokens.cake,
}

const garden: FarmConfig = {
  pid: 10,
  lpSymbol: 'CAKE',
  lpAddresses: tokens.cake.address,
  isTokenOnly: true,
  token: tokens.cake,
  quoteToken: tokens.cake,
}

describe('getFarmTokenPath', () => {
  it('adds liquidity for the LP token of a farm', () => {
    expect(getFarmTokenPath(farm)).toMatch(/^\/add\/\w+\/\w+$/)
  })

  it('swaps for the token of a garden, which has no pair to add liquidity to', () => {
    expect(getFarmTokenPath(garden)).toMatch(/^\/swap\?outputCurrency=0x\w{40}$/)
  })
})

describe('getFarmInfoUrl', () => {
  it('looks up the pair of a farm and the token of a garden', () => {
    expect(getFarmInfoUrl(farm)).toBe(`https://plantswap.info/pool/${lpAddress}`)
    expect(getFarmInfoUrl(garden)).toMatch(/^https:\/\/pancakeswap\.info\/token\/0x/)
  })
})
