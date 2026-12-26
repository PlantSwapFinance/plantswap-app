import BigNumber from 'bignumber.js'
import { ChainId } from '@pancakeswap/sdk'
import orderBy from 'lodash/orderBy'
import { Farm } from 'state/types'
import { FunnelEventParams } from 'utils/analytics'
import { getFarmApr } from 'utils/apr'
import isArchivedPid from 'utils/farmHelpers'
import { getBalanceAmount, getFullDisplayBalance } from 'utils/formatBalance'
import { latinise } from 'utils/latinise'
import { FarmListTab, FarmSortOption, FarmWithStakedValue } from './types'

export interface FarmPrices {
  plantPrice: BigNumber
  cakePrice: BigNumber
  blocksPerYear: number
}

export interface FarmSelection {
  /** True for the gardens (single tokens), false for the farms (LP pairs). */
  isTokenOnly: boolean
  tab: FarmListTab
  stakedOnly: boolean
  query: string
  sortOption: FarmSortOption
}

/** The tab a URL shows: `/farms`, `/farms/history` or `/farms/archived`. */
export const getTabFromPath = (pathname: string): FarmListTab => {
  if (pathname.includes('archived')) return 'archived'
  return pathname.includes('history') ? 'finished' : 'live'
}

const getFarmTab = (farm: Farm): FarmListTab => {
  if (isArchivedPid(farm.pid)) return 'archived'
  return farm.multiplier === '0X' ? 'finished' : 'live'
}

export const hasStake = (farm: Farm): boolean => new BigNumber(farm.userData?.stakedBalance ?? 0).isGreaterThan(0)

export const getFarmsOfTab = (farms: Farm[], isTokenOnly: boolean, tab: FarmListTab): Farm[] =>
  farms.filter((farm) => !!farm.isTokenOnly === isTokenOnly && getFarmTab(farm) === tab)

/** USD price of a farm's quote token, which for a garden is the staked token itself. */
export const getQuoteTokenPrice = ({ quoteToken }: Farm, cakePrice: BigNumber): BigNumber =>
  quoteToken.symbol === 'CAKE' ? cakePrice : new BigNumber(quoteToken.busdPrice ?? 0)

/** Adds the liquidity and the APRs. A farm that has not loaded yet is returned as it is. */
export const withYield = (
  farm: Farm,
  { plantPrice, cakePrice, blocksPerYear }: FarmPrices,
  isLive: boolean,
): FarmWithStakedValue => {
  if (!farm.lpTotalInQuoteToken || !farm.quoteToken.busdPrice) return farm

  const liquidity = new BigNumber(farm.lpTotalInQuoteToken).times(getQuoteTokenPrice(farm, cakePrice))
  const { plantRewardsApr, lpRewardsApr } = isLive
    ? getFarmApr(new BigNumber(farm.poolWeight), plantPrice, liquidity, farm.lpAddresses[ChainId.BSC], blocksPerYear)
    : { plantRewardsApr: 0, lpRewardsApr: 0 }

  return { ...farm, apr: plantRewardsApr, lpRewardsApr, liquidity }
}

// A farm that has not loaded has none of these yet: it counts as 0, since NaN breaks the order of the others.
const SORT_VALUES: Record<Exclude<FarmSortOption, 'hot'>, (farm: FarmWithStakedValue) => number> = {
  apr: (farm) => (farm.apr ?? 0) + (farm.lpRewardsApr ?? 0),
  multiplier: (farm) => (farm.multiplier ? Number(farm.multiplier.slice(0, -1)) : 0),
  earned: (farm) => Number(farm.userData?.earnings ?? 0),
  liquidity: (farm) => farm.liquidity?.toNumber() ?? 0,
}

/** Highest first. "Hot" is the order of the config. */
export const sortFarms = (farms: FarmWithStakedValue[], sortOption: FarmSortOption): FarmWithStakedValue[] =>
  sortOption === 'hot' ? farms : orderBy(farms, SORT_VALUES[sortOption], 'desc')

/** The farms a page lists, in order, for the tab, filters and sort chosen on it. */
export const selectFarms = (
  farms: Farm[],
  { isTokenOnly, tab, stakedOnly, query, sortOption }: FarmSelection,
  prices: FarmPrices,
): FarmWithStakedValue[] => {
  const needle = latinise(query.toLowerCase())
  const matching = getFarmsOfTab(farms, isTokenOnly, tab).filter(
    (farm) => (!stakedOnly || hasStake(farm)) && latinise(farm.lpSymbol.toLowerCase()).includes(needle),
  )
  return sortFarms(
    matching.map((farm) => withYield(farm, prices, tab === 'live')),
    sortOption,
  )
}

/** The APR every view shows, PLANT rewards and trading fees together. Null when there is none to show. */
export const getDisplayApr = ({ apr, lpRewardsApr }: FarmWithStakedValue): string | null =>
  apr ? (apr + (lpRewardsApr ?? 0)).toLocaleString('en-US', { maximumFractionDigits: 2 }) : null

/** In whole dollars. Null until it is known. */
export const formatLiquidity = ({ liquidity }: FarmWithStakedValue): string | null =>
  liquidity?.gt(0) ? `$${liquidity.toNumber().toLocaleString(undefined, { maximumFractionDigits: 0 })}` : null

/** "PLANT-BNB LP" -> "PLANT-BNB". Same label on the card, the table row and in the farm view. */
export const getLpLabel = (farm: Farm): string => (farm.lpSymbol ? farm.lpSymbol.split(' ')[0].toUpperCase() : '')

/** What identifies a farm in the funnel events of the approve and stake steps. */
export const getFunnelParams = ({
  pid,
  lpSymbol,
  isTokenOnly,
}: Pick<Farm, 'pid' | 'lpSymbol' | 'isTokenOnly'>): FunnelEventParams => ({
  funnel: isTokenOnly ? 'garden' : 'farm',
  farm_pid: pid,
  token_symbol: lpSymbol,
})

/** Three decimals, or as many as it takes for a dust stake not to read as 0. */
export const formatStakedBalance = (stakedBalance: BigNumber): string => {
  const amount = getBalanceAmount(stakedBalance)
  if (amount.gt(0) && amount.lt(0.0000001)) return amount.toFixed(10, BigNumber.ROUND_DOWN)
  if (amount.gt(0) && amount.lt(0.0001)) return getFullDisplayBalance(stakedBalance)
  return amount.toFixed(3, BigNumber.ROUND_DOWN)
}
