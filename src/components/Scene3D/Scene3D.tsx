import React, { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, CanvasProps } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import usePrefersReducedMotion from 'hooks/usePrefersReducedMotion'
import { Scene3DBoundaryContext, Scene3DState, Scene3DStateContext } from './context'
import usePerformanceGuard, { FrameRateFloor } from './usePerformanceGuard'

const CANVAS_STYLE: React.CSSProperties = { position: 'absolute', inset: 0 }
const CLICK_THROUGH_STYLE: React.CSSProperties = { ...CANVAS_STYLE, pointerEvents: 'none' }

const usePageVisible = (): boolean => {
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || !document.hidden)

  useEffect(() => {
    const listener = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', listener)
    return () => document.removeEventListener('visibilitychange', listener)
  }, [])

  return visible
}

export interface Scene3DProps extends Pick<CanvasProps, 'camera' | 'orthographic' | 'shadows' | 'eventSource'> {
  /** Describes the scene to assistive tech. Not needed when `decorative` is set. */
  ariaLabel?: string
  /** Hides the canvas from assistive tech. Use when the DOM already carries the content. */
  decorative?: boolean
  /** Lets clicks reach the page below. Fiber's canvas takes them by default, whatever the box around it does. */
  clickThrough?: boolean
  /** Stops the render loop while there is nothing to animate. The scene still renders when its content changes. */
  paused?: boolean
  children: React.ReactNode
}

/**
 * The only place a `<Canvas>` should be created. It fills the box of the
 * `<Scene3DBoundary>` around it and takes care of what every scene needs:
 *
 * - renders a still frame under reduced motion (`frameloop="demand"`)
 * - stops rendering while the box is off screen or the tab is hidden
 * - caps the pixel ratio and lowers quality when the frame rate drops
 * - hands over to the boundary's fallback on a lost GL context or an unusable frame rate
 *
 * Import this file only from a module that is itself loaded with
 * `React.lazy`, so three.js stays out of first-load chunks.
 */
const Scene3D: React.FC<Scene3DProps> = ({
  ariaLabel,
  decorative = false,
  clickThrough = false,
  paused = false,
  children,
  ...canvasProps
}) => {
  const boundary = useContext(Scene3DBoundaryContext)
  if (!boundary) {
    throw new Error('<Scene3D> must be rendered inside a <Scene3DBoundary>.')
  }
  const { capability, inView, fail } = boundary

  const reducedMotion = usePrefersReducedMotion()
  const pageVisible = usePageVisible()
  const { dpr, quality, monitorProps } = usePerformanceGuard(capability)

  const running = inView && pageVisible
  const continuous = running && !reducedMotion && !paused
  let frameloop: CanvasProps['frameloop'] = 'never'
  if (running) {
    frameloop = continuous ? 'always' : 'demand'
  }

  // Leaving a scene is not a failure: three.js drops the GL context of a
  // canvas that unmounts, which fires the same event as a real loss. So the
  // event only counts while the scene is mounted. A layout effect, because
  // its cleanup runs in the commit that unmounts the canvas, before the
  // browser can deliver the event; a passive effect's would come too late.
  const mounted = useRef(false)
  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const onCreated = useCallback<NonNullable<CanvasProps['onCreated']>>(
    ({ gl }) => {
      gl.domElement.addEventListener('webglcontextlost', () => {
        if (mounted.current) fail('WebGL context lost')
      })
    },
    [fail],
  )
  const onLowFrameRate = useCallback(() => fail('frame rate too low'), [fail])

  const state = useMemo<Scene3DState>(() => ({ quality, reducedMotion }), [quality, reducedMotion])

  return (
    <Canvas
      {...canvasProps}
      style={clickThrough ? CLICK_THROUGH_STYLE : CANVAS_STYLE}
      dpr={dpr}
      frameloop={frameloop}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={onCreated}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : ariaLabel}
      aria-hidden={decorative || undefined}
    >
      <Scene3DStateContext.Provider value={state}>
        {continuous && (
          <>
            <PerformanceMonitor {...monitorProps} />
            <FrameRateFloor onFail={onLowFrameRate} />
          </>
        )}
        {children}
      </Scene3DStateContext.Provider>
    </Canvas>
  )
}

export default Scene3D
