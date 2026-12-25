import BigNumber from 'bignumber.js'
import { ChainId, CurrencyAmount, Pair, Token } from '@pancakeswap/sdk'
import { getPositionShare } from 'components/Pond/pondModel'
import type { FarmLpPosition } from 'views/Pool/hooks/useFarmLpPositions'
import { CELL, getCardId, getCellPlace, getGrid, getPondPositions } from 'views/Pool/ponds/pondsModel'

const token = (digit: string, symbol: string) =>
  new Token(ChainId.BSC, `0x${digit.repeat(40)}` as `0x${string}`, 18, symbol)
const [A, B, C] = [token('1', 'A'), token('2', 'B'), token('3', 'C')]
const pairOf = (first: Token, second: Token) =>
  new Pair(CurrencyAmount.fromRawAmount(first, 100n), CurrencyAmount.fromRawAmount(second, 100n))
const farmOf = (lpAddress: string, staked: string, isSupportedPair = true) =>
  ({ lpAddress, stakedBalance: new BigNumber(staked), isSupportedPair }) as FarmLpPosition

describe('ponds of positions', () => {
  const pair = pairOf(A, B)
  const { address } = pair.liquidityToken
  const { address: other } = pairOf(B, C).liquidityToken
  const getTokens = (): [Token, Token] => [B, C]

  it('has one pond per pool, with what is staked in it', () => {
    const ponds = getPondPositions(
      [pair],
      [farmOf(address.toLowerCase(), '5e21'), farmOf(other, '7'), farmOf(other, '8')],
      getTokens,
    )
    expect(ponds).toEqual([
      { id: address, tokens: [A, B], staked: 5n * 10n ** 21n, list: 'wallet' },
      { id: other, tokens: [B, C], staked: 15n, list: 'farm' },
    ])
  })

  it('leaves LP tokens of an older exchange version to the list', () => {
    expect(getPondPositions([], [farmOf(other, '7', false)], getTokens)).toEqual([])
  })

  it('leads to the card of the position, however its address is written', () => {
    expect(getCardId({ id: '0xAb', list: 'farm' })).toBe(getCardId({ id: '0xaB', list: 'farm' }))
    expect(getCardId({ id: '0xab', list: 'farm' })).not.toBe(getCardId({ id: '0xab', list: 'wallet' }))
  })

  it('counts wallet and farm in the share', () => {
    expect(getPositionShare(20n, 30n, 200n)).toBe(0.25)
    expect(getPositionShare(0n, 30n, 200n)).toBe(0.15)
    expect(getPositionShare(0n, 0n, 200n)).toBe(0)
    expect(getPositionShare(300n, 0n, 200n)).toBe(1)
    expect(getPositionShare(undefined, 30n, 200n)).toBeUndefined()
    expect(getPositionShare(20n, 30n, undefined)).toBeUndefined()
    expect(getPositionShare(0n, 0n, 0n)).toBeUndefined()
  })
})

describe('the rows of ponds', () => {
  it('gives every pond a cell of its own, around the middle', () => {
    expect([1, 2, 3, 6].map(getGrid)).toEqual([
      { columns: 1, rows: 1 },
      { columns: 2, rows: 1 },
      { columns: 2, rows: 2 },
      { columns: 2, rows: 3 },
    ])
    const places = Array.from({ length: 6 }, (_, i) => getCellPlace(i, 6))
    expect(places[0]).toEqual({ right: -CELL.width / 2, up: CELL.height })
    expect(places[5]).toEqual({ right: CELL.width / 2, up: -CELL.height })
    expect(new Set(places.map(({ right, up }) => `${right},${up}`)).size).toBe(6)
    expect(getCellPlace(0, 1).right).toBeCloseTo(0)
  })
})
