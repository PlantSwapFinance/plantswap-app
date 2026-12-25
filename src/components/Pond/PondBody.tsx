import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { PAINTED, createTreeGeometry } from 'views/Home/scene/geometry'
import { getPalette } from 'views/Home/scene/palette'
import { LILIES, getLilyOpening } from './lilies'
import { createLilyGeometry } from './lilyGeometry'
import {
  createGround,
  createPadGeometry,
  createReedGeometry,
  createWaterGeometry,
  getShore,
  getWaterHeight,
} from './pondGeometry'
import { Wave, getWaveHeight } from './pondMotion'
import { setInstance, useDisposable } from './sceneTools'
import { createWaterMaterial } from './water'
import { FIRST_WATER, SECOND_WATER } from './waterColors'

/** What a pond of two tokens looks like at one moment. The scene around it changes the numbers per frame. */
export interface PondLook {
  radius: number
  /** Water in the pond, 0 to 1. */
  level: number
  /** Part of the water that is the first token. */
  split: number
  openLilies: number
  waves: Wave[]
  /** The coin over the pond, for its shadow. */
  coinRadius: number
  coinHeight: number
}

export interface Plant {
  angle: number
  size: number
}

const STONES = Array.from({ length: 13 }, (_, i) => ({
  angle: i * 2.399 + 0.4,
  size: 0.06 + 0.07 * Math.abs(Math.sin(i * 7.7)),
}))

const lilyPlace = new THREE.Object3D()

interface PondBodyProps {
  /** Reads the look of this frame. */
  getLook: () => PondLook
  isDark: boolean
  /** Radius of the island. */
  island: number
  reedAngles: number[]
  trees: Plant[]
}

