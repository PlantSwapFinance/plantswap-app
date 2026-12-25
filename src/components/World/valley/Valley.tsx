import * as THREE from 'three'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import BlobShadows, { Blob } from 'views/Home/scene/BlobShadows'
import { PAINTED } from 'views/Home/scene/geometry'
import { useJourneyState } from 'views/Home/scene/journeyState'
import type { Place } from '../places'
import { SETS, getSet } from '../views'
import { LIVES } from './lives'
import { addSway, createWindMaterial, windTime } from './wind'
import {
  BINS,
  GREENHOUSES,
  PLINTHS,
  POND,
  FIELD,
  WINDMILL,
  createBlades,
  createCamp,
  createCouncil,
  createFair,
  createGallery,
  createGardens,
  createGreatTree,
  createGreenhouseFrame,
  createGreenhouseGlass,
  createGrove,
  createLibrary,
  createLilies,
  createNursery,
  createPodium,
  createPondShore,
  createSorting,
  createVillage,
  createWindmill,
  createYard,
} from './geometries'

/** The fog hides everything further than this. */
const SIGHT = { x: 46, z: 50 }

/** Builds a geometry once and frees it with the component. */
const useGeometry = (create: () => THREE.BufferGeometry) => {
  const geometry = useMemo(create, [create])
  useEffect(() => () => geometry.dispose(), [geometry])
  return geometry
}

/** The still part of a set, whose leaves the wind moves. */
const Planted: React.FC<{ create: () => THREE.BufferGeometry }> = ({ create }) => {
  const geometry = useMemo(() => addSway(create()), [create])
  const material = useMemo(createWindMaterial, [])
  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )
  return <mesh geometry={geometry} material={material} />
}

interface SetProps {
  place: { x: number; z: number }
  create: () => THREE.BufferGeometry
  shadows: Blob[]
  children?: React.ReactNode
}

/** One set. Out of the camera's sight it costs nothing. */
const ValleySet: React.FC<SetProps> = ({ place, create, shadows, children }) => {
  const group = useRef<THREE.Group>(null)
  useFrame(({ camera }) => {
    if (!group.current) return
    const ahead = camera.position.z - place.z
    group.current.visible = Math.abs(camera.position.x - place.x) < SIGHT.x && ahead > -2 && ahead < SIGHT.z
  })
  return (
    <group ref={group} position={[place.x, 0, place.z]}>
      <Planted create={create} />
      <BlobShadows blobs={shadows} />
      {children}
    </group>
  )
}

const Glass: React.FC = () => (
  <mesh geometry={useGeometry(createGreenhouseGlass)} renderOrder={2}>
    <meshLambertMaterial color="#d8f3f5" transparent opacity={0.28} depthWrite={false} side={THREE.DoubleSide} />
  </mesh>
)

const Water: React.FC = () => {
  const journey = useJourneyState()
  const lilies = useRef<THREE.Mesh>(null)
  const lilyGeometry = useGeometry(createLilies)
  useFrame(() => {
    if (!lilies.current) return
    lilies.current.position.y = 0.13 + Math.sin(journey.time * 1.3) * 0.02
    lilies.current.rotation.y = Math.sin(journey.time * 0.25) * 0.04
  })
  return (
    <group position={[POND.x, 0, POND.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]} scale={[POND.width, POND.depth, 1]}>
        <circleGeometry args={[1, 40]} />
        <meshLambertMaterial color="#5fb7d4" />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[-0.5, 0.1, -0.5]}
        scale={[POND.width * 0.7, POND.depth * 0.6, 1]}
      >
        <circleGeometry args={[1, 32]} />
        <meshLambertMaterial color="#7fcbe2" />
      </mesh>
      <mesh ref={lilies} geometry={lilyGeometry}>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
    </group>
  )
}

const Blades: React.FC = () => {
  const journey = useJourneyState()
  const blades = useRef<THREE.Mesh>(null)
  const geometry = useGeometry(createBlades)
  useFrame(() => {
    if (blades.current) blades.current.rotation.z = -journey.time * 0.5
  })
  return (
    <mesh ref={blades} geometry={geometry} position={[WINDMILL.x, WINDMILL.y, WINDMILL.z + 0.15]}>
      <meshLambertMaterial {...PAINTED} />
    </mesh>
  )
}

