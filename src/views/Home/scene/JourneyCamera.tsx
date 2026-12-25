import * as THREE from 'three'
import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { FlightPlan } from 'components/World/flight'
import {
  applyFarmsView,
  applyLandView,
  getCameraPosition,
  getCameraTarget,
  getFarmsRise,
  getFov,
  getSideShift,
} from './cameraPath'
import { getFlow, stepDwell } from './coinFlow'
import { useJourneyState } from './journeyState'

/** How fast the camera catches up with the scrollbar. Higher is tighter. */
const DAMPING = 4
/** After a pause (hidden tab, journey off screen) go on from where things were instead of leaping ahead. */
const MAX_STEP_SECONDS = 0.1
/** Runs before every other frame callback. Only positive priorities take over rendering from fiber. */
const FIRST = -1

const lookAt = new THREE.Vector3()

export interface JourneyWorld {
  plan: FlightPlan
  /** Height of the part of the canvas the page shows, in pixels. `null` for all of it. */
  openingHeight: number | null
}

interface JourneyCameraProps {
  scrollProgress: React.RefObject<number>
  world?: JourneyWorld
}

/** Moves the journey forward each frame, then places the camera on its path. */
const JourneyCamera: React.FC<JourneyCameraProps> = ({ scrollProgress, world }) => {
  const journey = useJourneyState()
  const started = useRef(false)
  const viewKey = useRef('')

  useFrame((state, frameDelta) => {
    const { camera, size } = state
    const delta = Math.min(frameDelta, MAX_STEP_SECONDS)
    const flight = world?.plan.step(performance.now(), scrollProgress.current, journey.progress)
    const goal = flight ? flight.pose.progress : scrollProgress.current
    const farms = flight?.pose.farms ?? 0
    if (started.current && (flight?.trail ?? true)) {
      journey.progress = THREE.MathUtils.damp(journey.progress, goal, DAMPING, delta)
    } else {
      // The page can load halfway down (back button, reload): start there.
      journey.progress = goal
      started.current = true
    }
    journey.time += delta
    journey.dwell = stepDwell(journey.dwell, journey.progress, delta)
    journey.flow = getFlow(journey.progress, journey.dwell)

    if (!(camera instanceof THREE.PerspectiveCamera)) return
    const rise = getFarmsRise(size.height, world?.openingHeight ?? size.height) * farms
    const key = `${size.width}x${size.height}x${rise.toFixed(1)}`
    if (viewKey.current !== key) {
      viewKey.current = key
      camera.fov = getFov(size.width / size.height)
      camera.setViewOffset(size.width, size.height, -getSideShift(size.width), rise, size.width, size.height)
    }
    getCameraPosition(journey.progress, camera.position)
    getCameraTarget(journey.progress, lookAt)
    applyLandView(journey, camera.position, lookAt)
    if (farms > 0) applyFarmsView(farms, size.width / size.height, camera.position, lookAt)
    camera.lookAt(lookAt)
  }, FIRST)

  return null
}

export default JourneyCamera
