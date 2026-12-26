import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { ThreeElements, useFrame } from '@react-three/fiber'
import { useScene3D } from 'components/Scene3D'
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
const STEM_RADIUS = 0.036
/** How much thicker the foot of the stem is once the plant is a tree. Its tip stays as it is. */
const TRUNK = 1.7
/** How much taller the tree is than the plant of the logo. */
const TREE_SCALE = 0.16
/** The growth of a small tree, the last stage. */
export const FULL_TREE = 4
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

/** Returns a function that makes the foot of the stem thicker: 0 is the stem of the logo, 1 a trunk. */
const createStemThickener = (stem: THREE.TubeGeometry) => {
  const { position, normal } = stem.attributes
  const rest = Float32Array.from(position.array)
  const perRing = STEM_SIDES + 1
  let drawn = 0
  return (amount: number) => {
    if (Math.abs(amount - drawn) < 0.002) return
    drawn = amount
    for (let i = 0; i < position.count; i++) {
      const height = Math.floor(i / perRing) / STEM_SEGMENTS
      const extra = STEM_RADIUS * TRUNK * amount * (1 - height) ** 1.4
      position.setXYZ(
        i,
        rest[i * 3] + normal.getX(i) * extra,
        rest[i * 3 + 1] + normal.getY(i) * extra,
        rest[i * 3 + 2] + normal.getZ(i) * extra,
      )
    }
    position.needsUpdate = true
  }
}

interface ExtraLeaf {
  /** The growth it is part of. It buds and opens during the unit before. */
  from: number
  /** Where it branches off, as a share of the stem. */
  at: number
  /** Around the stem. 0 faces the visitor. */
  yaw: number
  /** Away from the stem, to the left when positive. */
  lean: number
  size: number
}

/** The leaves past the two of the logo. Those two stay the largest, so the brand mark stays readable. */
const EXTRA_LEAVES: ExtraLeaf[] = [
  // Four leaves: one low on the left, one between the two of the logo.
  { from: 2, at: 0.3, yaw: 0.3, lean: 1.02, size: 0.62 },
  { from: 2, at: 0.9, yaw: -0.25, lean: -0.36, size: 0.6 },
  // A sapling.
  { from: 3, at: 0.2, yaw: -0.4, lean: -1.1, size: 0.5 },
  { from: 3, at: 0.62, yaw: 0.35, lean: 1.18, size: 0.62 },
  { from: 3, at: 0.8, yaw: -0.8, lean: -0.66, size: 0.5 },
  // A small tree.
  { from: 4, at: 0.98, yaw: 0.1, lean: 0.16, size: 0.78 },
  { from: 4, at: 0.94, yaw: 0.6, lean: 1.25, size: 0.68 },
  { from: 4, at: 0.8, yaw: 0.8, lean: 1.22, size: 0.6 },
  { from: 4, at: 0.66, yaw: -1.1, lean: -0.75, size: 0.62 },
  { from: 4, at: 0.42, yaw: -0.3, lean: -1.35, size: 0.56 },
]

/** They bend back, to stay clear of the two leaves of the logo. */
const EXTRA_TILT = -0.32

/** How the plant holds itself, on top of its own swaying. */
export interface PlantPose {
  /** Towards the right of the screen, in radians. */
  lean: number
  /** Towards the visitor, in radians. */
  bow: number
  /** 1 at rest. */
  scale: number
}

const REST: PlantPose = { lean: 0, bow: 0, scale: 1 }

const tip = new THREE.Vector3()
const dummy = new THREE.Object3D()
// Lean first, then turn around the stem.
dummy.rotation.order = 'YZX'

interface SproutProps {
  /** Read every frame: 0 is a bare seed, 1 the plant of the logo, and up to `FULL_TREE` a small tree. */
  growth: React.RefObject<number>
  /** Read every frame. Without it the plant only sways. */
  pose?: React.RefObject<PlantPose>
}

/**
 * The plant of the PlantSwap logo, growing out of a seed. It knows nothing
 * about the journey, so other scenes can use it with a growth of their own.
 */
const Sprout: React.FC<SproutProps & ThreeElements['group']> = ({ growth, pose, ...props }) => {
  const { reducedMotion } = useScene3D()
  const plant = useRef<THREE.Group>(null)
  const topLeaf = useRef<THREE.Group>(null)
  const sideLeaf = useRef<THREE.Group>(null)
  const extraLeaves = useRef<THREE.InstancedMesh>(null)

  const stem = useMemo(() => new THREE.TubeGeometry(STEM_CURVE, STEM_SEGMENTS, STEM_RADIUS, STEM_SIDES), [])
  const thickenStem = useMemo(() => createStemThickener(stem), [stem])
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
  const extraBranches = useMemo(() => EXTRA_LEAVES.map(({ at }) => STEM_CURVE.getPoint(at)), [])

  useFrame(({ clock }) => {
    if (!plant.current || !topLeaf.current || !sideLeaf.current) return
    const size = growth.current
    const height = smoothRamp(size, 0, 0.75)
    const time = reducedMotion ? 0 : clock.elapsedTime
    const { lean, bow, scale } = pose?.current ?? REST
    const tree = ramp(size, 1, FULL_TREE)

    const segments = Math.max(1, Math.round(height * STEM_SEGMENTS))
    stem.setDrawRange(0, segments * INDICES_PER_SEGMENT)
    STEM_CURVE.getPoint(segments / STEM_SEGMENTS, tip)
    topLeaf.current.position.copy(tip)
    topLeaf.current.scale.setScalar(Math.max(smoothRamp(size, 0.12, 0.9), 0.001))
    topLeaf.current.rotation.set(-0.08, 0.32 + lean + Math.sin(time * 0.9) * 0.05, 0.62 + Math.sin(time * 1.3) * 0.035)

    sideLeaf.current.scale.setScalar(Math.max(smoothRamp(size, 0.5, 1), 0.001))
    sideLeaf.current.rotation.set(-0.05, -0.34 + lean, -0.62 + Math.sin(time * 1.1 + 1.4) * 0.04)

    thickenStem(tree)
    const mesh = extraLeaves.current
    if (mesh) {
      mesh.visible = size > 1
      if (mesh.visible) {
        EXTRA_LEAVES.forEach((leaf, i) => {
          dummy.position.copy(extraBranches[i])
          dummy.rotation.set(EXTRA_TILT, leaf.yaw + lean, leaf.lean + Math.sin(time * 1.15 + i * 1.9) * 0.04)
          dummy.scale.setScalar(Math.max(leaf.size * ramp(size, leaf.from - 1, leaf.from), 0.001))
          dummy.updateMatrix()
          mesh.setMatrixAt(i, dummy.matrix)
        })
        mesh.instanceMatrix.needsUpdate = true
      }
    }

    plant.current.scale.setScalar(scale * (1 + tree * TREE_SCALE))
    plant.current.rotation.z = Math.sin(time * 0.7) * 0.02 * ramp(size, 0.2, 1) - lean
    plant.current.rotation.x = Math.sin(time * 0.53 + 0.6) * 0.015 + bow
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
        <instancedMesh
          ref={extraLeaves}
          args={[leaves.side, undefined, EXTRA_LEAVES.length]}
          frustumCulled={false}
          visible={false}
        >
          <meshLambertMaterial {...PAINTED} flatShading={false} />
        </instancedMesh>
      </group>
    </group>
  )
}

export default Sprout
