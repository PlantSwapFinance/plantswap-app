import type { Place } from './places'
import type { Vector, WorldPose } from './views'

/** How the camera gets from one page's place to another. Nothing here touches the DOM or three.js. */

/** A flight has to last under a second. */
export const FLIGHT_MS = 850

/** Long flights rise over what lies between, up to this height. */
const MAX_RISE = 9
const RISE_PER_UNIT = 0.09

export interface FlightPlan {
  /** Heads for a place from wherever the camera is. Without `fly`, the camera is simply there. */
  goTo: (place: Place, fly: boolean) => void
  /** Lands now. */
  skip: () => void
  isFlying: () => boolean
  getPlace: () => Place
  /**
   * Whether the camera may trail behind the scrollbar. Not in a flight, which
   * has its own easing, nor on the first frame at a place, which has to be
   * there already.
   */
  mayTrail: () => boolean
  /**
   * The pose at a time in milliseconds, given the pose the place asks for. A
   * flight's clock starts at the first call after `goTo` and follows the wall
   * clock from there: slow frames make a flight less smooth, never longer.
   */
  step: (now: number, goal: WorldPose) => WorldPose
}

const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2)

const mix = (from: number, to: number, share: number): number => from + (to - from) * share

const mixVector = (from: Vector, to: Vector, share: number): Vector => [
  mix(from[0], to[0], share),
  mix(from[1], to[1], share),
  mix(from[2], to[2], share),
]

/** Between two poses, on an arc that is higher the further apart they are. */
export const mixPose = (from: WorldPose, to: WorldPose, share: number): WorldPose => {
  const distance = Math.hypot(to.position[0] - from.position[0], to.position[2] - from.position[2])
  const rise = Math.min(distance * RISE_PER_UNIT, MAX_RISE) * Math.sin(Math.PI * share)
  const [x, y, z] = mixVector(from.position, to.position, share)
  return {
    position: [x, y + rise, z],
    target: mixVector(from.target, to.target, share),
    progress: mix(from.progress, to.progress, share),
    framed: mix(from.framed, to.framed, share),
  }
}

export const createFlightPlan = (): FlightPlan => {
  let place: Place = 'home'
  let flying = false
  let departure: { pose: WorldPose; at: number } | null = null
  let last: WorldPose | null = null
  /** A frame has been drawn at the place. */
  let settled = false

  return {
    goTo: (next, fly) => {
      // Before the first frame there is nowhere to leave from.
      flying = fly && last !== null
      place = next
      settled = false
      departure = null
    },
    skip: () => {
      flying = false
    },
    isFlying: () => flying,
    getPlace: () => place,
    mayTrail: () => settled && !flying,
    step: (now, goal) => {
      if (flying && last) {
        departure ??= { pose: last, at: now }
        const share = (now - departure.at) / FLIGHT_MS
        if (share < 1) {
          last = mixPose(departure.pose, goal, easeInOut(share))
          return last
        }
        flying = false
      }
      settled = true
      last = goal
      return goal
    },
  }
}
