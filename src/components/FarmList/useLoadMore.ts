import { RefObject, useEffect, useRef, useState } from 'react'

const PAGE_SIZE = 12

/**
 * Infinite scroll over a list of `total` items: how many to render, and the ref of the element
 * to put after them. One more page is added each time that element comes into view.
 */
const useLoadMore = (total: number): { visibleCount: number; loadMoreRef: RefObject<HTMLDivElement | null> } => {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const loadMoreRef = useRef<HTMLDivElement>(null)
  const hasMore = visibleCount < total

  // Observes again after each page: an element still in view would otherwise not report itself a second time.
  useEffect(() => {
    if (!hasMore) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisibleCount((count) => count + PAGE_SIZE)
      },
      { rootMargin: '0px', threshold: 1 },
    )
    observer.observe(loadMoreRef.current)
    return () => observer.disconnect()
  }, [hasMore, visibleCount])

  return { visibleCount, loadMoreRef }
}

export default useLoadMore
