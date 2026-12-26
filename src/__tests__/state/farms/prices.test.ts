import { farmsConfig } from 'config/constants'
import fetchFarmsPrices from 'state/farms/fetchFarmsPrices'
import { getLpAmounts, getTokenOnlyAmounts } from 'state/farms/fetchPublicFarmData'
import { Farm } from 'state/types'

const units = (amount: number) => BigInt(amount) * 10n ** 18n
const farm = (pid: number) => farmsConfig.find((config) => config.pid === pid)

/** A pair that holds these amounts, of which half of the LP tokens is staked. */
const pair = (pid: number, tokenAmount: number, quoteTokenAmount: number) => ({
  ...farm(pid),
  ...getLpAmounts([[units(tokenAmount)], [units(quoteTokenAmount)], [units(50)], [units(100)], [18n], [18n]]),
})

/** A single token garden with this much staked. */
const garden = (pid: number, staked: number) => ({ ...farm(pid), ...getTokenOnlyAmounts([[units(staked)], [18n]]) })

const getPrices = async () => {
  const farms: Farm[] = await fetchFarmsPrices([
    garden(0, 1234),
    pair(28, 60000, 100), // BNB at $600
    pair(4, 1200000, 10), // PLANT at 1/120000 BNB: $0.005
    pair(5, 100000, 500), // PLANT at $0.005
    garden(7, 4321),
    garden(9, 777),
    pair(29, 1000, 5), // CAKE at 0.005 BNB: $3
    pair(12, 60000, 100), // PLANT at 1/600 CAKE: $0.005
    garden(10, 99),
  ] as unknown as Farm[])
  return new Map(farms.map(({ pid, token, quoteToken }) => [pid, [token.busdPrice, quoteToken.busdPrice].map(Number)]))
}

describe('farm prices', () => {
  it('prices the token of a single token garden, however much is staked', async () => {
    const prices = await getPrices()
    expect(prices.get(7)).toEqual([1, 1]) // BUSD
    expect(prices.get(9)).toEqual([1, 1]) // USDC
    expect(prices.get(0).map((price) => price.toFixed(6))).toEqual(['0.005000', '0.005000']) // PLANT
  })

  it('prices the tokens of the pairs from their reserves', async () => {
    const prices = await getPrices()
    expect(prices.get(4).map((price) => price.toFixed(6))).toEqual(['0.005000', '600.000000'])
    expect(prices.get(5).map((price) => price.toFixed(6))).toEqual(['0.005000', '1.000000'])
  })

  it('prices what is quoted in CAKE from the CAKE-BNB pair', async () => {
    const prices = await getPrices()
    expect(prices.get(29).map((price) => price.toFixed(6))).toEqual(['3.000000', '600.000000'])
    expect(prices.get(12).map((price) => price.toFixed(6))).toEqual(['0.005000', '3.000000'])
    expect(prices.get(10)).toEqual([3, 3])
  })

  it('leaves a price it cannot work out at 0, and still prices the other farms', async () => {
    const [bnb, unread, plantBusd] = await fetchFarmsPrices([
      pair(28, 60000, 100),
      farm(4),
      pair(5, 100000, 500),
    ] as Farm[])
    expect(Number(bnb.quoteToken.busdPrice)).toBeCloseTo(600)
    expect(unread.token.busdPrice).toBe('0')
    expect(plantBusd.token.busdPrice).toBe('0.005')
  })
})

describe('farm amounts', () => {
  it('counts the staked share of a pair, twice its quote token', () => {
    expect(pair(5, 100000, 500)).toMatchObject({
      tokenAmountTotal: '100000',
      quoteTokenAmountTotal: '500',
      tokenAmountMc: '50000',
      quoteTokenAmountMc: '250',
      lpTotalInQuoteToken: '500',
      tokenPriceVsQuote: '0.005',
    })
  })

  it('takes the decimals of each token, and copes with an empty pair', () => {
    expect(getLpAmounts([[1500000n], [units(3)], [0n], [0n], [6n], [18n]])).toMatchObject({
      tokenAmountTotal: '1.5',
      tokenPriceVsQuote: '2',
      lpTotalInQuoteToken: '0',
    })
  })
})
