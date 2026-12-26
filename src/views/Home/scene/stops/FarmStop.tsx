import * as THREE from 'three'
import React, { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import BlobShadows from '../BlobShadows'
import MergedBarn from '../MergedBarn'
import { createRandom } from '../forestLayout'
import { LEAF_DARK, LEAF_LIGHT, PAINTED, createCropGeometry, mergeParts, paint } from '../geometry'
import { STOPS, smoothRamp } from '../journeyMap'
import { useJourneyState } from '../journeyState'
import { useModels } from '../models'
import type { JourneyPalette } from '../palette'
import useCoinModel from '../useCoinModel'
import { BARN, FARM } from '../world'

const BARN_SCALE = 1.75
/** One coin at a time leaves the soil, on a steady beat. */
const POP_COUNT = 10
const POP_BEAT_SECONDS = 0.42
/** The share of its turn a coin spends in the air. */
const AIR_SHARE = 0.55
const POP_HEIGHT = 2.3

/** In line with the rows of the field, which end where these start. */
const ROWS = [1.5, 0, -1.5]
const PLANTS_PER_ROW = 7
const PLANT_SPACING = 0.95
const ROW_START_X = FARM.x - 2.2
const ROW_LENGTH = PLANTS_PER_ROW * PLANT_SPACING

const getSpot = (index: number) => ({
  x: ROW_START_X + (index % PLANTS_PER_ROW) * PLANT_SPACING,
  z: FARM.z + ROWS[Math.floor(index / PLANTS_PER_ROW) % ROWS.length],
})

const dummy = new THREE.Object3D()

/** PLANT coins hopping out of the crop rows, one per beat. */
const CoinPops: React.FC = () => {
  const journey = useJourneyState()
  const mesh = useRef<THREE.InstancedMesh>(null)
  const { geometry, material } = useCoinModel()

  useFrame(() => {
    if (!mesh.current) return
    // They come and go with the stop. When the river leaves, it takes over.
    const presence =
      smoothRamp(journey.progress, STOPS.seedEnd + 0.03, STOPS.farmStart) *
      (1 - smoothRamp(journey.progress, STOPS.farmEnd + 0.02, STOPS.farmEnd + 0.08))
    const beats = journey.time / POP_BEAT_SECONDS
    for (let i = 0; i < POP_COUNT; i++) {
      const turn = (beats + i) / POP_COUNT
      const inAir = (turn % 1) / AIR_SHARE
      // A different plant each turn, never the same one twice in a row.
      const spot = getSpot((i * 8 + Math.floor(turn) * 5) % (PLANTS_PER_ROW * ROWS.length))
      const visible = inAir < 1 ? presence : 0
      dummy.position.set(spot.x, 0.1 + POP_HEIGHT * 4 * inAir * (1 - inAir), spot.z)
      dummy.rotation.set(Math.PI / 2, 0, inAir * Math.PI * 3)
      dummy.scale.setScalar(0.62 * visible * Math.min(1, inAir * 6, (1 - inAir) * 6))
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
    }
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[geometry, material, POP_COUNT]} frustumCulled={false} castShadow dispose={null} />
  )
}

const createProps = (): THREE.BufferGeometry => {
  const random = createRandom(21)
  const wood = '#b98a5a'
  const parts: THREE.BufferGeometry[] = []
  // A fence behind the rows, open in front of the barn.
  for (let i = 0; i < 9; i++) {
    const x = FARM.x - 6.6 + i * 1.35
    if (x < BARN.x - 2.4) {
      parts.push(paint(new THREE.BoxGeometry(0.12, 0.8, 0.12), wood, { position: [x, 0.4, -4.4] }))
      parts.push(paint(new THREE.BoxGeometry(1.35, 0.09, 0.06), wood, { position: [x + 0.67, 0.62, -4.4] }))
      parts.push(paint(new THREE.BoxGeometry(1.35, 0.09, 0.06), wood, { position: [x + 0.67, 0.34, -4.4] }))
    }
  }
  // Silo.
  const siloX = BARN.x + 3.3
  parts.push(
    paint(new THREE.CylinderGeometry(0.85, 0.85, 3.4, 12), '#e8e3d3', { position: [siloX, 1.7, BARN.z - 0.4] }),
  )
  parts.push(
    paint(new THREE.SphereGeometry(0.88, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), LEAF_DARK, {
      position: [siloX, 3.4, BARN.z - 0.4],
    }),
  )
  parts.push(
    paint(new THREE.CylinderGeometry(0.87, 0.87, 0.16, 12), LEAF_LIGHT, { position: [siloX, 2.5, BARN.z - 0.4] }),
  )
  // Hay.
  const bales = [
    [BARN.x + 2.6, 0.42, BARN.z + 2.9],
    [BARN.x + 3.5, 0.42, BARN.z + 2.6],
    [BARN.x + 3.05, 1.1, BARN.z + 2.75],
  ]
  bales.forEach(([x, y, z]) => {
    parts.push(
      paint(new THREE.CylinderGeometry(0.42, 0.42, 0.8, 9), '#e5bd57', {
        position: [x, y, z],
        rotation: [Math.PI / 2, random() * 0.6, 0],
      }),
    )
  })
  return mergeParts(parts)
}

const BLOBS = [
  { x: BARN.x, z: BARN.z, width: 7, depth: 6 },
  { x: BARN.x + 3.3, z: BARN.z - 0.3, width: 2.8, depth: 2.6 },
  { x: BARN.x + 3, z: BARN.z + 2.8, width: 2.8, depth: 1.8 },
]

/** "Farm $PLANT with us": the barn, and rows of plants that give coins. */
const FarmStop: React.FC<{ palette: JourneyPalette }> = ({ palette }) => {
  const models = useModels()
  const props = useMemo(createProps, [])
  const rows = useMemo(() => {
    const random = createRandom(3)
    const plant = createCropGeometry()
    const parts: THREE.BufferGeometry[] = []
    for (let i = 0; i < PLANTS_PER_ROW * ROWS.length; i++) {
      const { x, z } = getSpot(i)
      const copy = plant.clone()
      copy.applyMatrix4(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, 0.06, z),
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (random() - 0.5) * 1.4),
          new THREE.Vector3().setScalar(1.05 + random() * 0.3),
        ),
      )
      parts.push(copy)
    }
    plant.dispose()
    return mergeParts(parts)
  }, [])
  const furrows = useMemo(
    () =>
      mergeParts(
        ROWS.map((z) =>
          paint(new THREE.CylinderGeometry(0.32, 0.32, ROW_LENGTH + 0.4, 6, 1), '#ffffff', {
            position: [ROW_START_X + ROW_LENGTH / 2 - PLANT_SPACING / 2, 0, FARM.z + z],
            rotation: [0, 0, Math.PI / 2],
            scale: [0.22, 1, 1],
          }),
        ),
      ),
    [],
  )
  useEffect(
    () => () => {
      props.dispose()
      rows.dispose()
      furrows.dispose()
    },
    [props, rows, furrows],
  )

  return (
    <>
      <mesh geometry={props} castShadow receiveShadow>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
      <mesh geometry={furrows} receiveShadow>
        <meshLambertMaterial color={palette.furrow} flatShading />
      </mesh>
      <mesh geometry={rows} castShadow receiveShadow>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
      <BlobShadows blobs={BLOBS} />
      {/* Models arrive after the hero: nothing else waits for them. */}
      {models && (
        <Suspense fallback={null}>
          <MergedBarn position={[BARN.x, 0, BARN.z]} rotation={[0, Math.PI / 2 - 0.3, 0]} scale={BARN_SCALE} />
        </Suspense>
      )}
      {models && (
        <Suspense fallback={null}>
          <CoinPops />
        </Suspense>
      )}
    </>
  )
}

export default FarmStop
