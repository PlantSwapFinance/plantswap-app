import * as THREE from 'three'
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { ThreeEvent, useFrame } from '@react-three/fiber'
import { useScene3D } from 'components/Scene3D'
import createCoinGeometry from 'components/Scene3D/createCoinGeometry'
import { createWindMaterial } from 'components/World/valley/wind'
import { cycle, hop, inAndOut } from 'components/World/valley/motion'
import { useJourneyState } from 'views/Home/scene/journeyState'
import { FarmPlot, PLOT_RADIUS } from './layout'
import { createLawn, createStructure } from './structureGeometry'
import { getCoinSlots, getKind, getLabelHeight, isTurning } from './structures'
import { CoinSlot, FarmToken, FarmTower } from './types'
import useTokenTextures from './useTokenTextures'

/** Radians per second. */
const TURN_SPEED = 0.22
/** How far the hovered or selected structure rises. */
const ACTIVE_LIFT = 0.22
/** A pointer that moved further than this between down and up was a drag, not a click. */
const CLICK_MAX_MOVE_PX = 6
/** Plots grow in one after the other when the farm opens. */
const GROW_SECONDS = 0.75
const GROW_STAGGER = 0.07
const GROW_STAGGER_MAX = 1
/** One hop of a coin out of the crops, and how much of that time it is in the air. */
const HOP_SECONDS = 4.2
const HOP_AIR = 0.42
const HOP_HEIGHT = 1.35

const RING = { staked: '#f2b72e', active: '#ffffff' }
const FINISHED_COIN = '#a8a294'

/** Overshoots a little, as something that springs up does. */
const spring = (t: number): number => {
  const rest = 1 - Math.min(1, Math.max(0, t))
  return 1 - rest * rest * (rest * 2.6 - 1.6)
}

interface Look {
  key: string
  geometry: THREE.BufferGeometry
  /** Index of each plot with this look. */
  members: number[]
}

interface CoinGroup {
  token: FarmToken
  coins: { index: number; slot: CoinSlot }[]
}

/** What one plot does right now. */
interface PlotPose {
  yaw: number
  lift: number
  grown: number
  ring: number
}

interface PlotStructuresProps {
  /** `towers[i]` stands on `plots[i]`. */
  towers: FarmTower[]
  plots: FarmPlot[]
  lawnColor: string
  /** The hovered and the selected structure: they rise a little, on a white ring. */
  activeIds: (number | null)[]
  onHover: (id: number | null) => void
  onSelect: (id: number) => void
}

const dummy = new THREE.Object3D()
const color = new THREE.Color()

/**
 * What stands on every plot and its coins, which show the staked and the
 * reward tokens. Plots that look the same share an instanced mesh, so draw
 * calls do not grow with the number of plots. Entirely data-driven: a new farm
 * or garden in the config gets its structure with no change here.
 */
