import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'

/** Frames to draw before the page lets the scene show through. The first ones compile shaders. */
const WARMUP_FRAMES = 3

/** Tells the page when the scene can be seen. */
const ReadySignal: React.FC<{ onReady: () => void }> = ({ onReady }) => {
  const frames = useRef(0)
  useFrame(({ invalidate }) => {
    if (frames.current >= WARMUP_FRAMES) return
    frames.current += 1
    if (frames.current === WARMUP_FRAMES) onReady()
    // Under reduced motion no frame follows by itself.
    else invalidate()
  })
  return null
}

export default ReadySignal