/** The island, its pond of two waters, and the lilies that open on it. It asks for no frames of its own. */
const PondBody: React.FC<PondBodyProps> = ({ getLook, isDark, island, reedAngles, trees }) => {
  const palette = getPalette(isDark)
  const ground = useMemo(() => createGround(palette.ground, island), [palette.ground, island])
  useEffect(() => () => ground.geometry.dispose(), [ground])
  const waterGeometry = useDisposable(createWaterGeometry)
  const reedGeometry = useDisposable(createReedGeometry)
  const padGeometry = useDisposable(createPadGeometry)
  const lilyGeometry = useDisposable(createLilyGeometry)
  const treeGeometry = useDisposable(createTreeGeometry)
  const waterMaterial = useDisposable(() => createWaterMaterial({ twoWaters: true }))
  const { uniforms } = waterMaterial

  const water = useRef<THREE.Mesh>(null)
  const reedMesh = useRef<THREE.InstancedMesh>(null)
  const stoneMesh = useRef<THREE.InstancedMesh>(null)
  const pads = useRef<THREE.InstancedMesh>(null)
  const lilies = useRef<THREE.InstancedMesh>(null)
  const treeMesh = useRef<THREE.InstancedMesh>(null)
  const drawnRadius = useRef<{ ground: unknown; radius: number }>({ ground: null, radius: 0 })

  useEffect(() => {
    const [first, second] = isDark ? [FIRST_WATER.dark, SECOND_WATER.dark] : [FIRST_WATER.light, SECOND_WATER.light]
    uniforms.uDeep.value.set(first.deep)
    uniforms.uShallow.value.set(first.shallow)
    uniforms.uFoam.value.set(first.foam)
    uniforms.uDeep2.value.set(second.deep)
    uniforms.uShallow2.value.set(second.shallow)
  }, [uniforms, isDark])

  useEffect(() => {
    if (!treeMesh.current) return
    const mesh = treeMesh.current
    trees.forEach(({ angle, size }, i) => {
      const reach = island * 0.88
      setInstance(mesh, i, [Math.cos(angle) * reach, 0, Math.sin(angle) * reach], size, angle)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [trees, island])

  const drawShore = (radius: number) => {
    if (drawnRadius.current.ground === ground && drawnRadius.current.radius === radius) return
    drawnRadius.current = { ground, radius }
    ground.setPondRadius(radius)
    if (reedMesh.current) {
      const mesh = reedMesh.current
      reedAngles.forEach((angle, i) => {
        const reach = radius * getShore(angle) * (1 + 0.05 * (i % 2))
        setInstance(mesh, i, [Math.cos(angle) * reach, -0.04, Math.sin(angle) * reach], 0.6 + 0.1 * (i % 3), i * 1.7)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
    if (stoneMesh.current) {
      const mesh = stoneMesh.current
      STONES.forEach(({ angle, size }, i) => {
        const reach = radius * getShore(angle) * 1.05
        setInstance(mesh, i, [Math.cos(angle) * reach, 0.02, Math.sin(angle) * reach], size, i)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
  }

  useFrame(({ camera }) => {
    if (!water.current || !pads.current || !lilies.current) return
    const { radius, level, split, openLilies, waves, coinRadius, coinHeight } = getLook()
    const surface = getWaterHeight(level, radius)
    drawShore(radius)

    water.current.position.y = surface
    water.current.visible = level > 0.01
    uniforms.uRadius.value = radius
    uniforms.uSplit.value = split
    uniforms.uWaves.value.forEach((value: THREE.Vector2, i: number) =>
      value.set(waves[i]?.age ?? 0, waves[i]?.height ?? 0),
    )
    uniforms.uSun.value.set(-0.45, 0.8, 0.4).normalize().transformDirection(camera.matrixWorldInverse)
    uniforms.uCoin.value = coinRadius
    uniforms.uShade.value = coinHeight > 0 ? 0.3 * (1 - 0.4 * coinHeight) : 0

    const [padMesh, lilyMesh] = [pads.current, lilies.current]
    // Small ponds have small lilies, or the pads would cover them.
    const scale = 0.62 + 0.38 * Math.min(radius / 1.4, 1)
    LILIES.forEach(({ angle, part, size }, i) => {
      const reach = radius * getShore(angle) * part
      const height = surface + getWaveHeight(waves, reach) + 0.01
      const [x, z] = [Math.cos(angle) * reach, Math.sin(angle) * reach]
      setInstance(padMesh, i, [x, height, z], size * scale, angle)
      // A bud is narrow and upright, an open flower wide.
      const open = getLilyOpening(openLilies, i)
      const width = size * scale * (0.2 + 0.85 * open)
      lilyPlace.position.set(x, height + 0.02, z)
      lilyPlace.rotation.set(0, angle * 2, 0)
      lilyPlace.scale.set(width, size * scale * (0.55 + 0.6 * open), width)
      lilyPlace.updateMatrix()
      lilyMesh.setMatrixAt(i, lilyPlace.matrix)
    })
    ;[padMesh, lilyMesh].forEach((mesh) => {
      const shown = mesh
      shown.visible = level > 0.01
      shown.instanceMatrix.needsUpdate = true
    })
  })

  return (
    <>
      <mesh geometry={ground.geometry}>
        <meshLambertMaterial vertexColors flatShading side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={water} geometry={waterGeometry} material={waterMaterial} frustumCulled={false} />
      <instancedMesh ref={treeMesh} args={[treeGeometry, undefined, trees.length]} frustumCulled={false}>
        <meshLambertMaterial {...PAINTED} />
      </instancedMesh>
      <instancedMesh ref={reedMesh} args={[reedGeometry, undefined, reedAngles.length]} frustumCulled={false}>
        <meshLambertMaterial {...PAINTED} />
      </instancedMesh>
      <instancedMesh ref={stoneMesh} args={[undefined, undefined, STONES.length]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshLambertMaterial color="#a9aba3" flatShading />
      </instancedMesh>
      <instancedMesh ref={pads} args={[padGeometry, undefined, LILIES.length]} frustumCulled={false}>
        <meshLambertMaterial {...PAINTED} />
      </instancedMesh>
      <instancedMesh ref={lilies} args={[lilyGeometry, undefined, LILIES.length]} frustumCulled={false}>
        <meshLambertMaterial {...PAINTED} />
      </instancedMesh>
    </>
  )
}

export default PondBody
