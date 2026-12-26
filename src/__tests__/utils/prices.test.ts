import 'utils/sdkCompat'
import { ChainId, Pair, Route, Token, CurrencyAmount, Trade, TradeType } from '@pancakeswap/sdk'
import { computeTradePriceBreakdown } from 'utils/prices'

describe('prices', () => {
  const token1 = new Token(ChainId.BSC, '0x0000000000000000000000000000000000000001', 18, 'T1')
  const token2 = new Token(ChainId.BSC, '0x0000000000000000000000000000000000000002', 18, 'T2')
  const token3 = new Token(ChainId.BSC, '0x0000000000000000000000000000000000000003', 18, 'T3')

  const pair12 = new Pair(CurrencyAmount.fromRawAmount(token1, 10000n), CurrencyAmount.fromRawAmount(token2, 20000n))
  const pair23 = new Pair(CurrencyAmount.fromRawAmount(token2, 20000n), CurrencyAmount.fromRawAmount(token3, 30000n))

  describe('computeTradePriceBreakdown', () => {
    it('returns undefined for undefined', () => {
      expect(computeTradePriceBreakdown(undefined)).toEqual({
        priceImpactWithoutFee: undefined,
        realizedLPFee: undefined,
      })
    })

    it('correct realized lp fee for single hop', () => {
      expect(
        computeTradePriceBreakdown(
          new Trade(
            new Route([pair12], token1, token2),
            CurrencyAmount.fromRawAmount(token1, 1000n),
            TradeType.EXACT_INPUT,
          ),
        ).realizedLPFee,
      ).toEqual(CurrencyAmount.fromRawAmount(token1, 2n))
    })

    it('correct realized lp fee for double hop', () => {
      expect(
        computeTradePriceBreakdown(
          new Trade(
            new Route([pair12, pair23], token1, token3),
            CurrencyAmount.fromRawAmount(token1, 1000n),
            TradeType.EXACT_INPUT,
          ),
        ).realizedLPFee,
      ).toEqual(CurrencyAmount.fromRawAmount(token1, 4n))
    })
  })
})
