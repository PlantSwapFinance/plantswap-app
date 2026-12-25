import { useEffect, useState } from 'react'

/** Never keep the visitor waiting longer than this for an idle moment. */
const IDLE_TIMEOUT_MS = 2000

/** True once the page has loaded and the browser has nothing more urgent to do. */
const useIdleAfterLoad = (enabled: boolean): boolean => {
  const [idle, setIdle] = useState(false)

  useEffect(() => {
    if (!enabled || idle) return undefined
    let cancel = () => {}
    const schedule = () => {
      if (typeof window.requestIdleCallback === 'function') {
        const handle = window.requestIdleCallback(() => setIdle(true), { timeout: IDLE_TIMEOUT_MS })
        cancel = () => window.cancelIdleCallback(handle)
      } else {
        const handle = window.setTimeout(() => setIdle(true), 200)
        cancel = () => window.clearTimeout(handle)
      }
    }
    if (document.readyState === 'complete') schedule()
    else window.addEventListener('load', schedule, { once: true })
    return () => {
      window.removeEventListener('load', schedule)
      cancel()
    }
  }, [enabled, idle])

  return idle
}

export default useIdleAfterLoad
