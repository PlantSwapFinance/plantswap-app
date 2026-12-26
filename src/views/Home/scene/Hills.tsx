import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useJourneyState } from './journeyState'
import { smoothRamp } from './journeyMap'
import { getCrane } from './cameraPath'
import type { JourneyPalette } from './palette'

interface Ridge {
  /** Behind the camera's subject, in units. */
  distance: number
  height: number
  /** How much of the camera's way it goes along with: nearer ones slide by faster. */
  follow: number
  seed: number
}

const RIDGES: Ridge[] = [
  { distance: 70, height: 9.4, follow: 0.86, seed: 3.1 },
  { distance: 58, height: 6.2, follow: 0.74, seed: 8.4 },
  { distance: 46, height: 3.3, follow: 0.6, seed: 1.7 },
]
const WIDTH = 260
const STEPS = 150

const VERTEX = /* glsl */ `
  varying float vHeight;
  void main() {
    vHeight = position.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/** The foot of a ridge is lost in the haze that also hides where the ground ends. */
const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uHaze;
  uniform float uHeight;
  varying float vHeight;
  void main() {
    gl_FragColor = vec4(mix(uHaze, uColor, smoothstep(0.0, uHeight * 0.5, vHeight)), 1.0);
    #include <colorspace_fragment>
  }
`

/** A long hilly outline, standing on the ground. */
const createRidge = ({ height, seed }: Ridge): THREE.BufferGeometry => {
  const shape = new THREE.Shape()
  shape.moveTo(-WIDTH / 2, -4)
  for (let i = 0; i <= STEPS; i++) {
    const x = (i / STEPS - 0.5) * WIDTH
    const roll =
      0.5 + 0.28 * Math.sin(x * 0.052 + seed) + 0.16 * Math.sin(x * 0.117 + seed * 2.3) + 0.06 * Math.sin(x * 0.31)
    shape.lineTo(x, roll * height)
  }
  shape.lineTo(WIDTH / 2, -4)
  return new THREE.ShapeGeometry(shape)
}

/** Soft ridges behind the home page's journey. They sink away on pages that look at other places, and under the crane. */
const Hills: React.FC<{ palette: JourneyPalette }> = ({ palette }) => {
  const journey = useJourneyState()
  const group = useRef<THREE.Group>(null)
  const geometries = useMemo(() => RIDGES.map(createRidge), [])
  useEffect(() => () => geometries.forEach((geometry) => geometry.dispose()), [geometries])

  const uniforms = useMemo(
    () =>
      RIDGES.map(({ height }, i) => ({
        uColor: { value: new THREE.Color(palette.ridges[i]) },
        uHaze: { value: new THREE.Color(palette.horizon) },
        uHeight: { value: height },
      })),
    [palette],
  )

  useFrame(({ camera }) => {
    if (!group.current) return
    const shown = (1 - smoothRamp(journey.framed, 0, 0.6)) * (1 - getCrane(journey.progress))
    group.current.visible = shown > 0.01
    if (!group.current.visible) return
    group.current.children.forEach((ridge, i) => {
      ridge.position.set(camera.position.x * RIDGES[i].follow, (shown - 1) * RIDGES[i].height, -RIDGES[i].distance)
    })
  })

  return (
    <group ref={group}>
      {RIDGES.map((ridge, i) => (
        <mesh key={ridge.seed} geometry={geometries[i]} frustumCulled={false} renderOrder={-1}>
          <shaderMaterial
            key={palette.ridges[i]}
            uniforms={uniforms[i]}
            vertexShader={VERTEX}
            fragmentShader={FRAGMENT}
          />
        </mesh>
      ))}
    </group>
  )
}

export default Hills
