import BigNumber from 'bignumber.js'
import {
  FarmSelection,
  formatStakedBalance,
  getDisplayApr,
  getFarmsOfTab,
  getQuoteTokenPrice,
  getTabFromPath,
  hasStake,
  selectFarms,
  sortFarms,
  withYield,
} from 'components/FarmList/helpers'
import { FarmSortOption, FarmWithStakedValue } from 'components/FarmList/types'
import { Farm } from 'state/types'

const address = { 56: '0x79268898de0f8c67ad73d9e33534d9874411aaaa', 97: '' }

const farm = (pid: number, overrides: Partial<FarmWithStakedValue> = {}): FarmWithStakedValue =>
  ({
    pid,
    lpSymbol: `FARM${pid} LP`,
    lpAddresses: address,
    isTokenOnly: false,
    token: { symbol: 'PLANT', address },
    quoteToken: { symbol: 'wBNB', address, busdPrice: '600' },
    multiplier: '1X',
    poolWeight: '0.5',
    lpTotalInQuoteToken: '100',
    userData: { allowance: '0', tokenBalance: '0', stakedBalance: '0', earnings: '0' },
    ...overrides,
  }) as FarmWithStakedValue

const staked = { allowance: '1', tokenBalance: '0', stakedBalance: '5', earnings: '0' }
const pids = (farms: Farm[]) => farms.map(({ pid }) => pid)

const prices = { plantPrice: new BigNumber(0.01), cakePrice: new BigNumber(2), blocksPerYear: 1000 }

describe('getTabFromPath', () => {
  it('reads the tab from the route of either page', () => {
    expect(getTabFromPath('/farms')).toBe('live')
    expect(getTabFromPath('/gardens/history')).toBe('finished')
    expect(getTabFromPath('/farms/archived')).toBe('archived')
  })
})

describe('getFarmsOfTab', () => {
  const farms = [farm(1), farm(2, { multiplier: '0X' }), farm(3, { isTokenOnly: true }), farm(200)]

  it('keeps LP pairs and single tokens apart', () => {
    expect(pids(getFarmsOfTab(farms, false, 'live'))).toEqual([1])
    expect(pids(getFarmsOfTab(farms, true, 'live'))).toEqual([3])
  })

  it('splits the finished and the archived ones off', () => {
    expect(pids(getFarmsOfTab(farms, false, 'finished'))).toEqual([2])
    expect(pids(getFarmsOfTab(farms, false, 'archived'))).toEqual([200])
  })

  it('counts a farm whose multiplier has not loaded as live', () => {
    expect(pids(getFarmsOfTab([farm(1, { multiplier: undefined })], false, 'live'))).toEqual([1])
  })
})

describe('hasStake', () => {
  it('is false until the user data has loaded', () => {
    expect(hasStake(farm(1, { userData: undefined }))).toBe(false)
    expect(hasStake(farm(1, { userData: staked }))).toBe(true)
  })
})

describe('getQuoteTokenPrice', () => {
  it('is the price of the token a garden stakes', () => {
    const quoteToken = { symbol: 'PLANT', address, busdPrice: '0.0082' } as Farm['quoteToken']
    expect(getQuoteTokenPrice(farm(0, { quoteToken, isTokenOnly: true }), prices.cakePrice).toNumber()).toBe(0.0082)
  })

  it('is 0 until it has loaded', () => {
    const quoteToken = { symbol: 'PLANT', address } as Farm['quoteToken']
    expect(getQuoteTokenPrice(farm(0, { quoteToken }), prices.cakePrice).toNumber()).toBe(0)
  })
})

