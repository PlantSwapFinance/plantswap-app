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
  createBeam,
  createCrate,
  createIsland,
  createJarGlass,
  createJarRim,
  createPan,
  createSack,
  createScaleFoot,
  createStand,
} from './standGeometry'
import {
  CHAIN_LENGTH,
  COIN_RADIUS,
  COUNTER_Y,
  CRATE,
  CRATE_X,
  JAR,
  PAN_RADIUS,
  PIVOT,
  Point,
  SACK_SCALES,
  SIGN,
  getCoinPath,
  getCratePlace,
  getJarScale,
  getJarX,
  getPanHook,
  getPanPlace,
  jitter,
} from './standLayout'
import { COIN_COUNT, CRATE_CAPACITY, PAN_CAPACITY, SACK_KINDS, Sack, orderCoins, shareCoins } from './standModel'
import { createSignFace } from './signFace'
import { StandTarget, createStandClock, getCoinPose, getCoinSeconds, getSackLift } from './standMotion'

const CAMERA = { position: [0, 3.6, 13.1] as Point, fov: 28, near: 0.1, far: 40 }
const LOOK_AT = new THREE.Vector3(0, 1.86, 0)

/** All sacks are one mesh: those in the crates, on both pans, and the one being dragged. */
const SACK_COUNT = SACK_KINDS * CRATE_CAPACITY + 2 * PAN_CAPACITY + 1
/** Canvases narrower than this are on a phone. */
const NARROW_PX = 440
/** Dragged sacks move in this plane, in front of everything. */
const DRAG_Z = 1.3
const TREES: { position: Point; size: number }[] = [
  { position: [-2.95, 0, -0.6], size: 1.15 },
  { position: [-2.6, 0, -1.7], size: 1.5 },
  { position: [2.75, 0, -1.5], size: 1.35 },
  { position: [3, 0, -0.4], size: 0.9 },
]

/** The sack under the pointer. `x` and `y` go from -1 to 1 over the canvas, `y` up. */
export interface Drag {
  kind: number
  x: number
  y: number
}

export interface StandSceneProps {
  crates: number[]
  sacks: Sack[]
  tilt: number
  hold: boolean
  /** Share of each payee, in the order of their jars. */
  shares: number[]
  /** Counts the purchases of this visit. */
  purchase: number
  isDark: boolean
  /** The DOM elements that belong to a place in the scene. The scene moves them there; the page owns the rest. */
  elements: React.RefObject<Map<string, HTMLElement>>
  drag: React.RefObject<Drag | null>
  /** Set by the scene: draws again after `drag` changed. */
  wake: React.RefObject<(() => void) | null>
}

const place = new THREE.Object3D()
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0)
const point = new THREE.Vector3()

const useDisposable = <T extends { dispose: () => void }>(create: () => T): T => {
  const [resource] = useState(create)
  useEffect(() => () => resource.dispose(), [resource])
  return resource
}

interface StandProps extends Omit<StandSceneProps, 'wake'> {
  wake: StandSceneProps['wake']
  /** Asks for the render loop, or gives it back once nothing moves. */
  onActiveChange: (active: boolean) => void
}

/** A box in the scene as the DOM sees it: the corners that matter, seen from the front. */
const BOXES: Record<string, { from: Point; to: Point }> = {
  ...Object.fromEntries(
    CRATE_X.map((x, i) => [
      `crate-${i}`,
      {
        from: [x - CRATE.width / 2, 0, CRATE.z + CRATE.depth / 2] as Point,
        to: [x + CRATE.width / 2, 1, CRATE.z] as Point,
      },
    ]),
  ),
  zone: { from: [-2.1, COUNTER_Y + 0.1, PIVOT[2]], to: [2.1, PIVOT[1] + 0.35, PIVOT[2]] },
}