const SHADOWS: Record<keyof typeof SETS, Blob[]> = {
  gardens: [
    { x: 7.25, z: 0.9, width: 1.5, depth: 1.1 },
    { x: 2, z: -2.6, width: 3, depth: 1.4 },
    { x: 5.6, z: -3.3, width: 4.4, depth: 3.2 },
    { x: 9, z: -4.3, width: 4.2, depth: 3 },
    { x: 4.4, z: 0.7, width: 5.4, depth: 2.6 },
    { x: 8.6, z: 0.1, width: 4.5, depth: 2.6 },
  ],
  greenhouse: GREENHOUSES.map(({ x, z }) => ({ x, z, width: 6.6, depth: 7 })),
  pond: [
    { x: POND.x + 5.6, z: POND.z - 5.3, width: 4.6, depth: 3.4 },
    { x: POND.x - 3.6, z: POND.z - 5.9, width: 4, depth: 3 },
  ],
  fair: [
    { x: 7.4, z: -0.1, width: 1.5, depth: 1.1 },
    { x: 5.2, z: -1.5, width: 4.8, depth: 3.4 },
    { x: 9.6, z: -1.9, width: 4.8, depth: 3.4 },
    ...[-4.6, -2.1, 0.4].map((x) => ({ x, z: -2.1, width: 2.2, depth: 1.6 })),
  ],
  windmill: [
    { x: 11.3, z: -0.6, width: 1.5, depth: 1.1 },
    { x: 8.4, z: 0.2, width: 1.5, depth: 1.1 },
    { x: 9.8, z: -0.9, width: 1.5, depth: 1.1 },
    { x: 11, z: -3.5, width: 4.6, depth: 3.8 },
  ],
  village: [
    { x: 4.1, z: -0.7, width: 1.5, depth: 1.1 },
    { x: 6, z: -3.5, width: 5.8, depth: 5 },
    { x: 10.6, z: -4.5, width: 5, depth: 4.4 },
    { x: 8.4, z: 0.2, width: 1.6, depth: 1.5 },
    { x: 2.2, z: -0.4, width: 1.8, depth: 1.2 },
  ],
  council: [
    { x: 2.7, z: -1.1, width: 1.5, depth: 1.1 },
    { x: 4.2, z: -3.6, width: 1.5, depth: 1.1 },
    { x: 7.8, z: -3.6, width: 1.5, depth: 1.1 },
    { x: 9.3, z: -1.1, width: 1.5, depth: 1.1 },
    { x: 6, z: -2.3, width: 3.2, depth: 2.6 },
    { x: 13, z: -5.9, width: 4.4, depth: 3.2 },
  ],
  camp: [
    { x: 3.7, z: 0, width: 1.5, depth: 1.1 },
    { x: 6, z: -1.9, width: 1.5, depth: 1.1 },
    { x: 8.4, z: 0, width: 1.5, depth: 1.1 },
    { x: 2.2, z: -2.9, width: 4, depth: 3.4 },
    { x: 6, z: -4.1, width: 4, depth: 3.4 },
    { x: 9.8, z: -2.9, width: 4, depth: 3.4 },
    { x: 6, z: -0.4, width: 3.4, depth: 2.4 },
  ],
  grove: [
    { x: 4.75, z: 0, width: 1.5, depth: 1.1 },
    { x: 8.4, z: 0.3, width: 1.5, depth: 1.1 },
    { x: 6.4, z: 0, width: 3.4, depth: 2.4 },
    { x: 3.4, z: 0.2, width: 1.6, depth: 1.2 },
    { x: 9.6, z: 0.2, width: 1.6, depth: 1.2 },
    { x: 8, z: -5.6, width: 19, depth: 8 },
  ],
  greatTree: [
    { x: 6.2, z: -2.9, width: 9.5, depth: 6 },
    { x: 3.3, z: -0.3, width: 1.5, depth: 1.1 },
  ],
  gallery: [
    ...PLINTHS.map(({ x, z }) => ({ x, z: z + 0.1, width: 3.2, depth: 2.6 })),
    { x: -0.9, z: 0.2, width: 1.5, depth: 1.1 },
  ],
  podium: [
    { x: 5.7, z: -1.7, width: 10.4, depth: 4.4 },
    { x: 1.6, z: 0.2, width: 1.6, depth: 1.2 },
    { x: 9.9, z: 0.4, width: 1.6, depth: 1.2 },
  ],
  nursery: [
    { x: 6, z: -1.8, width: 5.4, depth: 4 },
    { x: 3, z: 0.4, width: 1.5, depth: 1.1 },
    { x: 9.1, z: -1, width: 1.7, depth: 1.3 },
  ],
  sorting: [
    ...BINS.map(({ x, z }) => ({ x, z: z + 0.1, width: 3.2, depth: 2.8 })),
    { x: 5.7, z: -0.3, width: 1.5, depth: 1.1 },
    { x: 8.7, z: -0.3, width: 2.4, depth: 1.7 },
    { x: 12.4, z: -0.8, width: 1.5, depth: 1.1 },
  ],
  yard: [
    { x: FIELD.x - 1.1, z: FIELD.z, width: 1.5, depth: 1.1 },
    { x: 12, z: -3.4, width: 4.8, depth: 3 },
    { x: 12.7, z: -0.4, width: 2.8, depth: 1.6 },
  ],
  library: [
    { x: 6, z: -1.9, width: 7.4, depth: 3.8 },
    { x: 11, z: -1.6, width: 2.9, depth: 2.2 },
    { x: 1.6, z: -2.6, width: 2.4, depth: 1.8 },
    { x: 9, z: -0.7, width: 1.5, depth: 1.1 },
    { x: 2.9, z: -0.5, width: 1.5, depth: 1.1 },
  ],
}

