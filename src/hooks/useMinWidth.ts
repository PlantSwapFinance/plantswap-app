import { useEffect, useState } from 'react'

const matches = (query: string): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches

/**
 * Whether the viewport is at least `minWidth` pixels wide. Unlike
 * `useMatchBreakpoints`, the answer is right on the first render, so nothing
 * meant for large screens is mounted (or downloaded) on a small one.
 */
const useMinWidth = (minWidth: number): boolean => {
  const query = `(min-width: ${minWidth}px)`
  const [isWide, setIsWide] = useState(() => matches(query))

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined
    const mediaQueryList = window.matchMedia(query)
    const update = () => setIsWide(mediaQueryList.matches)
    update()
    mediaQueryList.addEventListener('change', update)
    return () => mediaQueryList.removeEventListener('change', update)
  }, [query])

  return isWide
}

export default useMinWidth
