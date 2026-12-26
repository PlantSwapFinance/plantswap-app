import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useLoadMore from 'hooks/useLoadMore'
import { useBlocksPerYear } from 'state/block/hooks'
import { useFarms, usePollFarmsData, usePriceCakeBusd, usePricePlantBusd } from 'state/farms/hooks'
import { getFarmsOfTab, getTabFromPath, hasStake, selectFarms } from './helpers'
import { FarmSortOption } from './types'

/** The state of the Farms and Gardens pages: the filters and sort chosen, and the farms they leave. */
const useFarmList = (isTokenOnly: boolean) => {
  const tab = getTabFromPath(useLocation().pathname)
  const isLive = tab === 'live'
  const { account } = useActiveWeb3React()
  const { data: farms, userDataLoaded } = useFarms()
  const plantPrice = usePricePlantBusd()
  const cakePrice = usePriceCakeBusd()
  const blocksPerYear = useBlocksPerYear()

  const [query, setQuery] = useState('')
  const [sortOption, setSortOption] = useState<FarmSortOption>('hot')
  // Only the wallet's own stakes matter in the farms that have ended.
  const [stakedOnly, setStakedOnly] = useState(!isLive)
  useEffect(() => {
    setStakedOnly(!isLive)
  }, [isLive])

  usePollFarmsData(tab === 'archived')

  const selected = selectFarms(
    farms,
    { isTokenOnly, tab, stakedOnly, query, sortOption },
    { plantPrice, cakePrice, blocksPerYear },
  )
  const { visibleCount, loadMoreRef } = useLoadMore(selected.length)

  return {
    farms: selected.slice(0, visibleCount),
    loadMoreRef,
    isLive,
    plantPrice,
    // With no wallet the balances are known to be 0; with one they show as loading until they have been read.
    userDataReady: !account || userDataLoaded,
    hasStakeInFinished: getFarmsOfTab(farms, isTokenOnly, 'finished').some(hasStake),
    stakedOnly,
    setStakedOnly,
    setQuery,
    setSortOption,
  }
}

export default useFarmList
