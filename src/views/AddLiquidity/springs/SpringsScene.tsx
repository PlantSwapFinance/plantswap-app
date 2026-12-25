import * as THREE from 'three'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { COIN_GOLD } from 'components/Effects3D/stage'
import { useScene3D } from 'components/Scene3D'
import createCoinGeometry from 'components/Scene3D/createCoinGeometry'
import Scene3D from 'components/Scene3D/Scene3D'
import { PAINTED, createTreeGeometry } from 'views/Home/scene/geometry'
import { getPalette } from 'views/Home/scene/palette'
import {
  createGround,
  createPadGeometry,
  createReedGeometry,
  createWaterGeometry,
  getShore,
  getWaterHeight,
} from 'components/Pond/pondGeometry'
import { MAX_DROPS } from 'components/Pond/pondModel'
import { getDropPosition, getWaveHeight } from 'components/Pond/pondMotion'
import { setInstance, useCoinFace, useDisposable } from 'components/Pond/sceneTools'
import { createWaterMaterial } from 'components/Pond/water'
import { FIRST_WATER, SECOND_WATER } from 'components/Pond/waterColors'
import {
  BASIN,
  createChannelGeometry,
  createCloudGeometry,
  createGateGeometry,
  createLilyGeometry,
  createSpringGeometry,
  createStream,
  createStreamMaterial,
} from './springsGeometry'
import {
  CAMERA,
  GATE_HEIGHT,
  GATE_LIFT,
  GATE_REACH,
  SCENE_Y,
  SPRINGS_ISLAND,
  SPRING_ANGLES,
  getSpringPlace,
} from './springsLayout'
import { LILY_COUNT, getLilyOpening } from './springsModel'
import { SpringsMotion, SpringsTarget, TestPhase, createSpringsClock } from './springsMotion'

const HANG_HEIGHT = 0.95
const SPRINGS = [0, 1] as const

const REED_ANGLES = [4.15, 4.55, 5.1, 3.0, 0.15, 2.2]
const STONES = Array.from({ length: 13 }, (_, i) => ({
  angle: i * 2.399 + 0.4,
  size: 0.06 + 0.07 * Math.abs(Math.sin(i * 7.7)),
}))
const TREES = [
  { angle: 4.35, size: 0.62 },
  { angle: 4.72, size: 0.8 },
  { angle: 5.1, size: 0.55 },
]
/** Around the pond, starting in front, and clear of the middle where the coin lands. */
const LILIES = [1.95, 0.95, 2.75, 0.2, 3.5, 5.75, 4.3, 5.05].map((angle, i) => ({
  angle,
  part: 0.68 + 0.08 * (i % 2),
  size: 0.145 + 0.02 * (i % 3),
}))
/** The post with the mark stands in front, a little to the right. */
const POST = { angle: 1.42, part: 0.5, height: 0.62 }

const lilyPlace = new THREE.Object3D()

interface SpringProps {
  index: 0 | 1
  logos: string[]
  color: string
  foam: string
  motion: SpringsMotion
  wake: () => void
}

