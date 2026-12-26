import * as THREE from 'three'
import React, { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { FlightPlan } from 'components/World/flight'
import { getPlacePose } from 'components/World/views'
import {
  applyLandView,
  getCameraPosition,
  getCameraTarget,
  getCrane,
  getFov,
  getOpeningRise,
  getSideShift,
} from './cameraPath'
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

/** At home nothing has to be hidden close behind the scenery: the colours stay fresh further out. */
const HOME_AIR = { near: 8, far: 5 }
/** From up in the crane everything is this much further away. */
const CRANE = { near: 40, far: 80 }

/** How far the camera moves with the mouse, in units at a subject 5 away. */
const PARALLAX = { x: 0.16, y: 0.09, damping: 2.4 }
/** The camera tips into a fast scroll, in radians at most. */
const MAX_BANK = 0.022
/** Smooths the scroll's speed, so that everything the wind moves starts and stops softly. */
const VELOCITY_DAMPING = 5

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
  const mouse = useRef({ x: 0, y: 0 })
  const drift = useRef({ x: 0, y: 0 })

  // The canvas lets the mouse through to the page, so this listens to the window. A finger scrolls instead.
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      mouse.current.x = (event.clientX / window.innerWidth) * 2 - 1
      mouse.current.y = (event.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  useFrame((state, frameDelta) => {
    const { camera, size } = state
    const delta = Math.min(frameDelta, MAX_STEP_SECONDS)
    const aspect = size.width / size.height
    const plan = world?.plan
    const place = plan?.getPlace() ?? 'home'
    const before = journey.progress
    const jumps = !started.current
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
    journey.framed = framed
    const speed = jumps || framed > 0 || delta === 0 ? 0 : (journey.progress - before) / delta
    journey.velocity = THREE.MathUtils.damp(journey.velocity, speed, VELOCITY_DAMPING, delta)
    journey.target.x = lookAt.x
    journey.target.y = lookAt.y
    journey.target.z = lookAt.z
    journey.dwell = stepDwell(journey.dwell, journey.progress, delta)
    journey.flow = getFlow(journey.progress, journey.dwell)

    if (state.scene.fog instanceof THREE.Fog) {
      const crane = getCrane(journey.progress)
      state.scene.fog.near = FOG.near + CLEARER.near * framed + HOME_AIR.near * (1 - framed) + CRANE.near * crane
      state.scene.fog.far = FOG.far + CLEARER.far * framed + HOME_AIR.far * (1 - framed) + CRANE.far * crane
    }

    drift.current.x = THREE.MathUtils.damp(drift.current.x, mouse.current.x, PARALLAX.damping, delta)
    drift.current.y = THREE.MathUtils.damp(drift.current.y, mouse.current.y, PARALLAX.damping, delta)
    const reach = (position.distanceTo(lookAt) / 5) * (1 - framed)
    position.x += drift.current.x * PARALLAX.x * reach
    position.y -= drift.current.y * PARALLAX.y * reach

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
    camera.rotateZ(THREE.MathUtils.clamp(journey.velocity * -0.05, -MAX_BANK, MAX_BANK) * (1 - framed))
  }, FIRST)

  return null
}

export default JourneyCamera
