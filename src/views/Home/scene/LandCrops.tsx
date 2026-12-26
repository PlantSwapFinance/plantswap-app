import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CROP_RADIUS, LAND, LAND_SPOTS } from '../land/landLayout'
import type { Hotspots } from '../land/hotspots'
import type { LandCrop, LandKind, LandScene } from '../land/landModel'
import { createBlobGeometry, createBlobTexture } from './BlobShadows'
import { LEAF_DARK, LEAF_LIGHT, PAINTED, STEM, createCropGeometry, mergeParts, paint } from './geometry'
import { smoothRamp } from './journeyMap'
import { useJourneyState } from './journeyState'

const WOOD = '#b98a5a'
const WOOD_DARK = '#9a6f45'
const SOIL = '#7a5138'

/** Rows of leafy plants, like the field around them, only larger. */
const createFarmGeometry = () => {
  const plant = createCropGeometry()
  const parts = [
    { x: 0, z: 0.05, scale: 1, yaw: 0.2 },
    { x: -0.24, z: -0.12, scale: 0.72, yaw: 1.5 },
    { x: 0.24, z: -0.1, scale: 0.78, yaw: -1.1 },
  ].map(({ x, z, scale, yaw }) => plant.clone().scale(scale, scale, scale).rotateY(yaw).translate(x, 0, z))
  plant.dispose()
  return mergeParts(parts)
}

/** A raised bed with a round bush. */
export const createGardenGeometry = () =>
  mergeParts([
    paint(new THREE.CylinderGeometry(0.34, 0.29, 0.2, 8), WOOD, { position: [0, 0.1, 0] }),
    paint(new THREE.CylinderGeometry(0.29, 0.29, 0.04, 8), SOIL, { position: [0, 0.2, 0] }),
    paint(new THREE.CylinderGeometry(0.04, 0.05, 0.3, 5), STEM, { position: [0, 0.34, 0] }),
    paint(new THREE.IcosahedronGeometry(0.31, 1), LEAF_LIGHT, { position: [0, 0.68, 0] }),
    paint(new THREE.IcosahedronGeometry(0.22, 1), LEAF_DARK, { position: [-0.17, 0.57, 0.06] }),
    paint(new THREE.IcosahedronGeometry(0.2, 1), LEAF_DARK, { position: [0.18, 0.6, -0.04] }),
  ])

/** Two planters, one above the other, as on the Vertical Gardens page. */
export const createTowerGeometry = () => {
  const tuft = (x: number, y: number, z: number, size: number, color: string) =>
    paint(new THREE.IcosahedronGeometry(size, 0), color, { position: [x, y, z] })
  return mergeParts([
    paint(new THREE.BoxGeometry(0.64, 0.24, 0.5), WOOD, { position: [0, 0.12, 0] }),
    paint(new THREE.BoxGeometry(0.1, 0.5, 0.1), WOOD_DARK, { position: [0, 0.46, -0.08] }),
    paint(new THREE.BoxGeometry(0.46, 0.2, 0.36), WOOD, { position: [0, 0.74, -0.04] }),
    tuft(-0.21, 0.3, 0.1, 0.13, LEAF_LIGHT),
    tuft(0, 0.29, 0.14, 0.12, LEAF_DARK),
    tuft(0.21, 0.3, 0.1, 0.13, LEAF_LIGHT),
    tuft(-0.12, 0.92, -0.02, 0.15, LEAF_DARK),
    tuft(0.12, 0.93, -0.02, 0.16, LEAF_LIGHT),
  ])
}

const KINDS: LandKind[] = ['farm', 'garden', 'verticalGarden']

type Point = [number, number, number]

/** Where the fruit hangs, best places first. All on the side of the visitor. */
const FRUIT_SPOTS: Record<LandKind, Point[]> = {
  farm: [
    [-0.16, 0.62, 0.16],
    [0.16, 0.44, 0.18],
    [-0.02, 0.86, 0.12],
    [-0.3, 0.44, 0.06],
    [0.32, 0.6, 0.02],
  ],
  garden: [
    [0.08, 0.74, 0.29],
    [-0.19, 0.6, 0.26],
    [0.24, 0.6, 0.15],
    [-0.08, 0.92, 0.18],
    [0.02, 0.54, 0.3],
  ],
  verticalGarden: [
    [0.1, 0.87, 0.16],
    [-0.13, 0.9, 0.15],
    [0.12, 0.27, 0.27],
    [-0.13, 0.28, 0.27],
    [0, 0.38, 0.22],
  ],
}
const FRUITS_PER_CROP = 5
const FRUIT_RADIUS = 0.075
/** The height of a full-grown crop, for its hotspot. */
const CROP_HEIGHT = 1.05

