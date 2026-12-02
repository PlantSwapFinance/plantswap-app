import * as THREE from 'three'
import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { ThreeEvent, useFrame } from '@react-three/fiber'
import { useScene3D } from 'components/Scene3D'
import { CoinSlot, FarmPlot, PLOT_SIZE, TOWER, getCoinSlots } from './layout'
import { FarmToken, FarmTower } from './types'
import useTokenTextures from './useTokenTextures'

/** Radians per second. Matches the 0.005 rad per frame of the original tower components. */
const TOWER_SPIN_SPEED = 0.3
/** How far the hovered or selected tower rises. */
const ACTIVE_LIFT = 0.3
/** How far a finished tower is sunk into the ground. */
const FINISHED_SINK = 0.45
/** A pointer that moved further than this between down and up was a drag, not a click. */
const CLICK_MAX_MOVE_PX = 6

const COLORS = {
  planter: '#a8713d',
  soil: '#4f9d4a',
  beam: '#6f4a2a',
  plot: '#6b4930',
  stakedRing: '#ffc93c',
  finishedPlanter: '#9a9a9a',
  finishedSoil: '#b1b1b1',
  finishedBeam: '#7f7f7f',
  finishedPlot: '#8a8a8a',
  finishedCoin: '#8c8c8c',
  coin: '#ffffff',
}

// Every tower is seven boxes. All boxes of all towers are one instanced
// mesh, so the number of draw calls does not grow with the number of gardens.
const BOXES_PER_TOWER = 7
const HIT_AREA_SIZE: [number, number, number] = [2.6, 3.4, 2.6]

/** A coin of radius 1 whose faces look along +z and -z, with the logo upright on both. */
const createCoinGeometry = (): THREE.BufferGeometry => {
  const geometry = new THREE.CylinderGeometry(1, 1, 0.22, 40)
  geometry.rotateX(Math.PI / 2)
  const { position, normal, uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    const facing = normal.getZ(i)
    if (Math.abs(facing) > 0.5) {
      // Mirror the back face so the logo is not flipped when seen from behind.
      uv.setXY(i, 0.5 + Math.sign(facing) * position.getX(i) * 0.5, 0.5 + position.getY(i) * 0.5)
    } else {
      // The edge takes the colour of the bottom rim of the logo.
      uv.setXY(i, 0.5, 0.015)
    }
  }
  uv.needsUpdate = true
  return geometry
}

interface CoinGroup {
  token: FarmToken
  coins: { towerIndex: number; slot: CoinSlot }[]
}

interface TowerAnimation {
  yaw: number
  lift: number
}

interface GardenTowersProps {
  /** `towers[i]` stands on `plots[i]`. */
  towers: FarmTower[]
  plots: FarmPlot[]
  /** The hovered or selected tower, which rises a little. */
  activeIds: (number | null)[]
  onHover: (id: number | null) => void
  onSelect: (id: number) => void
}

const dummy = new THREE.Object3D()
const color = new THREE.Color()

/**
 * Draws every garden: a two-tier tower on a plot, coins of the staked token
 * around the lower tier and coins of the reward tokens around the upper one.
 * Entirely data-driven: a new garden in the config gets a tower with no
 * change here.
 */
