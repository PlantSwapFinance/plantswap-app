import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { createFace, loadLogo } from 'components/Scene3D/coinFace'
import createCoinGeometry from 'components/Scene3D/createCoinGeometry'
import { COIN_GOLD } from 'components/Effects3D/stage'
import BlobShadows from '../BlobShadows'
import SeedMound from '../SeedMound'
import Sprout from '../Sprout'
import { clamp01, getStoryStep, ramp, smoothRamp } from '../journeyMap'
import { useJourneyState } from '../journeyState'
import { STOPS } from '../journeyMap'
import useCoinModel from '../useCoinModel'
import { useModels } from '../models'
import { getRiverPoint } from '../riverPath'
import { STORY } from '../world'

const BNB_LOGO = ['/images/tokens/bnb.png']
const PLANT_LOGO = ['/images/tokens/PLANT.png']

const COIN_RADIUS = 0.95
/** Where the coin hangs while it is swapped. */
const COIN_Y = 2.05
/** It turns this often while it is swapped. A half more than whole turns, so it ends on its other side. */
const TURNS = 1.5
/** The size of the plant the story grows. */
const PLANT_SIZE = 1.5

/** Lit a little from within, so the logos keep their colours in the shade. */
const createFaceMaterial = (map: THREE.Texture) =>
  new THREE.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ffffff',
    emissiveIntensity: 0.28,
    roughness: 0.36,
    metalness: 0.05,
  })

/** A coin with BNB on one side and PLANT on the other. */
const useSwapCoin = () => {
  const coin = useMemo(() => {
    const faces = { bnb: createFace(), plant: createFace() }
    return {
      faces,
      geometry: createCoinGeometry(),
      // In the order of a cylinder's groups: the rim, then the face to the front and the one to the back.
      materials: [
        new THREE.MeshStandardMaterial({ color: COIN_GOLD, roughness: 0.32, metalness: 0.45 }),
        createFaceMaterial(faces.bnb.texture),
        createFaceMaterial(faces.plant.texture),
      ],
    }
  }, [])
  useEffect(() => {
    let current = true
    loadLogo(BNB_LOGO).then((logo) => current && logo && coin.faces.bnb.draw(logo))
    loadLogo(PLANT_LOGO).then((logo) => current && logo && coin.faces.plant.draw(logo))
    return () => {
      current = false
      coin.geometry.dispose()
      coin.materials.forEach((material) => material.dispose())
      Object.values(coin.faces).forEach(({ texture }) => texture.dispose())
    }
  }, [coin])
  return coin
}

const SHARED_COINS = 12
/** Where on the river's way the coins of the plant join it. */
const JOIN_TRIP = 0.36
const joinPoint = new THREE.Vector3()
const dummy = new THREE.Object3D()

/** The plant's coins hop over to the river. All motion comes from the scroll, so it runs backwards too. */
const SharedCoins: React.FC = () => {
  const journey = useJourneyState()
  const mesh = useRef<THREE.InstancedMesh>(null)
  const { geometry, material } = useCoinModel()

  useFrame(() => {
    if (!mesh.current) return
    const share = ramp(getStoryStep(journey.progress), 2.05, 3) + ramp(journey.progress, STOPS.storyEnd, 1.08) * 0.3
    for (let i = 0; i < SHARED_COINS; i++) {
      const trip = clamp01((share - (i / SHARED_COINS) * 0.72) / 0.42)
      getRiverPoint(i % 3, JOIN_TRIP + (i % 4) * 0.015, 0.5, joinPoint)
      const startX = STORY.x + Math.sin(i * 2.4) * 0.5
      const startY = 1.5 + Math.cos(i * 1.7) * 0.45
      dummy.position.set(
        THREE.MathUtils.lerp(startX, joinPoint.x, trip),
        THREE.MathUtils.lerp(startY, joinPoint.y, trip) + 9 * trip * (1 - trip),
        THREE.MathUtils.lerp(STORY.z + 0.4, joinPoint.z, trip),
      )
      dummy.rotation.set(Math.PI / 2 + trip * 7, 0, trip * 5 + i)
      dummy.scale.setScalar(0.5 * ramp(trip, 0, 0.12) * (1 - ramp(trip, 0.9, 1)))
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
    }
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, material, SHARED_COINS]}
      frustumCulled={false}
      castShadow
      dispose={null}
    />
  )
}

const BLOB = [{ x: STORY.x, z: STORY.z, width: 3.6, depth: 2.2 }]

/** The story of one coin: swapped from BNB, planted, and shared through the river. */
const StoryStop: React.FC = () => {
  const journey = useJourneyState()
  const models = useModels()
  const { geometry, materials } = useSwapCoin()
  const stage = useRef<THREE.Group>(null)
  const coin = useRef<THREE.Mesh>(null)
  const growth = useRef(0)

  useFrame(() => {
    if (!stage.current || !coin.current) return
    const { progress, time } = journey
    const step = getStoryStep(progress)
    const arrival = smoothRamp(progress, STOPS.farmEnd - 0.02, STOPS.storyStart)
    // It makes room before the camera turns to the fund.
    stage.current.scale.setScalar(Math.max(1 - smoothRamp(progress, STOPS.storyEnd + 0.02, STOPS.fundStart), 0.001))

    const flip = smoothRamp(step, 0.3, 0.95)
    const fall = smoothRamp(step, 0.98, 1.3)
    coin.current.visible = fall < 1 && arrival > 0
    coin.current.position.y =
      COIN_Y +
      (1 - arrival) * 3 +
      Math.sin(time * 1.2) * 0.06 * (1 - fall) +
      Math.sin(flip * Math.PI) * 0.45 -
      fall * 2.4
    // On its edge when it goes in, like into a slot.
    coin.current.rotation.set(
      0,
      flip * TURNS * Math.PI * 2 + (1 - flip) * 0.28 + Math.sin(time * 0.8) * 0.1,
      fall * 1.4,
    )
    coin.current.scale.setScalar(COIN_RADIUS * arrival * (1 - fall * 0.35))

    growth.current = ramp(step, 1.2, 1.72) + ramp(step, 2, 3) * 0.9
  })

  return (
    <>
      <group ref={stage} position={[STORY.x, 0, STORY.z]}>
        <group scale={PLANT_SIZE}>
          <group scale={[0.82, 1.15, 1]}>
            <SeedMound />
          </group>
          <Sprout growth={growth} position={[0, 0.12, 0]} />
        </group>
        <mesh ref={coin} geometry={geometry} material={materials} castShadow />
      </group>
      <BlobShadows blobs={BLOB} />
      {models && (
        <React.Suspense fallback={null}>
          <SharedCoins />
        </React.Suspense>
      )}
    </>
  )
}

export default StoryStop