const Stand: React.FC<StandProps> = ({
  crates,
  sacks,
  tilt,
  hold,
  shares,
  purchase,
  isDark,
  elements,
  drag,
  wake,
  onActiveChange,
}) => {
  const { quality, reducedMotion } = useScene3D()
  const invalidate = useThree((state) => state.invalidate)
  const camera = useThree((state) => state.camera)
  const palette = getPalette(isDark)
  const castShadow = quality === 'full'

  const island = useMemo(() => createIsland(palette.ground), [palette.ground])
  useEffect(() => () => island.dispose(), [island])
  const standGeometry = useDisposable(createStand)
  const footGeometry = useDisposable(createScaleFoot)
  const beamGeometry = useDisposable(createBeam)
  const panGeometry = useDisposable(createPan)
  const crateGeometry = useDisposable(createCrate)
  const sackGeometry = useDisposable(createSack)
  const glassGeometry = useDisposable(createJarGlass)
  const rimGeometry = useDisposable(createJarRim)
  const coinGeometry = useDisposable(createCoinGeometry)
  const treeGeometry = useDisposable(createTreeGeometry)

  const sun = useRef<THREE.DirectionalLight>(null)
  const beam = useRef<THREE.Mesh>(null)
  const pans = useRef<(THREE.Group | null)[]>([])
  const crateMesh = useRef<THREE.InstancedMesh>(null)
  const treeMesh = useRef<THREE.InstancedMesh>(null)
  const sackMesh = useRef<THREE.InstancedMesh>(null)
  const coinMesh = useRef<THREE.InstancedMesh>(null)

  const jars = shares.length
  const coins = useMemo(
    () => orderCoins(shareCoins(shares)).map((coin) => getCoinPath(coin, shares.length)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shares.join()],
  )
  const target = useMemo<StandTarget>(
    () => ({ tilt, hold, sacks, purchase, coinSeconds: getCoinSeconds(coins) }),
    [tilt, hold, sacks, purchase, coins],
  )
  const [clock] = useState(createStandClock)

  const start = useCallback(() => {
    onActiveChange(true)
    invalidate()
  }, [onActiveChange, invalidate])

  useEffect(() => {
    const ref = wake
    ref.current = start
    return () => {
      ref.current = null
    }
  }, [wake, start])

  const [signFace, setSignFace] = useState<THREE.CanvasTexture | null>(null)
  useEffect(() => {
    let mounted = true
    const texture = createSignFace(() => mounted && start())
    setSignFace(texture)
    return () => {
      mounted = false
      texture.dispose()
    }
  }, [start])

  // What the scene shows changed: draw it, also when the render loop is resting.
  useEffect(() => start(), [start, target, crates, isDark, reducedMotion, jars])

  useEffect(() => {
    camera.lookAt(LOOK_AT)
    camera.updateMatrixWorld()
    if (sun.current) {
      sun.current.shadow.normalBias = 0.03
      sun.current.shadow.intensity = 0.55
    }
    CRATE_X.forEach((x, i) => {
      place.position.set(x, 0, CRATE.z)
      place.rotation.set(0, jitter(i, 9) * 0.08, 0)
      place.scale.setScalar(1)
      place.updateMatrix()
      crateMesh.current?.setMatrixAt(i, place.matrix)
    })
    TREES.forEach(({ position, size }, i) => {
      place.position.set(...position)
      place.rotation.set(0, i * 1.3, 0)
      place.scale.setScalar(size)
      place.updateMatrix()
      treeMesh.current?.setMatrixAt(i, place.matrix)
    })
    if (crateMesh.current) crateMesh.current.instanceMatrix.needsUpdate = true
    if (treeMesh.current) treeMesh.current.instanceMatrix.needsUpdate = true
    start()
  }, [camera, start])

  useFrame(({ size }, frameSeconds) => {
    const sackInstances = sackMesh.current
    const coinInstances = coinMesh.current
    if (!sackInstances || !coinInstances || !beam.current) return
    let moving = false
    if (reducedMotion) clock.settle(target)
    else moving = clock.step(target, frameSeconds)
    const { motion } = clock

    beam.current.rotation.z = motion.tilt
    const hooks = [-1, 1].map((side) => getPanHook(side, motion.tilt))
    hooks.forEach((hook, i) => pans.current[i]?.position.set(...hook))

    let next = 0
    const setSack = ([x, y, z]: Point, scale: number, index: number, fill = 1) => {
      place.position.set(x, y, z)
      place.rotation.set(jitter(index, 5) * 0.12, jitter(index, 6) * 0.7, jitter(index, 7) * 0.12)
      place.scale.set(scale, scale * fill, scale)
      place.updateMatrix()
      sackInstances.setMatrixAt(next, place.matrix)
      next += 1
    }
    crates.forEach((count, crate) => {
      for (let i = 0; i < Math.min(count, CRATE_CAPACITY); i++) {
        setSack(getCratePlace(crate, i), SACK_SCALES[crate], i + crate * 31)
      }
    })
    hooks.forEach(([hookX, hookY, hookZ]) => {
      sacks.forEach(({ kind, fill }, i) => {
        const age = motion.sackAges[i] ?? 0
        if (age <= 0) return
        const [x, y, z] = getPanPlace(i, sacks.length)
        const lift = getSackLift(age) * 0.8
        // A sack that is less than a small one is a flatter one.
        setSack([hookX + x, hookY - CHAIN_LENGTH + y + lift, hookZ + z], SACK_SCALES[kind], i + 7, 0.4 + 0.6 * fill)
      })
    })
    if (drag.current) {
      point.set(drag.current.x, drag.current.y, 0.5).unproject(camera).sub(camera.position)
      point.multiplyScalar((DRAG_Z - camera.position.z) / point.z).add(camera.position)
      setSack([point.x, point.y - 0.2, DRAG_Z], SACK_SCALES[drag.current.kind] * 1.1, 0)
    }
    for (; next < SACK_COUNT; next++) sackInstances.setMatrixAt(next, HIDDEN)
    sackInstances.instanceMatrix.needsUpdate = true

    coinInstances.visible = motion.coinTime !== null
    if (motion.coinTime !== null) {
      for (let i = 0; i < COIN_COUNT; i++) {
        const pose = coins[i] ? getCoinPose(i, motion.coinTime, coins[i]) : null
        if (pose) {
          place.position.set(pose.x, pose.y, pose.z)
          place.rotation.set((-pose.lie * Math.PI) / 2, 0, pose.roll * (1 - pose.lie))
          place.scale.setScalar(COIN_RADIUS)
          place.updateMatrix()
        }
        coinInstances.setMatrixAt(i, pose ? place.matrix : HIDDEN)
      }
      coinInstances.instanceMatrix.needsUpdate = true
    }

    const toScreen = ([x, y, z]: Point): [number, number] => {
      point.set(x, y, z).project(camera)
      return [(point.x * 0.5 + 0.5) * size.width, (-point.y * 0.5 + 0.5) * size.height]
    }
    elements.current?.forEach((element, id) => {
      const [name, index] = id.split('-')
      const box = BOXES[id]
      const { style } = element
      if (box) {
        const [left, bottom] = toScreen(box.from)
        const [right, top] = toScreen([box.to[0], box.to[1], box.from[2]])
        style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`
        style.width = `${(right - left).toFixed(1)}px`
        style.height = `${(bottom - top).toFixed(1)}px`
      } else {
        const [x, y] =
          name === 'pan'
            ? toScreen([hooks[Number(index)][0], hooks[Number(index)][1] - CHAIN_LENGTH - 0.14, PIVOT[2] + PAN_RADIUS])
            : toScreen([getJarX(Number(index), jars), COUNTER_Y - 0.06, JAR.z + 0.35])
        // On a phone the tags of the pans move outwards, off the jars.
        const outwards = name === 'pan' && size.width < NARROW_PX ? 22 * (Number(index) * 2 - 1) : 0
        style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${outwards - 50}%, 0)`
      }
      style.visibility = 'visible'
    })

    if (!moving) onActiveChange(false)
  })

  return (
    <>
      <hemisphereLight
        args={[palette.hemisphereSky, palette.hemisphereGround]}
        intensity={palette.hemisphereIntensity}
      />
      <directionalLight
        ref={sun}
        position={[-4, 8, 8]}
        color={palette.sun}
        intensity={palette.sunIntensity}
        castShadow={castShadow}
        shadow-mapSize={[1024, 1024]}
      >
        <orthographicCamera attach="shadow-camera" args={[-4.5, 4.5, 4.5, -4.5, 1, 20]} />
      </directionalLight>
      <mesh geometry={island} receiveShadow={castShadow}>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
      <mesh geometry={standGeometry} castShadow={castShadow} receiveShadow={castShadow}>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
      {signFace && (
        <mesh position={[SIGN.position[0], SIGN.position[1], SIGN.position[2] + SIGN.depth / 2 + 0.005]}>
          <circleGeometry args={[SIGN.radius - 0.06, 40]} />
          <meshLambertMaterial map={signFace} />
        </mesh>
      )}
      <mesh geometry={footGeometry} castShadow={castShadow}>
        <meshStandardMaterial vertexColors roughness={0.45} metalness={0.15} />
      </mesh>
      <mesh ref={beam} geometry={beamGeometry} position={PIVOT} castShadow={castShadow}>
        <meshStandardMaterial vertexColors roughness={0.45} metalness={0.15} />
      </mesh>
      {[0, 1].map((side) => (
        <group
          key={side}
          ref={(group) => {
            pans.current[side] = group
          }}
        >
          <mesh geometry={panGeometry} castShadow={castShadow}>
            <meshStandardMaterial vertexColors roughness={0.45} metalness={0.15} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      <instancedMesh
        ref={crateMesh}
        args={[crateGeometry, undefined, SACK_KINDS]}
        frustumCulled={false}
        castShadow={castShadow}
        receiveShadow={castShadow}
      >
        <meshLambertMaterial {...PAINTED} />
      </instancedMesh>
      <instancedMesh
        ref={treeMesh}
        args={[treeGeometry, undefined, TREES.length]}
        frustumCulled={false}
        castShadow={castShadow}
      >
        <meshLambertMaterial {...PAINTED} />
      </instancedMesh>
      <instancedMesh
        ref={sackMesh}
        args={[sackGeometry, undefined, SACK_COUNT]}
        frustumCulled={false}
        castShadow={castShadow}
        receiveShadow={castShadow}
      >
        <meshLambertMaterial {...PAINTED} />
      </instancedMesh>
      <instancedMesh ref={coinMesh} args={[coinGeometry, undefined, COIN_COUNT]} frustumCulled={false}>
        <meshStandardMaterial color={COIN_GOLD} roughness={0.4} />
      </instancedMesh>
      {shares.map((_, i) => (
        <group
          key={i}
          position={[getJarX(i, jars), COUNTER_Y, JAR.z]}
          scale={[getJarScale(jars), 1, getJarScale(jars)]}
        >
          <mesh geometry={rimGeometry}>
            <meshLambertMaterial vertexColors />
          </mesh>
          <mesh geometry={glassGeometry}>
            <meshStandardMaterial
              color="#d8f3ee"
              transparent
              opacity={0.28}
              roughness={0.1}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </>
  )
}

/**
 * The farm stand: crates with the stock, a balance scale and one jar per
 * payee. Loaded lazily by FarmStand, which holds everything it says as text.
 * The render loop runs while something moves, and rests in between.
 */
const StandScene: React.FC<StandSceneProps> = (props) => {
  const [active, setActive] = useState(true)
  return (
    <Scene3D decorative clickThrough shadows paused={!active} camera={CAMERA}>
      <Stand {...props} onActiveChange={setActive} />
    </Scene3D>
  )
}

// The form renders on every keystroke and every block; the stand only when something it shows changes.
export default React.memo(StandScene)
