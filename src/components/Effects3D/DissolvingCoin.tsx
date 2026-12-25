import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { toFarmToken } from 'components/FarmView/helpers'
import useTokenTextures from 'components/FarmView/useTokenTextures'
import createCoinGeometry from 'components/Scene3D/createCoinGeometry'
import tokens from 'config/constants/tokens'
import { COIN_GOLD } from './stage'
import useEffectClock from './useEffectClock'

const APPEAR_SECONDS = 0.25
const BURN_FROM = 0.4
const BURN_SECONDS = 1
export const DISSOLVE_SECONDS = 1.8
/** Width of the glowing edge, as a share of the burn. */
const EDGE = 0.1
const EMBERS = 30
const EMBER_SECONDS = 0.4
const NOISE_SIZE = 64
const COIN_TOKENS = [toFarmToken(tokens.plant)]

const smooth = (t: number) => t * t * (3 - 2 * t)

/** Soft noise between 0 and 1 that tiles, so no texture file is needed. */
const createNoiseTexture = (): THREE.DataTexture => {
  const layer = (cells: number) => {
    const grid = Array.from({ length: cells * cells }, Math.random)
    return (x: number, y: number) => {
      const column = Math.floor(x * cells)
      const row = Math.floor(y * cells)
      const at = (dx: number, dy: number) => grid[((row + dy) % cells) * cells + ((column + dx) % cells)]
      const across = smooth(x * cells - column)
      const up = smooth(y * cells - row)
      return (
        (at(0, 0) * (1 - across) + at(1, 0) * across) * (1 - up) + (at(0, 1) * (1 - across) + at(1, 1) * across) * up
      )
    }
  }
  const coarse = layer(6)
  const fine = layer(16)
  const data = new Uint8Array(NOISE_SIZE * NOISE_SIZE)
  for (let i = 0; i < data.length; i++) {
    const x = (i % NOISE_SIZE) / NOISE_SIZE
    const y = Math.floor(i / NOISE_SIZE) / NOISE_SIZE
    data[i] = 255 * (0.6 * coarse(x, y) + 0.4 * fine(x, y))
  }
  const texture = new THREE.DataTexture(data, NOISE_SIZE, NOISE_SIZE, THREE.RedFormat)
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

const EMBER_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  // x and y: where it starts, in coin radii. z: when, in seconds. w: its own random number.
  attribute vec4 aSeed;
  uniform float uRadius;
  varying float vLife;
  void main() {
    vLife = (uTime - aSeed.z) / ${EMBER_SECONDS.toFixed(2)};
    float alive = step(0.0, vLife) * step(vLife, 1.0);
    vec2 place = aSeed.xy * uRadius;
    place.x += sin(aSeed.w * 40.0 + vLife * 3.0) * 0.22 * uRadius * vLife;
    place.y += (0.5 + aSeed.w * 0.7) * uRadius * vLife;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(place, uRadius, 1.0);
    gl_PointSize = alive * (0.12 + 0.12 * aSeed.w) * uRadius * uPixelRatio * (1.0 - 0.6 * vLife);
  }
`

const EMBER_FRAGMENT = /* glsl */ `
  varying float vLife;
  void main() {
    float glow = smoothstep(1.0, 0.3, length(gl_PointCoord - 0.5) * 2.0);
    vec3 color = mix(vec3(1.0, 0.62, 0.12), vec3(0.9, 0.16, 0.03), clamp(vLife, 0.0, 1.0));
    gl_FragColor = vec4(color, glow * (1.0 - vLife * vLife));
    #include <colorspace_fragment>
  }
`

/** Embers leave the coin where the burning edge passes. */
const createEmberGeometry = (): THREE.BufferGeometry => {
  const seeds = new Float32Array(EMBERS * 4)
  for (let i = 0; i < EMBERS; i++) {
    const y = ((i + Math.random()) / EMBERS) * 1.8 - 0.9
    const x = (Math.random() * 2 - 1) * Math.sqrt(1 - y * y) * 0.9
    seeds.set([x, y, BURN_FROM + ((y + 1) / 2) * BURN_SECONDS, Math.random()], i * 4)
  }
  const geometry = new THREE.BufferGeometry()
  // three.js counts points by `position`, which the shader does not need otherwise.
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(EMBERS * 3), 3))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))
  return geometry
}

interface DissolvingCoinProps {
  /** In scene units, which are pixels in every canvas that uses this. */
  radius: number
  onDone: () => void
}

/** A PLANT coin that appears, burns away from the bottom up with a glowing edge, and leaves a few embers. */
const DissolvingCoin: React.FC<DissolvingCoinProps> = ({ radius, onDone }) => {
  const coin = useRef<THREE.Mesh>(null)
  const embers = useRef<THREE.ShaderMaterial>(null)
  const gl = useThree((state) => state.gl)
  const texture = useTokenTextures(COIN_TOKENS).get(COIN_TOKENS[0].key)

  const geometry = useMemo(createCoinGeometry, [])
  const emberGeometry = useMemo(createEmberGeometry, [])
  const emberUniforms = useMemo(
    () => ({ uTime: { value: 0 }, uRadius: { value: radius }, uPixelRatio: { value: 1 } }),
    [radius],
  )

  // Shared with the shader below, so the frame loop can write to it.
  const burnt = useMemo(() => ({ value: -EDGE }), [])
  const material = useMemo(() => {
    const noise = { value: createNoiseTexture() }
    const burning = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.5, toneMapped: false })
    burning.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uBurnt: burnt, uNoise: noise, uGold: { value: new THREE.Color(COIN_GOLD) } })
      const vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vOnCoin;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOnCoin = position.xy * 0.5 + 0.5;')
      const fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec2 vOnCoin;\nuniform float uBurnt;\nuniform vec3 uGold;\nuniform sampler2D uNoise;',
        )
        .replace(
          '#include <map_fragment>',
          `// Mostly height, so it burns from the bottom up, with noise for a ragged edge.
          float burnsAt = mix(texture2D(uNoise, vOnCoin).r, vOnCoin.y, 0.65);
          if (burnsAt < uBurnt) discard;
          #include <map_fragment>
          // A gold rim, or the white logo would get lost on a white page.
          float toRim = length(vOnCoin - 0.5) * 2.0;
          diffuseColor.rgb = mix(diffuseColor.rgb, uGold, smoothstep(0.82, 0.88, toRim));`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          float toEdge = (burnsAt - uBurnt) / ${EDGE.toFixed(2)};
          totalEmissiveRadiance += vec3(3.0, 0.75, 0.08) * (1.0 - smoothstep(0.0, 1.0, toEdge));
          diffuseColor.rgb *= smoothstep(0.0, 3.0, toEdge);`,
        )
      Object.assign(shader, { vertexShader, fragmentShader })
    }
    burning.addEventListener('dispose', () => noise.value.dispose())
    return burning
  }, [texture, burnt])

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => emberGeometry.dispose(), [emberGeometry])
  useEffect(() => () => material.dispose(), [material])

  useEffectClock(
    DISSOLVE_SECONDS,
    (time) => {
      if (!coin.current || !embers.current) return
      const appeared = smooth(Math.min(time / APPEAR_SECONDS, 1))
      coin.current.scale.setScalar(radius * Math.max(appeared, 0.001))
      coin.current.rotation.y = (1 - appeared) * -2.5 + Math.sin(time * 2) * 0.25
      burnt.value = -EDGE + Math.max(time - BURN_FROM, 0) * ((1 + EDGE) / BURN_SECONDS)
      const { uniforms } = embers.current
      uniforms.uTime.value = time
      uniforms.uPixelRatio.value = gl.getPixelRatio()
    },
    onDone,
  )

  return (
    <>
      <mesh ref={coin} geometry={geometry} material={material} scale={0.001} />
      <points geometry={emberGeometry} frustumCulled={false}>
        <shaderMaterial
          ref={embers}
          uniforms={emberUniforms}
          vertexShader={EMBER_VERTEX}
          fragmentShader={EMBER_FRAGMENT}
          transparent
          depthWrite={false}
        />
      </points>
    </>
  )
}

export default DissolvingCoin