const CREATE: Record<keyof typeof SETS, () => THREE.BufferGeometry> = {
  gardens: createGardens,
  greenhouse: createGreenhouseFrame,
  pond: createPondShore,
  fair: createFair,
  windmill: createWindmill,
  village: createVillage,
  council: createCouncil,
  greatTree: createGreatTree,
  camp: createCamp,
  grove: createGrove,
  gallery: createGallery,
  yard: createYard,
  library: createLibrary,
  podium: createPodium,
  nursery: createNursery,
  sorting: createSorting,
}

const EXTRAS: Partial<Record<keyof typeof SETS, React.ReactNode>> = {
  greenhouse: <Glass />,
  pond: <Water />,
  windmill: <Blades />,
}

const NAMES = Object.keys(SETS) as (keyof typeof SETS)[]

/** Between two sets, so building them never holds up the page for long. */
const BUILD_PAUSE_MS = 250

/** The places that the home journey does not have. They are built one by one, the one on show first. */
const Valley: React.FC<{ place: Place | null }> = ({ place }) => {
  const journey = useJourneyState()
  useFrame(() => {
    windTime.value = journey.time
  })
  const [built, setBuilt] = useState(0)
  const shown = getSet(place)
  const [visited, setVisited] = useState<(keyof typeof SETS)[]>([])

  useEffect(() => {
    if (built >= NAMES.length) return undefined
    const timer = window.setTimeout(() => setBuilt((count) => count + 1), BUILD_PAUSE_MS)
    return () => window.clearTimeout(timer)
  }, [built])

  useEffect(() => {
    if (shown) setVisited((names) => (names.includes(shown) ? names : [...names, shown]))
  }, [shown])

  return (
    <>
      {NAMES.map((name, i) =>
        i < built || name === shown || visited.includes(name) ? (
          <ValleySet key={name} place={SETS[name]} create={CREATE[name]} shadows={SHADOWS[name]}>
            {EXTRAS[name]}
            {LIVES[name]}
          </ValleySet>
        ) : null,
      )}
    </>
  )
}

export default Valley
