import * as THREE from 'three'
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import Scene3D from 'components/Scene3D/Scene3D'
import { useScene3D } from 'components/Scene3D'
import { FRONT, getPatches } from './patches'
import { PatchLook, createFacets, createPlanetSurface, getFacetGrowth, getLandCenters } from './planetGeometry'
import { createClouds, createPlantGeometries, createRocks, getPlants } from './plants'
import { Turn, clampPitch, getTurnTo } from './rotation'

const CAMERA_FOV = 30
/** Leaves room around the planet for the trees, the clouds and the amounts. */
const CAMERA_DISTANCE = 4.7
/** Radius of the planet on screen, as a part of the canvas height. */
const SCREEN_RADIUS = 1 / (2 * CAMERA_DISTANCE * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2)))

/** Seconds of the opening: the planet turns once while the patches grow, oldest first. */
const INTRO_SECONDS = 3.4
const INTRO_TURN = 2.6
const PATCH_GROW_SECONDS = 1.3
/** The planet keeps turning for a moment after a flick. */
const FLICK_SECONDS = 0.18
/** A press that moves further than this is a drag, not a click. */
const CLICK_TOLERANCE_PX = 6
/** An idle canvas skips frames; do not let the first one after a pause jump. */
const MAX_FRAME_SECONDS = 1 / 20
/** Labels show on the side of the planet that faces the visitor. */
const LABEL_MIN_FACING = 0.3
/** Keeps a label off its patch, which can be a single facet. */
const LABEL_GAP_PX = 14

export interface PlanetSceneProps {
  /** Size of each patch in facets, oldest donation first. */
  facetCounts: number[]
  selected: number | null
  /** A patch was clicked, or `null` for bare ground. */
  onSelect: (index: number | null) => void
  /** The DOM label of each patch. The scene keeps them over their patch; the page owns the rest. */
  labels: React.RefObject<Map<number, HTMLElement>>
  /** Set by the scene: turns a patch to the front. */
  turnTo: React.RefObject<((index: number) => void) | null>
}

interface PlanetProps extends PlanetSceneProps {
  /** Asks for the render loop, or gives it back once nothing moves. */
  onActiveChange: (active: boolean) => void
}

const FRONT_TURN = getTurnTo(FRONT, { yaw: 0, pitch: 0 })
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0)
const HIGHLIGHT = new THREE.Color('#d4ff4d')
/** Clouds float above the ground, so they turn a little less than the planet does. */
const CLOUD_DRIFT = 0.85
const WATER_MATERIAL: [THREE.MeshPhongMaterialParameters] = [
  { vertexColors: true, flatShading: true, specular: '#3f6673', shininess: 70 },
]
/** Lit from within a little, so their shaded side is not grey. */
const CLOUD_MATERIAL: [THREE.MeshLambertMaterialParameters] = [
  { vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0.25 },
]

/** Overshoots a little and settles at 1, so trees pop up. */
const spring = (x: number): number => (x >= 1 ? 1 : 1 - Math.exp(-5 * x) * Math.cos(x * 8) * (1 - x))

