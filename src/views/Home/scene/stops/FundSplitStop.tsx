import * as THREE from 'three'
import React, { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import BlobShadows from '../BlobShadows'
import BurnFlakes from '../BurnFlakes'
import CoinStream from '../CoinStream'
import Forest, { FOREST_SPOTS } from '../Forest'
import ShareSign from '../ShareSign'
import { LANES, LaneId, getChestFill } from '../coinFlow'
import { PAINTED, mergeParts, paint } from '../geometry'
import { useJourneyState } from '../journeyState'
import { useModels } from '../models'
import { CHEST, BURN_BASIN, TREES_LANE_END } from '../world'

export type LaneLabels = Record<LaneId, string>

const SIGNS: Record<LaneId, { position: [number, number, number]; color: string }> = {
  trees: { position: [TREES_LANE_END.x, 0, 3.9], color: '#2b6e37' },
  burn: { position: [BURN_BASIN.x, 0, 3.9], color: '#56635c' },
  treasury: { position: [CHEST.x + 0.1, 0, 3.9], color: '#8a6100' },
}
/** Signs lean back to face the camera, which looks down on this stop. */
const SIGN_TILT = -0.42

const BLOBS = [
  { x: BURN_BASIN.x, z: BURN_BASIN.z, width: 3.4, depth: 3 },
  { x: CHEST.x, z: CHEST.z, width: 2.9, depth: 2.2 },
  ...Object.values(SIGNS).map(({ position }) => ({ x: position[0], z: position[2] - 0.2, width: 2.6, depth: 0.9 })),
]

/** A round basin of cut stone, dark and still inside. */
const createBasin = (): THREE.BufferGeometry => {
  const blocks = Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * Math.PI * 2
    return paint(new THREE.BoxGeometry(0.52, 0.5, 0.26), i % 2 ? '#8f948f' : '#a3a8a2', {
      position: [Math.sin(angle) * 0.95, 0.25, Math.cos(angle) * 0.95],
      rotation: [0, angle, 0],
    })
  })
  return mergeParts([
    ...blocks,
    paint(new THREE.TorusGeometry(0.95, 0.1, 6, 28), '#bcc1ba', {
      position: [0, 0.52, 0],
      rotation: [Math.PI / 2, 0, 0],
    }),
    paint(new THREE.CylinderGeometry(0.88, 0.88, 0.04, 28), '#39423d', { position: [0, 0.4, 0] }),
  ])
}

/** The burn lane ends here: coins fall in, and are gone for good. */
const BurnBasin: React.FC = () => {
  const basin = useMemo(createBasin, [])
  useEffect(() => () => basin.dispose(), [basin])
  return (
    <group position={[BURN_BASIN.x, 0, BURN_BASIN.z]}>
      <mesh geometry={basin} castShadow receiveShadow>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
      <BurnFlakes position={[0, 0.4, 0]} />
    </group>
  )
}

const CHEST_COLORS = { wood: '#7d4a2a', band: '#e0a92e', inside: '#3a2115', gold: '#ffcf4a', goldDark: '#e5a91f' }

/** Half a barrel, closed, with its hinge at the origin. */
const createLid = (): THREE.BufferGeometry =>
  new THREE.CylinderGeometry(0.5, 0.5, 1.7, 12, 1, false, 0, Math.PI)
    .rotateZ(Math.PI / 2)
    .scale(1, 0.8, 1)
    .translate(0, 0, 0.5)

export const createChest = (): THREE.BufferGeometry => {
  const { wood, band, inside } = CHEST_COLORS
  const side = (size: [number, number, number], position: [number, number, number], color: string) =>
    paint(new THREE.BoxGeometry(...size), color, { position })
  return mergeParts([
    side([1.7, 0.08, 1], [0, 0.04, 0], inside),
    side([1.7, 0.72, 0.1], [0, 0.36, 0.48], wood),
    side([1.7, 0.72, 0.1], [0, 0.36, -0.48], wood),
    side([0.1, 0.72, 0.88], [0.8, 0.36, 0], wood),
    side([0.1, 0.72, 0.88], [-0.8, 0.36, 0], wood),
    side([0.14, 0.76, 0.03], [0.5, 0.38, 0.54], band),
    side([0.14, 0.76, 0.03], [-0.5, 0.38, 0.54], band),
    side([0.26, 0.26, 0.06], [0, 0.52, 0.55], band),
    paint(createLid(), wood, { position: [0, 0.74, -0.5], rotation: [-1.95, 0, 0] }),
  ])
}

export const createGold = (): THREE.BufferGeometry => {
  const { gold, goldDark } = CHEST_COLORS
  const coins = Array.from({ length: 16 }, (_, i) => {
    const angle = i * 2.4
    const reach = Math.sqrt(i / 16)
    return paint(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 9), i % 2 ? gold : goldDark, {
      position: [Math.cos(angle) * reach * 0.6, 0.34 - reach * 0.24, Math.sin(angle) * reach * 0.32],
      rotation: [Math.sin(i * 5) * 0.5, 0, Math.cos(i * 3) * 0.5],
    })
  })
  return mergeParts([
    paint(new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), goldDark, { scale: [0.75, 0.3, 0.42] }),
    ...coins,
  ])
}

/** The treasury lane ends here: the gold rises as coins drop in. */
const Chest: React.FC = () => {
  const journey = useJourneyState()
  const gold = useRef<THREE.Mesh>(null)
  const chest = useMemo(createChest, [])
  const goldGeometry = useMemo(createGold, [])
  useEffect(
    () => () => {
      chest.dispose()
      goldGeometry.dispose()
    },
    [chest, goldGeometry],
  )

  useFrame(() => {
    if (!gold.current) return
    const fill = getChestFill(journey.flow)
    gold.current.visible = fill > 0
    gold.current.position.y = 0.02 + fill * 0.6
    gold.current.scale.y = 0.4 + fill * 0.8
  })

  return (
    <group position={[CHEST.x, 0, CHEST.z]} rotation={[0, -0.12, 0]}>
      <mesh geometry={chest} castShadow receiveShadow>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
      <mesh ref={gold} geometry={goldGeometry}>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
    </group>
  )
}

interface FundSplitStopProps {
  labels: LaneLabels
}

/** The Development Fund: the river forks into trees, burned PLANT and treasury, 45/45/10. */
const FundSplitStop: React.FC<FundSplitStopProps> = ({ labels }) => {
  const models = useModels()
  return (
    <>
      <BlobShadows blobs={BLOBS} />
      <Forest />
      <BurnBasin />
      <Chest />
      {LANES.map(({ id, share }) => (
        <ShareSign
          key={id}
          share={`${Math.round(share * 100)}%`}
          label={labels[id]}
          color={SIGNS[id].color}
          position={SIGNS[id].position}
          rotation={[SIGN_TILT, 0, 0]}
        />
      ))}
      {models && (
        <Suspense fallback={null}>
          <CoinStream trees={FOREST_SPOTS} />
        </Suspense>
      )}
    </>
  )
}

export default FundSplitStop
