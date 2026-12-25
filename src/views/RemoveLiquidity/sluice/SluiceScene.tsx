import * as THREE from 'three'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { COIN_GOLD } from 'components/Effects3D/stage'
import PondBody, { PondLook } from 'components/Pond/PondBody'
import { getShore } from 'components/Pond/pondGeometry'
import { useCoinFace, useDisposable } from 'components/Pond/sceneTools'
import { createChannelGeometry, createStream, createStreamMaterial } from 'components/Pond/stream'
import { FIRST_WATER, SECOND_WATER } from 'components/Pond/waterColors'
import { useScene3D } from 'components/Scene3D'
import createCoinGeometry from 'components/Scene3D/createCoinGeometry'
import Scene3D from 'components/Scene3D/Scene3D'
import { PAINTED } from 'views/Home/scene/geometry'
import { getPalette } from 'views/Home/scene/palette'
import {
  BUCKET,
  createBucketGeometry,
  createFrameGeometry,
  createJettyGeometry,
  createSluiceGateGeometry,
} from './sluiceGeometry'
import type { SluiceTarget } from './sluiceModel'
import { SluiceMotion, createSluiceClock } from './sluiceMotion'

const CAMERA = { position: [0, 6.5, 10.9] as [number, number, number], fov: 30, near: 0.1, far: 40 }
/** Moves the scene up, so the buckets in front of the island fit. */
const SCENE_Y = 0.8
const ISLAND = 2.9
const REED_ANGLES = [4.15, 4.55, 5.1, 3.0, 0.15, 3.6]
const TREES = [
  { angle: 3.9, size: 0.62 },
  { angle: 4.35, size: 0.8 },
  { angle: 5.25, size: 0.7 },
  { angle: 5.6, size: 0.5 },
]
const JETTY = { y: -0.98, z: 3.5 }
const BUCKET_X = 0.62
/** Height of the channels at the sluice and where they end, over the buckets. */
const CHANNEL = { top: 0.1, lip: 0.02, z: 3.18 }
const NO_WAVES: PondLook['waves'] = []

interface BucketProps {
  /** -1 for the first token on the left, 1 for the second on the right. */
  side: -1 | 1
  logos: string[]
  color: string
  foam: string
  motion: SluiceMotion
  wake: () => void
}

/** One token's way out: its channel, the water in it, and the bucket it fills. */
const Bucket: React.FC<BucketProps> = ({ side, logos, color, foam, motion, wake }) => {
  const bucketGeometry = useDisposable(createBucketGeometry)
  const channelGeometry = useDisposable(createChannelGeometry)
  const coinGeometry = useDisposable(createCoinGeometry)
  const streamMaterial = useDisposable(createStreamMaterial)
  const [stream] = useState(createStream)
  useEffect(() => () => stream.geometry.dispose(), [stream])
  const face = useCoinFace(logos, wake)

  const outlet = useRef<THREE.Group>(null)
  const channel = useRef<THREE.Mesh>(null)
  const water = useRef<THREE.Mesh>(null)
  const content = useRef<THREE.Mesh>(null)

  useEffect(() => {
    streamMaterial.uniforms.uColor.value.set(color)
    streamMaterial.uniforms.uFoam.value.set(foam)
  }, [streamMaterial, color, foam])

  useFrame(() => {
    if (!outlet.current || !channel.current || !water.current || !content.current) return
    const { radius, opening, buckets, flow } = motion
    const floor = JETTY.y + 0.04
    const surface = floor + (BUCKET.height - 0.12) * buckets

    // The channel runs from the sluice at the shore to the bucket. In its group, -x is the way the water goes.
    const start = new THREE.Vector2(side * 0.27, radius * getShore(Math.PI / 2) * 1.08)
    const end = new THREE.Vector2(side * (BUCKET_X - 0.04), CHANNEL.z)
    const length = start.distanceTo(end)
    outlet.current.position.set(start.x, 0, start.y)
    outlet.current.rotation.y = Math.atan2(end.y - start.y, start.x - end.x)
    channel.current.position.set(-length, CHANNEL.lip, 0)
    channel.current.rotation.z = Math.atan2(CHANNEL.top - CHANNEL.lip, length)
    channel.current.scale.set(Math.hypot(length, CHANNEL.top - CHANNEL.lip), 0.8, 0.8)

    water.current.visible = opening > 0.01
    if (water.current.visible) {
      stream.setPath([0, CHANNEL.top + 0.06], [-length, CHANNEL.lip + 0.06], surface, 0.1 + 0.26 * opening)
      streamMaterial.uniforms.uFlow.value = flow
    }
    content.current.visible = buckets > 0.004
    content.current.position.y = surface
    const width = BUCKET.bottom + (BUCKET.top - BUCKET.bottom) * ((surface - JETTY.y) / BUCKET.height)
    content.current.scale.setScalar(width * 0.98)
  })

  return (
    <>
      <group ref={outlet}>
        <mesh ref={channel} geometry={channelGeometry}>
          <meshLambertMaterial {...PAINTED} />
        </mesh>
        <mesh ref={water} geometry={stream.geometry} material={streamMaterial} frustumCulled={false} />
      </group>
      <mesh geometry={bucketGeometry} position={[side * BUCKET_X, JETTY.y, JETTY.z]}>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
      <group position={[side * BUCKET_X, 0, JETTY.z]}>
        <mesh ref={content} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1, 16]} />
          <meshBasicMaterial color={color} />
        </mesh>
      </group>
      <mesh
        geometry={coinGeometry}
        position={[side * BUCKET_X, JETTY.y + BUCKET.height * 0.52, JETTY.z + BUCKET.top]}
        rotation={[-0.12, 0, 0]}
        scale={0.25}
      >
        <meshStandardMaterial attach="material-0" color={COIN_GOLD} roughness={0.5} toneMapped={false} />
        <meshStandardMaterial attach="material-1" map={face} roughness={0.5} toneMapped={false} />
        <meshStandardMaterial attach="material-2" map={face} roughness={0.5} toneMapped={false} />
      </mesh>
    </>
  )
}