describe('withYield', () => {
  it('values the liquidity with the price of the quote token', () => {
    const result = withYield(farm(1), prices, true)
    expect(result.liquidity.toNumber()).toBe(60000)
    expect(result.apr).toBeGreaterThan(0)
  })

  it('takes the CAKE price from its own feed, for a pair and for the CAKE garden alike', () => {
    const quoteToken = { symbol: 'CAKE', address, busdPrice: '999' } as Farm['quoteToken']
    expect(withYield(farm(12, { quoteToken }), prices, true).liquidity.toNumber()).toBe(200)
    expect(withYield(farm(10, { quoteToken, isTokenOnly: true }), prices, true).liquidity.toNumber()).toBe(200)
  })

  it('gives a finished farm no APR', () => {
    expect(withYield(farm(1), prices, false)).toMatchObject({ apr: 0, lpRewardsApr: 0 })
  })

  it('leaves a farm that has not loaded as it is', () => {
    const loading = farm(1, { lpTotalInQuoteToken: undefined })
    expect(withYield(loading, prices, true)).toBe(loading)
  })
})

describe('sortFarms', () => {
  const farms = [
    farm(1), // not loaded: no APR, no liquidity
    farm(2, { apr: 5, lpRewardsApr: 1, multiplier: '10X', liquidity: new BigNumber(10) }),
    farm(3, { apr: 4, lpRewardsApr: 9, multiplier: '9X', liquidity: new BigNumber(900) }),
    farm(4, { apr: 20, lpRewardsApr: 0, multiplier: '0.5X', liquidity: new BigNumber(80) }),
  ]

  it.each<[FarmSortOption, number[]]>([
    ['hot', [1, 2, 3, 4]],
    ['apr', [4, 3, 2, 1]],
    ['multiplier', [2, 3, 1, 4]],
    ['liquidity', [3, 4, 2, 1]],
  ])('sorts by %s, with the farms that have not loaded counting as 0', (option, expected) => {
    expect(pids(sortFarms(farms, option))).toEqual(expected)
  })

  it('sorts by earnings', () => {
    const earning = (pid: number, earnings: string) => farm(pid, { userData: { ...staked, earnings } })
    expect(pids(sortFarms([earning(1, '9'), farm(2, { userData: undefined }), earning(3, '100')], 'earned'))).toEqual([
      3, 1, 2,
    ])
  })
})

describe('selectFarms', () => {
  const farms = [
    farm(1, { lpSymbol: 'PLANT-BNB LP' }),
    farm(2, { lpSymbol: 'PLANT-BUSD LP', userData: staked }),
    farm(3, { lpSymbol: 'CAKE', isTokenOnly: true }),
  ]
  const selection: FarmSelection = {
    isTokenOnly: false,
    tab: 'live',
    stakedOnly: false,
    query: '',
    sortOption: 'hot',
  }

  it('lists every farm of the tab by default', () => {
    expect(pids(selectFarms(farms, selection, prices))).toEqual([1, 2])
  })

  it('searches the symbol whatever the case', () => {
    expect(pids(selectFarms(farms, { ...selection, query: 'BuSd' }, prices))).toEqual([2])
  })

  it('narrows to the stakes of the wallet', () => {
    expect(pids(selectFarms(farms, { ...selection, stakedOnly: true }, prices))).toEqual([2])
  })
})

describe('getDisplayApr', () => {
  it('adds the trading fees to the rewards', () => {
    expect(getDisplayApr(farm(1, { apr: 1200.5, lpRewardsApr: 0.25 }))).toBe('1,200.75')
    expect(getDisplayApr(farm(1, { apr: 10 }))).toBe('10')
  })

  it('has nothing to show without rewards', () => {
    expect(getDisplayApr(farm(1, { apr: null, lpRewardsApr: 3 }))).toBeNull()
  })
})

describe('formatStakedBalance', () => {
  it.each([
    ['0', '0.000'],
    ['1234567800000000000', '1.234'],
    ['50000000000000', '0.00005'],
    ['1000000000', '0.0000000010'],
  ])('formats %s wei as %s', (wei, expected) => {
    expect(formatStakedBalance(new BigNumber(wei))).toBe(expected)
  })
})
