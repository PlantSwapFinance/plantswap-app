import * as THREE from 'three'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { COIN_GOLD } from 'components/Effects3D/stage'
import { useScene3D } from 'components/Scene3D'
import createCoinGeometry from 'components/Scene3D/createCoinGeometry'
import Scene3D from 'components/Scene3D/Scene3D'
import { PAINTED, createTreeGeometry } from 'views/Home/scene/geometry'
import { getPalette } from 'views/Home/scene/palette'
import { createFace, loadLogo } from '../components/coinFace'
import { MAX_DROPS } from './pondModel'
import { PondTarget, WAVE_GLSL, createPondClock, getDropPosition, getWaveHeight } from './pondMotion'
import {
  ISLAND_RADIUS,
  createGround,
  createPadGeometry,
  createReedGeometry,
  createWaterGeometry,
  getShore,
  getWaterHeight,
} from './pondGeometry'

const CAMERA = { position: [0, 4.3, 7.6] as [number, number, number], fov: 30, near: 0.1, far: 30 }
/** Height of the coin's middle over the water while it hangs there, without its own radius. */
const HANG_HEIGHT = 0.95

const WATER_VERTEX = /* glsl */ `
  uniform float uRadius;
  uniform vec2 uWaves[3];
  varying vec3 vView;
  varying vec2 vPlace;
  varying float vHeight;
  ${WAVE_GLSL}
  void main() {
    vec2 place = position.xz * uRadius;
    float distance = length(place);
    float height = 0.0;
    for (int i = 0; i < 3; i++) height += waveHeight(uWaves[i], distance);
    // Waves die out before the shore, so they never wash over the grass.
    height *= 1.0 - smoothstep(0.72, 0.98, length(position.xz));
    vec4 view = viewMatrix * modelMatrix * vec4(place.x, height, place.y, 1.0);
    vView = view.xyz;
    vPlace = place;
    vHeight = height;
    gl_Position = projectionMatrix * view;
  }
`

const WATER_FRAGMENT = /* glsl */ `
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uFoam;
  uniform vec3 uSun;
  uniform float uRadius;
  uniform float uCoin;
  uniform float uShade;
  varying vec3 vView;
  varying vec2 vPlace;
  varying float vHeight;
  void main() {
    // One normal per facet, to match the low-poly shore.
    vec3 normal = normalize(cross(dFdx(vView), dFdy(vView)));
    float distance = length(vPlace);
    vec3 color = mix(uDeep, uShallow, smoothstep(0.15, 0.95, distance / uRadius));
    color *= 0.5 + 0.68 * max(dot(normal, uSun), 0.0);
    color += uFoam * 0.55 * pow(max(dot(reflect(-uSun, normal), normalize(-vView)), 0.0), 24.0);
    color = mix(color, uFoam, smoothstep(0.018, 0.09, vHeight) * 0.75);
    color *= 1.0 - uShade * (1.0 - smoothstep(uCoin * 0.7, uCoin * 1.15, distance));
    gl_FragColor = vec4(color, 0.86);
    #include <colorspace_fragment>
  }
`

/** Made here and not in JSX: fiber copies the uniforms it is given, so later changes would not arrive. */
const createWaterMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: {
      uRadius: { value: 1 },
      uWaves: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] },
      uDeep: { value: new THREE.Color() },
      uShallow: { value: new THREE.Color() },
      uFoam: { value: new THREE.Color() },
      uSun: { value: new THREE.Vector3() },
      uCoin: { value: 0 },
      uShade: { value: 0 },
    },
    vertexShader: WATER_VERTEX,
    fragmentShader: WATER_FRAGMENT,
    side: THREE.DoubleSide,
    transparent: true,
  })

const WATER_COLORS = {
  light: { deep: '#1f86b8', shallow: '#6fd0dc', foam: '#ffffff' },
  dark: { deep: '#12506f', shallow: '#3d93a3', foam: '#dff4f7' },
}

const REED_ANGLES = [3.5, 3.85, 4.35, 5.55, 5.9, 0.35]
const STONES = Array.from({ length: 13 }, (_, i) => ({
  angle: i * 2.399 + 0.4,
  size: 0.06 + 0.07 * Math.abs(Math.sin(i * 7.7)),
}))
const PADS = [
  { angle: 2.45, part: 0.6, size: 0.15 },
  { angle: 2.85, part: 0.66, size: 0.11 },
  { angle: 0.75, part: 0.64, size: 0.13 },
]
const TREES = [
  { angle: 4.0, size: 0.62 },
  { angle: 4.3, size: 0.48 },
  { angle: 5.75, size: 0.55 },
]

