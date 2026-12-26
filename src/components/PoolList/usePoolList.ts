import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import useFarmViewAvailable from 'components/FarmView/useFarmViewAvailable'
import usePersistState from 'hooks/usePersistState'
import useViewMode from 'hooks/useViewMode'
import { PoolListAccessors, selectPools } from './selectPools'

const POOLS_PER_PAGE = 12

/**
 * The state of a page that lists pools: live or finished, staked only, search,
 * sort, view and how many are shown, which grows as the end of the list scrolls in.
 */
const usePoolList = <T extends { isFinished?: boolean }>(pools: T[], accessors: PoolListAccessors<T>) => {
  const { pathname } = useLocation()
  const { available: farmViewAvailable, markUnavailable: markFarmViewUnavailable } = useFarmViewAvailable()
  // The view on show is in the URL (?view=card, list or 3d); a 3D choice shows the cards where 3D is not on offer.
  const [viewMode, setViewMode] = useViewMode({
    localStorageKey: 'plant_pool_view',
    farmAvailable: farmViewAvailable,
  })
  const [stakedOnly, setStakedOnly] = usePersistState(false, { localStorageKey: 'plant_pool_staked' })
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOption, setSortOption] = useState('hot')
  const [visibleCount, setVisibleCount] = useState(POOLS_PER_PAGE)
  const loadMoreRef = useRef<HTMLDivElement>(null)

  const showFinished = pathname.includes('history')
  const selectedPools = selectPools(pools, { showFinished, stakedOnly, searchQuery, sortOption }, accessors)
  const hasMore = selectedPools.length > visibleCount

  // Observes again after each page: an observer only reports changes, so one that
  // stays in view on a tall screen would never ask for the next page.
  useEffect(() => {
    if (!hasMore) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisibleCount((count) => count + POOLS_PER_PAGE)
      },
      { threshold: 1 },
    )
    observer.observe(loadMoreRef.current)
    return () => observer.disconnect()
  }, [hasMore, visibleCount])

  // Stable, because the search box rebuilds its debounce when its handler changes.
  const handleSearchChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(event.target.value)
  }, [])

  return {
    visiblePools: selectedPools.slice(0, visibleCount),
    hasStakeInFinishedPools: pools.some((pool) => pool.isFinished && accessors.isStaked(pool)),
    showFinished,
    stakedOnly,
    setStakedOnly,
    handleSearchChange,
    setSortOption,
    viewMode,
    setViewMode,
    farmViewAvailable,
    markFarmViewUnavailable,
    loadMoreRef,
  }
}

export type PoolList<T extends { isFinished?: boolean }> = ReturnType<typeof usePoolList<T>>

export default usePoolList
