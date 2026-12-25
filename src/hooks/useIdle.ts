import { useEffect, useState } from 'react'

/** Loading three.js keeps the main thread busy, so let the page show its first quote before. */
const useIdle = (): boolean => {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    if (typeof window.requestIdleCallback !== 'function') {
      const timer = window.setTimeout(() => setIdle(true), 1000)
      return () => window.clearTimeout(timer)
    }
    const handle = window.requestIdleCallback(() => setIdle(true), { timeout: 3000 })
    return () => window.cancelIdleCallback(handle)
  }, [])
  return idle
}

export default useIdle
