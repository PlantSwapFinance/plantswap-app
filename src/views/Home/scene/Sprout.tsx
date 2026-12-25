import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { ThreeElements, useFrame } from '@react-three/fiber'
import { PAINTED, STEM, createLeafParts, mergeParts, paint } from './geometry'
import { ramp, smoothRamp } from './journeyMap'

/** The curve of the stem in the PlantSwap logo, from the ground to the tip. */
const STEM_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.02, -0.1, 0),
  new THREE.Vector3(0.03, 0.42, 0),
  new THREE.Vector3(-0.03, 0.9, 0.02),
  new THREE.Vector3(-0.2, 1.3, 0),
])
/** The second leaf branches off here, as a share of the stem. */
const BRANCH_AT = 0.46
const STEM_SEGMENTS = 28
const STEM_SIDES = 7
const INDICES_PER_SEGMENT = STEM_SIDES * 6

/** A leaf with its veins, growing along +y from the origin. */
const createDetailedLeaf = (length: number, width: number, stalk: number): THREE.BufferGeometry => {
  const vein = (from: [number, number], to: [number, number], thickness: number) => {
    const dx = to[0] - from[0]
    const dy = to[1] - from[1]
    const arch = (y: number) => -((y / length) ** 2 * length * 0.18) + 0.015
    const middle = (from[1] + to[1]) / 2
    return paint(new THREE.CylinderGeometry(thickness * 0.6, thickness, Math.hypot(dx, dy), 5), STEM, {
      position: [(from[0] + to[0]) / 2, stalk + middle, arch(middle) + Math.abs(dx) * 0.22],
      rotation: [-0.36 * (middle / length), 0, -Math.atan2(dx, dy)],
    })
  }
  return mergeParts([
    paint(new THREE.CylinderGeometry(0.03, 0.036, stalk + 0.04, 6), STEM, { position: [0, stalk / 2, 0] }),
    ...createLeafParts(length, width, 10, { position: [0, stalk, 0] }),
    vein([0, 0], [0, length * 0.45], 0.026),
    vein([0, length * 0.45], [0, length * 0.82], 0.02),
    vein([0, length * 0.3], [width * 0.27, length * 0.46], 0.015),
    vein([0, length * 0.3], [-width * 0.27, length * 0.46], 0.015),
    vein([0, length * 0.52], [width * 0.22, length * 0.66], 0.013),
    vein([0, length * 0.52], [-width * 0.22, length * 0.66], 0.013),
  ])
}

const tip = new THREE.Vector3()

interface SproutProps {
  /** Read every frame: 0 is a bare seed, 1 the full plant. */
  growth: React.RefObject<number>
}

/**
 * The plant of the PlantSwap logo, growing out of a seed. It knows nothing
 * about the journey, so other scenes can use it with a growth of their own.
 */
const Sprout: React.FC<SproutProps & ThreeElements['group']> = ({ growth, ...props }) => {
  const plant = useRef<THREE.Group>(null)
  const topLeaf = useRef<THREE.Group>(null)
  const sideLeaf = useRef<THREE.Group>(null)

  const stem = useMemo(() => new THREE.TubeGeometry(STEM_CURVE, STEM_SEGMENTS, 0.036, STEM_SIDES), [])
  const leaves = useMemo(
    () => ({ top: createDetailedLeaf(0.92, 0.62, 0.02), side: createDetailedLeaf(0.84, 0.56, 0.3) }),
    [],
  )
  useEffect(
    () => () => {
      stem.dispose()
      leaves.top.dispose()
      leaves.side.dispose()
    },
    [stem, leaves],
  )
  const branch = useMemo(() => STEM_CURVE.getPoint(BRANCH_AT), [])

  useFrame(({ clock }) => {
    if (!plant.current || !topLeaf.current || !sideLeaf.current) return
    const size = growth.current
    const height = smoothRamp(size, 0, 0.75)
    const time = clock.elapsedTime

    const segments = Math.max(1, Math.round(height * STEM_SEGMENTS))
    stem.setDrawRange(0, segments * INDICES_PER_SEGMENT)
    STEM_CURVE.getPoint(segments / STEM_SEGMENTS, tip)
    topLeaf.current.position.copy(tip)
    topLeaf.current.scale.setScalar(Math.max(smoothRamp(size, 0.12, 0.9), 0.001))
    topLeaf.current.rotation.set(-0.08, 0.32 + Math.sin(time * 0.9) * 0.05, 0.62 + Math.sin(time * 1.3) * 0.035)

    sideLeaf.current.scale.setScalar(Math.max(smoothRamp(size, 0.5, 1), 0.001))
    sideLeaf.current.rotation.set(-0.05, -0.34, -0.62 + Math.sin(time * 1.1 + 1.4) * 0.04)

    plant.current.rotation.z = Math.sin(time * 0.7) * 0.02 * ramp(size, 0.2, 1)
    plant.current.rotation.x = Math.sin(time * 0.53 + 0.6) * 0.015
  })

  return (
    <group {...props}>
      <group ref={plant}>
        <mesh geometry={stem}>
          <meshLambertMaterial color={STEM} />
        </mesh>
        <group ref={topLeaf}>
          <mesh geometry={leaves.top}>
            <meshLambertMaterial {...PAINTED} flatShading={false} />
          </mesh>
        </group>
        <group ref={sideLeaf} position={branch}>
          <mesh geometry={leaves.side}>
            <meshLambertMaterial {...PAINTED} flatShading={false} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

export default Sprout