/** One spring: its rocks, its gate with the token's coin on top, and the water on its way to the pond. */
const Spring: React.FC<SpringProps> = ({ index, logos, color, foam, motion, wake }) => {
  const springGeometry = useDisposable(createSpringGeometry)
  const gateGeometry = useDisposable(createGateGeometry)
  const channelGeometry = useDisposable(createChannelGeometry)
  const coinGeometry = useDisposable(createCoinGeometry)
  const streamMaterial = useDisposable(createStreamMaterial)
  const [stream] = useState(createStream)
  useEffect(() => () => stream.geometry.dispose(), [stream])
  const face = useCoinFace(logos, wake)

  const gate = useRef<THREE.Mesh>(null)
  const channel = useRef<THREE.Mesh>(null)
  const water = useRef<THREE.Mesh>(null)

  useEffect(() => {
    streamMaterial.uniforms.uColor.value.set(color)
    streamMaterial.uniforms.uFoam.value.set(foam)
  }, [streamMaterial, color, foam])

  const angle = SPRING_ANGLES[index]
  const [x, z] = getSpringPlace(index, GATE_REACH)

  useFrame(() => {
    if (!gate.current || !channel.current || !water.current) return
    const opening = motion.openings[index]
    const { radius } = motion.pond
    gate.current.position.y = GATE_HEIGHT + GATE_LIFT * opening

    // The channel ends just over the water, wherever the shore is.
    const lip: [number, number] = [radius * getShore(angle) * 0.93 - GATE_REACH, 0.13]
    const top: [number, number] = [0.12, 0.36]
    const [dx, dy] = [top[0] - lip[0], top[1] - lip[1]]
    channel.current.position.set(lip[0], lip[1], 0)
    channel.current.rotation.z = Math.atan2(dy, dx)
    channel.current.scale.x = Math.hypot(dx, dy)

    water.current.visible = opening > 0.005
    if (water.current.visible) {
      const surface = getWaterHeight(motion.level, radius)
      const width = 0.12 + 0.36 * opening
      stream.setPath([BASIN.x, BASIN.y - 0.02], [lip[0], lip[1] + 0.07], surface, width)
      streamMaterial.uniforms.uFlow.value = motion.flow
    }
  })

  return (
    <group position={[x, 0, z]} rotation={[0, -angle, 0]}>
      <mesh geometry={springGeometry}>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
      <mesh position={[BASIN.x, BASIN.y - 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[BASIN.radius, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh ref={channel} geometry={channelGeometry}>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
      <mesh ref={gate} geometry={gateGeometry} position={[0, GATE_HEIGHT, 0]}>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
      <mesh ref={water} geometry={stream.geometry} material={streamMaterial} frustumCulled={false} />
      <mesh geometry={coinGeometry} position={[0, 2.32, 0]} rotation={[0, angle, 0]} scale={0.34}>
        <meshStandardMaterial attach="material-0" color={COIN_GOLD} roughness={0.5} toneMapped={false} />
        <meshStandardMaterial attach="material-1" map={face} roughness={0.5} toneMapped={false} />
        <meshStandardMaterial attach="material-2" map={face} roughness={0.5} toneMapped={false} />
      </mesh>
    </group>
  )
}

interface SpringsProps {
  target: SpringsTarget
  logos: [string[], string[]]
  isDark: boolean
  onActiveChange: (active: boolean) => void
  onPhase: (phase: TestPhase) => void
}

const Springs: React.FC<SpringsProps> = ({ target, logos, isDark, onActiveChange, onPhase }) => {
  const { reducedMotion } = useScene3D()
  const invalidate = useThree((state) => state.invalidate)
  const palette = getPalette(isDark)

  const ground = useMemo(() => createGround(palette.ground, SPRINGS_ISLAND), [palette.ground])
  useEffect(() => () => ground.geometry.dispose(), [ground])
  const waterGeometry = useDisposable(createWaterGeometry)
  const reedGeometry = useDisposable(createReedGeometry)
  const padGeometry = useDisposable(createPadGeometry)
  const lilyGeometry = useDisposable(createLilyGeometry)
  const treeGeometry = useDisposable(createTreeGeometry)
  const cloudGeometry = useDisposable(createCloudGeometry)
  const coinGeometry = useDisposable(createCoinGeometry)
  const waterMaterial = useDisposable(() => createWaterMaterial({ twoWaters: true }))
  const { uniforms } = waterMaterial

  const water = useRef<THREE.Mesh>(null)
  const coin = useRef<THREE.Mesh>(null)
  const reeds = useRef<THREE.InstancedMesh>(null)
  const stones = useRef<THREE.InstancedMesh>(null)
  const pads = useRef<THREE.InstancedMesh>(null)
  const lilies = useRef<THREE.InstancedMesh>(null)
  const trees = useRef<THREE.InstancedMesh>(null)
  const drops = useRef<THREE.InstancedMesh>(null)
  const post = useRef<THREE.Group>(null)
  const mark = useRef<THREE.Mesh>(null)
  const sun = useRef<THREE.Mesh>(null)
  const cloud = useRef<THREE.Mesh>(null)

  const [clock] = useState(() => createSpringsClock(target))
  const drawnRadius = useRef<{ ground: unknown; radius: number }>({ ground: null, radius: 0 })
  const reportedPhase = useRef<TestPhase>(null)

  const wake = useCallback(() => {
    onActiveChange(true)
    invalidate()
  }, [onActiveChange, invalidate])
  const face = useCoinFace(logos[0], wake)

  // The deposit, the price or the theme changed: draw it, also when the render loop is resting.
  useEffect(() => wake(), [wake, target, isDark, reducedMotion])

  const theme = isDark ? 'dark' : 'light'
  useEffect(() => {
    uniforms.uDeep.value.set(FIRST_WATER[theme].deep)
    uniforms.uShallow.value.set(FIRST_WATER[theme].shallow)
    uniforms.uFoam.value.set(FIRST_WATER[theme].foam)
    uniforms.uDeep2.value.set(SECOND_WATER[theme].deep)
    uniforms.uShallow2.value.set(SECOND_WATER[theme].shallow)
  }, [uniforms, theme])

  useEffect(() => {
    if (!trees.current) return
    const mesh = trees.current
    TREES.forEach(({ angle, size }, i) => {
      const reach = SPRINGS_ISLAND * 0.88
      setInstance(mesh, i, [Math.cos(angle) * reach, 0, Math.sin(angle) * reach], size, angle)
    })
    mesh.instanceMatrix.needsUpdate = true
  }, [])

  const drawShore = (radius: number) => {
    if (drawnRadius.current.ground === ground && drawnRadius.current.radius === radius) return
    drawnRadius.current = { ground, radius }
    ground.setPondRadius(radius)
    if (reeds.current) {
      const mesh = reeds.current
      REED_ANGLES.forEach((angle, i) => {
        const reach = radius * getShore(angle) * (1 + 0.05 * (i % 2))
        setInstance(mesh, i, [Math.cos(angle) * reach, -0.04, Math.sin(angle) * reach], 0.6 + 0.1 * (i % 3), i * 1.7)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
    if (stones.current) {
      const mesh = stones.current
      STONES.forEach(({ angle, size }, i) => {
        const reach = radius * getShore(angle) * 1.05
        setInstance(mesh, i, [Math.cos(angle) * reach, 0.02, Math.sin(angle) * reach], size, i)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
  }

  // Before the springs' own frames, so they draw what this one works out.
  useFrame(({ camera }, delta) => {
    if (!water.current || !coin.current || !pads.current || !lilies.current || !drops.current) return
    let moving = false
    if (reducedMotion) clock.settle(target)
    else moving = clock.step(target, delta)
    const { motion } = clock
    const { radius, waves, splash, coinRadius, coinHeight, coinTurn } = motion.pond
    const surface = getWaterHeight(motion.level, radius)
    drawShore(radius)

    water.current.position.y = surface
    water.current.visible = motion.level > 0.01
    uniforms.uRadius.value = radius
    uniforms.uSplit.value = motion.split
    uniforms.uWaves.value.forEach((value: THREE.Vector2, i: number) =>
      value.set(waves[i]?.age ?? 0, waves[i]?.height ?? 0),
    )
    uniforms.uSun.value.set(-0.45, 0.8, 0.4).normalize().transformDirection(camera.matrixWorldInverse)
    uniforms.uCoin.value = coinRadius
    uniforms.uShade.value = coinHeight > 0 ? 0.3 * (1 - 0.4 * coinHeight) : 0

    coin.current.visible = coinRadius > 0.01
    coin.current.scale.setScalar(Math.max(coinRadius, 0.001))
    const hanging = getWaterHeight(1, radius) + HANG_HEIGHT + coinRadius
    coin.current.position.y = coinHeight > 0 ? surface + (hanging - surface) * coinHeight : surface + coinHeight * 1.6
    coin.current.rotation.set(-0.3 + coinTurn * Math.PI * 2, 0.35, 0)

    const [padMesh, lilyMesh] = [pads.current, lilies.current]
    // Small ponds have small lilies, or the pads would cover them.
    const scale = 0.62 + 0.38 * Math.min(radius / 1.4, 1)
    LILIES.forEach(({ angle, part, size }, i) => {
      const reach = radius * getShore(angle) * part
      const height = surface + getWaveHeight(waves, reach) + 0.01
      const [x, z] = [Math.cos(angle) * reach, Math.sin(angle) * reach]
      setInstance(padMesh, i, [x, height, z], size * scale, angle)
      // A bud is narrow and upright, an open flower wide.
      const open = getLilyOpening(motion.openLilies, i)
      const width = size * scale * (0.2 + 0.85 * open)
      lilyPlace.position.set(x, height + 0.02, z)
      lilyPlace.rotation.set(0, angle * 2, 0)
      lilyPlace.scale.set(width, size * scale * (0.55 + 0.6 * open), width)
      lilyPlace.updateMatrix()
      lilyMesh.setMatrixAt(i, lilyPlace.matrix)
    })
    ;[padMesh, lilyMesh].forEach((mesh) => {
      const shown = mesh
      shown.visible = motion.level > 0.01
      shown.instanceMatrix.needsUpdate = true
    })

    const dropMesh = drops.current
    dropMesh.visible = splash !== null
    if (splash) {
      for (let i = 0; i < MAX_DROPS; i++) {
        const [x, y, z] = getDropPosition(i, splash, coinRadius)
        const shown = i < splash.drops && y > -0.1
        setInstance(dropMesh, i, [x, surface + y, z], shown ? 0.035 + 0.03 * ((i * 7) % 5) * 0.4 : 0)
      }
      dropMesh.instanceMatrix.needsUpdate = true
    }

    if (post.current && mark.current) {
      const reach = radius * getShore(POST.angle) * POST.part
      post.current.visible = motion.mark > 0.01
      post.current.position.set(Math.cos(POST.angle) * reach, 0, Math.sin(POST.angle) * reach)
      post.current.scale.setScalar(Math.max(motion.mark, 0.001))
      mark.current.position.y = getWaterHeight(motion.markLevel, radius)
    }
    if (sun.current && cloud.current) {
      // Both come out from behind the trees, the sun on the side of the token that rises.
      const strength = Math.abs(motion.sun)
      sun.current.position.set(motion.sun * 0.95, 1.9 + 0.55 * strength, -2.1)
      cloud.current.position.set(-motion.sun * 0.95, 1.9 + 0.45 * strength, -2)
      sun.current.scale.setScalar(Math.max(0.36 * strength, 0.001))
      cloud.current.scale.setScalar(Math.max(strength, 0.001))
      sun.current.visible = strength > 0.01
      cloud.current.visible = strength > 0.01
    }

    if (motion.phase !== reportedPhase.current) {
      reportedPhase.current = motion.phase
      onPhase(motion.phase)
    }
    if (!moving) onActiveChange(false)
  }, -1)

  const waters = [FIRST_WATER[theme].shallow, SECOND_WATER[theme].shallow]
  return (
    <group position={[0, SCENE_Y, 0]}>
      <hemisphereLight
        args={[palette.hemisphereSky, palette.hemisphereGround]}
        intensity={palette.hemisphereIntensity}
      />
      <directionalLight position={[-4, 8, 5]} color={palette.sun} intensity={palette.sunIntensity} />
      <mesh geometry={ground.geometry}>
        <meshLambertMaterial vertexColors flatShading side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={water} geometry={waterGeometry} material={waterMaterial} frustumCulled={false} />
      {SPRINGS.map((index) => (
        <Spring
          key={index}
          index={index}
          logos={logos[index]}
          color={waters[index]}
          foam={FIRST_WATER[theme].foam}
          motion={clock.motion}
          wake={wake}
        />
      ))}
      <instancedMesh ref={trees} args={[treeGeometry, undefined, TREES.length]} frustumCulled={false}>
        <meshLambertMaterial {...PAINTED} />
      </instancedMesh>
      <instancedMesh ref={reeds} args={[reedGeometry, undefined, REED_ANGLES.length]} frustumCulled={false}>
        <meshLambertMaterial {...PAINTED} />
      </instancedMesh>
      <instancedMesh ref={stones} args={[undefined, undefined, STONES.length]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshLambertMaterial color="#a9aba3" flatShading />
      </instancedMesh>
      <instancedMesh ref={pads} args={[padGeometry, undefined, LILY_COUNT]} frustumCulled={false}>
        <meshLambertMaterial {...PAINTED} />
      </instancedMesh>
      <instancedMesh ref={lilies} args={[lilyGeometry, undefined, LILY_COUNT]} frustumCulled={false}>
        <meshLambertMaterial {...PAINTED} />
      </instancedMesh>
      <instancedMesh ref={drops} args={[undefined, undefined, MAX_DROPS]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 0]} />
        <meshLambertMaterial color={isDark ? '#8fd3e0' : '#8fdcea'} flatShading />
      </instancedMesh>
      <group ref={post} visible={false}>
        <mesh position={[0, POST.height / 2 - 0.4, 0]}>
          <cylinderGeometry args={[0.045, 0.05, POST.height + 0.8, 8]} />
          <meshLambertMaterial color="#fbf6ea" />
        </mesh>
        <mesh ref={mark} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.12, 0.035, 6, 18]} />
          <meshLambertMaterial color="#d8433b" />
        </mesh>
      </group>
      <mesh ref={sun} visible={false}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color="#ffd95e" toneMapped={false} />
      </mesh>
      <mesh ref={cloud} geometry={cloudGeometry} visible={false}>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
      <mesh ref={coin} geometry={coinGeometry} visible={false}>
        <meshStandardMaterial attach="material-0" color={COIN_GOLD} roughness={0.5} toneMapped={false} />
        <meshStandardMaterial attach="material-1" map={face} roughness={0.5} toneMapped={false} />
        <meshStandardMaterial attach="material-2" map={face} roughness={0.5} toneMapped={false} />
      </mesh>
    </group>
  )
}

export interface SpringsSceneProps {
  target: SpringsTarget
  /** Logo URLs to try for each token's coin, best first. */
  logos: [string[], string[]]
  isDark: boolean
  /** Which half of the test is playing. */
  onPhase: (phase: TestPhase) => void
}

/**
 * A deposit as two springs that feed a pond. Loaded lazily by FormWithSprings, which holds everything
 * it says as text and lies its controls over the gates.
 */
const SpringsScene: React.FC<SpringsSceneProps> = (props) => {
  const [active, setActive] = useState(true)
  return (
    <Scene3D decorative clickThrough paused={!active} camera={CAMERA}>
      <Springs {...props} onActiveChange={setActive} />
    </Scene3D>
  )
}

// The page renders on every block; the scene only when something it shows changes.
export default React.memo(SpringsScene)