const Planet: React.FC<PlanetProps> = ({ facetCounts, selected, onSelect, labels, turnTo, onActiveChange }) => {
  const { quality, reducedMotion } = useScene3D()
  const gl = useThree((state) => state.gl)
  const invalidate = useThree((state) => state.invalidate)
  const group = useRef<THREE.Group>(null)
  const clouds = useRef<THREE.Mesh>(null)
  const plantMeshes = useRef<(THREE.InstancedMesh | null)[]>([])
  const current = useRef<Turn>({ ...FRONT_TURN })
  const target = useRef<Turn>({ ...FRONT_TURN })
  const introTime = useRef(0)
  const sun = useRef<THREE.DirectionalLight>(null)
  const castShadow = quality === 'full'
  const [hovered, setHovered] = useState<number | null>(null)

  const { patches, surface, plantKinds, rocks, cloudGeometry, looks } = useMemo(() => {
    const geometry = createFacets()
    const placed = getPatches(facetCounts, getLandCenters(geometry))
    const planet = createPlanetSurface(geometry, placed)
    // Trees stand on the grown patches, so measure those first.
    planet.update(placed.map(() => ({ growth: 1, highlight: 0 })))
    const plants = getPlants(planet, placed)
    const startLooks = placed.map((): PatchLook => ({ growth: 0, highlight: 0 }))
    planet.update(startLooks)
    return {
      patches: placed,
      surface: planet,
      plantKinds: createPlantGeometries().map((plantGeometry, kind) => ({
        geometry: plantGeometry,
        plants: plants.filter((plant) => plant.kind === kind),
      })),
      rocks: createRocks(planet),
      cloudGeometry: createClouds(),
      looks: startLooks,
    }
  }, [facetCounts])
  useEffect(
    () => () => {
      surface.geometry.dispose()
      rocks.dispose()
      cloudGeometry.dispose()
      plantKinds.forEach((kind) => kind.geometry.dispose())
    },
    [surface, rocks, cloudGeometry, plantKinds],
  )

  useLayoutEffect(() => {
    if (!sun.current) return
    // Keeps the round ground from shading itself in stripes, and the shade under the trees green.
    sun.current.shadow.normalBias = 0.02
    sun.current.shadow.intensity = 0.65
  }, [])

  const wake = useCallback(() => {
    onActiveChange(true)
    invalidate()
  }, [onActiveChange, invalidate])

  useEffect(() => {
    const ref = turnTo
    ref.current = (index) => {
      target.current = getTurnTo(patches[index].center, current.current)
      wake()
    }
    return () => {
      ref.current = null
    }
  }, [turnTo, patches, wake])

  // What the scene shows changed: draw it, also when the render loop is resting.
  useEffect(() => wake(), [wake, selected, hovered, surface])

  // Dragging sideways turns the planet. On touch screens a vertical swipe stays with the page, which scrolls.
  useEffect(() => {
    const element = gl.domElement
    element.style.touchAction = 'pan-y'
    let drag: { id: number; x: number; y: number; time: number; speed: number } | null = null
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || drag) return
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, speed: 0 }
    }
    const onMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return
      // The ground follows the pointer: moving by one radius turns the planet by one radian.
      const radiansPerPx = 1 / (element.clientHeight * SCREEN_RADIUS)
      const yaw = (event.clientX - drag.x) * radiansPerPx
      const pitch = event.pointerType === 'touch' ? 0 : (event.clientY - drag.y) * radiansPerPx
      target.current = { yaw: target.current.yaw + yaw, pitch: clampPitch(target.current.pitch + pitch) }
      const seconds = Math.max(event.timeStamp - drag.time, 1) / 1000
      drag = {
        id: drag.id,
        x: event.clientX,
        y: event.clientY,
        time: event.timeStamp,
        speed: THREE.MathUtils.lerp(drag.speed, yaw / seconds, 0.4),
      }
      wake()
    }
    const onUp = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return
      // Holding still before letting go is not a flick.
      const isFlick = event.type === 'pointerup' && !reducedMotion && event.timeStamp - drag.time < 60
      if (isFlick) {
        const yaw = target.current.yaw + THREE.MathUtils.clamp(drag.speed, -8, 8) * FLICK_SECONDS
        target.current = { ...target.current, yaw }
        wake()
      }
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
  }, [gl, reducedMotion, wake])

  useEffect(() => {
    gl.domElement.style.cursor = hovered === null ? 'grab' : 'pointer'
  }, [gl, hovered])

  const drawn = useRef<{ surface: unknown; key: string }>({ surface: null, key: '' })
  const matrix = useMemo(() => new THREE.Matrix4(), [])
  const scale = useMemo(() => new THREE.Matrix4(), [])
  const tint = useMemo(() => new THREE.Color(), [])
  const anchor = useMemo(() => new THREE.Vector3(), [])

  useFrame(({ camera, size }, frameSeconds) => {
    if (!group.current || !clouds.current) return
    const delta = Math.min(frameSeconds, MAX_FRAME_SECONDS)
    introTime.current = reducedMotion ? INTRO_SECONDS : Math.min(introTime.current + delta, INTRO_SECONDS)
    const intro = introTime.current / INTRO_SECONDS

    const now = current.current
    if (reducedMotion) {
      now.yaw = target.current.yaw
      now.pitch = target.current.pitch
    } else {
      now.yaw = THREE.MathUtils.damp(now.yaw, target.current.yaw, 9, delta)
      now.pitch = THREE.MathUtils.damp(now.pitch, target.current.pitch, 9, delta)
    }
    group.current.rotation.set(now.pitch, now.yaw - INTRO_TURN * (1 - intro) ** 3, 0)
    group.current.updateMatrixWorld()
    clouds.current.rotation.set(now.pitch * CLOUD_DRIFT, group.current.rotation.y * CLOUD_DRIFT, 0)

    let moving =
      intro < 1 || Math.abs(now.yaw - target.current.yaw) > 1e-3 || Math.abs(now.pitch - target.current.pitch) > 1e-3

    looks.forEach(({ highlight: shown }, i) => {
      const start = looks.length > 1 ? (i / (looks.length - 1)) * (INTRO_SECONDS - PATCH_GROW_SECONDS) : 0
      const growth = THREE.MathUtils.clamp((introTime.current - start) / PATCH_GROW_SECONDS, 0, 1)
      const wanted = i === selected ? 1 : i === hovered ? 0.5 : 0
      let highlight = reducedMotion ? wanted : THREE.MathUtils.damp(shown, wanted, 12, delta)
      if (Math.abs(highlight - wanted) < 0.01) highlight = wanted
      else moving = true
      looks[i] = { growth, highlight }
    })

    const key = looks.map((look) => `${look.growth.toFixed(3)} ${look.highlight.toFixed(2)}`).join()
    if (drawn.current.surface !== surface || drawn.current.key !== key) {
      drawn.current = { surface, key }
      surface.update(looks)
      plantKinds.forEach(({ plants }, kind) => {
        const mesh = plantMeshes.current[kind]
        if (!mesh) return
        plants.forEach((plant, i) => {
          const look = looks[plant.patch]
          const grown = getFacetGrowth(plant.order, patches[plant.patch].facets.length, look.growth)
          matrix.copy(grown > 0 ? plant.matrix : HIDDEN)
          if (grown > 0) matrix.multiply(scale.makeScale(spring(grown), spring(grown), spring(grown)))
          mesh.setMatrixAt(i, matrix)
          mesh.setColorAt(i, tint.copy(plant.tint).lerp(HIGHLIGHT, look.highlight * 0.3))
        })
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
        // Clicks are tested against it, and the trees have just moved.
        mesh.computeBoundingSphere()
      })
    }

    patches.forEach((patch, i) => {
      const label = labels.current?.get(i)
      if (!label) return
      anchor.set(...patch.center).applyQuaternion(group.current!.quaternion)
      const isFacing = anchor.z > LABEL_MIN_FACING && looks[i].growth > 0.5
      anchor.multiplyScalar(1.05).project(camera)
      const x = (anchor.x * 0.5 + 0.5) * size.width
      const y = (-anchor.y * 0.5 + 0.5) * size.height
      label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, calc(-100% - ${LABEL_GAP_PX}px))`
      label.style.visibility = 'visible'
      label.dataset.facing = String(isFacing)
    })

    if (!moving) onActiveChange(false)
  })

  /** Only the closest thing under the pointer counts: the ground, or a tree that stands for its patch. */
  const getHandlers = (patchAt: (event: ThreeEvent<PointerEvent | MouseEvent>) => number) => {
    const read = (event: ThreeEvent<PointerEvent | MouseEvent>): number | null => {
      event.stopPropagation()
      const patch = patchAt(event)
      return patch < 0 ? null : patch
    }
    return {
      onClick: (event: ThreeEvent<MouseEvent>) => {
        const patch = read(event)
        if (event.delta <= CLICK_TOLERANCE_PX) onSelect(patch)
      },
      onPointerMove: (event: ThreeEvent<PointerEvent>) => setHovered(read(event)),
      onPointerOut: () => setHovered(null),
    }
  }

  return (
    <>
      <hemisphereLight args={['#fffaf0', '#a08672', 1.9]} />
      <directionalLight
        ref={sun}
        position={[-3, 4, 5]}
        intensity={2.4}
        castShadow={castShadow}
        shadow-mapSize={[1024, 1024]}
      >
        <orthographicCamera attach="shadow-camera" args={[-1.35, 1.35, 1.35, -1.35, 4, 9]} />
      </directionalLight>
      <group ref={group}>
        <mesh
          geometry={surface.geometry}
          castShadow={castShadow}
          receiveShadow={castShadow}
          {...getHandlers(({ faceIndex }) => surface.patchOfFacet[faceIndex ?? -1] ?? -1)}
        >
          <meshLambertMaterial attach="material-0" vertexColors flatShading />
          {/* The water: glossy, so it glints as the planet turns. */}
          <meshPhongMaterial attach="material-1" args={WATER_MATERIAL} />
        </mesh>
        <mesh geometry={rocks} castShadow={castShadow} receiveShadow={castShadow}>
          <meshLambertMaterial vertexColors flatShading />
        </mesh>
        {plantKinds.map(({ geometry, plants }, kind) => (
          <instancedMesh
            key={`${geometry.uuid} ${plants.length}`}
            ref={(mesh) => {
              plantMeshes.current[kind] = mesh
            }}
            args={[geometry, undefined, plants.length]}
            frustumCulled={false}
            castShadow={castShadow}
            receiveShadow={castShadow}
            {...getHandlers(({ instanceId }) => plants[instanceId ?? -1]?.patch ?? -1)}
          >
            <meshLambertMaterial vertexColors flatShading />
          </instancedMesh>
        ))}
      </group>
      <mesh ref={clouds} geometry={cloudGeometry} castShadow={castShadow}>
        <meshLambertMaterial args={CLOUD_MATERIAL} />
      </mesh>
    </>
  )
}

/**
 * The planet of the foundation page. Loaded lazily by FoundationPlanet, which
 * holds everything it says as text. The render loop runs for the opening, a
 * drag or a turn, and rests in between.
 */
const PlanetScene: React.FC<PlanetSceneProps> = (props) => {
  const [active, setActive] = useState(true)
  return (
    <Scene3D
      decorative
      shadows
      paused={!active}
      camera={{ position: [0, 0, CAMERA_DISTANCE], fov: CAMERA_FOV, near: 0.1, far: 20 }}
    >
      <Planet {...props} onActiveChange={setActive} />
    </Scene3D>
  )
}

export default PlanetScene
