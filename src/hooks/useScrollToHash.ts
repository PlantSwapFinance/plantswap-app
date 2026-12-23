import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Scrolls to the element named in the URL hash once the calling view is on screen. The browser cannot do it:
 * the views load after the page, and router links do not trigger native anchor navigation.
 * With `resetOnNavigation`, opening the view without a hash starts at the top.
 */
const useScrollToHash = (resetOnNavigation = false) => {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
    } else if (resetOnNavigation) {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash, resetOnNavigation])
}

export default useScrollToHash
