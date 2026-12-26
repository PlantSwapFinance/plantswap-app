import * as THREE from 'three'
import React, { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useScene3D } from 'components/Scene3D'
import Ground from './Ground'
import Hills from './Hills'
import { useJourneyState } from './journeyState'
import { NOISE } from './noise'
import type { JourneyPalette } from './palette'
import Sunlight from './Sunlight'

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    // Only the camera's rotation applies: the sky is always centred on the viewer.
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = clip.xyww;
  }
`

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uCloud;
  uniform float uClouds;
  uniform float uTime;
  varying vec3 vDirection;
  ${NOISE}
  void main() {
    vec3 direction = normalize(vDirection);
    float height = clamp(direction.y / 0.42, 0.0, 1.0);
    vec3 color = mix(uHorizon, uTop, smoothstep(0.0, 1.0, height));
    if (uClouds > 0.0 && direction.y > 0.02) {
      // A flat layer high above: clouds get smaller towards the horizon.
      vec2 place = direction.xz / (direction.y + 0.16) * vec2(0.8, 1.3) + vec2(uTime * 0.012, 0.0);
      float cloud = smoothstep(0.5, 0.74, layeredNoise(place * 1.5));
      color = mix(color, uCloud, cloud * uClouds * smoothstep(0.02, 0.16, direction.y));
    }
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`

const CENTER_X = 18

/** Where the fog starts and where it hides everything. */
export const FOG = { near: 15, far: 46 }

/** Sky, fog, ground and light: what every stop has in common. */
const Backdrop: React.FC<{ palette: JourneyPalette }> = ({ palette }) => {
  const journey = useJourneyState()
  const { quality } = useScene3D()
  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color(palette.skyTop) },
      uHorizon: { value: new THREE.Color(palette.horizon) },
      uCloud: { value: new THREE.Color(palette.cloud) },
      uClouds: { value: quality === 'full' ? 0.85 : 0 },
      uTime: { value: 0 },
    }),
    [palette, quality],
  )
  const sky = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: SKY_VERTEX,
        fragmentShader: SKY_FRAGMENT,
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
      }),
    [uniforms],
  )
  useEffect(() => () => sky.dispose(), [sky])
  useFrame(() => {
    uniforms.uTime.value = journey.time
  })

  return (
    <>
      <fog attach="fog" args={[palette.horizon, FOG.near, FOG.far]} />
      <mesh frustumCulled={false} renderOrder={-2} material={sky}>
        <icosahedronGeometry args={[1, 3]} />
      </mesh>
      <Hills palette={palette} />
      <Ground palette={palette} size={[180, 160]} position={[CENTER_X, 0, -10]} />
      <Sunlight palette={palette} />
    </>
  )
}

export default Backdrop
