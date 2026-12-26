import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useScene3D } from 'components/Scene3D'

/** The seed waits a moment, then takes this long to become its plant, however large that is. */
const DELAY_SECONDS = 0.2
const GROW_SECONDS = 1.7
/** Making room for another plant is quick: nobody wants to watch one shrink. */
const SHRINK_SECONDS = 0.5
/** After a pause (hidden tab, scene off screen) go on from there instead of leaping ahead. */
const MAX_STEP_SECONDS = 0.1

/** Grows a plant from a seed to `goal`, and on to each new goal. For the `growth` of a Sprout. */
const usePlantGrowth = (goal: number) => {
  const { reducedMotion } = useScene3D()
  const invalidate = useThree((state) => state.invalidate)
  const growth = useRef(0)
  const time = useRef(0)
  /** The size it shrinks from, so that any plant takes as long. */
  const largest = useRef(0)

  // Under reduced motion one still frame is drawn per goal, so the size has to be there before it.
  useEffect(() => {
    if (!reducedMotion) return
    growth.current = goal
    invalidate()
  }, [goal, invalidate, reducedMotion])

  useFrame((_, frameDelta) => {
    if (reducedMotion) return
    const delta = Math.min(frameDelta, MAX_STEP_SECONDS)
    time.current += delta
    if (time.current < DELAY_SECONDS) return
    if (growth.current <= goal) {
      growth.current = Math.min(growth.current + (delta / GROW_SECONDS) * Math.max(goal, 1), goal)
      largest.current = growth.current
    } else {
      growth.current = Math.max(growth.current - (delta / SHRINK_SECONDS) * largest.current, goal)
    }
  })

  return growth
}

export default usePlantGrowth
