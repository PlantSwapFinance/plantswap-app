import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import use3DCapability from 'hooks/use3DCapability'
import { Scene3DBoundaryContext, Scene3DBoundaryContextValue } from './context'

/** Start loading a scene this far before its box scrolls into view. */
const PRELOAD_MARGIN = '200px'

interface ErrorBoundaryProps {
  fallback: React.ReactNode
  onError: (error: Error) => void
  children: React.ReactNode
}

class SceneErrorBoundary extends React.Component<ErrorBoundaryProps, { failed: boolean }> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error) {
    console.warn('3D scene failed to render, showing its fallback instead.', error)
    this.props.onError(error)
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export interface Scene3DBoundaryProps {
  /**
   * Static stand-in (usually an image). Shown while the scene loads and
   * whenever 3D cannot or should not run. It should fill the box.
   */
  fallback: React.ReactNode
  /** A `React.lazy` component whose module renders a `<Scene3D>`. */
  children: React.ReactNode
  /** Size the box here. The fallback and the canvas share it, so swapping them never shifts layout. */
  style?: React.CSSProperties
  className?: string
  /**
   * Called once the scene has given way to the fallback for good (it threw,
   * the GL context was lost, the frame rate stayed too low). Lets the page
   * replace the whole box, for instance with another view of the same data.
   */
  onFail?: (reason: string) => void
}

/**
 * Wraps a lazily loaded 3D scene. It decides whether the scene may run at
 * all, loads it only when it is about to scroll into view, and shows
 * `fallback` in every other case: 3D turned off in settings, no WebGL2,
 * data saver, the chunk or a model failing to load, a lost GL context, or a
 * frame rate that stays too low.
 *
 * This module must not import three.js or @react-three/*. Keep those behind
 * the lazy child so they stay out of first-load chunks:
 *
 *   const CoinScene = React.lazy(() => import('./CoinScene'))
 *
 *   <Scene3DBoundary fallback={<img src="/coin.png" alt="PLANT token" />} style={{ height: 200 }}>
 *     <CoinScene />
 *   </Scene3DBoundary>
 */
const Scene3DBoundary: React.FC<Scene3DBoundaryProps> = ({ fallback, children, style, className, onFail }) => {
  const capability = use3DCapability()
  const boxRef = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  const [nearViewport, setNearViewport] = useState(false)
  const [inView, setInView] = useState(false)

  const enabled = capability !== 'off' && !failed

  useEffect(() => {
    const box = boxRef.current
    if (!enabled || !box) {
      return undefined
    }
    if (typeof IntersectionObserver === 'undefined') {
      setNearViewport(true)
      setInView(true)
      return undefined
    }
    const preloadObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNearViewport(true)
          preloadObserver.disconnect()
        }
      },
      { rootMargin: PRELOAD_MARGIN },
    )
    const viewObserver = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
    preloadObserver.observe(box)
    viewObserver.observe(box)
    return () => {
      preloadObserver.disconnect()
      viewObserver.disconnect()
    }
  }, [enabled])

  const onFailRef = useRef(onFail)
  onFailRef.current = onFail

  const fail = useCallback((reason: string) => {
    console.warn(`3D scene stopped (${reason}), showing its fallback instead.`)
    setFailed(true)
    onFailRef.current?.(reason)
  }, [])
  const handleError = useCallback((error: Error) => onFailRef.current?.(error.message), [])

  const contextValue = useMemo<Scene3DBoundaryContextValue | null>(
    () => (capability === 'off' ? null : { capability, inView, fail }),
    [capability, inView, fail],
  )

  return (
    <div ref={boxRef} className={className} style={{ position: 'relative', ...style }}>
      {enabled && nearViewport && contextValue ? (
        <SceneErrorBoundary fallback={fallback} onError={handleError}>
          <Suspense fallback={fallback}>
            <Scene3DBoundaryContext.Provider value={contextValue}>{children}</Scene3DBoundaryContext.Provider>
          </Suspense>
        </SceneErrorBoundary>
      ) : (
        fallback
      )}
    </div>
  )
}

export default Scene3DBoundary
