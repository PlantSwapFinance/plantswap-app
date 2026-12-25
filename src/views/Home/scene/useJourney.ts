import { useCallback, useEffect, useState } from 'react'
import use3DCapability, { LITE_VIEWPORT_WIDTH } from 'hooks/use3DCapability'
import useMinWidth from 'hooks/useMinWidth'
import usePrefersReducedMotion from 'hooks/usePrefersReducedMotion'

/**
 * - `off`: this visitor gets the plain page and never downloads the journey.
 * - `pending`: the journey is coming. The page has its final size but still its own backgrounds.
 * - `on`: the scene is on screen, so the page lets it show through.
 * - `failed`: the scene gave up. The page takes its backgrounds back and keeps its size, so nothing jumps.
 */
export type JourneyStatus = 'off' | 'pending' | 'on' | 'failed'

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

/** Decides whether the home page gets its 3D journey, and when to load it. */
const useJourney = () => {
  const capability = use3DCapability()
  const isWideEnough = useMinWidth(LITE_VIEWPORT_WIDTH)
  const reducedMotion = usePrefersReducedMotion()
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  const available = capability !== 'off' && isWideEnough && !reducedMotion
  const idle = useIdleAfterLoad(available)

  // The scene is unmounted while unavailable, so it has to report again next time.
  useEffect(() => {
    if (!available) setReady(false)
  }, [available])

  const onReady = useCallback(() => setReady(true), [])
  const onFail = useCallback(() => setFailed(true), [])

  let status: JourneyStatus = 'off'
  if (available) {
    if (failed) status = 'failed'
    else status = ready ? 'on' : 'pending'
  }

  return { status, mounted: available && !failed && idle, onReady, onFail }
}

export default useJourney
