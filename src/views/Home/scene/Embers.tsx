import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { ThreeElements, useFrame } from '@react-three/fiber'
import { useScene3D } from 'components/Scene3D'
import { getFireStrength } from './coinFlow'
import { createRandom } from './forestLayout'
import { useJourneyState } from './journeyState'

const EMBER_COUNT = { full: 160, lite: 50 }

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uStrength;
  uniform float uPixelsPerUnit;
  // x and y: where it starts. z: when. w: how long it lives.
  attribute vec4 aSeed;
  varying float vLife;
  void main() {
    float life = fract(uTime / aSeed.w + aSeed.z);
    vLife = life;
    float angle = aSeed.x * 6.2832;
    float radius = sqrt(aSeed.y) * 0.62 * (1.0 - 0.45 * life);
    vec3 place = vec3(
      cos(angle) * radius + sin(uTime * 1.7 + aSeed.x * 40.0) * 0.22 * life,
      0.15 + life * (1.6 + aSeed.y * 1.7),
      sin(angle) * radius + cos(uTime * 1.3 + aSeed.y * 40.0) * 0.22 * life
    );
    vec4 view = modelViewMatrix * vec4(place, 1.0);
    gl_Position = projectionMatrix * view;
    float size = (0.05 + 0.09 * aSeed.y) * sin(3.1416 * min(life * 1.4 + 0.12, 1.0)) * uStrength;
    gl_PointSize = size * uPixelsPerUnit / -view.z;
  }
`

const FRAGMENT = /* glsl */ `
  varying float vLife;
  void main() {
    float edge = length(gl_PointCoord - 0.5) * 2.0;
    float glow = smoothstep(1.0, 0.25, edge);
    vec3 color = mix(vec3(1.0, 0.72, 0.18), vec3(0.95, 0.16, 0.03), smoothstep(0.1, 0.8, vLife));
    gl_FragColor = vec4(color, glow * (1.0 - vLife * vLife));
    #include <colorspace_fragment>
  }
`

// Fiber copies these into the material, so the frame loop writes to the material's own.
const UNIFORMS = { uTime: { value: 0 }, uStrength: { value: 0 }, uPixelsPerUnit: { value: 1 } }

interface EmbersProps {
  additive: boolean
}

/** Sparks that rise from the fire, move sideways as they cool, and fade. */
const Embers: React.FC<EmbersProps & ThreeElements['group']> = ({ additive, ...props }) => {
  const journey = useJourneyState()
  const { quality } = useScene3D()
  const count = EMBER_COUNT[quality]

  const geometry = useMemo(() => {
    const random = createRandom(45)
    const seeds = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) seeds.set([random(), random(), random(), 1.3 + random() * 1.6], i * 4)
    const points = new THREE.BufferGeometry()
    // three.js counts points by `position`, which the shader does not need otherwise.
    points.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    points.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))
    return points
  }, [count])
  useEffect(() => () => geometry.dispose(), [geometry])

  const material = useRef<THREE.ShaderMaterial>(null)
  useFrame(({ camera, gl }) => {
    if (!material.current) return
    const { uniforms } = material.current
    uniforms.uTime.value = journey.time
    uniforms.uStrength.value = getFireStrength(journey.flow)
    // Pixels covered by one unit at a distance of one, so sparks keep their size in the world.
    uniforms.uPixelsPerUnit.value = (gl.domElement.height / 2) * camera.projectionMatrix.elements[5]
  })

  return (
    <group {...props}>
      <points geometry={geometry} frustumCulled={false}>
        <shaderMaterial
          ref={material}
          uniforms={UNIFORMS}
          vertexShader={VERTEX}
          fragmentShader={FRAGMENT}
          transparent
          depthWrite={false}
          blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending}
        />
      </points>
    </group>
  )
}

export default Embers
