import * as THREE from 'three'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import PondBody, { PondLook } from 'components/Pond/PondBody'
import { MAX_FRAME_SECONDS, approach } from 'components/Pond/pondMotion'
import { useScene3D } from 'components/Scene3D'
import Scene3D from 'components/Scene3D/Scene3D'
import { getPalette } from 'views/Home/scene/palette'
import { CELL, getCellPlace, getGrid } from './pondsModel'

const ISLAND = 2.65
/** The camera is far away with a narrow view, so every pond is seen from the same side. */
const DISTANCE = 90
const TILT = 0.62
/** Up on the screen, as a direction in the scene. */
const UP = new THREE.Vector3(0, Math.cos(TILT), -Math.sin(TILT))
/** Moves each island up in its cell, for the name below it. */
const ABOVE_NAME = 0.5
const HOVER_LIFT = 0.25
const REED_ANGLES = [4.15, 4.55, 5.1, 3.0, 0.15]
const TREES = [
  { angle: 3.9, size: 0.62 },
  { angle: 4.35, size: 0.8 },
  { angle: 5.25, size: 0.7 },
]
const NO_WAVES: PondLook['waves'] = []

export interface SmallPond {
  id: string
  radius: number
  openLilies: number
}

interface IslandProps {
  pond: SmallPond
  place: { right: number; up: number }
  isActive: boolean
  isDark: boolean
  /** Tells whether this pond still moves after a frame. */
  onFrame: (moving: boolean) => void
}

const Island: React.FC<IslandProps> = ({ pond, place, isActive, isDark, onFrame }) => {
  const { reducedMotion } = useScene3D()
  const group = useRef<THREE.Group>(null)
  const [now] = useState(() => ({ radius: pond.radius, openLilies: 0, lift: 0 }))
  const position = useMemo(
    () =>
      UP.clone()
        .multiplyScalar(place.up + ABOVE_NAME)
        .setX(place.right),
    [place.up, place.right],
  )

  const getLook = useCallback(
    (): PondLook => ({
      radius: now.radius,
      openLilies: now.openLilies,
      level: 0.9,
      split: 0.5,
      waves: NO_WAVES,
      coinRadius: 0,
      coinHeight: 1,
    }),
    [now],
  )

  // Before the frame of the pond, so it draws what this one works out.
  useFrame((_, frameSeconds) => {
    if (!group.current) return
    const target = { radius: pond.radius, openLilies: pond.openLilies, lift: isActive ? HOVER_LIFT : 0 }
    const before = { ...now }
    if (reducedMotion) {
      Object.assign(now, target)
    } else {
      const delta = Math.min(frameSeconds, MAX_FRAME_SECONDS)
      now.radius = approach(now.radius, target.radius, 5, delta)
      now.openLilies = approach(now.openLilies, target.openLilies, 3, delta)
      now.lift = approach(now.lift, target.lift, 10, delta)
    }
    group.current.position.y = now.lift
    onFrame(now.radius !== before.radius || now.openLilies !== before.openLilies || now.lift !== before.lift)
  }, -2)

  return (
    <group position={position}>
      <group ref={group}>
        <PondBody getLook={getLook} isDark={isDark} island={ISLAND} reedAngles={REED_ANGLES} trees={TREES} />
      </group>
    </group>
  )
}

interface PondsProps extends PondsSceneProps {
  /** Asks for the render loop, or gives it back once nothing moves. */
  onActiveChange: (active: boolean) => void
}

const Ponds: React.FC<PondsProps> = ({ ponds, activeId, isDark, onActiveChange }) => {
  const { reducedMotion } = useScene3D()
  const invalidate = useThree((state) => state.invalidate)
  const palette = getPalette(isDark)
  const moving = useRef(false)

  useEffect(() => {
    onActiveChange(true)
    invalidate()
  }, [onActiveChange, invalidate, ponds, activeId, isDark, reducedMotion])

  const onFrame = useCallback((isMoving: boolean) => {
    moving.current = moving.current || isMoving
  }, [])
  // After the frames of all islands: rest once none of them moves.
  useFrame(() => {
    if (!moving.current) onActiveChange(false)
    moving.current = false
  }, -1)

  return (
    <>
      <hemisphereLight
        args={[palette.hemisphereSky, palette.hemisphereGround]}
        intensity={palette.hemisphereIntensity}
      />
      <directionalLight position={[-4, 8, 5]} color={palette.sun} intensity={palette.sunIntensity} />
      {ponds.map((pond, index) => (
        <Island
          key={pond.id}
          pond={pond}
          place={getCellPlace(index, ponds.length)}
          isActive={pond.id === activeId}
          isDark={isDark}
          onFrame={onFrame}
        />
      ))}
    </>
  )
}

export interface PondsSceneProps {
  ponds: SmallPond[]
  /** The pond whose button is pointed at or has the focus. */
  activeId: string | null
  isDark: boolean
}

/** Someone's positions as small ponds. PageWithPonds puts a button with the name and the share over each. */
const PondsScene: React.FC<PondsSceneProps> = (props) => {
  const [active, setActive] = useState(true)
  const { rows } = getGrid(props.ponds.length)
  const camera = {
    position: [0, Math.sin(TILT) * DISTANCE, Math.cos(TILT) * DISTANCE] as [number, number, number],
    fov: (360 / Math.PI) * Math.atan((rows * CELL.height) / 2 / DISTANCE),
    near: DISTANCE - 25,
    far: DISTANCE + 25,
  }
  return (
    // Fiber reads the camera once, so another number of rows needs another canvas.
    <Scene3D key={rows} decorative clickThrough paused={!active} camera={camera}>
      <Ponds {...props} onActiveChange={setActive} />
    </Scene3D>
  )
}

export default React.memo(PondsScene)
