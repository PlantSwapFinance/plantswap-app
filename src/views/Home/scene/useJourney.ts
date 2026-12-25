import { useCallback, useEffect, useState } from 'react'
import { isWorldFlagOn, useWorldStore } from 'components/World'
import useIdleAfterLoad from 'hooks/useIdleAfterLoad'
import useJourneyAvailable from './useJourneyAvailable'

/**
 * - `off`: this visitor gets the plain page and never downloads the journey.
 * - `pending`: the journey is coming. The page has its final size but still its own backgrounds.
 * - `on`: the scene is on screen, so the page lets it show through.
 * - `failed`: the scene gave up. The page takes its backgrounds back and keeps its size, so nothing jumps.
 */
export type JourneyStatus = 'off' | 'pending' | 'on' | 'failed'

/** Decides whether the home page gets its 3D journey, and when to load it. */
const useJourney = () => {
  const available = useJourneyAvailable()
  // In the one world prototype the canvas lives above the router, and this page only shows it.
  const inWorld = isWorldFlagOn()
  const worldReady = useWorldStore((state) => state.ready)
  const worldFailed = useWorldStore((state) => state.failed)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  const idle = useIdleAfterLoad(available && !inWorld)

  // The scene is unmounted while unavailable, so it has to report again next time.
  useEffect(() => {
    if (!available) setReady(false)
  }, [available])

  const onReady = useCallback(() => setReady(true), [])
  const onFail = useCallback(() => setFailed(true), [])

  let status: JourneyStatus = 'off'
  if (available) {
    if (inWorld ? worldFailed : failed) status = 'failed'
    else status = (inWorld ? worldReady : ready) ? 'on' : 'pending'
  }

  return { status, mounted: !inWorld && available && !failed && idle, onReady, onFail }
}

export default useJourney
