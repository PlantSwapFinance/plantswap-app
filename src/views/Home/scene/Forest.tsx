import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { createBlobGeometry, createBlobTexture } from './BlobShadows'
import { COIN_COUNT, getTreeAge, getTreeCoins } from './coinFlow'
import { TreeSpot, createRandom, getForestSpots } from './forestLayout'
import { PAINTED, createLeafTreeGeometry } from './geometry'
import { useJourneyState } from './journeyState'
import { FARM_EDGE_X, FORK, TREES_LANE_END } from './world'

/** The coin that plants each tree. Always the full set, so a drop in quality never fells a tree. */
const TREE_COINS = getTreeCoins(COIN_COUNT.full)

/**
 * Left of the trees lane and far behind the river, off the farm. Never on the right, where
 * coins on their way to a tree would cross the other two lanes.
 */
const isFree = (x: number, z: number): boolean => {
  // The farm is still in sight when the first trees come up.
  const besideLane = x > FARM_EDGE_X && x < FORK.x - 4.6 && z > FORK.z - 0.8
  const behindRiver = x < FORK.x - 1 && z < FORK.z - 6.4
  return besideLane || behindRiver
}

/** One tree in this many stands right where the lane ends, clear of the page's text. */
const GROVE_EVERY = 17

const GROVE_SPOTS = getForestSpots(
  Math.ceil(TREE_COINS.length / GROVE_EVERY),
  {
    minX: TREES_LANE_END.x - 1.3,
    maxX: TREES_LANE_END.x + 1.1,
    minZ: TREES_LANE_END.z + 0.5,
    maxZ: TREES_LANE_END.z + 2.6,
    isFree: () => true,
  },
  0.8,
)

const WOOD_SPOTS = getForestSpots(
  TREE_COINS.length - GROVE_SPOTS.length,
  { minX: FORK.x - 18, maxX: FORK.x, minZ: -17.5, maxZ: 3.4, isFree },
  1.15,
)

/** One spot per coin of the trees lane, in the order the coins come. */
export const FOREST_SPOTS: TreeSpot[] = TREE_COINS.map((_, i) =>
  i % GROVE_EVERY === 0 ? GROVE_SPOTS[i / GROVE_EVERY] : WOOD_SPOTS[i - Math.floor(i / GROVE_EVERY) - 1],
)

/** How long a tree takes to spring up, in units of flow. */
const GROW_FLOW = 0.09

/** Overshoots a little and settles at 1. A function of time, so it runs backwards too. */
const spring = (x: number): number => {
  if (x <= 0) return 0
  if (x >= 1) return 1
  return 1 - Math.exp(-6 * x) * Math.cos(x * 9) * (1 - x)
}

const dummy = new THREE.Object3D()

/** A tree springs up wherever a coin of the trees lane lands. */
const Forest: React.FC = () => {
  const journey = useJourneyState()
  const trees = useRef<THREE.InstancedMesh>(null)
  const shadows = useRef<THREE.InstancedMesh>(null)
  const drawnFlow = useRef(-1)

  const geometry = useMemo(createLeafTreeGeometry, [])
  const blob = useMemo(createBlobGeometry, [])
  const blobTexture = useMemo(createBlobTexture, [])
  useEffect(
    () => () => {
      geometry.dispose()
      blob.dispose()
      blobTexture.dispose()
    },
    [geometry, blob, blobTexture],
  )
  const looks = useMemo(() => {
    const random = createRandom(11)
    return FOREST_SPOTS.map(() => ({ yaw: random() * Math.PI * 2, size: 0.95 + random() * 0.65 }))
  }, [])

  useFrame(() => {
    if (!trees.current || !shadows.current || drawnFlow.current === journey.flow) return
    drawnFlow.current = journey.flow
    FOREST_SPOTS.forEach((spot, i) => {
      const grown = spring(getTreeAge(TREE_COINS[i], journey.flow) / GROW_FLOW)
      const size = looks[i].size * grown
      dummy.rotation.set(0, looks[i].yaw, 0)
      dummy.position.set(spot.x, 0, spot.z)
      // Tall and thin first, then it fills out.
      dummy.scale.set(size * (0.6 + 0.4 * grown), size, size * (0.6 + 0.4 * grown))
      dummy.updateMatrix()
      trees.current?.setMatrixAt(i, dummy.matrix)
      dummy.position.y = 0.035
      dummy.scale.set(size * 1.7, 1, size * 1.7)
      dummy.updateMatrix()
      shadows.current?.setMatrixAt(i, dummy.matrix)
    })
    trees.current.instanceMatrix.needsUpdate = true
    shadows.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <instancedMesh ref={shadows} args={[blob, undefined, FOREST_SPOTS.length]} frustumCulled={false}>
        <meshBasicMaterial map={blobTexture} transparent depthWrite={false} />
      </instancedMesh>
      <instancedMesh
        ref={trees}
        args={[geometry, undefined, FOREST_SPOTS.length]}
        frustumCulled={false}
        castShadow
        receiveShadow
      >
        <meshLambertMaterial {...PAINTED} />
      </instancedMesh>
    </>
  )
}

export default Forest
