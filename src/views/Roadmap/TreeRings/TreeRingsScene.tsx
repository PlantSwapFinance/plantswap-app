import * as THREE from 'three'
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useScene3D } from 'components/Scene3D'
import Scene3D from 'components/Scene3D/Scene3D'
import { PAINTED } from 'views/Home/scene/geometry'
import { RING_BASE_WIDTH, Ring, getPoint } from './ringLayout'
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
  createGrassGeometry,
  createGroundGeometry,
  createSideGeometry,
  createSproutGeometry,
  getGrassMatrices,
} from './treeGeometry'
import {
  PLATE_LIFT,
  RING_LIFT,
  createBarkMaterial,
  createBrandMaterial,
  createCutMaterial,
  createCutShadowMaterial,
} from './treeMaterials'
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
/** Marks are drawn larger than their shapes, to read well with the whole trunk in view. */
const MARK_SIZE = 1.5
/** Year signs stand in a column this far to the right of the front of the trunk. */
const YEAR_SIGN_X = 1.5
/** In pixels, with a little room. */
const SIGN_HEIGHT = 18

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
  /** Index of the ring it stands on, for records. */
  ring?: number
  /** Index of the plate it stands on, for plans. */
  plate?: number
}

interface SceneState {
  progress: number
  view: RingView
}

