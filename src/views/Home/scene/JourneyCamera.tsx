import * as THREE from 'three'
import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { FlightPlan } from 'components/World/flight'
import { getPlacePose } from 'components/World/views'
import { applyLandView, getCameraPosition, getCameraTarget, getFov, getOpeningRise, getSideShift } from './cameraPath'
import { FOG } from './Backdrop'
import { getFlow, stepDwell } from './coinFlow'
import { useJourneyState } from './journeyState'

/** How fast the camera catches up with the scrollbar. Higher is tighter. */
const DAMPING = 4
/** After a pause (hidden tab, journey off screen) go on from where things were instead of leaping ahead. */
const MAX_STEP_SECONDS = 0.1
/** Runs before every other frame callback. Only positive priorities take over rendering from fiber. */
const FIRST = -1

/** In a page's header the scenery is further from the camera than at home: the fog steps back with it. */
const CLEARER = { near: 9, far: 4 }

const position = new THREE.Vector3()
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
    const aspect = size.width / size.height
    const plan = world?.plan
    const place = plan?.getPlace() ?? 'home'
    if (started.current && (plan?.mayTrail() ?? true)) {
      journey.progress = THREE.MathUtils.damp(journey.progress, scrollProgress.current, DAMPING, delta)
    } else {
      // The page can load halfway down (back button, reload): start there.
      journey.progress = scrollProgress.current
      started.current = true
    }

    getCameraPosition(journey.progress, position)
    getCameraTarget(journey.progress, lookAt)
    applyLandView(journey, position, lookAt)
    let framed = 0
    if (plan) {
      const goal =
        place === 'home'
          ? { position: position.toArray(), target: lookAt.toArray(), progress: journey.progress, framed: 0 }
          : getPlacePose(place, aspect)
      const pose = plan.step(performance.now(), goal)
      position.fromArray(pose.position)
      lookAt.fromArray(pose.target)
      journey.progress = pose.progress
      framed = pose.framed
    }

    journey.time += delta
    journey.dwell = stepDwell(journey.dwell, journey.progress, delta)
    journey.flow = getFlow(journey.progress, journey.dwell)

    if (plan && state.scene.fog instanceof THREE.Fog) {
      state.scene.fog.near = FOG.near + CLEARER.near * framed
      state.scene.fog.far = FOG.far + CLEARER.far * framed
    }

    if (!(camera instanceof THREE.PerspectiveCamera)) return
    const rise = getOpeningRise(size.height, world?.openingHeight ?? size.height) * framed
    const key = `${size.width}x${size.height}x${rise.toFixed(1)}`
    if (viewKey.current !== key) {
      viewKey.current = key
      camera.fov = getFov(aspect)
      camera.setViewOffset(size.width, size.height, -getSideShift(size.width), rise, size.width, size.height)
    }
    camera.position.copy(position)
    camera.lookAt(lookAt)
  }, FIRST)

  return null
}

export default JourneyCamera
