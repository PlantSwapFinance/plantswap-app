import { createFlow } from 'components/Pond/flow'
import { MAX_FRAME_SECONDS, approach } from 'components/Pond/pondMotion'
import type { SluiceTarget } from './sluiceModel'

/** The sluice, the pond and the buckets on their way to where the slider wants them, as plain numbers. */
export interface SluiceMotion extends SluiceTarget {
  /** Seconds the water has run. */
  flow: number
}

export interface SluiceClock {
  /** Read it, do not write to it. The same object for as long as the scene lives. */
  motion: SluiceMotion
  /** Moves everything on by one frame. Returns whether anything is still moving. */
  step: (target: SluiceTarget, frameSeconds: number) => boolean
  /** The still frame of reduced motion. */
  settle: (target: SluiceTarget) => void
}

const SPEEDS: SluiceTarget = { radius: 5, opening: 7, level: 3, buckets: 3, openLilies: 3 }
const KEYS = Object.keys(SPEEDS) as (keyof SluiceTarget)[]

export const createSluiceClock = (initial: SluiceTarget): SluiceClock => {
  const motion: SluiceMotion = { ...initial, flow: 0 }
  const flow = createFlow()

  const step = (target: SluiceTarget, frameSeconds: number): boolean => {
    const delta = Math.min(frameSeconds, MAX_FRAME_SECONDS)
    const changed = KEYS.reduce((moved, key) => {
      const before = motion[key]
      motion[key] = approach(before, target[key], SPEEDS[key], delta)
      return motion[key] !== before || moved
    }, false)
    const isFlowing = flow.step(motion.opening > 0, changed, delta)
    motion.flow = flow.time
    return changed || isFlowing
  }

  const settle = (target: SluiceTarget) => {
    Object.assign(motion, target)
  }

  return { motion, step, settle }
}
