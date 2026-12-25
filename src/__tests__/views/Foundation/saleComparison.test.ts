import { ChainId, CurrencyAmount, Pair, Percent, Token, Trade } from '@pancakeswap/sdk'
import { isTradeBetter } from 'utils/trades'
import { compareCosts, getDeal, getMarketCost, getRoutes, getSaleCost } from 'views/Foundation/Buy/comparison'
import { FIRST_READ_MS, GONE_AFTER_MS, STALE_AFTER_MS, getQuoteAge } from 'views/Foundation/Buy/quoteAge'

const token = (id: number) => new Token(ChainId.BSC, `0x${String(id).padStart(40, '0')}`, 18, `T${id}`)
const [BUSD, BNB, PLANT, USDT] = [1, 2, 3, 4].map(token)
const E18 = 10n ** 18n
const units = (value: number) => BigInt(Math.round(value * 1e6)) * 10n ** 12n
const pool = (a: Token, reserveA: number, b: Token, reserveB: number) =>
  new Pair(CurrencyAmount.fromRawAmount(a, units(reserveA)), CurrencyAmount.fromRawAmount(b, units(reserveB)))

// PLANT at about $0.00827 in a small pool, like the real one.
const pairs = [
  pool(BNB, 2, PLANT, 145_000),
  pool(BUSD, 600_000, BNB, 1_000),
  pool(USDT, 900_000, BNB, 1_502),
  pool(BUSD, 500_000, USDT, 499_000),
  pool(BUSD, 60, PLANT, 7_200),
]
const routes = getRoutes(pairs, BUSD, PLANT)
const STOCK = 15_246n * E18
const saleCostAt = (price: number) => (amount: bigint) => getSaleCost(units(price), 18, amount)
const averagePrice = (amount: bigint) => Number(getMarketCost(routes, amount)) / Number(amount)

describe('the market cost', () => {
  it.each([1, 40, 500, 2_000, 6_900, 15_000, 120_000])('is the quote of the swap page for %d PLANT', (amount) => {
    const out = CurrencyAmount.fromRawAmount(PLANT, units(amount))
    let best = null
    for (let maxHops = 1; maxHops <= 3; maxHops++) {
      const trade = Trade.bestTradeExactOut(pairs, BUSD, out, { maxHops, maxNumResults: 1 })[0] ?? null
      if (isTradeBetter(best, trade, new Percent(50n, 10000n))) best = trade
    }
    expect(getMarketCost(routes, units(amount))).toBe(best.inputAmount.quotient)
  })

  it('is unknown when no pool holds enough', () => {
    expect(getMarketCost(routes, 200_000n * E18)).toBeNull()
    expect(getMarketCost([], E18)).toBeNull()
  })

  it('can be kept to one pool, like the single hop setting', () => {
    expect(getRoutes(pairs, BUSD, PLANT, 1)).toHaveLength(1)
  })
})

describe('the comparison of two costs', () => {
  it('names the cheaper one and what it saves', () => {
    const sale = compareCosts(126n * E18, 140n * E18)
    expect(sale.winner).toBe('sale')
    expect(sale.difference).toBe(14n * E18)
    expect(sale.ratio).toBeCloseTo(0.1)

    const market = compareCosts(units(4.2), units(4.15))
    expect(market.winner).toBe('market')
    expect(market.ratio).toBeCloseTo(-0.0119, 4)
  })

  it('calls costs even when they are about equal', () => {
    expect(compareCosts(units(16.8), units(16.81)).winner).toBe('even')
    expect(compareCosts(units(16.81), units(16.8)).winner).toBe('even')
    expect(compareCosts(E18, E18)).toEqual({ winner: 'even', difference: 0n, ratio: 0 })
    expect(compareCosts(0n, 0n).winner).toBe('even')
  })
})

describe('the deal', () => {
  it('holds for any amount when the fixed price is below the market', () => {
    expect(getDeal(routes, saleCostAt(0.008), STOCK)).toEqual({ kind: 'always' })
  })

  it('starts at the break-even when the fixed price is a little above the market', () => {
    const price = 0.0084
    const deal = getDeal(routes, saleCostAt(price), STOCK)
    if (deal?.kind !== 'from') throw new Error('expected a break-even')
    const { breakEven } = deal
    expect(averagePrice(breakEven)).toBeCloseTo(price, 6)

    const winnerAt = (amount: bigint) => compareCosts(saleCostAt(price)(amount), getMarketCost(routes, amount)!).winner
    expect(winnerAt(breakEven)).toBe('even')
    expect(winnerAt(breakEven / 4n)).toBe('market')
    expect(winnerAt(breakEven * 3n)).toBe('sale')
  })

  it('does not exist when the fixed price is well above the market', () => {
    expect(getDeal(routes, saleCostAt(0.012), STOCK)).toEqual({ kind: 'never' })
  })

  it('moves with the prices', () => {
    const at = (price: number) => getDeal(routes, saleCostAt(price), STOCK)
    const [low, high] = [at(0.0084), at(0.0087)]
    if (low?.kind !== 'from' || high?.kind !== 'from') throw new Error('expected two break-evens')
    expect(high.breakEven > low.breakEven).toBe(true)
  })

  it('only counts amounts the buyer can take', () => {
    expect(getDeal(routes, saleCostAt(0.0087), STOCK)?.kind).toBe('from')
    expect(getDeal(routes, saleCostAt(0.0087), 100n * E18)?.kind).toBe('never')
    expect(getDeal(routes, saleCostAt(0.0087), 0n)).toBeNull()
  })

  it('goes to the sale when the pools cannot deliver the amount', () => {
    expect(getDeal(routes, saleCostAt(0.1), 1_000_000n * E18)?.kind).toBe('from')
  })

  it('is unknown without a market', () => {
    expect(getDeal([], saleCostAt(0.0084), STOCK)).toBeNull()
  })

  it('takes stablecoins with other decimals', () => {
    expect(getSaleCost(units(0.0084), 6, 1_000n * E18)).toBe(8_400_000n)
    expect(getSaleCost(units(0.0084), 18, 1_000n * E18)).toBe(units(8.4))
  })
})

describe('the age of a quote', () => {
  it('is loading, then gone, when the pools never answer', () => {
    expect(getQuoteAge(FIRST_READ_MS, 0, null)).toBe('loading')
    expect(getQuoteAge(FIRST_READ_MS + 1, 0, null)).toBe('gone')
  })

  it('goes from fresh to stale to gone', () => {
    expect(getQuoteAge(STALE_AFTER_MS, 0, 0)).toBe('fresh')
    expect(getQuoteAge(STALE_AFTER_MS + 1, 0, 0)).toBe('stale')
    expect(getQuoteAge(GONE_AFTER_MS + 1, 0, 0)).toBe('gone')
  })
})