const getMarks = (rings: Ring[], plans: TreePlan[], stops: TreeStop[]): Mark[] => {
  const stopIndex = new Map(stops.map(({ id }, i) => [id, i]))
  const place = (radius: number, angle: number, y: number) => {
    const { x, z } = getPoint(radius, angle)
    return new THREE.Vector3(x, y, z)
  }
  const trunkRadius = rings[rings.length - 1].outerRadius
  return [
    ...rings.flatMap(({ marks }, ring) =>
      marks.map(({ record, angle, radius }) => ({
        id: record.id,
        kind: record.kind,
        angle,
        position: place(radius, angle, 0.018),
        stop: stopIndex.get(record.id) ?? 0,
        ring,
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

/** Marks rise with the ring or the plate they stand on. */
const getLift = ({ ring, plate }: Mark, view: RingView): number =>
  (ring === undefined ? 0 : getCloseness(view.ring, ring) * RING_LIFT) +
  (plate === undefined ? 0 : getCloseness(view.plan, plate) * PLATE_LIFT)

/** Marks come out when the tree has grown to their ring. 0 to 1. */
const getBloom = ({ ring }: Mark, view: RingView): number =>
  ring === undefined ? 1 : Math.min(Math.max(view.grown - ring, 0), 1)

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

    marks.forEach((mark) => {
      const element = signs.current.get(mark.id)
      if (!element || !trunk.current) return
      point.copy(mark.position)
      point.y += getLift(mark, state.view) + (mark.kind === 'plan' ? 0.3 : 0)
      point.applyMatrix4(trunk.current.matrixWorld)
      element.style.visibility = put(element) && getBloom(mark, state.view) > 0.5 ? 'visible' : 'hidden'
    })

    // From afar thin rings are closer than their signs are tall. The ring in view gets its sign first,
    // and the others only where there is room.
    const taken: number[] = []
    rings
      .map((ring, index) => ({ ...ring, closeness: getCloseness(state.view.ring, index) }))
      .sort((one, other) => other.closeness - one.closeness)
      .forEach(({ year, innerRadius, outerRadius, closeness }) => {
        const element = signs.current.get(getRingStop(year))
        if (!element) return
        // Near the edge of a wide ring, away from most of its marks.
        const radius = Math.max((innerRadius + outerRadius) / 2, outerRadius - RING_BASE_WIDTH / 2)
        const towards = Math.asin(Math.min(YEAR_SIGN_X / radius, Math.SQRT1_2))
        const { x, z } = getPoint(radius, state.view.angle + towards)
        point.set(x, 0.02 + closeness * RING_LIFT, z).applyAxisAngle(UP, -state.view.angle)
        const isInside = put(element)
        const isShown = isInside && taken.every((y) => Math.abs(y - toPageY()) > SIGN_HEIGHT)
        if (isShown) taken.push(toPageY())
        element.style.visibility = isShown ? 'visible' : 'hidden'
        element.style.opacity = String(0.6 + 0.4 * closeness)
      })
  })
  return null
}

/** Every mark of one kind, in one draw call. The mark in view grows. */
const Marks: React.FC<{
  marks: Mark[]
  geometry: THREE.BufferGeometry
  material: THREE.Material
  castShadow?: boolean
  state: SceneState
}> = ({ marks, geometry, material, castShadow = true, state }) => {
  const mesh = useRef<THREE.InstancedMesh>(null)

  useFrame(() => {
    if (!mesh.current) return
    marks.forEach((mark, i) => {
      point.copy(mark.position)
      point.y += getLift(mark, state.view)
      const size = MARK_SIZE * (1 + 0.45 * getCloseness(state.progress, mark.stop)) * getBloom(mark, state.view)
      matrix.compose(point, rotation.setFromAxisAngle(UP, mark.angle), scale.setScalar(size))
      mesh.current?.setMatrixAt(i, matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  if (!marks.length) return null
  // The number of instances is fixed when the mesh is made. The marks move, so its bounds would go stale.
  return (
    <instancedMesh
      key={marks.length}
      ref={mesh}
      args={[geometry, material, marks.length]}
      frustumCulled={false}
      castShadow={castShadow}
      receiveShadow
    />
  )
}

/** Frees what was made by hand, once it is replaced or the scene leaves. */
const useDisposable = <T extends { dispose: () => void }>(create: () => T, deps: React.DependencyList): T => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const made = useMemo(create, deps)
  useEffect(() => () => made.dispose(), [made])
  return made
}

const GROUND_Y = -1.6
const GRASS_COUNT = { full: 260, lite: 110 }

const Grass: React.FC<{ trunkRadius: number; geometry: THREE.BufferGeometry; material: THREE.Material }> = ({
  trunkRadius,
  geometry,
  material,
}) => {
  const count = GRASS_COUNT[useScene3D().quality]
  const mesh = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    if (!mesh.current) return
    getGrassMatrices(trunkRadius, count).forEach((place, i) => mesh.current?.setMatrixAt(i, place))
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [trunkRadius, count])
  return (
    <instancedMesh
      key={count}
      ref={mesh}
      args={[geometry, material, count]}
      position={[0, GROUND_Y, 0]}
      receiveShadow
    />
  )
}

const SHADOW = { 'shadow-mapSize': [2048, 2048], 'shadow-normalBias': 0.03, 'shadow-radius': 3 } as const

/** Soft daylight from the upper left. Only good devices draw shadows. */
const Lights: React.FC<{ isDark: boolean; reach: number }> = ({ isDark, reach }) => {
  const { quality } = useScene3D()
  const side = reach * 1.3
  return (
    <>
      <hemisphereLight key={String(isDark)} args={isDark ? ['#b9c9dc', '#3a3026', 1] : ['#ffffff', '#b59a78', 1.45]} />
      <directionalLight
        color={isDark ? '#ffd9a0' : '#fff3d6'}
        intensity={isDark ? 1.7 : 2.1}
        position={[-reach, reach * 1.5, -reach * 0.4]}
        castShadow={quality === 'full'}
        {...SHADOW}
      >
        <orthographicCamera attach="shadow-camera" args={[-side, side, side, -side, 0.1, reach * 5]} />
      </directionalLight>
    </>
  )
}

const Trunk: React.FC<Pick<TreeRingsSceneProps, 'rings' | 'plans'> & { marks: Mark[]; state: SceneState }> = ({
  rings,
  plans,
  marks,
  state,
}) => {
  const trunkRadius = rings[rings.length - 1].outerRadius
  const uniforms = useMemo(
    () => ({
      uRing: { value: 0 },
      uGrown: { value: 0 },
      uTrunkRadius: { value: 1 },
      uPlan: { value: -2 },
    }),
    [],
  )
  useLayoutEffect(() => {
    uniforms.uTrunkRadius.value = trunkRadius
  }, [uniforms, trunkRadius])

  const cut = useDisposable(() => createCutGeometry(rings), [rings])
  const side = useDisposable(() => createSideGeometry(trunkRadius), [trunkRadius])
  const bark = useDisposable(() => createBarkGeometry(trunkRadius, plans.length), [trunkRadius, plans.length])
  const ground = useDisposable(() => createGroundGeometry(trunkRadius), [trunkRadius])
  const blossom = useDisposable(createBlossomGeometry, [])
  const sprout = useDisposable(createSproutGeometry, [])
  const bud = useDisposable(createBudGeometry, [])
  const brand = useDisposable(() => new THREE.PlaneGeometry(0.4, 0.4).rotateX(-Math.PI / 2), [])
  const grass = useDisposable(createGrassGeometry, [])

  const cutMaterial = useDisposable(() => createCutMaterial(uniforms), [])
  const barkMaterial = useDisposable(() => createBarkMaterial(uniforms), [])
  const customDepthMaterial = useDisposable(() => createCutShadowMaterial(uniforms), [])
  const cutShadow = { customDepthMaterial }
  const grassMaterial = useDisposable(
    () => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }),
    [],
  )
  const brandMaterial = useDisposable(createBrandMaterial, [])
  const painted = useDisposable(() => new THREE.MeshStandardMaterial({ ...PAINTED, roughness: 0.7 }), [])

  const ofKind = useMemo(() => {
    const pick = (kind: Mark['kind']) => marks.filter((mark) => mark.kind === kind)
    return { milestone: pick('milestone'), donation: pick('donation'), burn: pick('burn'), plan: pick('plan') }
  }, [marks])

  useFrame(() => {
    uniforms.uRing.value = state.view.ring
    uniforms.uPlan.value = state.view.plan
    uniforms.uGrown.value = state.view.grown
  })

  return (
    <>
      <mesh geometry={cut} material={cutMaterial} {...cutShadow} castShadow receiveShadow />
      <mesh geometry={side} castShadow receiveShadow>
        <meshStandardMaterial color="#8a5f3e" roughness={1} />
      </mesh>
      <mesh geometry={bark} material={barkMaterial} castShadow receiveShadow />
      <mesh geometry={ground} position={[0, GROUND_Y, 0]} receiveShadow>
        <meshStandardMaterial vertexColors transparent flatShading roughness={1} />
      </mesh>
      <Grass trunkRadius={trunkRadius} geometry={grass} material={grassMaterial} />
      <Marks marks={ofKind.burn} geometry={brand} material={brandMaterial} castShadow={false} state={state} />
      <Marks marks={ofKind.milestone} geometry={blossom} material={painted} state={state} />
      <Marks marks={ofKind.donation} geometry={sprout} material={painted} state={state} />
      <Marks marks={ofKind.plan} geometry={bud} material={painted} state={state} />
    </>
  )
}

/**
 * The trunk, always in view as a whole. It grows ring by ring with the text,
 * and what is being read stands out of the wood. It only draws, and moves
 * page elements over what it draws: the text next to it says it all. Loaded
 * lazily, inside a <Scene3DBoundary>.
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
  const state = useMemo<SceneState>(() => ({ progress: 0, view: stops[0].view }), [stops])
  const marks = useMemo(() => getMarks(rings, plans, stops), [rings, plans, stops])

  return (
    <Scene3D
      decorative
      clickThrough
      shadows="percentage"
      camera={{ fov: FOV, near: 0.1, far: 80, position: [0, 3, 3] }}
    >
      <Lights isDark={isDark} reach={rings[rings.length - 1].outerRadius + BARK_WIDTH} />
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
        <Trunk rings={rings} plans={plans} marks={marks} state={state} />
      </group>
      <Signs rings={rings} marks={marks} signs={signs} getCover={getCover} state={state} trunk={trunk} />
    </Scene3D>
  )
}

export default TreeRingsScene