const place = new THREE.Object3D()
const setInstance = (
  mesh: THREE.InstancedMesh,
  index: number,
  position: [number, number, number],
  size: number,
  turn = 0,
) => {
  place.position.set(...position)
  place.rotation.set(0, turn, 0)
  place.scale.setScalar(size)
  place.updateMatrix()
  mesh.setMatrixAt(index, place.matrix)
}

const useDisposable = <T extends { dispose: () => void }>(create: () => T): T => {
  const [resource] = useState(create)
  useEffect(() => () => resource.dispose(), [resource])
  return resource
}

/** The face of the coin. It turns plain gold until the logo of a new token has loaded. */
const useCoinFace = (logos: string[], onDraw: () => void): THREE.Texture => {
  const [face] = useState(createFace)
  const key = logos.join()
  useEffect(() => {
    let current = true
    face.clear()
    onDraw()
    loadLogo(key.split(',')).then((logo) => {
      if (!logo || !current) return
      face.draw(logo)
      onDraw()
    })
    return () => {
      current = false
    }
  }, [face, key, onDraw])
  return face.texture
}

export interface PondSceneProps extends PondTarget {
  /** Logo URLs to try for the coin, best first. */
  logos: string[]
  isDark: boolean
}

interface PondProps {
  target: PondTarget
  logos: string[]
  isDark: boolean
  /** Asks for the render loop, or gives it back once nothing moves. */
  onActiveChange: (active: boolean) => void
}

