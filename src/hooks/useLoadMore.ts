import { RefObject, useEffect, useRef, useState } from 'react'

/**
 * Infinite scroll over a list of `total` items: how many to render, and the ref of the element
 * to put after them. One more page is added each time that element is reached.
 */
const useLoadMore = (
  total: number,
  pageSize = 12,
): { visibleCount: number; loadMoreRef: RefObject<HTMLDivElement | null> } => {
  const [visibleCount, setVisibleCount] = useState(pageSize)
  const loadMoreRef = useRef<HTMLDivElement>(null)
  const hasMore = visibleCount < total

  // Observes again after each page: an element still in view would otherwise not report itself a second time.
  useEffect(() => {
    if (!hasMore || !loadMoreRef.current) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisibleCount((count) => count + pageSize)
      },
      // The margin above counts an element scrolled past in one jump (End key, scrollbar) as reached.
      { rootMargin: '100000px 0px 0px 0px', threshold: 1 },
    )
    observer.observe(loadMoreRef.current)
    return () => observer.disconnect()
  }, [hasMore, visibleCount, pageSize])

  return { visibleCount, loadMoreRef }
}

export default useLoadMore
