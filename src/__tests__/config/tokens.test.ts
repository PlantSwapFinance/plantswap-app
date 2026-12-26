import { isAddress } from 'ethers'
import chunk from 'lodash/chunk'
import erc20ABI from 'config/abi/erc20.json'
import tokens from 'config/constants/tokens'
import { Token } from 'config/constants/types'
import multicall from 'utils/multicall'
import { describeNetwork } from '../helpers/network'

// BNB is not a BEP-20 token.
const bep20Tokens = Object.entries<Token>(tokens).filter(([, token]) => token.symbol.toLowerCase() !== 'bnb')

describe('Config tokens', () => {
  it.each(bep20Tokens)('Token %s has a valid address and decimals', (_key, token) => {
    expect(isAddress(token.address[56])).toBe(true)
    expect(Number.isInteger(token.decimals)).toBe(true)
  })
})

describeNetwork('Config tokens on chain', () => {
  it('have the symbol and the decimals of their contract', async () => {
    const mismatches: string[] = []
    // TREE is planned: it holds the place of its contract with the one of PLANT.
    const issued = bep20Tokens.filter(([key]) => key !== 'tree')
    for (const batch of chunk(issued, 50)) {
      const results = await multicall(
        erc20ABI,
        batch.flatMap(([, token]) => [
          { address: token.address[56], name: 'symbol' },
          { address: token.address[56], name: 'decimals' },
        ]),
      )
      batch.forEach(([key, token], index) => {
        const symbol: string = results[index * 2][0]
        const decimals = Number(results[index * 2 + 1][0])
        if (symbol.toLowerCase() !== token.symbol.toLowerCase() || decimals !== token.decimals) {
          mismatches.push(`${key}: ${token.symbol}/${token.decimals}, on chain ${symbol}/${decimals}`)
        }
      })
    }
    expect(mismatches).toEqual([])
  }, 60000)
})
