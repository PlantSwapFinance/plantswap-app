import orderBy from 'lodash/orderBy'
import { latinise } from 'utils/latinise'

export interface PoolListFilters {
  /** The finished pools instead of the live ones. */
  showFinished: boolean
  stakedOnly: boolean
  searchQuery: string
  sortOption: string
}

/** How a page reads its own kind of pool. */
export interface PoolListAccessors<T> {
  isStaked: (pool: T) => boolean
  /** The text a search looks in, such as the token symbols. */
  getSearchText: (pool: T) => string
  /** What each sort option ranks by, highest first. An option left out keeps the order the pools came in. */
  sortValues: Partial<Record<string, (pool: T) => number>>
}

/** The pools a list page shows for the filters chosen on it, in order. */
export const selectPools = <T extends { isFinished?: boolean }>(
  pools: T[],
  { showFinished, stakedOnly, searchQuery, sortOption }: PoolListFilters,
  { isStaked, getSearchText, sortValues }: PoolListAccessors<T>,
): T[] => {
  const query = latinise(searchQuery.trim().toLowerCase())
  const matching = pools.filter(
    (pool) =>
      Boolean(pool.isFinished) === showFinished &&
      (!stakedOnly || isStaked(pool)) &&
      latinise(getSearchText(pool).toLowerCase()).includes(query),
  )

  const getSortValue = sortValues[sortOption]
  if (!getSortValue) return matching

  return orderBy(
    matching,
    (pool) => {
      const value = getSortValue(pool)
      // orderBy puts NaN first when descending, which would show pools without data on top.
      return Number.isFinite(value) ? value : 0
    },
    'desc',
  )
}
