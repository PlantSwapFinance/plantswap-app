import * as THREE from 'three'
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import Scene3D from 'components/Scene3D/Scene3D'
import { PAINTED } from 'views/Home/scene/geometry'
import { Ring, getPoint } from './ringLayout'
import {
  BARK_WIDTH,
  RingView,
  TreeStop,
  getCloseness,
  getPlateAngle,
  getRingStop,
  getStopProgress,
  getViewAt,
} from './ringView'
import {
  createBarkGeometry,
  createBlossomGeometry,
  createBudGeometry,
  createCutGeometry,
  createGroundGeometry,
  createSideGeometry,
  createSproutGeometry,
} from './treeGeometry'
import { PLATE_LIFT, createBarkMaterial, createCutMaterial, createScarMaterial } from './treeMaterials'
import type { RecordKind, TreePlan } from './types'

/** How fast the camera catches up with the scrollbar. Higher is tighter. */
const DAMPING = 5
/** After a pause (hidden tab, trunk off screen) go on from where things were instead of leaping ahead. */
const MAX_STEP_SECONDS = 0.1
/** Runs before every other frame callback. Only positive priorities take over rendering from fiber. */
const FIRST = -1
/** Frames to draw before the page shows the scene. The first ones compile shaders. */
const WARMUP_FRAMES = 3

const FOV = 40
/** Year signs stand in a column this far to the right of the ring in view. */
const YEAR_SIGN_X = 0.95
/** In pixels, with a little room. */
const SIGN_HEIGHT = 18
/** Marks further than this from the front do not take clicks: they would sit on top of each other. */
const REACH_OF_CLICKS = 2.4

export interface TreeRingsSceneProps {
  rings: Ring[]
  plans: TreePlan[]
  stops: TreeStop[]
  isDark: boolean
  /** The element of each stop, by stop id. Their places on the page drive the camera. */
  stopElements: React.RefObject<Map<string, HTMLElement>>
  /** Page elements that the scene keeps over its marks and rings, by stop id. */
  signs: React.RefObject<Map<string, HTMLElement>>
  /** Height in the viewport at which the visitor reads. */
  getFocus: () => number
  /** How far the text covers the canvas from the left, in pixels. The trunk moves out from under it. */
  getCover: () => number
  onStop: (id: string) => void
  onReady: () => void
}

interface Mark {
  id: string
  kind: RecordKind | 'plan'
  angle: number
  position: THREE.Vector3
  /** Place in the list of stops. */
  stop: number
  /** Index of the plate it stands on, for plans. */
  plate?: number
}

interface SceneState {
  progress: number
  view: RingView
  time: number
}

/** Below the cut, the marks of a plate rise with it. */
const getMarks = (rings: Ring[], plans: TreePlan[], stops: TreeStop[]): Mark[] => {
  const stopIndex = new Map(stops.map(({ id }, i) => [id, i]))
  const place = (radius: number, angle: number, y: number) => {
    const { x, z } = getPoint(radius, angle)
    return new THREE.Vector3(x, y, z)
  }
  const trunkRadius = rings[rings.length - 1].outerRadius
  return [
    ...rings.flatMap(({ marks }) =>
      marks.map(({ record, angle, radius }) => ({
        id: record.id,
        kind: record.kind,
        angle,
        position: place(radius, angle, 0.018),
        stop: stopIndex.get(record.id) ?? 0,
      })),
    ),
    ...plans.map(({ id }, plate) => {
      const angle = getPlateAngle(plate, plans.length)
      return {
        id,
        kind: 'plan' as const,
        angle,
        position: place(trunkRadius + BARK_WIDTH * 0.45, angle, 0.04),
        stop: stopIndex.get(id) ?? 0,
        plate,
      }
    }),
  ]
}

const lookAt = new THREE.Vector3()
const point = new THREE.Vector3()
const matrix = new THREE.Matrix4()
const rotation = new THREE.Quaternion()
const scale = new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)

/** Reads the scroll position, moves the camera and turns the trunk. */
const Director: React.FC<
  Pick<TreeRingsSceneProps, 'stops' | 'stopElements' | 'getFocus' | 'getCover' | 'onStop' | 'onReady'> & {
    state: SceneState
    trunk: React.RefObject<THREE.Group | null>
  }
