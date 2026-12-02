import * as THREE from 'three'
import React, { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import Scene3D from 'components/Scene3D/Scene3D'
import { useScene3D } from 'components/Scene3D'
import Barn from './Barn'
import Billboard from './Billboard'
import GardenTowers from './GardenTowers'
import { SCENE_HEIGHT, getFarmLayout } from './layout'
import { getStructure } from './structures'
import { FarmStat, FarmTower } from './types'

/** Direction from the scene to the camera: the classic isometric angle. */
const CAMERA_DIRECTION = new THREE.Vector3(1, 1, 1).normalize()
/** Screen-right for that camera, in world space. */
const CAMERA_RIGHT = new THREE.Vector3(1, 0, -1).normalize()
const CAMERA_DISTANCE = 80
/** Sine and cosine of the camera's elevation above the ground (35.26 degrees). */
const ELEVATION_SIN = 1 / Math.sqrt(3)
const ELEVATION_COS = Math.sqrt(2 / 3)
/** The farm can be dragged this far to either side. */
const MAX_YAW = Math.PI / 6
const DRAG_RADIANS_PER_PX = 0.005
/** Space kept above the farm for the tower labels, in pixels. */
const LABEL_HEADROOM_PX = 90
const FOCUS_ZOOM_FACTOR = 1.7
const MAX_FOCUS_ZOOM = 95
const GROUND_THICKNESS = 0.5

export interface FarmSceneProps {
  towers: FarmTower[]
  stats: FarmStat[]
  hoveredId: number | null
  selectedId: number | null
  onHover: (id: number | null) => void
  onSelect: (id: number) => void
  /**
   * The DOM label of each tower, by garden id. The scene moves them over
   * their tower every frame; they stay in the page's own React tree so they
   * keep the theme, translations and tab order.
   */
  labelElements: React.RefObject<Map<number, HTMLElement>>
  /** Width covered by the detail panel on the right while a tower is selected, in pixels. */
  panelWidth: number
}

const anchor = new THREE.Vector3()
const focus = new THREE.Vector3()

const FarmWorld: React.FC<FarmSceneProps> = ({
  towers,
  stats,
  hoveredId,
  selectedId,
  onHover,
  onSelect,
  labelElements,
  panelWidth,
}) => {
  const { quality, reducedMotion } = useScene3D()
  const gl = useThree((state) => state.gl)
  const invalidate = useThree((state) => state.invalidate)
  const diorama = useRef<THREE.Group>(null)
  const yawTarget = useRef(0)
  const view = useRef<{ target: THREE.Vector3; zoom: number } | null>(null)
  const labelTransforms = useRef(new Map<number, string>())

  const layout = useMemo(() => getFarmLayout(towers.map((tower) => tower.id)), [towers])
  const activeIds = useMemo(() => [hoveredId, selectedId], [hoveredId, selectedId])

  // Dragging turns the farm. Wheel and vertical touch moves are left alone so the page keeps scrolling.
  useEffect(() => {
    const element = gl.domElement
    element.style.touchAction = 'pan-y'
    let drag: { x: number; yaw: number } | null = null
    const onDown = (event: PointerEvent) => {
      if (event.button === 0) drag = { x: event.clientX, yaw: yawTarget.current }
    }
    const onMove = (event: PointerEvent) => {
      if (!drag) return
      const yaw = drag.yaw + (event.clientX - drag.x) * DRAG_RADIANS_PER_PX
      yawTarget.current = THREE.MathUtils.clamp(yaw, -MAX_YAW, MAX_YAW)
      invalidate()
    }
    const onUp = () => {
      drag = null
    }
    element.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      element.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [gl, invalidate])

  useEffect(() => {
    gl.domElement.style.cursor = hoveredId === null ? 'grab' : 'pointer'
  }, [gl, hoveredId])

  // With reduced motion the scene renders on demand: ask for a frame whenever what it shows changed.
  useEffect(() => {
    invalidate()
  }, [invalidate, towers, hoveredId, selectedId, panelWidth])

  useFrame((state, delta) => {
    const { camera, size } = state
    const group = diorama.current
    if (!group || !(camera instanceof THREE.OrthographicCamera)) return

    group.rotation.y = reducedMotion
      ? yawTarget.current
      : THREE.MathUtils.damp(group.rotation.y, yawTarget.current, 10, delta)
    group.updateMatrixWorld()

    // Fit the whole farm, whatever its rotation.
    const diameter = layout.radius * 2
    const fitZoom = Math.min(
      size.width / (diameter * 1.04),
      Math.max(size.height - LABEL_HEADROOM_PX, 100) / (diameter * ELEVATION_SIN + SCENE_HEIGHT * ELEVATION_COS),
    )
    let zoom = fitZoom
    focus.set(0, 1.4, 0)
    const selected = selectedId === null ? undefined : layout.plots.find((plot) => plot.id === selectedId)
    if (selected) {
      zoom = Math.max(fitZoom, Math.min(fitZoom * FOCUS_ZOOM_FACTOR, MAX_FOCUS_ZOOM))
      focus.set(selected.x, 1.6, selected.z).applyMatrix4(group.matrixWorld)
      // Keep the tower clear of the detail panel on the right.
      focus.addScaledVector(CAMERA_RIGHT, panelWidth / 2 / zoom)
    }

    if (!view.current || reducedMotion) {
      view.current = { target: focus.clone(), zoom }
    } else {
      const { current } = view
      current.target.x = THREE.MathUtils.damp(current.target.x, focus.x, 5, delta)
      current.target.y = THREE.MathUtils.damp(current.target.y, focus.y, 5, delta)
      current.target.z = THREE.MathUtils.damp(current.target.z, focus.z, 5, delta)
      current.zoom = THREE.MathUtils.damp(current.zoom, zoom, 5, delta)
    }
    camera.position.copy(view.current.target).addScaledVector(CAMERA_DIRECTION, CAMERA_DISTANCE)
    camera.lookAt(view.current.target)
    camera.zoom = view.current.zoom
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()

    const labels = labelElements.current
    if (!labels) return
    towers.forEach((tower, i) => {
      const element = labels.get(tower.id)
      const plot = layout.plots[i]
      if (!element || !plot) return
      anchor.set(plot.x, getStructure(tower).labelHeight, plot.z).applyMatrix4(group.matrixWorld).project(camera)
      const x = (anchor.x * 0.5 + 0.5) * size.width
      const y = (-anchor.y * 0.5 + 0.5) * size.height
      const transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`
      if (labelTransforms.current.get(tower.id) !== transform || element.style.transform !== transform) {
        labelTransforms.current.set(tower.id, transform)
        element.style.transform = transform
        element.style.visibility = 'visible'
      }
    })
  })

  const shadowRange = layout.radius + 2

  return (
    <>
      <hemisphereLight args={['#fff6dd', '#5f8a4a', 1.7]} />
      <directionalLight
        key={shadowRange}
        position={[-10, 18, 8]}
        intensity={2.3}
        castShadow={quality === 'full'}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[-shadowRange, shadowRange, shadowRange, -shadowRange, 1, 70]}
        />
      </directionalLight>
      <group ref={diorama}>
        <mesh position={[0, -GROUND_THICKNESS / 2, 0]} receiveShadow>
          <boxGeometry args={[layout.ground.width, GROUND_THICKNESS, layout.ground.depth]} />
          <meshStandardMaterial color="#86cf5a" roughness={0.95} />
        </mesh>
        <mesh position={[0, -GROUND_THICKNESS - 0.45, 0]}>
          <boxGeometry args={[layout.ground.width, 0.9, layout.ground.depth]} />
          <meshStandardMaterial color="#8a5a3a" roughness={1} />
        </mesh>
        <GardenTowers
          towers={towers}
          plots={layout.plots}
          activeIds={activeIds}
          onHover={onHover}
          onSelect={onSelect}
        />
        {/* The barn has a model to download: the rest of the farm does not wait for it. */}
        <Suspense fallback={null}>
          <Barn position={[layout.barn.x, 0, layout.barn.z]} rotation={[0, Math.PI / 2, 0]} scale={1.45} />
        </Suspense>
        <Billboard
          stats={stats}
          position={[layout.billboard.x, 0, layout.billboard.z]}
          rotation={[0, Math.PI / 4, 0]}
        />
      </group>
    </>
  )
}

/**
 * The 3D farm: every garden as a tower on a small isometric farm. Loaded
 * lazily by FarmView, which owns the labels, the selection and the stake UI.
 */
const FarmScene: React.FC<FarmSceneProps> = (props) => (
  <Scene3D decorative orthographic shadows camera={{ position: [50, 50, 50], zoom: 40, near: 0.1, far: 400 }}>
    <FarmWorld {...props} />
  </Scene3D>
)

export default FarmScene

useGLTF.preload('/PlantSwapBarn.glb')