const UNRIPE = new THREE.Color('#a8cf4a')
const RIPE = new THREE.Color('#ff5a2b')

/** How fast crops and fruit reach a new size. Higher is faster. */
const GROWTH_DAMPING = 3.5
/** A crop shrinks to this before another one takes its place. */
const GONE = 0.02
/** The fields rise with the scroll: past this progress the land is out of the visitor's hands. */
const HOTSPOTS_UNTIL = 0.12

/** What stands on one spot now. It follows the crop that should stand there. */
interface Grown {
  key: string
  crop: LandCrop | null
  size: number
  ripeness: number
}

/** Low planks around the soil, open towards the visitor. */
const createLandGeometry = () => {
  const width = LAND.maxX - LAND.minX
  const depth = LAND.maxZ - LAND.minZ
  const x = (LAND.minX + LAND.maxX) / 2
  const z = (LAND.minZ + LAND.maxZ) / 2
  const parts = [
    paint(new THREE.BoxGeometry(width, 0.12, depth), '#805a41', { position: [x, 0.02, z] }),
    paint(new THREE.BoxGeometry(width + 0.12, 0.2, 0.08), WOOD, { position: [x, 0.08, LAND.minZ] }),
    paint(new THREE.BoxGeometry(width + 0.12, 0.2, 0.08), WOOD, { position: [x, 0.08, LAND.maxZ] }),
    paint(new THREE.BoxGeometry(0.08, 0.2, depth), WOOD, { position: [LAND.minX, 0.08, z] }),
    paint(new THREE.BoxGeometry(0.08, 0.2, depth), WOOD, { position: [LAND.maxX, 0.08, z] }),
  ]
  return mergeParts(parts)
}

const dummy = new THREE.Object3D()
const cropMatrix = new THREE.Matrix4()
const color = new THREE.Color()
const centre = new THREE.Vector3()
const top = new THREE.Vector3()

const hide = (element: HTMLElement) => {
  if (element.style.visibility !== 'hidden') element.style.setProperty('visibility', 'hidden')
}

/**
 * The visitor's land: one crop per stake around the plant of the hero, with
 * the rewards of each as fruit. It also keeps the hotspots of the page over
 * the crops they belong to.
 */