> = ({ stops, stopElements, getFocus, getCover, onStop, onReady, state, trunk }) => {
  const frames = useRef(0)
  const lastStop = useRef('')
  const drawn = useRef<SceneState>(null)

  useFrame(({ camera, size }, frameDelta) => {
    const delta = Math.min(frameDelta, MAX_STEP_SECONDS)
    const middles = stops.map(({ id }) => {
      const rect = stopElements.current.get(id)?.getBoundingClientRect()
      return rect ? rect.top + rect.height / 2 : 0
    })
    const goal = getStopProgress(middles, getFocus())
    // The page can load halfway down (back button, reload, link to a year), and new records move
    // every stop. Start right there both times.
    state.progress = drawn.current === state ? THREE.MathUtils.damp(state.progress, goal, DAMPING, delta) : goal
    drawn.current = state
    state.time += delta
    state.view = getViewAt(stops, state.progress)

    // From the scrollbar and not from the camera, so the text never lights up late.
    const stop = stops[Math.round(goal)].id
    if (stop !== lastStop.current) {
      lastStop.current = stop
      onStop(stop)
    }

    const { angle, radius, distance, elevation } = state.view
    trunk.current?.rotation.set(0, -angle, 0)
    if (camera instanceof THREE.PerspectiveCamera) {
      const cover = getCover()
      const free = (size.width - cover) / size.height
      // A narrow view steps back, so the marks beside the one in front stay in it.
      const back = distance * Math.max(1, 0.95 / free)
      camera.setViewOffset(size.width, size.height, -cover / 2, 0, size.width, size.height)
      camera.position.set(0, back * Math.sin(elevation), radius + back * Math.cos(elevation))
      camera.lookAt(lookAt.set(0, 0, radius))
      camera.updateMatrixWorld()
    }

    frames.current += 1
    if (frames.current === WARMUP_FRAMES) onReady()
  }, FIRST)

  return null
}

