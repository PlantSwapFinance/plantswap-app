import * as THREE from 'three'
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Hotspots } from '../../land/hotspots'
import { LAND } from '../../land/landLayout'
import type { LandScene } from '../../land/landModel'
import BlobShadows from '../BlobShadows'
import LandCrops from '../LandCrops'
import SeedMound from '../SeedMound'
import Sprout from '../Sprout'
import { createRandom } from '../forestLayout'
import { PAINTED, createCropGeometry, mergeParts, paint } from '../geometry'
import { smoothRamp } from '../journeyMap'
import { useJourneyState } from '../journeyState'
import type { JourneyPalette } from '../palette'
import usePlantGrowth from '../usePlantGrowth'
import usePlantPose from '../usePlantPose'
import { FIELD } from '../world'

/** How fast the camera moves when the land changes. */
const VIEW_DAMPING = 2

/** About half way up the plant. */
const PLANT_MIDDLE: [number, number, number] = [0, 1, 0]

const SPROUT_BLOB = [{ x: 0, z: 0.02, width: 1.7, depth: 1 }]

interface Crop {
  x: number
  z: number
  yaw: number
  size: number
  /** When it comes up, in journey progress. Nearest to the sprout first. */
  start: number
}

/** The rows of the field stop short of the visitor's land. */
const LAND_MARGIN = 0.45
const isOnLand = (x: number, z: number): boolean =>
  x > LAND.minX - LAND_MARGIN &&
  x < LAND.maxX + LAND_MARGIN &&
  z > LAND.minZ - LAND_MARGIN &&
  z < LAND.maxZ + LAND_MARGIN

const createCrops = (): Crop[] => {
  const random = createRandom(7)
  const crops: Crop[] = []
  for (let { minZ: z } = FIELD; z <= FIELD.maxZ + 0.01; z += FIELD.stepZ) {
    for (let { minX: x } = FIELD; x <= FIELD.maxX + 0.01; x += FIELD.stepX) {
      const distance = Math.hypot(x, z)
      if (!isOnLand(x, z)) {
        crops.push({
          x: x + (random() - 0.5) * 0.2,
          z: z + (random() - 0.5) * 0.14,
          yaw: (random() - 0.5) * 1.6,
          size: 0.95 + random() * 0.4,
          start: 0.13 + Math.min(distance, 13) * 0.012,
        })
      }
    }
  }
  return crops
}

const dummy = new THREE.Object3D()

interface SeedStopProps {
  palette: JourneyPalette
  land: LandScene
  hotspots: Hotspots
  /** The section of the page the plant is in. It leans towards the mouse there. */
  hero?: React.RefObject<HTMLElement | null>
}

/** The hero: the visitor's land around the sprout, which then turns out to be one plot in a whole field. */
const SeedStop: React.FC<SeedStopProps> = ({ palette, land, hotspots, hero }) => {
  const journey = useJourneyState()
  const growth = usePlantGrowth(land.growth)
  const pose = usePlantPose(hero, PLANT_MIDDLE)
  const field = useRef<THREE.InstancedMesh>(null)
  const drawnProgress = useRef(-1)
  /** The first frame starts in place, without a camera move. */
  const framed = useRef(false)

  const crops = useMemo(createCrops, [])
  const cropGeometry = useMemo(createCropGeometry, [])
  const furrows = useMemo(() => {
    const rows: THREE.BufferGeometry[] = []
    const length = FIELD.maxX - FIELD.minX + 1.4
    for (let { minZ: z } = FIELD; z <= FIELD.maxZ + 0.01; z += FIELD.stepZ) {
      const row = new THREE.CylinderGeometry(0.32, 0.32, length, 6, 1)
      rows.push(
        paint(row, '#ffffff', {
          position: [(FIELD.minX + FIELD.maxX) / 2, 0, z],
          rotation: [0, 0, Math.PI / 2],
          scale: [0.22, 1, 1],
        }),
      )
    }
    return mergeParts(rows)
  }, [])
  useEffect(
    () => () => {
      cropGeometry.dispose()
      furrows.dispose()
    },
    [cropGeometry, furrows],
  )

  useLayoutEffect(() => {
    drawnProgress.current = -1
  }, [crops])

  useFrame((_, frameDelta) => {
    const delta = Math.min(frameDelta, 0.1)
    const { landView } = journey
    const hasCrops = land.crops.length > 0
    // The camera waits for a plant that is still shrinking, so it never flies into its leaves.
    const shrinking = growth.current > land.growth + 0.2
    const plot = hasCrops || shrinking ? 1 : 0
    const seed = plot || land.growth > 0 ? 0 : 1
    landView.plot = framed.current ? THREE.MathUtils.damp(landView.plot, plot, VIEW_DAMPING, delta) : plot
    landView.seed = framed.current ? THREE.MathUtils.damp(landView.seed, seed, VIEW_DAMPING, delta) : seed
    framed.current = true

    // The field only changes with the scroll.
    const mesh = field.current
    if (!mesh || Math.abs(drawnProgress.current - journey.progress) < 0.0002) return
    drawnProgress.current = journey.progress
    crops.forEach((crop, i) => {
      const size = crop.size * smoothRamp(journey.progress, crop.start, crop.start + 0.09)
      dummy.position.set(crop.x, 0.04, crop.z)
      dummy.rotation.set(0, crop.yaw, 0)
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <mesh geometry={furrows} receiveShadow>
        <meshLambertMaterial color={palette.furrow} flatShading />
      </mesh>
      <instancedMesh
        ref={field}
        args={[cropGeometry, undefined, crops.length]}
        frustumCulled={false}
        castShadow
        receiveShadow
      >
        <meshLambertMaterial {...PAINTED} />
      </instancedMesh>
      <BlobShadows blobs={SPROUT_BLOB} />
      <SeedMound />
      <LandCrops land={land} hotspots={hotspots} />
      <Sprout growth={growth} pose={pose} position={[0, 0.12, 0]} />
    </>
  )
}

export default SeedStop
