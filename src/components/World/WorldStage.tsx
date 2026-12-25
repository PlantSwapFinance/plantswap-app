import React, { lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import styled from 'styled-components'
import { Scene3DBoundary } from 'components/Scene3D'
import useIdleAfterLoad from 'hooks/useIdleAfterLoad'
import useTheme from 'hooks/useTheme'
import useJourneyAvailable from 'views/Home/scene/useJourneyAvailable'
import { isWorldFlagOn } from './flag'
import { createFlightPlan } from './flight'
import { getPlace } from './places'
import { useWorldStore } from './store'

// three.js and the valley load once the first page with a place in it is idle.
const WorldScene = lazy(() => import('./WorldScene'))

const Stage = styled.div`
  position: relative;
  /* Keeps the canvas, at z-index -1, behind the page and in front of the body. */
  isolation: isolate;
`

/** Cuts the canvas to the page's opening. "clip" and not "hidden", which would break the sticky canvas. */
const Track = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  z-index: -1;
  overflow: clip;
  pointer-events: none;

  * {
    pointer-events: none !important;
  }
`

/** For the home page and others the valley fills: it stays while they scroll. Sticky, as the menu shell's transform rules out `position: fixed`. */
const STICKY_BOX: React.CSSProperties = { position: 'sticky', top: 0, height: '100vh' }
/** In a header the valley scrolls away with the opening, which stops its render loop. */
const PAGE_BOX: React.CSSProperties = { position: 'relative', height: '100vh' }

/** How long a page may take to show its opening. Without one by then (a 404, say) it gets no valley. */
const OPENING_WAIT_MS = 1500

const SKIP_EVENTS = ['pointerdown', 'wheel', 'keydown', 'touchstart'] as const

/** Follows the opening's place in the stage. Without an opening, the first screen. */
const useOpeningBox = (stage: React.RefObject<HTMLElement | null>) => {
  const opening = useWorldStore((state) => state.opening)
  const [box, setBox] = useState<{ top: number; height: number } | null>(null)

  useLayoutEffect(() => {
    const frame = stage.current
    if (!opening || !frame) {
      setBox(null)
      return undefined
    }
    const measure = () => {
      const rect = opening.getBoundingClientRect()
      const top = Math.round(rect.top - frame.getBoundingClientRect().top)
      const height = Math.round(rect.height)
      setBox((current) => (current?.top === top && current.height === height ? current : { top, height }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(opening)
    // A banner above the opening moves it without resizing it.
    observer.observe(frame)
    return () => observer.disconnect()
  }, [opening, stage])

  return box
}

/** False once a page has gone without an opening for too long. */
const useOpeningExpected = (pathname: string): boolean => {
  const opening = useWorldStore((state) => state.opening)
  const [givenUp, setGivenUp] = useState<string | null>(null)

  useEffect(() => {
    if (opening) {
      setGivenUp(null)
      return undefined
    }
    const timer = window.setTimeout(() => setGivenUp(pathname), OPENING_WAIT_MS)
    return () => window.clearTimeout(timer)
  }, [opening, pathname])

  return opening !== null || givenUp !== pathname
}

const ActiveStage: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation()
  const { theme } = useTheme()
  const place = getPlace(pathname)
  const stage = useRef<HTMLDivElement>(null)
  const box = useOpeningBox(stage)
  const shown = useOpeningExpected(pathname) && place !== null

  const available = useJourneyAvailable()
  const failed = useWorldStore((state) => state.failed)
  const [visited, setVisited] = useState(place !== null)
  const idle = useIdleAfterLoad(available && visited)
  const mounted = available && !failed && idle

  const plan = useMemo(createFlightPlan, [])
  const fillsScreen = !box || box.height > window.innerHeight * 0.85
  const previousPlace = useRef(place)

  useLayoutEffect(() => {
    useWorldStore.setState({ available })
    // The canvas is unmounted while unavailable, so it has to report again next time.
    if (!available) useWorldStore.setState({ ready: false })
    return () => useWorldStore.setState({ available: false, ready: false })
  }, [available])

  // A layout effect, so no frame is drawn for the new page from the old place.
  useLayoutEffect(() => {
    if (place) {
      setVisited(true)
      const cameFrom = previousPlace.current
      plan.goTo(place, cameFrom !== null && cameFrom !== place)
    }
    previousPlace.current = place
  }, [place, plan])

  // The flight never takes input: it only gives way to it.
  useEffect(() => {
    const options = { capture: true, passive: true }
    SKIP_EVENTS.forEach((type) => window.addEventListener(type, plan.skip, options))
    return () => SKIP_EVENTS.forEach((type) => window.removeEventListener(type, plan.skip, options))
  }, [plan])

  const onReady = useCallback(() => useWorldStore.setState({ ready: true }), [])
  const onFail = useCallback(() => useWorldStore.setState({ failed: true }), [])

  return (
    <Stage ref={stage}>
      {mounted && (
        <Track
          aria-hidden="true"
          style={{
            top: box?.top ?? 0,
            height: box?.height ?? '100vh',
            visibility: shown ? 'visible' : 'hidden',
          }}
        >
          <Scene3DBoundary fallback={null} onFail={onFail} style={fillsScreen ? STICKY_BOX : PAGE_BOX}>
            <WorldScene
              isDark={theme.isDark}
              plan={plan}
              openingHeight={place !== 'home' && box ? box.height : null}
              place={place}
              paused={!shown}
              onReady={onReady}
            />
          </Scene3DBoundary>
        </Track>
      )}
      {children}
    </Stage>
  )
}

/**
 * One 3D valley above the router, whose canvas stays alive while pages come
 * and go. On a device that turned it off with `?world=0`, this renders its
 * children and nothing else.
 */
const WorldStage: React.FC<{ children: React.ReactNode }> = ({ children }) =>
  isWorldFlagOn() ? <ActiveStage>{children}</ActiveStage> : <>{children}</>

export default WorldStage