/** Keeps the buttons over the marks and the years over their rings. */
const Signs: React.FC<{
  rings: Ring[]
  marks: Mark[]
  signs: TreeRingsSceneProps['signs']
  getCover: () => number
  state: SceneState
  trunk: React.RefObject<THREE.Group | null>
}> = ({ rings, marks, signs, getCover, state, trunk }) => {
  useFrame(({ camera, size }) => {
    const cover = getCover()
    const toPageY = () => (0.5 - point.y * 0.5) * size.height
    /** Moves the element over `point`, and tells whether the visitor can see that place. */
    const put = (element: HTMLElement) => {
      point.project(camera)
      const x = (point.x * 0.5 + 0.5) * size.width
      const y = toPageY()
      const { style } = element
      style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`
      return point.z < 1 && x > cover + 12 && x < size.width - 12 && y > 12 && y < size.height - 12
    }

    marks.forEach(({ id, position, plate }) => {
      const element = signs.current.get(id)
      if (!element || !trunk.current) return
      point.copy(position)
      if (plate !== undefined) point.y += 0.2 + getCloseness(state.view.plan, plate) * PLATE_LIFT
      point.applyMatrix4(trunk.current.matrixWorld)
      const isNear = Math.hypot(point.x, point.z - state.view.radius) < REACH_OF_CLICKS
      element.style.visibility = put(element) && isNear ? 'visible' : 'hidden'
    })

    let lastY = -Infinity
    rings.forEach(({ year, innerRadius, outerRadius }, ring) => {
      const element = signs.current.get(getRingStop(year))
      if (!element) return
      const radius = (innerRadius + outerRadius) / 2
      const towards = Math.asin(Math.min(YEAR_SIGN_X / radius, Math.SQRT1_2))
      const { x, z } = getPoint(radius, state.view.angle + towards)
      point.set(x, 0.02, z).applyAxisAngle(UP, -state.view.angle)
      // From afar thin rings are closer than their signs are tall: leave out the ones that would cover another.
      const isShown = put(element) && toPageY() - lastY > SIGN_HEIGHT
      if (isShown) lastY = toPageY()
      element.style.visibility = isShown ? 'visible' : 'hidden'
      element.style.opacity = String(0.6 + 0.4 * getCloseness(state.view.ring, ring))
    })
  })
  return null
}

/** Every mark of one kind, in one draw call. The mark in view grows. */
const Marks: React.FC<{
  marks: Mark[]
  geometry: THREE.BufferGeometry
  material: THREE.Material
  state: SceneState
}> = ({ marks, geometry, material, state }) => {
  const mesh = useRef<THREE.InstancedMesh>(null)

  useFrame(() => {
    if (!mesh.current) return
    marks.forEach(({ position, angle, stop, plate }, i) => {
      point.copy(position)
      if (plate !== undefined) point.y += getCloseness(state.view.plan, plate) * PLATE_LIFT
      const size = 1 + 0.45 * getCloseness(state.progress, stop)
      matrix.compose(point, rotation.setFromAxisAngle(UP, angle), scale.setScalar(size))
      mesh.current?.setMatrixAt(i, matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  if (!marks.length) return null
  // The number of instances is fixed when the mesh is made. The marks move, so its bounds would go stale.
  return <instancedMesh key={marks.length} ref={mesh} args={[geometry, material, marks.length]} frustumCulled={false} />
}

/** Frees what was made by hand, once it is replaced or the scene leaves. */
const useDisposable = <T extends { dispose: () => void }>(create: () => T, deps: React.DependencyList): T => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const made = useMemo(create, deps)
  useEffect(() => () => made.dispose(), [made])
  return made
}

const Trunk: React.FC<
  Pick<TreeRingsSceneProps, 'rings' | 'plans' | 'isDark'> & { marks: Mark[]; state: SceneState }
> = ({ rings, plans, isDark, marks, state }) => {
  const trunkRadius = rings[rings.length - 1].outerRadius
  const uniforms = useMemo(
    () => ({
      uRing: { value: 0 },
      uTrunkRadius: { value: 1 },
      uPlan: { value: -2 },
      uTime: { value: 0 },
      uGlow: { value: 1 },
    }),
    [],
  )
  useLayoutEffect(() => {
    uniforms.uTrunkRadius.value = trunkRadius
    uniforms.uGlow.value = isDark ? 1.3 : 0.85
  }, [uniforms, trunkRadius, isDark])

  const cut = useDisposable(() => createCutGeometry(rings), [rings])
  const side = useDisposable(() => createSideGeometry(trunkRadius), [trunkRadius])
  const bark = useDisposable(() => createBarkGeometry(trunkRadius, plans.length), [trunkRadius, plans.length])
  const ground = useDisposable(() => createGroundGeometry(trunkRadius), [trunkRadius])
  const blossom = useDisposable(createBlossomGeometry, [])
  const sprout = useDisposable(createSproutGeometry, [])
  const bud = useDisposable(createBudGeometry, [])
  const scar = useDisposable(() => new THREE.PlaneGeometry(0.34, 0.52).rotateX(-Math.PI / 2), [])

  const cutMaterial = useDisposable(() => createCutMaterial(uniforms), [])
  const barkMaterial = useDisposable(() => createBarkMaterial(uniforms), [])
  const scarMaterial = useDisposable(() => createScarMaterial(uniforms), [])
  const painted = useDisposable(() => new THREE.MeshStandardMaterial({ ...PAINTED, roughness: 0.7 }), [])

  const ofKind = useMemo(() => {
    const pick = (kind: Mark['kind']) => marks.filter((mark) => mark.kind === kind)
    return { milestone: pick('milestone'), donation: pick('donation'), burn: pick('burn'), plan: pick('plan') }
  }, [marks])

  useFrame(() => {
    uniforms.uRing.value = state.view.ring
    uniforms.uPlan.value = state.view.plan
    uniforms.uTime.value = state.time
  })

  return (
    <>
      <mesh geometry={cut} material={cutMaterial} />
      <mesh geometry={side}>
        <meshStandardMaterial color="#8a5f3e" roughness={1} />
      </mesh>
      <mesh geometry={bark} material={barkMaterial} />
      <mesh geometry={ground} position={[0, -1.6, 0]}>
        <meshStandardMaterial vertexColors transparent flatShading roughness={1} />
      </mesh>
      <Marks marks={ofKind.burn} geometry={scar} material={scarMaterial} state={state} />
      <Marks marks={ofKind.milestone} geometry={blossom} material={painted} state={state} />
      <Marks marks={ofKind.donation} geometry={sprout} material={painted} state={state} />
      <Marks marks={ofKind.plan} geometry={bud} material={painted} state={state} />
    </>
  )
}

/**
 * The trunk, seen from close to its pith to beyond its bark. It only draws
 * and moves page elements over what it draws: the text next to it says it
 * all. Loaded lazily, inside a <Scene3DBoundary>.
 */
const TreeRingsScene: React.FC<TreeRingsSceneProps> = ({
  rings,
  plans,
  stops,
  isDark,
  stopElements,
  signs,
  getFocus,
  getCover,
  onStop,
  onReady,
}) => {
  const trunk = useRef<THREE.Group>(null)
  const state = useMemo<SceneState>(() => ({ progress: 0, view: stops[0].view, time: 0 }), [stops])
  const marks = useMemo(() => getMarks(rings, plans, stops), [rings, plans, stops])

  return (
    <Scene3D decorative clickThrough camera={{ fov: FOV, near: 0.1, far: 80, position: [0, 3, 3] }}>
      <hemisphereLight key={String(isDark)} args={isDark ? ['#b9c9dc', '#3a3026', 1] : ['#ffffff', '#b59a78', 1.35]} />
      <directionalLight color={isDark ? '#ffd9a0' : '#fff3d6'} intensity={isDark ? 1.5 : 2} position={[-5, 6, -2]} />
      <Director
        stops={stops}
        stopElements={stopElements}
        getFocus={getFocus}
        getCover={getCover}
        onStop={onStop}
        onReady={onReady}
        state={state}
        trunk={trunk}
      />
      <group ref={trunk}>
        <Trunk rings={rings} plans={plans} isDark={isDark} marks={marks} state={state} />
      </group>
      <Signs rings={rings} marks={marks} signs={signs} getCover={getCover} state={state} trunk={trunk} />
    </Scene3D>
  )
}

export default TreeRingsScene
