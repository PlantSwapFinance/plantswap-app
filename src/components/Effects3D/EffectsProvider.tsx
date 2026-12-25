import React, { lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Scene3DBoundary } from 'components/Scene3D'
import canPlay from './canPlay'
import { Effects3DContext } from './context'
import { addEffect, EMPTY_QUEUE, removeEffect } from './effectsQueue'
import type { Effect, PlayEffect } from './types'

// three.js and the effects load with the first effect that plays.
const EffectsCanvas = lazy(() => import('./EffectsCanvas'))

/** The canvas is dropped, and its GL context freed, after this long without an effect. */
const IDLE_MS = 30_000
/** Longer than any effect. Clears one that never got to finish, for instance because 3D was turned off meanwhile. */
const LIFETIME_MS = 8000

const OVERLAY_STYLE: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  pointerEvents: 'none',
  // Above the page and its top bar (20), below modals (99) and toasts (1000) of the uikit.
  zIndex: 50,
}

/**
 * Plays the effects asked for with `useEffects3D`. It renders nothing extra
 * until the first one.
 */
const EffectsProvider: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const [queue, setQueue] = useState(EMPTY_QUEUE)
  const [mounted, setMounted] = useState(false)
  const failed = useRef(false)
  const nextId = useRef(0)

  const finish = useCallback((id: number) => setQueue((current) => removeEffect(current, id, performance.now())), [])

  const play = useCallback<PlayEffect>(
    (type, request) => {
      if (failed.current || !canPlay(type)) return false
      const id = nextId.current
      nextId.current += 1
      const effect = { id, type, request, requestedAt: performance.now() } as Effect
      setQueue((current) => addEffect(current, effect))
      setMounted(true)
      window.setTimeout(() => finish(id), LIFETIME_MS)
      return true
    },
    [finish],
  )

  const idle = queue.running.length === 0
  useEffect(() => {
    if (!mounted || !idle) return undefined
    const timer = window.setTimeout(() => setMounted(false), IDLE_MS)
    return () => window.clearTimeout(timer)
  }, [mounted, idle])

  const onFail = useCallback(() => {
    failed.current = true
    setMounted(false)
    setQueue(EMPTY_QUEUE)
  }, [])

  const context = useMemo(() => ({ play }), [play])

  return (
    <Effects3DContext.Provider value={context}>
      {children}
      {mounted && (
        <Scene3DBoundary fallback={null} style={OVERLAY_STYLE} onFail={onFail}>
          <EffectsCanvas effects={queue.running} onDone={finish} />
        </Scene3DBoundary>
      )}
    </Effects3DContext.Provider>
  )
}

export default EffectsProvider
