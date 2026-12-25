import * as THREE from 'three'
import React, { useMemo } from 'react'
import type { JourneyPalette } from './palette'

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
  varying vec3 vDirection;
  void main() {
    float height = clamp(normalize(vDirection).y / 0.42, 0.0, 1.0);
    gl_FragColor = vec4(mix(uHorizon, uTop, smoothstep(0.0, 1.0, height)), 1.0);
    #include <colorspace_fragment>
  }
`

const CENTER_X = 18

/** Where the fog starts and where it hides everything. */
export const FOG = { near: 15, far: 46 }

/** Sky, fog, ground and light: what every stop has in common. */
const Backdrop: React.FC<{ palette: JourneyPalette }> = ({ palette }) => {
  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color(palette.skyTop) },
      uHorizon: { value: new THREE.Color(palette.horizon) },
    }),
    [palette],
  )

  return (
    <>
      <fog attach="fog" args={[palette.horizon, FOG.near, FOG.far]} />
      <mesh frustumCulled={false} renderOrder={-1}>
        <icosahedronGeometry args={[1, 3]} />
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={SKY_VERTEX}
          fragmentShader={SKY_FRAGMENT}
          side={THREE.BackSide}
          depthWrite={false}
          depthTest={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[CENTER_X, 0, 0]}>
        <planeGeometry args={[180, 120]} />
        <meshLambertMaterial color={palette.ground} />
      </mesh>
      <hemisphereLight
        args={[palette.hemisphereSky, palette.hemisphereGround]}
        intensity={palette.hemisphereIntensity}
      />
      <directionalLight position={[-6, 12, 9]} color={palette.sun} intensity={palette.sunIntensity} />
    </>
  )
}

export default Backdrop
