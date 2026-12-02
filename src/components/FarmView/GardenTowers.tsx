import * as THREE from 'three'
import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { ThreeEvent, useFrame } from '@react-three/fiber'
import { useScene3D } from 'components/Scene3D'
import { CoinSlot, FarmPlot, PLOT_SIZE } from './layout'
import { getStructure, getStructureCoinSlots } from './structures'
import { FarmToken, FarmTower } from './types'
import useTokenTextures from './useTokenTextures'

/** Radians per second. Matches the 0.005 rad per frame of the original tower components. */
const TOWER_SPIN_SPEED = 0.3
/** How far the hovered or selected tower rises. */
const ACTIVE_LIFT = 0.3
/** A pointer that moved further than this between down and up was a drag, not a click. */
const CLICK_MAX_MOVE_PX = 6

const COLORS = {
  plot: '#6b4930',
  stakedRing: '#ffc93c',
  finishedCoin: '#8c8c8c',
  coin: '#ffffff',
}

// Every structure is a few boxes, after two for its plot: the ring shown
// around a staked plot and the plot itself. All boxes of all structures are
// one instanced mesh, so the number of draw calls does not grow with the
// number of plots.
const PLOT_BOXES = 2
const HIT_AREA_WIDTH = 2.9

/** A finished structure keeps its shape and loses its colours. */
const toFinishedColor = (target: THREE.Color): THREE.Color => {
  const grey = 0.35 + (target.r * 0.3 + target.g * 0.5 + target.b * 0.2) * 0.45
  return target.setRGB(grey, grey, grey)
}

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
 * Draws what stands on every plot (see `structures.ts`) and its coins, which
 * show the staked and the reward tokens. Entirely data-driven: a new farm or
 * garden in the config gets its structure with no change here.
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
      getStructureCoinSlots(tower).forEach((slot) => {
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

  // Where the boxes of each tower start in the instanced mesh.
  const { boxOffsets, boxCount } = useMemo(() => {
    const offsets: number[] = []
    let total = 0
    towers.forEach((tower) => {
      offsets.push(total)
      total += PLOT_BOXES + getStructure(tower).parts.length
    })
    return { boxOffsets: offsets, boxCount: total }
  }, [towers])

  const textures = useTokenTextures(coinGroups.map((group) => group.token))

  // Colours only change with the data, so they are not part of the frame loop.
  useLayoutEffect(() => {
    const mesh = boxes.current
    if (mesh) {
      towers.forEach((tower, i) => {
        const base = boxOffsets[i]
        const paint = (index: number, value: string) => {
          color.set(value)
          mesh.setColorAt(index, tower.isFinished ? toFinishedColor(color) : color)
        }
        mesh.setColorAt(base, color.set(COLORS.stakedRing))
        paint(base + 1, COLORS.plot)
        getStructure(tower).parts.forEach((part, partIndex) => paint(base + PLOT_BOXES + partIndex, part.color))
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
  }, [towers, coinGroups, boxOffsets])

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
      const structure = getStructure(tower)
      if (!structure.spins) {
        animation.yaw = 0
      } else if (reducedMotion) {
        animation.yaw = Math.PI / 4
      } else if (!tower.isFinished) {
        animation.yaw += delta * TOWER_SPIN_SPEED
      }
      if (reducedMotion) {
        animation.lift = targetLift
      } else {
        animation.lift = THREE.MathUtils.damp(animation.lift, targetLift, 9, delta)
      }

      const base = boxOffsets[i]
      const y = animation.lift - (tower.isFinished ? structure.finishedSink : 0)
      const cos = Math.cos(animation.yaw)
      const sin = Math.sin(animation.yaw)
      setBox(base, plot.x, 0.03, plot.z, 0, [PLOT_SIZE + 0.5, 0.06, PLOT_SIZE + 0.5], tower.isStaked)
      setBox(base + 1, plot.x, 0.05, plot.z, 0, [PLOT_SIZE, 0.1, PLOT_SIZE])
      structure.parts.forEach((part, partIndex) => {
        setBox(
          base + PLOT_BOXES + partIndex,
          plot.x + part.x * cos + part.z * sin,
          y + part.y,
          plot.z - part.x * sin + part.z * cos,
          animation.yaw + (part.yaw ?? 0),
          part.size,
        )
      })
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
        let y = animation.lift - (tower.isFinished ? getStructure(tower).finishedSink : 0) + slot.y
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
            position={[plots[i].x, getStructure(tower).labelHeight / 2, plots[i].z]}
            onPointerOver={(event) => handleOver(event, tower.id)}
            onPointerOut={() => onHover(null)}
            onClick={(event) => handleClick(event, tower.id)}
          >
            <boxGeometry args={[HIT_AREA_WIDTH, getStructure(tower).labelHeight, HIT_AREA_WIDTH]} />
          </mesh>
        ) : null,
      )}
    </>
  )
}

export default GardenTowers
