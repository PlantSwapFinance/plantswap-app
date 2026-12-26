import * as THREE from 'three'
import React, { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useJourneyState } from './journeyState'
import { NOISE } from './noise'
import type { JourneyPalette } from './palette'

const createGroundMaterial = (palette: JourneyPalette) => {
  const uniforms = {
    uTime: { value: 0 },
    uMeadow: { value: new THREE.Color(palette.meadow) },
    uCloudShade: { value: palette.cloudShade },
  }
  const material = new THREE.MeshLambertMaterial({ color: palette.ground })
  material.onBeforeCompile = (program) => {
    const shader = program
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xz;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform vec3 uMeadow;
        uniform float uCloudShade;
        varying vec2 vGround;
        ${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float meadow = layeredNoise(vGround * 0.13);
        diffuseColor.rgb = mix(diffuseColor.rgb, uMeadow, smoothstep(0.35, 0.72, meadow) * 0.75);
        diffuseColor.rgb *= 0.95 + 0.1 * valueNoise(vGround * 1.7);
        // The shadows of the clouds, on their way across the valley.
        float cloud = layeredNoise(vGround * 0.045 + vec2(uTime * 0.012, uTime * 0.005));
        diffuseColor.rgb *= 1.0 - uCloudShade * smoothstep(0.5, 0.68, cloud);`,
      )
  }
  return { material, uniforms }
}

/** The valley's floor: meadow in two greens, with the shadows of clouds passing over it. */
const Ground: React.FC<{ palette: JourneyPalette; size: [number, number]; position: [number, number, number] }> = ({
  palette,
  size,
  position,
}) => {
  const journey = useJourneyState()
  const { material, uniforms } = useMemo(() => createGroundMaterial(palette), [palette])
  useEffect(() => () => material.dispose(), [material])
  useFrame(() => {
    uniforms.uTime.value = journey.time
  })
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={position} material={material} receiveShadow>
      <planeGeometry args={size} />
    </mesh>
  )
}

export default Ground
