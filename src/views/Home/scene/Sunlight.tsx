import * as THREE from 'three'
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useScene3D } from 'components/Scene3D'
import { useJourneyState } from './journeyState'
import type { JourneyPalette } from './palette'

/** From the left and behind the visitor, so shadows fall to the right and away. */
const SUN = new THREE.Vector3(-7, 12, 8).normalize().multiplyScalar(44)
const SHADOW_MAP = 2048
/** The lit box is this much of the camera's distance, between these two. */
const REACH = { share: 0.78, min: 6.5, max: 27 }
/** The box grows in steps: resizing it every frame would make every shadow edge crawl. */
const REACH_STEP = 1.25

/** Something for smooth surfaces to reflect: sky above, meadow below, and one soft window of sun. */
const createSurroundings = (palette: JourneyPalette): THREE.Scene => {
  const scene = new THREE.Scene()
  const dome = new THREE.SphereGeometry(10, 24, 16)
  const colors = new Float32Array(dome.attributes.position.count * 3)
  const sky = new THREE.Color(palette.hemisphereSky)
  const horizon = new THREE.Color(palette.horizon)
  const ground = new THREE.Color(palette.hemisphereGround)
  const color = new THREE.Color()
  for (let i = 0; i < dome.attributes.position.count; i++) {
    const height = dome.attributes.position.getY(i) / 10
    color.copy(horizon).lerp(height > 0 ? sky : ground, Math.min(Math.abs(height) * 2, 1))
    color.toArray(colors, i * 3)
  }
  dome.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  scene.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })))
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(palette.sun).multiplyScalar(6) }),
  )
  sun.position.copy(SUN).setLength(8)
  sun.lookAt(0, 0, 0)
  scene.add(sun)
  return scene
}

/** The light of the journey. On capable devices the sun casts real shadows, in a box that goes along with the camera. */
const Sunlight: React.FC<{ palette: JourneyPalette }> = ({ palette }) => {
  const journey = useJourneyState()
  const { quality } = useScene3D()
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const light = useRef<THREE.DirectionalLight>(null)
  const target = useMemo(() => new THREE.Object3D(), [])
  const shadows = quality === 'full'

  useLayoutEffect(() => {
    if (!light.current) return
    const { shadow } = light.current
    shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP)
    shadow.bias = -0.0006
    shadow.normalBias = 0.035
    shadow.radius = 5
    shadow.camera.near = 4
    shadow.camera.far = 90
  }, [])

  useEffect(() => {
    const generator = new THREE.PMREMGenerator(gl)
    const surroundings = createSurroundings(palette)
    const map = generator.fromScene(surroundings, 0.03)
    scene.environment = map.texture
    scene.environmentIntensity = palette.reflections
    generator.dispose()
    surroundings.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      object.geometry.dispose()
      object.material.dispose()
    })
    return () => {
      scene.environment = null
      map.dispose()
    }
  }, [gl, scene, palette])

  useFrame(({ camera }) => {
    if (!light.current) return
    const { x, y, z } = journey.target
    if (shadows) {
      const box = light.current.shadow.camera
      const distance = Math.hypot(camera.position.x - x, camera.position.y - y, camera.position.z - z)
      const reach = THREE.MathUtils.clamp(
        Math.ceil((distance * REACH.share) / REACH_STEP) * REACH_STEP,
        REACH.min,
        REACH.max,
      )
      if (box.right !== reach) {
        box.left = -reach
        box.right = reach
        box.top = reach
        box.bottom = -reach
        box.updateProjectionMatrix()
      }
    }
    // In steps too, for the same reason.
    target.position.set(Math.round(x * 2) / 2, 0, Math.round(z * 2) / 2)
    target.updateMatrixWorld()
    light.current.position.copy(target.position).add(SUN)
  })

  return (
    <>
      <hemisphereLight
        args={[palette.hemisphereSky, palette.hemisphereGround]}
        intensity={palette.hemisphereIntensity}
      />
      <primitive object={target} />
      <directionalLight
        ref={light}
        target={target}
        color={palette.sun}
        intensity={palette.sunIntensity}
        castShadow={shadows}
      />
    </>
  )
}

export default Sunlight