const LandCrops: React.FC<{ land: LandScene; hotspots: Hotspots }> = ({ land, hotspots }) => {
  const journey = useJourneyState()
  const meshes = useRef<Partial<Record<LandKind, THREE.InstancedMesh | null>>>({})
  const fruitMesh = useRef<THREE.InstancedMesh>(null)
  const shadowMesh = useRef<THREE.InstancedMesh>(null)
  const grown = useMemo(() => LAND_SPOTS.map((): Grown => ({ key: '', crop: null, size: 0, ripeness: 0 })), [])

  const geometries = useMemo(
    () => ({
      farm: createFarmGeometry(),
      garden: createGardenGeometry(),
      verticalGarden: createTowerGeometry(),
      fruit: new THREE.IcosahedronGeometry(FRUIT_RADIUS, 1),
      land: createLandGeometry(),
      shadow: createBlobGeometry(),
    }),
    [],
  )
  const shadowTexture = useMemo(createBlobTexture, [])
  useEffect(
    () => () => {
      Object.values(geometries).forEach((geometry) => geometry.dispose())
      shadowTexture.dispose()
    },
    [geometries, shadowTexture],
  )

  useFrame(({ camera, gl }, frameDelta) => {
    const fruits = fruitMesh.current
    const shadows = shadowMesh.current
    if (!fruits || !shadows) return
    const delta = Math.min(frameDelta, 0.1)
    const counts: Record<LandKind, number> = { farm: 0, garden: 0, verticalGarden: 0 }
    let fruitCount = 0
    let shadowCount = 0

    const clickable = journey.progress < HOTSPOTS_UNTIL && hotspots.current.size > 0
    const canvasBox = clickable ? gl.domElement.getBoundingClientRect() : null
    const layer = clickable ? hotspots.current.values().next().value?.offsetParent : null
    const layerBox = layer ? layer.getBoundingClientRect() : null
    if (!canvasBox || !layerBox) hotspots.current.forEach(hide)
    else camera.updateMatrixWorld()

    LAND_SPOTS.forEach((spot, i) => {
      const goal = land.crops[i] ?? null
      const key = goal ? `${land.owner}/${goal.id}` : ''
      const state = grown[i]
      if (state.key !== key && state.size < GONE) {
        state.key = key
        state.crop = goal
        state.size = 0
        state.ripeness = 0
      }
      const settled = state.key === key && goal !== null
      if (settled) state.crop = goal
      state.size = THREE.MathUtils.damp(state.size, settled ? goal.size : 0, GROWTH_DAMPING, delta)
      state.ripeness = THREE.MathUtils.damp(state.ripeness, settled ? goal.ripeness : 0, GROWTH_DAMPING, delta)
      const { crop, size } = state
      if (!crop || size < GONE) return

      const { kind } = crop
      const sway = Math.sin(journey.time * 1.1 + i * 1.7) * 0.025
      dummy.position.set(spot.x, 0.08, spot.z)
      dummy.rotation.set(0, spot.yaw, kind === 'verticalGarden' ? 0 : sway)
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      const mesh = meshes.current[kind]
      if (mesh) mesh.setMatrixAt(counts[kind], dummy.matrix)
      counts[kind] += 1
      cropMatrix.copy(dummy.matrix)

      dummy.position.set(spot.x, 0.1, spot.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(size * 1.2, 1, size)
      dummy.updateMatrix()
      shadows.setMatrixAt(shadowCount, dummy.matrix)
      shadowCount += 1

      // Fruit comes one by one, and turns red as the reward grows.
      const load = state.ripeness * FRUITS_PER_CROP
      color.lerpColors(UNRIPE, RIPE, smoothRamp(state.ripeness, 0.2, 0.8))
      for (let j = 0; j < Math.min(Math.ceil(load), FRUITS_PER_CROP); j++) {
        const pulse = state.ripeness > 0.8 ? 1 + Math.sin(journey.time * 2.4 + i + j) * 0.06 : 1
        centre.set(...FRUIT_SPOTS[kind][j]).applyMatrix4(cropMatrix)
        dummy.position.copy(centre)
        // Fruit shrinks less than its crop: a small stake can have a large reward.
        dummy.scale.setScalar(Math.min(load - j, 1) * (0.5 + size * 0.6) * pulse)
        dummy.updateMatrix()
        fruits.setMatrixAt(fruitCount, dummy.matrix)
        fruits.setColorAt(fruitCount, color)
        fruitCount += 1
      }

      const element = hotspots.current.get(crop.id)
      if (!element || !canvasBox || !layerBox) return
      if (!settled) {
        hide(element)
        return
      }
      centre.set(spot.x, 0.08, spot.z).project(camera)
      top.set(spot.x, 0.08 + CROP_HEIGHT * size, spot.z).project(camera)
      const height = ((top.y - centre.y) / 2) * canvasBox.height
      const width = (height / CROP_HEIGHT) * CROP_RADIUS * 2
      const x = canvasBox.left + ((centre.x + 1) / 2) * canvasBox.width - layerBox.left - width / 2
      const y = canvasBox.top + ((1 - top.y) / 2) * canvasBox.height - layerBox.top
      element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
      element.style.width = `${width.toFixed(1)}px`
      element.style.height = `${height.toFixed(1)}px`
      element.style.visibility = 'visible'
    })

    KINDS.forEach((kind) => {
      const mesh = meshes.current[kind]
      if (!mesh) return
      mesh.count = counts[kind]
      mesh.visible = counts[kind] > 0
      mesh.instanceMatrix.needsUpdate = true
    })
    fruits.count = fruitCount
    fruits.visible = fruitCount > 0
    fruits.instanceMatrix.needsUpdate = true
    if (fruits.instanceColor) fruits.instanceColor.needsUpdate = true
    shadows.count = shadowCount
    shadows.visible = shadowCount > 0
    shadows.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <mesh geometry={geometries.land} receiveShadow castShadow>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
      <instancedMesh
        ref={shadowMesh}
        args={[geometries.shadow, undefined, LAND_SPOTS.length]}
        frustumCulled={false}
        renderOrder={1}
      >
        <meshBasicMaterial map={shadowTexture} transparent depthWrite={false} />
      </instancedMesh>
      {KINDS.map((kind) => (
        <instancedMesh
          key={kind}
          ref={(mesh) => {
            meshes.current[kind] = mesh
          }}
          args={[geometries[kind], undefined, LAND_SPOTS.length]}
          frustumCulled={false}
          castShadow
          receiveShadow
        >
          <meshLambertMaterial {...PAINTED} />
        </instancedMesh>
      ))}
      <instancedMesh
        ref={fruitMesh}
        args={[geometries.fruit, undefined, LAND_SPOTS.length * FRUITS_PER_CROP]}
        frustumCulled={false}
        castShadow
      >
        <meshStandardMaterial roughness={0.35} />
      </instancedMesh>
    </>
  )
}

export default LandCrops
