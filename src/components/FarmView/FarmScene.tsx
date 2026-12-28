import * as THREE from 'three'
import React, { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import Scene3D from 'components/Scene3D/Scene3D'
import { useScene3D } from 'components/Scene3D'
import { greenhousePanes } from 'components/World/valley/greenhouse'
import { at } from 'components/World/valley/shapes'
import { createWindMaterial, windTime } from 'components/World/valley/wind'
import BlobShadows from 'views/Home/scene/BlobShadows'
import { mergeParts } from 'views/Home/scene/geometry'
import Grass from 'views/Home/scene/Grass'
import Ground from 'views/Home/scene/Ground'
import Hills from 'views/Home/scene/Hills'
import { JourneyStateContext, createJourneyState } from 'views/Home/scene/journeyState'
import MergedBarn from 'views/Home/scene/MergedBarn'
import { JourneyPalette, getPalette } from 'views/Home/scene/palette'
import Sky from 'views/Home/scene/Sky'
import Sunlight from 'views/Home/scene/Sunlight'
import Billboard from './Billboard'
import { CameraFit, Point, getCameraAxes, getFitDistance, getSink } from './camera'
import { FarmLayout, LANDMARK_REACH, PLOT_RADIUS, getFarmLayout } from './layout'
import Residents from './Residents'
import { BARN_SPOT, GREENHOUSE_SPOTS, createScenery, getSceneryShadows } from './scenery'
import PlotStructures from './PlotStructures'
import { getKind, getLabelHeight } from './structures'
import { FarmStat, FarmTower, FarmTowerKind } from './types'

const FIELD_OF_VIEW = 30
const HALF_VIEW = Math.tan(THREE.MathUtils.degToRad(FIELD_OF_VIEW / 2))
/** The camera's angle above the ground. More rows are seen from higher up, so that they do not cover each other. */
const PITCH = { oneRow: 0.2, perRow: 0.13, max: 0.5 }
/** The camera can be dragged this far to either side. */
const MAX_YAW = Math.PI / 5
const DRAG_RADIANS_PER_PX = 0.004
/** Space kept free around the farm, in pixels. The labels stand above the structures. */
const MARGIN = { side: 36, top: 64, bottom: 30 }
/** A selected plot is seen from a little closer, never so close that it leaves the picture. */
const FOCUS_CLOSER = 0.72
/** How much of the empty foreground gives way to sky, 0 to 1. */
const SINK = 0.6
/** Heights of the landmark and the sign, for the camera. */
const LANDMARK_HEIGHT = 4.6
const SIGN_HEIGHT = 6.6
/** The sign has no shading of its own, so it is dimmed with the rest of the farm. */
const SIGN_AT_NIGHT = '#c9bfa8'
/** How far back the camera starts when the farm opens. */
const OPENING_DISTANCE = 1.22
/** The ground fades into the sky between these, from the farm on. */
const FOG = { from: 9, to: 52 }
const GRASS_COUNT = { full: 6000, lite: 900 }

export interface FarmSceneProps {
  towers: FarmTower[]
  stats: FarmStat[]
  isDark: boolean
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

const Greenhouses: React.FC<{ layout: FarmLayout }> = ({ layout }) => {
  const { x, z } = layout.landmark
  const glass = useMemo(
    () =>
      mergeParts(GREENHOUSE_SPOTS.flatMap((spot) => at(greenhousePanes(), spot.x, spot.z, spot.yaw))).translate(
        x,
        0,
        z,
      ),
    [x, z],
  )
  useEffect(() => () => glass.dispose(), [glass])
  return (
    <mesh geometry={glass} renderOrder={2}>
      <meshLambertMaterial color="#d8f3f5" transparent opacity={0.28} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  )
}

/** The part of the valley the farm lies in. It is the one in the page's header, seen from further up. */
const Surroundings: React.FC<{ kind: FarmTowerKind; layout: FarmLayout; palette: JourneyPalette }> = ({
  kind,
  layout,
  palette,
}) => {
  const { quality } = useScene3D()
  const { landmark } = layout
  const scenery = useMemo(() => createScenery(kind, layout), [kind, layout])
  const material = useMemo(createWindMaterial, [])
  const shadows = useMemo(() => getSceneryShadows(kind, layout), [kind, layout])
  useEffect(() => () => scenery.dispose(), [scenery])
  useEffect(() => () => material.dispose(), [material])

  const grass = useMemo(() => {
    const { plots, halfWidth, frontZ, backZ } = layout
    return {
      patches: [
        { minX: -halfWidth - 9, maxX: halfWidth + 9, minZ: backZ + 1, maxZ: frontZ + 7, share: 0.85 },
        { minX: -halfWidth - 14, maxX: halfWidth + 14, minZ: backZ - 9, maxZ: backZ + 1, share: 0.15 },
      ],
      isFree: (x: number, z: number) =>
        plots.every((plot) => Math.hypot(plot.x - x, plot.z - z) > PLOT_RADIUS + 0.2) &&
        Math.hypot(landmark.x - x, landmark.z - z) > 4,
    }
  }, [layout, landmark])

  return (
    <>
      <mesh geometry={scenery} material={material} castShadow receiveShadow />
      {quality === 'lite' && <BlobShadows key={shadows.length} blobs={shadows} />}
      <Grass palette={palette} count={GRASS_COUNT[quality]} patches={grass.patches} isFree={grass.isFree} size={1.7} />
      {kind === 'tower' && <Greenhouses layout={layout} />}
      {/* The barn has a model to download: the rest of the farm does not wait for it. */}
      {kind === 'field' && (
        <Suspense fallback={null}>
          <MergedBarn
            position={[landmark.x + BARN_SPOT.x, 0, landmark.z + BARN_SPOT.z]}
            rotation={[0, BARN_SPOT.yaw, 0]}
            scale={BARN_SPOT.scale}
          />
        </Suspense>
      )}
    </>
  )
}

const FarmWorld: React.FC<FarmSceneProps> = ({
  towers,
  stats,
  isDark,
  hoveredId,
  selectedId,
  onHover,
  onSelect,
  labelElements,
  panelWidth,
}) => {
  const { reducedMotion } = useScene3D()
  const gl = useThree((state) => state.gl)
  const invalidate = useThree((state) => state.invalidate)
  const yawTarget = useRef(0)
  const view = useRef<{ target: THREE.Vector3; distance: number; yaw: number } | null>(null)
  const fog = useRef<THREE.Fog>(null)
  const palette = getPalette(isDark)
  const journey = useMemo(createJourneyState, [])

  // The place does not change when a list is only sorted, or when a wallet's numbers arrive.
  const idsSignature = towers.map(({ id }) => id).join(',')
  const layout = useMemo(
    () => getFarmLayout(idsSignature === '' ? [] : idsSignature.split(',').map(Number)),
    [idsSignature],
  )
  const activeIds = useMemo(() => [hoveredId, selectedId], [hoveredId, selectedId])

  // A search without results leaves the farm as it was, only empty.
  const lastKind = useRef<FarmTowerKind>('field')
  if (towers.length > 0) lastKind.current = getKind(towers[0])
  const kind = lastKind.current

  const wholeFarm = useMemo<Point[]>(() => {
    const { plots, halfWidth, landmark, billboard } = layout
    return [
      ...plots.flatMap(({ x, z }, i): Point[] => [
        [x - PLOT_RADIUS, 0, z],
        [x + PLOT_RADIUS, 0, z],
        [x, 0, z + PLOT_RADIUS],
        [x, getLabelHeight(towers[i]), z],
      ]),
      [halfWidth, 0, landmark.z],
      [landmark.x + LANDMARK_REACH, LANDMARK_HEIGHT, landmark.z],
      [billboard.x - 2.2, SIGN_HEIGHT, billboard.z],
    ]
  }, [layout, towers])

  // Dragging moves the camera around the farm. Wheel and vertical touch moves are left alone so the page keeps scrolling.
  useEffect(() => {
    const element = gl.domElement
    element.style.touchAction = 'pan-y'
    let drag: { x: number; yaw: number } | null = null
    const onDown = (event: PointerEvent) => {
      if (event.button === 0) drag = { x: event.clientX, yaw: yawTarget.current }
    }
    const onMove = (event: PointerEvent) => {
      if (!drag) return
      const yaw = drag.yaw - (event.clientX - drag.x) * DRAG_RADIANS_PER_PX
      yawTarget.current = THREE.MathUtils.clamp(yaw, -MAX_YAW, MAX_YAW)
      element.style.cursor = 'grabbing'
      invalidate()
    }
    const onUp = () => {
      if (drag) element.style.cursor = 'grab'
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
  }, [invalidate, towers, hoveredId, selectedId, panelWidth, isDark])

  useFrame(({ camera, size }, frameDelta) => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return
    const delta = Math.min(frameDelta, 0.1)
    if (!reducedMotion) journey.time += delta
    windTime.value = journey.time

    const { rows, frontZ, backZ } = layout
    const pitch = Math.min(PITCH.max, PITCH.oneRow + (rows - 1) * PITCH.perRow)
    const yaw =
      reducedMotion || !view.current
        ? yawTarget.current
        : THREE.MathUtils.damp(view.current.yaw, yawTarget.current, 9, delta)

    const share = (pixels: number, length: number) => Math.max(0.2, 1 - (pixels * 2) / length)
    const aspect = size.width / size.height
    const fit: CameraFit = {
      points: wholeFarm,
      target: [0, 1.9, (frontZ + backZ) / 2 + 1],
      yaw,
      pitch,
      side: HALF_VIEW * aspect * share(MARGIN.side, size.width),
      top: HALF_VIEW * share(MARGIN.top, size.height),
      bottom: HALF_VIEW * share(MARGIN.bottom, size.height),
    }
    // The lower the farm stands in the picture, the more sky and hills there are behind it.
    const sink = getSink(fit, getFitDistance(fit), SINK)
    let target: Point = [fit.target[0], fit.target[1] + sink, fit.target[2]]
    let distance = getFitDistance({ ...fit, target })

    const selected = layout.plots.findIndex((plot) => plot.id === selectedId)
    if (selected >= 0) {
      const { x, z } = layout.plots[selected]
      distance *= FOCUS_CLOSER
      // Keep the plot clear of the detail panel on the right.
      const { right } = getCameraAxes(yaw, pitch)
      const shift = (panelWidth / size.height) * HALF_VIEW * distance
      target = [x + right[0] * shift, 1.7, z + right[2] * shift]
    }

    if (!view.current || reducedMotion) {
      view.current = {
        target: new THREE.Vector3(...target),
        distance: reducedMotion ? distance : distance * OPENING_DISTANCE,
        yaw,
      }
    } else {
      const { current } = view
      current.yaw = yaw
      current.distance = THREE.MathUtils.damp(current.distance, distance, 3.2, delta)
      current.target.x = THREE.MathUtils.damp(current.target.x, target[0], 4, delta)
      current.target.y = THREE.MathUtils.damp(current.target.y, target[1], 4, delta)
      current.target.z = THREE.MathUtils.damp(current.target.z, target[2], 4, delta)
    }
    const { current } = view
    const { back } = getCameraAxes(current.yaw, pitch)
    camera.position
      .set(...back)
      .multiplyScalar(current.distance)
      .add(current.target)
    camera.lookAt(current.target)
    camera.updateMatrixWorld()
    Object.assign(journey.target, { x: current.target.x, y: current.target.y, z: current.target.z })
    if (fog.current) {
      fog.current.near = current.distance + FOG.from
      fog.current.far = current.distance + FOG.to
    }

    const labels = labelElements.current
    if (!labels) return
    towers.forEach((tower, i) => {
      const element = labels.get(tower.id)
      if (!element) return
      const plot = layout.plots[i]
      anchor.set(plot.x, getLabelHeight(tower), plot.z).project(camera)
      const x = (anchor.x * 0.5 + 0.5) * size.width
      const y = (-anchor.y * 0.5 + 0.5) * size.height
      const transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`
      if (element.style.transform !== transform) {
        element.style.transform = transform
        element.style.visibility = 'visible'
      }
    })
  })

  return (
    <JourneyStateContext.Provider value={journey}>
      <fog ref={fog} attach="fog" args={[palette.horizon, 30, 80]} />
      <Sky palette={palette} />
      <Hills palette={palette} />
      <Ground palette={palette} size={[260, 220]} position={[0, 0, -30]} />
      <Sunlight palette={palette} />
      <Surroundings kind={kind} layout={layout} palette={palette} />
      <Residents kind={kind} layout={layout} />
      <PlotStructures
        towers={towers}
        plots={layout.plots}
        lawnColor={palette.stripes[0]}
        activeIds={activeIds}
        onHover={onHover}
        onSelect={onSelect}
      />
      <Billboard
        stats={stats}
        light={isDark ? SIGN_AT_NIGHT : undefined}
        position={[layout.billboard.x, 0, layout.billboard.z]}
        rotation={[0, 0.16, 0]}
      />
    </JourneyStateContext.Provider>
  )
}

/**
 * The 3D farm: every farm or garden stands on its own plot, in the valley of
 * the page's header. Loaded lazily by FarmView, which owns the labels, the
 * selection and the stake UI.
 */
const FarmScene: React.FC<FarmSceneProps> = (props) => (
  <Scene3D decorative shadows camera={{ position: [0, 8, 34], fov: FIELD_OF_VIEW, near: 0.5, far: 300 }}>
    <FarmWorld {...props} />
  </Scene3D>
)

export default FarmScene
