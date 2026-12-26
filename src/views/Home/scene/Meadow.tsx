import * as THREE from 'three'
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useScene3D } from 'components/Scene3D'
import { createRandom } from './forestLayout'
import { useJourneyState } from './journeyState'
import type { JourneyPalette } from './palette'
import { CHEST, FIELD, LOGO_FIELD, STORY, TREES_LANE_END } from './world'

const COUNT = { full: 9500, lite: 1200 }

/** Where the camera goes close enough to see blades of grass, and how much of the grass each gets. */
const PATCHES = [
  { minX: -5, maxX: 9, minZ: 2, maxZ: 5.2, share: 0.3 },
  { minX: 7, maxX: 23, minZ: 2.3, maxZ: 7.5, share: 0.27 },
  { minX: 16.5, maxX: 23, minZ: -4, maxZ: 2.3, share: 0.08 },
  { minX: 19, maxX: 32, minZ: 0.5, maxZ: 10.5, share: 0.25 },
  { minX: 28, maxX: 40, minZ: 4.6, maxZ: 7.4, share: 0.1 },
]

/** Bare soil, signs and buildings. */
const isMeadow = (x: number, z: number): boolean => {
  const onField = x < FIELD.maxX + 1 && z < FIELD.maxZ + 0.5
  const onStory = Math.hypot((x - STORY.x) / 2.1, (z - STORY.z) / 1.3) < 1
  const onSigns = x > TREES_LANE_END.x - 1.4 && x < CHEST.x + 1.5 && z < 4.4
  return !onField && !onStory && !onSigns && z > LOGO_FIELD.z
}

/** Three bent blades. `y` in the shader decides how far the wind moves them. */
const createTuft = (): THREE.BufferGeometry => {
  const positions: number[] = []
  const normals: number[] = []
  for (let blade = 0; blade < 3; blade++) {
    const yaw = (blade / 3) * Math.PI * 2 + 0.4
    const height = 0.2 - blade * 0.035
    const cos = Math.cos(yaw)
    const sin = Math.sin(yaw)
    const at = (side: number, out: number, y: number) => {
      positions.push(cos * out - sin * side, y, sin * out + cos * side)
      // Straight up: the tufts take the light of the ground they stand on.
      normals.push(0, 1, 0)
    }
    at(-0.017, 0.01, 0)
    at(0.017, 0.01, 0)
    at(0.011, 0.035, height * 0.55)
    at(-0.017, 0.01, 0)
    at(0.011, 0.035, height * 0.55)
    at(-0.011, 0.035, height * 0.55)
    at(-0.011, 0.035, height * 0.55)
    at(0.011, 0.035, height * 0.55)
    at(0, 0.09, height)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  return geometry
}

const dummy = new THREE.Object3D()

/** Grass along the way, in a wind that picks up while the visitor scrolls. */
const Meadow: React.FC<{ palette: JourneyPalette }> = ({ palette }) => {
  const journey = useJourneyState()
  const { quality } = useScene3D()
  const count = COUNT[quality]
  const mesh = useRef<THREE.InstancedMesh>(null)
  const geometry = useMemo(createTuft, [])
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uGust: { value: 0 } }), [])
  const material = useMemo(() => {
    const grass = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })
    grass.onBeforeCompile = (program) => {
      const shader = program
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uTime;\nuniform float uGust;\nvarying float vTip;',
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vTip = position.y / 0.2;
          vec2 root = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
          float wave = sin(uTime * 1.6 + root.x * 0.7 + root.y * 0.45) + 0.5 * sin(uTime * 3.1 + root.x * 1.9);
          transformed.x += (wave * 0.16 + uGust) * transformed.y * transformed.y * 5.0;`,
        )
      // Shaded between the blades, light at the tips.
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vTip;')
        .replace(
          '#include <normal_fragment_begin>',
          // A blade is as bright from behind.
          '#include <normal_fragment_begin>\nnormal = normalize(vNormal);',
        )
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.82, 1.12, vTip);')
    }
    return grass
  }, [uniforms])
  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  useLayoutEffect(() => {
    const grass = mesh.current
    if (!grass) return
    const random = createRandom(97)
    const from = new THREE.Color(palette.grass[0])
    const to = new THREE.Color(palette.grass[1])
    const color = new THREE.Color()
    let placed = 0
    PATCHES.forEach(({ minX, maxX, minZ, maxZ, share }, patch) => {
      const until = patch === PATCHES.length - 1 ? count : placed + Math.floor(count * share)
      for (let attempt = 0; placed < until && attempt < count * 8; attempt++) {
        // In clumps of a few, as grass grows.
        const x = minX + random() * (maxX - minX)
        const z = minZ + random() * (maxZ - minZ)
        const clump = 2 + Math.floor(random() * 5)
        for (let i = 0; i < clump && placed < until; i++) {
          const tuftX = x + (random() - 0.5) * 0.7
          const tuftZ = z + (random() - 0.5) * 0.5
          if (isMeadow(tuftX, tuftZ)) {
            dummy.position.set(tuftX, 0, tuftZ)
            dummy.rotation.set(0, random() * Math.PI * 2, 0)
            dummy.scale.setScalar(0.45 + random() ** 2 * 0.75)
            dummy.updateMatrix()
            grass.setMatrixAt(placed, dummy.matrix)
            grass.setColorAt(placed, color.copy(from).lerp(to, random()))
            placed += 1
          }
        }
      }
    })
    grass.count = placed
    grass.instanceMatrix.needsUpdate = true
    if (grass.instanceColor) grass.instanceColor.needsUpdate = true
  }, [count, palette])

  useFrame(({ camera }) => {
    if (!mesh.current) return
    // From up in the crane a blade is smaller than a pixel.
    mesh.current.visible = camera.position.y < 16 && camera.position.z > -20
    uniforms.uTime.value = journey.time
    uniforms.uGust.value = THREE.MathUtils.clamp(journey.velocity * -0.9, -0.5, 0.5)
  })

  return <instancedMesh key={count} ref={mesh} args={[geometry, material, count]} frustumCulled={false} receiveShadow />
}

export default Meadow
