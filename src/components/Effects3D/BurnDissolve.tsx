import React, { lazy, useCallback, useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import { Scene3DBoundary } from 'components/Scene3D'
import canPlay from './canPlay'

const BurnDissolveScene = lazy(() => import('./BurnDissolveScene'))

const SIZE = 64

/** Takes the room of a small icon. The canvas is larger, so the embers can leave the coin. */
const Box = styled.span`
  display: inline-block;
  flex-shrink: 0;
  height: 24px;
  position: relative;
  vertical-align: middle;
  width: 40px;
`

const SCENE_STYLE: React.CSSProperties = {
  position: 'absolute',
  left: '50%',
  top: '50%',
  width: SIZE,
  height: SIZE,
  margin: -SIZE / 2,
  pointerEvents: 'none',
}

/**
 * A PLANT coin that burns away next to a burned amount, once, when it first
 * scrolls into view. Its box keeps its size before, during and after.
 */
const BurnDissolve: React.FC = () => {
  const box = useRef<HTMLSpanElement>(null)
  const [playing, setPlaying] = useState(false)
  const stop = useCallback(() => setPlaying(false), [])

  useEffect(() => {
    if (!box.current || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        setPlaying(canPlay('burn'))
      },
      { threshold: 1 },
    )
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [])

  return (
    <Box ref={box} aria-hidden="true">
      {playing && (
        <Scene3DBoundary fallback={null} style={SCENE_STYLE} onFail={stop}>
          <BurnDissolveScene onDone={stop} />
        </Scene3DBoundary>
      )}
    </Box>
  )
}

export default BurnDissolve
