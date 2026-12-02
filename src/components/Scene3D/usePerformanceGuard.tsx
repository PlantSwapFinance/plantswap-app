import { useCallback, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Scene3DQuality } from './context'

/** Device pixel ratio range per step. Capped well below retina 3x: fill rate is the usual bottleneck. */
const DPR_STEPS: [number, number][] = [
  [1, 1.75],
  [1, 1.25],
  [1, 1],
]

/** Average frame rate under which a scene is considered unusable. */
export const MIN_FPS = 20
/** How long the frame rate must stay under MIN_FPS before the scene gives up. */
export const MIN_FPS_SECONDS = 3
/** Loading models and compiling shaders makes the first frames slow; do not count them. */
const WARMUP_SECONDS = 2
/** A gap this long means the tab or the canvas was paused, not that rendering is slow. */
const PAUSE_GAP_SECONDS = 0.5

/** drei's PerformanceMonitor declines under 45 fps and never asks to step back up. */
const bounds = (): [number, number] => [45, Infinity]

/**
 * Steps a scene's quality down while the frame rate is low: first the pixel
 * ratio, then the `lite` quality level. Quality only ever goes down, so a
 * scene cannot flip between two levels.
 *
 * Pass `monitorProps` to drei's `<PerformanceMonitor>`.
 */
const usePerformanceGuard = (initialQuality: Scene3DQuality) => {
  const [step, setStep] = useState(initialQuality === 'lite' ? 1 : 0)

  const onDecline = useCallback(() => {
    setStep((current) => Math.min(current + 1, DPR_STEPS.length - 1))
  }, [])

  const quality: Scene3DQuality = initialQuality === 'lite' || step === DPR_STEPS.length - 1 ? 'lite' : 'full'

  return { dpr: DPR_STEPS[step], quality, monitorProps: { bounds, onDecline } }
}

/**
 * Calls `onFail` once when the frame rate stays under MIN_FPS for
 * MIN_FPS_SECONDS. Render it inside the canvas, and only while the render
 * loop is running continuously.
 */
export const FrameRateFloor = ({ onFail }: { onFail: () => void }) => {
  const elapsed = useRef(0)
  const windowTime = useRef(0)
  const windowFrames = useRef(0)
  const slowSeconds = useRef(0)
  const failed = useRef(false)

  useFrame((_, delta) => {
    if (failed.current) {
      return
    }
    if (delta > PAUSE_GAP_SECONDS) {
      windowTime.current = 0
      windowFrames.current = 0
      slowSeconds.current = 0
      return
    }
    elapsed.current += delta
    if (elapsed.current < WARMUP_SECONDS) {
      return
    }
    windowTime.current += delta
    windowFrames.current += 1
    if (windowTime.current < 1) {
      return
    }
    const fps = windowFrames.current / windowTime.current
    slowSeconds.current = fps < MIN_FPS ? slowSeconds.current + windowTime.current : 0
    windowTime.current = 0
    windowFrames.current = 0
    if (slowSeconds.current >= MIN_FPS_SECONDS) {
      failed.current = true
      onFail()
    }
  })

  return null
}

export default usePerformanceGuard