const PlotStructures: React.FC<PlotStructuresProps> = ({ towers, plots, lawnColor, activeIds, onHover, onSelect }) => {
  const { reducedMotion } = useScene3D()
  const clock = useJourneyState()
  const lawns = useRef<THREE.InstancedMesh>(null)
  const rings = useRef<THREE.InstancedMesh>(null)
  const lookMeshes = useRef(new Map<string, THREE.InstancedMesh>())
  const coinMeshes = useRef(new Map<string, THREE.InstancedMesh>())
  const poses = useRef(new Map<number, PlotPose>())

  const shared = useMemo(
    () => ({
      lawn: createLawn(),
      ring: new THREE.RingGeometry(PLOT_RADIUS - 0.02, PLOT_RADIUS + 0.17, 48).rotateX(-Math.PI / 2),
      coin: createCoinGeometry(),
      material: createWindMaterial(),
    }),
    [],
  )
  useEffect(() => () => Object.values(shared).forEach((resource) => resource.dispose()), [shared])

  const looks = useMemo(() => {
    const byKey = new Map<string, Look>()
    towers.forEach((tower, index) => {
      const kind = getKind(tower)
      const key = `${kind}:${tower.size}:${tower.isFinished}`
      let look = byKey.get(key)
      if (!look) {
        look = { key, geometry: createStructure(kind, tower.size, tower.isFinished), members: [] }
        byKey.set(key, look)
      }
      look.members.push(index)
    })
    return [...byKey.values()]
  }, [towers])
  useEffect(() => () => looks.forEach(({ geometry }) => geometry.dispose()), [looks])

  const coinGroups = useMemo(() => {
    const groups = new Map<string, CoinGroup>()
    towers.forEach((tower, index) => {
      getCoinSlots(tower).forEach((slot) => {
        let group = groups.get(slot.token.key)
        if (!group) {
          group = { token: slot.token, coins: [] }
          groups.set(slot.token.key, group)
        }
        group.coins.push({ index, slot })
      })
    })
    return [...groups.values()]
  }, [towers])

  const textures = useTokenTextures(coinGroups.map((group) => group.token))

  useLayoutEffect(() => {
    coinGroups.forEach((group) => {
      const mesh = coinMeshes.current.get(group.token.key)
      if (!mesh) return
      group.coins.forEach(({ index }, i) => {
        mesh.setColorAt(i, color.set(towers[index].isFinished ? FINISHED_COIN : '#ffffff'))
      })
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    })
  }, [towers, coinGroups])

  useFrame((_, frameDelta) => {
    const delta = Math.min(frameDelta, 0.1)
    const { time } = clock

    towers.forEach((tower, i) => {
      const plot = plots[i]
      let pose = poses.current.get(tower.id)
      if (!pose) {
        // Structures that turn start at different angles, so they do not turn in unison.
        const yaw = isTurning(getKind(tower)) && !reducedMotion ? ((tower.id * 0.4) % 1) - 0.5 : 0
        pose = { yaw, lift: 0, grown: -Math.min(i * GROW_STAGGER, GROW_STAGGER_MAX), ring: 0 }
        poses.current.set(tower.id, pose)
      }
      const active = activeIds.includes(tower.id)
      const ring = active || tower.isStaked ? 1 : 0
      if (reducedMotion) {
        pose.grown = 1
        pose.lift = active ? ACTIVE_LIFT : 0
        pose.ring = ring
      } else {
        pose.grown = Math.min(1, pose.grown + delta / GROW_SECONDS)
        pose.lift = THREE.MathUtils.damp(pose.lift, active ? ACTIVE_LIFT : 0, 10, delta)
        pose.ring = THREE.MathUtils.damp(pose.ring, ring, 12, delta)
        // It holds still while someone looks at it.
        if (isTurning(getKind(tower)) && !tower.isFinished && !active) pose.yaw += delta * TURN_SPEED
      }

      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(1)
      dummy.position.set(plot.x, 0, plot.z)
      dummy.updateMatrix()
      lawns.current?.setMatrixAt(i, dummy.matrix)
      dummy.position.y = 0.055
      dummy.scale.setScalar(pose.ring < 0.01 ? 0 : 0.9 + pose.ring * 0.1)
      dummy.updateMatrix()
      rings.current?.setMatrixAt(i, dummy.matrix)
      rings.current?.setColorAt(i, color.set(active && !tower.isStaked ? RING.active : RING.staked))
    })
    if (lawns.current) lawns.current.instanceMatrix.needsUpdate = true
    if (rings.current) {
      rings.current.instanceMatrix.needsUpdate = true
      if (rings.current.instanceColor) rings.current.instanceColor.needsUpdate = true
    }

    looks.forEach((look) => {
      const mesh = lookMeshes.current.get(look.key)
      if (!mesh) return
      look.members.forEach((index, i) => {
        const pose = poses.current.get(towers[index].id)
        if (!pose) return
        dummy.position.set(plots[index].x, 0.04 + pose.lift, plots[index].z)
        dummy.rotation.set(0, pose.yaw, 0)
        dummy.scale.setScalar(spring(pose.grown))
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    })

    coinGroups.forEach((group) => {
      const mesh = coinMeshes.current.get(group.token.key)
      if (!mesh) return
      group.coins.forEach(({ index, slot }, i) => {
        const tower = towers[index]
        const pose = poses.current.get(tower.id)
        if (!pose) return
        const size = spring(pose.grown)
        const cos = Math.cos(pose.yaw)
        const sin = Math.sin(pose.yaw)
        let { y, radius } = slot
        let yaw = pose.yaw + slot.yaw
        if (slot.motion === 'hop') {
          const turn = cycle(time, HOP_SECONDS, slot.phase)
          if (tower.isFinished) radius = 0
          else if (reducedMotion) y += 0.55
          else {
            y += hop(turn, HOP_HEIGHT, HOP_AIR)
            radius *= turn < HOP_AIR ? inAndOut(turn / HOP_AIR, 0.2) : 0
            yaw = turn * 14
          }
        } else if (slot.motion !== 'fixed' && !tower.isFinished) {
          yaw = Math.sin(time * 0.9 + slot.phase * 6) * 0.9
          if (slot.motion === 'bob') y += Math.sin(time * 1.8 + slot.phase * 6) * 0.1
        }
        dummy.position.set(
          plots[index].x + (slot.x * cos + slot.z * sin) * size,
          0.04 + pose.lift + y * size,
          plots[index].z + (slot.z * cos - slot.x * sin) * size,
        )
        dummy.rotation.set(0, yaw, 0)
        dummy.scale.setScalar(radius * size)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    })
  })

  const handleOver = (event: ThreeEvent<PointerEvent>, id: number) => {
    event.stopPropagation()
    onHover(id)
  }
  const handleClick = (event: ThreeEvent<MouseEvent>, id: number) => {
    if (event.delta > CLICK_MAX_MOVE_PX) return
    event.stopPropagation()
    onSelect(id)
  }

  if (towers.length === 0) return null

  // Instances move every frame, so the bounding sphere three.js caches for culling would go stale.
  return (
    <>
      <instancedMesh
        key={`lawns:${towers.length}`}
        ref={lawns}
        args={[shared.lawn, undefined, towers.length]}
        frustumCulled={false}
        receiveShadow
      >
        <meshLambertMaterial color={lawnColor} />
      </instancedMesh>
      <instancedMesh
        key={`rings:${towers.length}`}
        ref={rings}
        args={[shared.ring, undefined, towers.length]}
        frustumCulled={false}
      >
        <meshBasicMaterial transparent opacity={0.9} depthWrite={false} />
      </instancedMesh>
      {looks.map((look) => (
        <instancedMesh
          key={`${look.key}:${look.members.length}`}
          ref={(mesh) => {
            if (mesh) lookMeshes.current.set(look.key, mesh)
            else lookMeshes.current.delete(look.key)
          }}
          args={[look.geometry, shared.material, look.members.length]}
          frustumCulled={false}
          castShadow
          receiveShadow
          // The material is shared, and both are freed above.
          dispose={null}
        />
      ))}
      {coinGroups.map((group) => (
        <instancedMesh
          key={`${group.token.key}:${group.coins.length}`}
          ref={(mesh) => {
            if (mesh) coinMeshes.current.set(group.token.key, mesh)
            else coinMeshes.current.delete(group.token.key)
          }}
          args={[shared.coin, undefined, group.coins.length]}
          frustumCulled={false}
          castShadow
        >
          <meshStandardMaterial map={textures.get(group.token.key)} roughness={0.42} metalness={0.05} />
        </instancedMesh>
      ))}
      {/* Invisible shapes take the pointer events, so picking does not depend on the moving instances. */}
      {towers.map((tower, i) => (
        <mesh
          key={tower.id}
          visible={false}
          position={[plots[i].x, getLabelHeight(tower) / 2, plots[i].z]}
          onPointerOver={(event) => handleOver(event, tower.id)}
          onPointerOut={() => onHover(null)}
          onClick={(event) => handleClick(event, tower.id)}
        >
          <cylinderGeometry args={[1.7, PLOT_RADIUS, getLabelHeight(tower), 12]} />
        </mesh>
      ))}
    </>
  )
}

export default PlotStructures
