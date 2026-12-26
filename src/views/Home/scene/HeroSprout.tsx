import * as THREE from 'three'
import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useScene3D } from 'components/Scene3D'
import Scene3D from 'components/Scene3D/Scene3D'
import { getPalette } from './palette'
import ReadySignal from './ReadySignal'
import SeedMound from './SeedMound'
import Sprout, { FULL_TREE } from './Sprout'
import { ramp } from './journeyMap'
import usePlantGrowth from './usePlantGrowth'

const FOV = 30
const CAMERA = { position: [0, 1.5, 6] as [number, number, number], fov: FOV, near: 0.1, far: 30 }
/** Half of what the camera has to take in around its target, for a seed, the plant of the logo and a small tree. */
const SEED_HALF = 0.95
const PLANT_HALF = 1.32
const TREE_HALF = 1.66
const VIEW_DAMPING = 3

const target = new THREE.Vector3()

/** Keeps the whole plant in view, whatever its size. */
const PlantCamera: React.FC<{ goal: number }> = ({ goal }) => {
  const { reducedMotion } = useScene3D()
  const half = useRef<number | null>(null)
  useFrame(({ camera, size }, delta) => {
    const wanted =
      goal < 1
        ? THREE.MathUtils.lerp(SEED_HALF, PLANT_HALF, goal)
        : THREE.MathUtils.lerp(PLANT_HALF, TREE_HALF, ramp(goal, 1, FULL_TREE))
    half.current =
      half.current === null || reducedMotion
        ? wanted
        : THREE.MathUtils.damp(half.current, wanted, VIEW_DAMPING, Math.min(delta, 0.1))
    const distance = half.current / Math.tan(THREE.MathUtils.degToRad(FOV / 2)) / Math.min(1, size.width / size.height)
    // The mound stays at the bottom of the picture.
    target.set(0, half.current - 0.34, 0)
    camera.position.set(0.1, target.y + distance * 0.12, distance)
    camera.lookAt(target)
  })
  return null
}

interface HeroSproutProps {
  /** As `LandScene.growth`. */
  growth: number
  isDark: boolean
  onReady: () => void
}

const Plant: React.FC<{ goal: number }> = ({ goal }) => {
  const growth = usePlantGrowth(goal)
  return <Sprout growth={growth} position={[0, 0.12, 0]} />
}

/**
 * The plant of the hero alone, where the journey does not run: phones, and a
 * still one under reduced motion. It takes the place of the picture. Loaded
 * lazily, inside a <Scene3DBoundary>.
 */
const HeroSprout: React.FC<HeroSproutProps> = ({ growth, isDark, onReady }) => {
  const palette = getPalette(isDark)
  return (
    <Scene3D decorative clickThrough camera={CAMERA}>
      <PlantCamera goal={growth} />
      <hemisphereLight
        args={[palette.hemisphereSky, palette.hemisphereGround]}
        intensity={palette.hemisphereIntensity}
      />
      <directionalLight position={[-6, 12, 9]} color={palette.sun} intensity={palette.sunIntensity} />
      <SeedMound />
      <Plant goal={growth} />
      <ReadySignal onReady={onReady} />
    </Scene3D>
  )
}

export default HeroSprout
