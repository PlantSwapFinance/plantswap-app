import { createContext, useContext } from 'react'

/**
 * What the scene needs to know every frame. One mutable object, updated at
 * the start of each frame by JourneyCamera and read by everything else, so
 * moving through the journey never renders React.
 */
export interface JourneyState {
  /** Damped scroll progress, 0 to `JOURNEY_END`. */
  progress: number
  /** How fast the progress changes, per second. Its sign is the direction. */
  velocity: number
  /** 1 on pages that only show the scenery in their header, 0 at home. */
  framed: number
  /** What the camera looks at. */
  target: { x: number; y: number; z: number }
  /** The part of the flow that comes from staying in the fund section. */
  dwell: number
  /** Drives the river and everything it feeds. See coinFlow.ts. */
  flow: number
  /** How much the hero looks at the whole land, and how much at a bare seed. Both 0 to 1. */
  landView: { plot: number; seed: number }
  /** Seconds the scene has been running, for idle motion only. */
  time: number
}

export const createJourneyState = (): JourneyState => ({
  progress: 0,
  velocity: 0,
  framed: 0,
  target: { x: 0, y: 1, z: 0 },
  dwell: 0,
  flow: 0,
  landView: { plot: 0, seed: 0 },
  time: 0,
})

export const JourneyStateContext = createContext<JourneyState>(createJourneyState())

export const useJourneyState = (): JourneyState => useContext(JourneyStateContext)
