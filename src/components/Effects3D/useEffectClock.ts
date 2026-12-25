import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'

/** A frame that took longer than this counts as this long, so a hitch does not skip half the effect. */
const MAX_DELTA = 0.1

/**
 * Calls `onFrame` with the seconds since the effect appeared, and since the
 * last frame. Calls `onDone` once, when `duration` is over.
 */
const useEffectClock = (duration: number, onFrame: (time: number, delta: number) => void, onDone: () => void): void => {
  const time = useRef<number | null>(null)
  const done = useRef(false)

  useFrame((_, frameDelta) => {
    if (done.current) return
    // The first frame's delta counts from the last time the canvas rendered, which can be long ago.
    const delta = time.current === null ? 0 : Math.min(frameDelta, MAX_DELTA)
    time.current = (time.current ?? 0) + delta
    onFrame(time.current, delta)
    if (time.current >= duration) {
      done.current = true
      onDone()
    }
  })
}

export default useEffectClock
