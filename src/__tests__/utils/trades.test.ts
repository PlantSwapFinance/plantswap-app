import { ChainId, CurrencyAmount, Pair, Route, Token, Trade, TradeType } from '@pancakeswap/sdk'
import { isTradeBetter } from 'utils/trades'

const [tokenIn, tokenOut, otherToken] = [1, 2, 3].map(
  (id) => new Token(ChainId.BSC, `0x000000000000000000000000000000000000000${id}`, 18, `T${id}`),
)

const makeTrade = (output: Token, reserveOut: bigint) => {
  const pair = new Pair(
    CurrencyAmount.fromRawAmount(tokenIn, 10n ** 9n),
    CurrencyAmount.fromRawAmount(output, reserveOut),
  )
  return new Trade(
    new Route([pair], tokenIn, output),
    CurrencyAmount.fromRawAmount(tokenIn, 1000n),
    TradeType.EXACT_INPUT,
  )
}

describe('isTradeBetter', () => {
  const worse = makeTrade(tokenOut, 10n ** 9n)
  const better = makeTrade(tokenOut, 2n * 10n ** 9n)

  it('tells whether the second trade has the better price', () => {
    expect(isTradeBetter(worse, better)).toBe(true)
    expect(isTradeBetter(better, worse)).toBe(false)
  })

  it('prefers a trade to none', () => {
    expect(isTradeBetter(null, worse)).toBe(true)
    expect(isTradeBetter(worse, undefined)).toBe(false)
    expect(isTradeBetter(null, null)).toBeUndefined()
  })

  it('refuses to compare trades to different tokens', () => {
    expect(() => isTradeBetter(worse, makeTrade(otherToken, 10n ** 9n))).toThrow('Trades are not comparable')
  })
})
