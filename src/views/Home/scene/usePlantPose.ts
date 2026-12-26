import * as THREE from 'three'
import { RefObject, useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { getPerks } from './plantPerk'
import type { PlantPose } from './Sprout'

/** How far the plant leans towards the cursor, in radians: about 8 degrees sideways. */
const MAX_LEAN = 0.14
const MAX_BOW = 0.06
/** The cursor pulls at full strength from this share of the canvas away. */
const REACH = 0.4
/** Higher is faster. */
const DAMPING = 3.2
const PERK_SECONDS = 0.45
const PERK_SCALE = 0.05

const middle = new THREE.Vector3()
const clampUnit = (value: number) => THREE.MathUtils.clamp(value, -1, 1)

/**
 * Makes a plant lean towards the mouse while it is over `area`, and perk up
 * with the buttons of the hero. The canvas lets the mouse through to the page,
 * so this listens to the window. A finger does not count.
 */
const usePlantPose = (area: RefObject<HTMLElement | null> | undefined, at: [number, number, number]) => {
  const pose = useRef<PlantPose>({ lean: 0, bow: 0, scale: 1 })
  const cursor = useRef<{ x: number; y: number } | null>(null)
  const seenPerks = useRef(getPerks())
  const sincePerk = useRef(PERK_SECONDS)

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const inside = event.target instanceof Node && area?.current?.contains(event.target)
      cursor.current = inside && event.pointerType === 'mouse' ? { x: event.clientX, y: event.clientY } : null
    }
    const onLeaveWindow = () => {
      cursor.current = null
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeaveWindow)
    return () => {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeaveWindow)
    }
  }, [area])

  useFrame(({ camera, gl }, frameDelta) => {
    const delta = Math.min(frameDelta, 0.1)
    let lean = 0
    let bow = 0
    // The page can go away with the mouse still over it.
    if (cursor.current && area?.current) {
      const box = gl.domElement.getBoundingClientRect()
      middle.set(...at).project(camera)
      const x = box.left + ((middle.x + 1) / 2) * box.width
      const y = box.top + ((1 - middle.y) / 2) * box.height
      lean = clampUnit((cursor.current.x - x) / (box.width * REACH)) * MAX_LEAN
      bow = clampUnit((cursor.current.y - y) / (box.height * REACH)) * MAX_BOW
    }
    pose.current.lean = THREE.MathUtils.damp(pose.current.lean, lean, DAMPING, delta)
    pose.current.bow = THREE.MathUtils.damp(pose.current.bow, bow, DAMPING, delta)

    if (seenPerks.current !== getPerks()) {
      seenPerks.current = getPerks()
      // Going from one button to the next does not start it over.
      if (sincePerk.current >= PERK_SECONDS) sincePerk.current = 0
    }
    sincePerk.current += delta
    const perk = Math.min(sincePerk.current / PERK_SECONDS, 1)
    pose.current.scale = 1 + Math.sin(perk * Math.PI) * PERK_SCALE
  })

  return pose
}

export default usePlantPose