const Pond: React.FC<PondProps> = ({ target, logos, isDark, onActiveChange }) => {
  const { reducedMotion } = useScene3D()
  const invalidate = useThree((state) => state.invalidate)
  const palette = getPalette(isDark)

  const ground = useMemo(() => createGround(palette.ground), [palette.ground])
  useEffect(() => () => ground.geometry.dispose(), [ground])
  const waterGeometry = useDisposable(createWaterGeometry)
  const reedGeometry = useDisposable(createReedGeometry)
  const padGeometry = useDisposable(createPadGeometry)
  const treeGeometry = useDisposable(createTreeGeometry)
  const coinGeometry = useDisposable(createCoinGeometry)

  const waterMaterial = useDisposable(createWaterMaterial)
  const { uniforms } = waterMaterial
  const water = useRef<THREE.Mesh>(null)
  const coin = useRef<THREE.Mesh>(null)
  const reeds = useRef<THREE.InstancedMesh>(null)
  const stones = useRef<THREE.InstancedMesh>(null)
  const pads = useRef<THREE.InstancedMesh>(null)
  const trees = useRef<THREE.InstancedMesh>(null)
  const drops = useRef<THREE.InstancedMesh>(null)

  const [clock] = useState(() => createPondClock(target))
  const drawnRadius = useRef<{ ground: unknown; radius: number }>({ ground: null, radius: 0 })

  const wake = useCallback(() => {
    onActiveChange(true)
    invalidate()
  }, [onActiveChange, invalidate])
  const face = useCoinFace(logos, wake)

  // The trade or the theme changed: draw it, also when the render loop is resting.
  useEffect(() => wake(), [wake, target, isDark, reducedMotion])

  useEffect(() => {
    const colors = isDark ? WATER_COLORS.dark : WATER_COLORS.light
    uniforms.uDeep.value.set(colors.deep)
    uniforms.uShallow.value.set(colors.shallow)
    uniforms.uFoam.value.set(colors.foam)
  }, [uniforms, isDark])

  useEffect(() => {
    if (!trees.current) return
    const mesh = trees.current
    TREES.forEach(({ angle, size }, i) => {
      const reach = ISLAND_RADIUS * 0.87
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
        setInstance(mesh, i, [Math.cos(angle) * reach, -0.04, Math.sin(angle) * reach], 0.75 + 0.12 * (i % 3), i * 1.7)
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

  useFrame(({ camera }, delta) => {
    if (!water.current || !coin.current || !pads.current || !drops.current) return
    let moving = false
    if (reducedMotion) clock.settle(target)
    else moving = clock.step(target, delta)
    const { motion } = clock

    const { radius, level, waves, splash } = motion
    const surface = getWaterHeight(level, radius)
    drawShore(radius)

    water.current.position.y = surface
    water.current.visible = level > 0.01
    uniforms.uRadius.value = radius
    uniforms.uWaves.value.forEach((value: THREE.Vector2, i: number) =>
      value.set(waves[i]?.age ?? 0, waves[i]?.height ?? 0),
    )
    uniforms.uSun.value.set(-0.45, 0.8, 0.4).normalize().transformDirection(camera.matrixWorldInverse)
    uniforms.uCoin.value = motion.coinRadius
    uniforms.uShade.value = motion.coinHeight > 0 ? 0.3 * (1 - 0.4 * motion.coinHeight) : 0

    coin.current.visible = motion.coinRadius > 0.01
    coin.current.scale.setScalar(Math.max(motion.coinRadius, 0.001))
    // The full height is where a full pond would hold it, so a falling water level leaves the coin where it is.
    const hanging = getWaterHeight(1, radius) + HANG_HEIGHT + motion.coinRadius
    const { coinHeight } = motion
    coin.current.position.y = coinHeight > 0 ? surface + (hanging - surface) * coinHeight : surface + coinHeight * 1.6
    coin.current.rotation.set(-0.3 + motion.coinTurn * Math.PI * 2, 0.35, 0)

    const padMesh = pads.current
    PADS.forEach(({ angle, part, size }, i) => {
      const reach = radius * getShore(angle) * part
      const height = surface + getWaveHeight(waves, reach) + 0.01
      setInstance(padMesh, i, [Math.cos(angle) * reach, height, Math.sin(angle) * reach], size, angle)
    })
    padMesh.visible = level > 0.01
    padMesh.instanceMatrix.needsUpdate = true

    const dropMesh = drops.current
    dropMesh.visible = splash !== null
    if (splash) {
      for (let i = 0; i < MAX_DROPS; i++) {
        const [x, y, z] = getDropPosition(i, splash, motion.coinRadius)
        const shown = i < splash.drops && y > -0.1
        setInstance(dropMesh, i, [x, surface + y, z], shown ? 0.035 + 0.03 * ((i * 7) % 5) * 0.4 : 0)
      }
      dropMesh.instanceMatrix.needsUpdate = true
    }

    if (!moving) onActiveChange(false)
  })

  return (
    <>
      <hemisphereLight
        args={[palette.hemisphereSky, palette.hemisphereGround]}
        intensity={palette.hemisphereIntensity}
      />
      <directionalLight position={[-4, 8, 5]} color={palette.sun} intensity={palette.sunIntensity} />
      <mesh geometry={ground.geometry}>
        <meshLambertMaterial vertexColors flatShading side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={water} geometry={waterGeometry} material={waterMaterial} frustumCulled={false} />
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
      <instancedMesh ref={pads} args={[padGeometry, undefined, PADS.length]} frustumCulled={false}>
        <meshLambertMaterial {...PAINTED} />
      </instancedMesh>
      <instancedMesh ref={drops} args={[undefined, undefined, MAX_DROPS]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 0]} />
        <meshLambertMaterial color={isDark ? '#8fd3e0' : '#8fdcea'} flatShading />
      </instancedMesh>
      <mesh ref={coin} geometry={coinGeometry}>
        <meshStandardMaterial attach="material-0" color={COIN_GOLD} roughness={0.5} toneMapped={false} />
        <meshStandardMaterial attach="material-1" map={face} roughness={0.5} toneMapped={false} />
        <meshStandardMaterial attach="material-2" map={face} roughness={0.5} toneMapped={false} />
      </mesh>
    </>
  )
}

/**
 * The pool as a pond and the trade as a coin above it. Loaded lazily by
 * FormWithPond, which holds everything it says as text. The render loop runs while
 * the coin drops and the water settles, and rests in between.
 */
const PondScene: React.FC<PondSceneProps> = ({ radius, coinRadius, dropKey, reaction, restLevel, logos, isDark }) => {
  const [active, setActive] = useState(true)
  const target = useMemo(
    () => ({ radius, coinRadius, dropKey, reaction, restLevel }),
    [radius, coinRadius, dropKey, reaction, restLevel],
  )
  return (
    <Scene3D decorative clickThrough paused={!active} camera={CAMERA}>
      <Pond target={target} logos={logos} isDark={isDark} onActiveChange={setActive} />
    </Scene3D>
  )
}

// The swap page renders on every keystroke and every block; the pond only when something it shows changes.
export default React.memo(PondScene)