const GardenTowers: React.FC<GardenTowersProps> = ({ towers, plots, activeIds, onHover, onSelect }) => {
  const { reducedMotion } = useScene3D()
  const boxes = useRef<THREE.InstancedMesh>(null)
  const coinMeshes = useRef(new Map<string, THREE.InstancedMesh>())
  const animations = useRef(new Map<number, TowerAnimation>())

  const boxGeometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), [])
  const coinGeometry = useMemo(createCoinGeometry, [])

  const coinGroups = useMemo(() => {
    const groups = new Map<string, CoinGroup>()
    towers.forEach((tower, towerIndex) => {
      getCoinSlots(tower).forEach((slot) => {
        let group = groups.get(slot.token.key)
        if (!group) {
          group = { token: slot.token, coins: [] }
          groups.set(slot.token.key, group)
        }
        group.coins.push({ towerIndex, slot })
      })
    })
    return [...groups.values()]
  }, [towers])

  const textures = useTokenTextures(coinGroups.map((group) => group.token))

  // Colours only change with the data, so they are not part of the frame loop.
  useLayoutEffect(() => {
    const mesh = boxes.current
    if (mesh) {
      towers.forEach((tower, i) => {
        const finished = tower.isFinished
        const base = i * BOXES_PER_TOWER
        mesh.setColorAt(base, color.set(COLORS.stakedRing))
        mesh.setColorAt(base + 1, color.set(finished ? COLORS.finishedPlot : COLORS.plot))
        mesh.setColorAt(base + 2, color.set(finished ? COLORS.finishedPlanter : COLORS.planter))
        mesh.setColorAt(base + 3, color.set(finished ? COLORS.finishedSoil : COLORS.soil))
        mesh.setColorAt(base + 4, color.set(finished ? COLORS.finishedBeam : COLORS.beam))
        mesh.setColorAt(base + 5, color.set(finished ? COLORS.finishedPlanter : COLORS.planter))
        mesh.setColorAt(base + 6, color.set(finished ? COLORS.finishedSoil : COLORS.soil))
      })
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    coinGroups.forEach((group) => {
      const coinMesh = coinMeshes.current.get(group.token.key)
      if (!coinMesh) return
      group.coins.forEach(({ towerIndex }, i) => {
        coinMesh.setColorAt(i, color.set(towers[towerIndex].isFinished ? COLORS.finishedCoin : COLORS.coin))
      })
      if (coinMesh.instanceColor) coinMesh.instanceColor.needsUpdate = true
    })
  }, [towers, coinGroups])

  useFrame((state, delta) => {
    const mesh = boxes.current
    if (!mesh) return
    const time = reducedMotion ? 0 : state.clock.elapsedTime

    const setBox = (
      index: number,
      x: number,
      y: number,
      z: number,
      yaw: number,
      size: readonly [number, number, number],
      visible = true,
    ) => {
      dummy.position.set(x, y, z)
      dummy.rotation.set(0, yaw, 0)
      if (visible) dummy.scale.set(size[0], size[1], size[2])
      else dummy.scale.setScalar(0)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
    }

    towers.forEach((tower, i) => {
      const plot = plots[i]
      if (!plot) return
      let animation = animations.current.get(tower.id)
      if (!animation) {
        // Start each tower at a different angle so they do not turn in unison.
        animation = { yaw: (tower.id * 0.9) % (Math.PI * 2), lift: 0 }
        animations.current.set(tower.id, animation)
      }
      const targetLift = activeIds.includes(tower.id) ? ACTIVE_LIFT : 0
      if (reducedMotion) {
        animation.yaw = Math.PI / 4
        animation.lift = targetLift
      } else {
        if (!tower.isFinished) animation.yaw += delta * TOWER_SPIN_SPEED
        animation.lift = THREE.MathUtils.damp(animation.lift, targetLift, 9, delta)
      }

      const base = i * BOXES_PER_TOWER
      const y = animation.lift - (tower.isFinished ? FINISHED_SINK : 0)
      setBox(base, plot.x, 0.03, plot.z, 0, [PLOT_SIZE + 0.5, 0.06, PLOT_SIZE + 0.5], tower.isStaked)
      setBox(base + 1, plot.x, 0.05, plot.z, 0, [PLOT_SIZE, 0.1, PLOT_SIZE])
      setBox(base + 2, plot.x, y + TOWER.bottom.y, plot.z, animation.yaw, TOWER.bottom.size)
      setBox(base + 3, plot.x, y + TOWER.bottomSoil.y, plot.z, animation.yaw, TOWER.bottomSoil.size)
      setBox(base + 4, plot.x, y + TOWER.beam.y, plot.z, animation.yaw, TOWER.beam.size)
      setBox(base + 5, plot.x, y + TOWER.top.y, plot.z, animation.yaw, TOWER.top.size)
      setBox(base + 6, plot.x, y + TOWER.topSoil.y, plot.z, animation.yaw, TOWER.topSoil.size)
    })
    mesh.instanceMatrix.needsUpdate = true

    coinGroups.forEach((group) => {
      const coinMesh = coinMeshes.current.get(group.token.key)
      if (!coinMesh) return
      group.coins.forEach(({ towerIndex, slot }, i) => {
        const tower = towers[towerIndex]
        const plot = plots[towerIndex]
        const animation = animations.current.get(tower.id)
        if (!plot || !animation) return
        const cos = Math.cos(animation.yaw)
        const sin = Math.sin(animation.yaw)
        let y = animation.lift - (tower.isFinished ? FINISHED_SINK : 0) + slot.y
        let yaw = animation.yaw + slot.yaw
        if (slot.motion !== 'fixed' && !tower.isFinished) {
          yaw = time * 1.6 + slot.phase
          if (slot.motion === 'bob') y += Math.sin(time * 2 + slot.phase) * 0.12
        }
        dummy.position.set(plot.x + slot.x * cos + slot.z * sin, y, plot.z - slot.x * sin + slot.z * cos)
        dummy.rotation.set(0, yaw, 0)
        dummy.scale.setScalar(slot.radius)
        dummy.updateMatrix()
        coinMesh.setMatrixAt(i, dummy.matrix)
      })
      coinMesh.instanceMatrix.needsUpdate = true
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

  const boxCount = towers.length * BOXES_PER_TOWER

  return (
    <>
      {boxCount > 0 && (
        // Instances move every frame, so the bounding sphere three.js caches for culling would go stale.
        <instancedMesh
          key={boxCount}
          ref={boxes}
          args={[boxGeometry, undefined, boxCount]}
          frustumCulled={false}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial roughness={0.85} />
        </instancedMesh>
      )}
      {coinGroups.map((group) => (
        <instancedMesh
          key={`${group.token.key}:${group.coins.length}`}
          ref={(mesh) => {
            if (mesh) coinMeshes.current.set(group.token.key, mesh)
            else coinMeshes.current.delete(group.token.key)
          }}
          args={[coinGeometry, undefined, group.coins.length]}
          frustumCulled={false}
        >
          <meshStandardMaterial map={textures.get(group.token.key)} roughness={0.45} metalness={0.25} />
        </instancedMesh>
      ))}
      {/* Invisible boxes take the pointer events, so picking does not depend on the moving instances. */}
      {towers.map((tower, i) =>
        plots[i] ? (
          <mesh
            key={tower.id}
            visible={false}
            position={[plots[i].x, HIT_AREA_SIZE[1] / 2, plots[i].z]}
            onPointerOver={(event) => handleOver(event, tower.id)}
            onPointerOut={() => onHover(null)}
            onClick={(event) => handleClick(event, tower.id)}
          >
            <boxGeometry args={HIT_AREA_SIZE} />
          </mesh>
        ) : null,
      )}
    </>
  )
}

export default GardenTowers