interface SluiceProps extends SluiceSceneProps {
  /** Asks for the render loop, or gives it back once nothing moves. */
  onActiveChange: (active: boolean) => void
}

const Sluice: React.FC<SluiceProps> = ({ target, logos, isDark, onActiveChange }) => {
  const { reducedMotion } = useScene3D()
  const invalidate = useThree((state) => state.invalidate)
  const palette = getPalette(isDark)
  const frameGeometry = useDisposable(createFrameGeometry)
  const gateGeometry = useDisposable(createSluiceGateGeometry)
  const jettyGeometry = useDisposable(createJettyGeometry)
  const sluice = useRef<THREE.Group>(null)
  const gate = useRef<THREE.Mesh>(null)
  const [clock] = useState(() => createSluiceClock(target))

  const wake = useCallback(() => {
    onActiveChange(true)
    invalidate()
  }, [onActiveChange, invalidate])
  // The slider or the theme changed: draw it, also when the render loop is resting.
  useEffect(() => wake(), [wake, target, isDark, reducedMotion])

  const getLook = useCallback((): PondLook => {
    const { radius, level, openLilies } = clock.motion
    return { radius, level, openLilies, split: 0.5, waves: NO_WAVES, coinRadius: 0, coinHeight: 1 }
  }, [clock])

  // Before the frames of the buckets and the pond, so they draw what this one works out.
  useFrame((_, delta) => {
    if (!sluice.current || !gate.current) return
    let moving = false
    if (reducedMotion) clock.settle(target)
    else moving = clock.step(target, delta)
    const { radius, opening } = clock.motion
    sluice.current.position.z = radius * getShore(Math.PI / 2) * 1.08
    gate.current.position.y = 0.2 + 0.48 * opening
    if (!moving) onActiveChange(false)
  }, -1)

  const theme = isDark ? 'dark' : 'light'
  const { foam } = FIRST_WATER[theme]
  return (
    <group position={[0, SCENE_Y, 0]}>
      <hemisphereLight
        args={[palette.hemisphereSky, palette.hemisphereGround]}
        intensity={palette.hemisphereIntensity}
      />
      <directionalLight position={[-4, 8, 5]} color={palette.sun} intensity={palette.sunIntensity} />
      <PondBody getLook={getLook} isDark={isDark} island={ISLAND} reedAngles={REED_ANGLES} trees={TREES} />
      <group ref={sluice}>
        <mesh geometry={frameGeometry}>
          <meshLambertMaterial {...PAINTED} />
        </mesh>
        <mesh ref={gate} geometry={gateGeometry}>
          <meshLambertMaterial {...PAINTED} />
        </mesh>
      </group>
      <mesh geometry={jettyGeometry} position={[0, JETTY.y, JETTY.z]}>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
      <Bucket
        side={-1}
        logos={logos[0]}
        color={FIRST_WATER[theme].shallow}
        foam={foam}
        motion={clock.motion}
        wake={wake}
      />
      <Bucket
        side={1}
        logos={logos[1]}
        color={SECOND_WATER[theme].shallow}
        foam={foam}
        motion={clock.motion}
        wake={wake}
      />
    </group>
  )
}

export interface SluiceSceneProps {
  target: SluiceTarget
  /** Logo URLs to try for each token's coin, best first. */
  logos: [string[], string[]]
  isDark: boolean
}

/** Liquidity on its way out, as water that a sluice lets into two buckets. FormWithSluice says the same as text. */
const SluiceScene: React.FC<SluiceSceneProps> = (props) => {
  const [active, setActive] = useState(true)
  return (
    <Scene3D decorative clickThrough paused={!active} camera={CAMERA}>
      <Sluice {...props} onActiveChange={setActive} />
    </Scene3D>
  )
}

export default React.memo(SluiceScene)
