import type { Place } from './places'

/**
 * Where the camera is in the valley, and how it gets from one page's place to
 * another. Nothing here touches the DOM or three.js.
 */

/** A flight has to last under a second. */
export const FLIGHT_MS = 850

/** Where the fields stand on the path of the home journey: the middle of its farm stop. */
export const FARMS_PROGRESS = 0.5

export interface WorldPose {
  /** Progress along the path of the home journey, 0 to 1. */
  progress: number
  /** How much of the Farms page's own framing applies, 0 to 1. */
  farms: number
}

export interface FlightStep {
  pose: WorldPose
  /**
   * Whether the camera may trail behind the pose, as it does behind the
   * scrollbar. Not in a flight, which has its own easing, nor on the first
   * frame at a place, which has to be there already.
   */
  trail: boolean
}

export interface FlightPlan {
  /** Heads for a place from wherever the camera is. Without `fly`, the camera is simply there. */
  goTo: (place: Place, fly: boolean) => void
  /** Lands now. */
  skip: () => void
  isFlying: () => boolean
  /**
   * The pose at a time in milliseconds, given where the scrollbar and the
   * camera are. A flight's clock starts at the first call after `goTo` and
   * follows the wall clock from there: slow frames make a flight less smooth,
   * never longer.
   */
  step: (now: number, scrollProgress: number, cameraProgress: number) => FlightStep
}

const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2)

const mix = (from: number, to: number, share: number): number => from + (to - from) * share

/** The pose a place asks for. Home follows the scrollbar. */
export const getPlacePose = (place: Place, scrollProgress: number): WorldPose =>
  place === 'farms' ? { progress: FARMS_PROGRESS, farms: 1 } : { progress: scrollProgress, farms: 0 }

export const createFlightPlan = (): FlightPlan => {
  let destination: Place = 'home'
  let flying = false
  let departure: { pose: WorldPose; at: number } | null = null
  let last: WorldPose | null = null
  /** A frame has been drawn at the destination. */
  let settled = false

  return {
    goTo: (place, fly) => {
      destination = place
      settled = false
      // A new flight in mid-air leaves from there. Before the first frame there is nowhere to leave from.
      flying = fly && last !== null
      departure = null
    },
    skip: () => {
      flying = false
    },
    isFlying: () => flying,
    step: (now, scrollProgress, cameraProgress) => {
      const goal = getPlacePose(destination, scrollProgress)
      if (flying && last) {
        departure ??= { pose: { progress: cameraProgress, farms: last.farms }, at: now }
        const share = (now - departure.at) / FLIGHT_MS
        if (share < 1) {
          const eased = easeInOut(share)
          const { pose } = departure
          last = { progress: mix(pose.progress, goal.progress, eased), farms: mix(pose.farms, goal.farms, eased) }
          return { pose: last, trail: false }
        }
        flying = false
      }
      const trail = settled && destination === 'home'
      settled = true
      last = goal
      return { pose: goal, trail }
    },
  }
}
