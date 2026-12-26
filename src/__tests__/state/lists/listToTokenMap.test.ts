import { ChainId } from '@pancakeswap/sdk'
import { TokenList } from '@uniswap/token-lists'
import { listToTokenMap } from 'state/lists/hooks'

const PLANT = '0x58BA5Bd8872ec18BD360a9592149daed2fC57c69'

const makeList = (tokens: Partial<TokenList['tokens'][number]>[]): TokenList => ({
  name: 'Test',
  timestamp: '2026-01-01T00:00:00Z',
  version: { major: 1, minor: 0, patch: 0 },
  tags: { green: { name: 'Green', description: 'Is a plant' } },
  tokens: tokens.map((token) => ({
    chainId: ChainId.BSC,
    address: PLANT,
    symbol: 'PLANT',
    name: 'Plant',
    decimals: 18,
    ...token,
  })),
})

describe('listToTokenMap', () => {
  it('maps the tokens by chain and address, with the tags the list describes', () => {
    const list = makeList([{ tags: ['green', 'unknown'] }])
    const { token, list: tokenList } = listToTokenMap(list)[ChainId.BSC][PLANT]
    expect(token.symbol).toBe('PLANT')
    expect(token.tags).toEqual([{ id: 'green', name: 'Green', description: 'Is a plant' }])
    expect(tokenList).toBe(list)
  })

  it('keeps the BSC tokens of a list that has other chains too', () => {
    const map = listToTokenMap(makeList([{ chainId: ChainId.ETHEREUM }, {}]))
    expect(Object.keys(map[ChainId.BSC])).toEqual([PLANT])
    expect(Object.keys(map)).toEqual([String(ChainId.BSC), String(ChainId.BSC_TESTNET)])
  })

  it('refuses a list with the same token twice', () => {
    expect(() => listToTokenMap(makeList([{}, {}]))).toThrow('Duplicate tokens.')
  })
})
