import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useScene3D } from 'components/Scene3D'
import { COIN_COUNT, LANES, getCoinAcross, getCoinTrip, getLaneIndex } from './coinFlow'
import { clamp01, ramp } from './journeyMap'
import { useJourneyState } from './journeyState'
import { RIVER_SAMPLES, getRiverPoint } from './riverPath'
import useCoinModel from './useCoinModel'
import { CHEST, BURN_BASIN } from './world'
import type { TreeSpot } from './forestLayout'

const COIN_SCALE = 0.42
/** The last part of the trip, where a coin leaves its lane and drops into its destination. */
const DROP_AT = 0.9
/** Keeps coins inside the edges of their lane. */
const EDGE = 0.1

const LANE_COLORS = { trees: '#4fbf63', burn: '#c3b7a2', treasury: '#ffcf4a' }

const RIBBON_VERTEX = /* glsl */ `
  attribute float aTrip;
  attribute vec3 aColor;
  varying float vTrip;
  varying vec3 vColor;
  void main() {
    vTrip = aTrip;
    vColor = aColor;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const RIBBON_FRAGMENT = /* glsl */ `
  uniform float uFlow;
  varying float vTrip;
  varying vec3 vColor;
  void main() {
    // The river runs out from the farm with its first coins.
    float reached = smoothstep(vTrip - 0.02, vTrip + 0.04, uFlow);
    float ends = smoothstep(0.0, 0.08, vTrip) * (1.0 - smoothstep(0.9, 0.96, vTrip));
    float current = 0.88 + 0.12 * sin((vTrip - uFlow) * 160.0);
    gl_FragColor = vec4(vColor * current, 0.62 * reached * ends);
    #include <colorspace_fragment>
  }
`

// Fiber copies these into the material, so the frame loop writes to the material's own.
const RIBBON_UNIFORMS = { uFlow: { value: 0 } }

/** The bed of the river: three bands side by side that part at the fork. */
const createRibbon = (): THREE.BufferGeometry => {
  const positions: number[] = []
  const trips: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const point = new THREE.Vector3()
  LANES.forEach((lane, laneIndex) => {
    const color = new THREE.Color(LANE_COLORS[lane.id])
    const first = positions.length / 3
    for (let i = 0; i <= RIVER_SAMPLES; i++) {
      const trip = i / RIVER_SAMPLES
      ;[0, 1].forEach((across) => {
        getRiverPoint(laneIndex, trip, across, point)
        // Under the coins, and never below the ground.
        positions.push(point.x, Math.max(point.y - 0.06, 0.06), point.z)
        trips.push(trip)
        colors.push(color.r, color.g, color.b)
      })
      if (i > 0) {
        const at = first + i * 2
        indices.push(at - 2, at - 1, at, at - 1, at + 1, at)
      }
    }
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('aTrip', new THREE.Float32BufferAttribute(trips, 1))
  geometry.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  return geometry
}

const dummy = new THREE.Object3D()
const lanePoint = new THREE.Vector3()

interface CoinStreamProps {
  /** Where the coins of the trees lane land, one spot per coin. */
  trees: TreeSpot[]
}

/** The river of PLANT coins, from the farm to the three uses of the fund. */
const CoinStream: React.FC<CoinStreamProps> = ({ trees }) => {
  const journey = useJourneyState()
  const { quality } = useScene3D()
  const mesh = useRef<THREE.InstancedMesh>(null)
  const { geometry, material } = useCoinModel()
  const count = COIN_COUNT[quality]

  const ribbon = useMemo(createRibbon, [])
  useEffect(() => () => ribbon.dispose(), [ribbon])
  const ribbonMaterial = useRef<THREE.ShaderMaterial>(null)

  const coins = useMemo(() => {
    let planted = 0
    return Array.from({ length: count }, (_, i) => {
      const lane = getLaneIndex(i)
      const { id } = LANES[lane]
      let end = { x: BURN_BASIN.x, z: BURN_BASIN.z }
      if (id === 'treasury') end = { x: CHEST.x, z: CHEST.z }
      if (id === 'trees') {
        end = trees[planted % trees.length]
        planted += 1
      }
      return { lane, id, end, across: EDGE + getCoinAcross(i) * (1 - EDGE * 2) }
    })
  }, [count, trees])

  useFrame(() => {
    const { flow } = journey
    if (ribbonMaterial.current) ribbonMaterial.current.uniforms.uFlow.value = flow
    if (!mesh.current) return
    coins.forEach((coin, i) => {
      const trip = getCoinTrip(i, flow)
      if (trip < 0) {
        dummy.scale.setScalar(0)
        dummy.updateMatrix()
        mesh.current?.setMatrixAt(i, dummy.matrix)
        return
      }
      getRiverPoint(coin.lane, Math.min(trip, DROP_AT), coin.across, lanePoint)
      const drop = clamp01((trip - DROP_AT) / (1 - DROP_AT))
      // Trees can be far from the lane, so their coins hop higher.
      const reach = Math.hypot(coin.end.x - lanePoint.x, coin.end.z - lanePoint.z)
      const hop = 0.7 + reach * 0.32
      dummy.position.set(
        lanePoint.x + (coin.end.x - lanePoint.x) * drop,
        lanePoint.y * (1 - drop) + hop * 4 * drop * (1 - drop) + 0.06 * Math.sin(trip * 60 + i),
        lanePoint.z + (coin.end.z - lanePoint.z) * drop,
      )
      // All motion comes from the trip, so it plays backwards as well as forwards.
      dummy.rotation.set(0.5 + Math.sin(trip * 26 + i) * 0.5, i + trip * 9, Math.cos(trip * 22 + i * 2) * 0.4)
      // Out of the soil at the start, and gone at the end: planted, burned or stored.
      dummy.scale.setScalar(COIN_SCALE * ramp(trip, 0, 0.03) * (1 - ramp(trip, 0.975, 1)))
      dummy.updateMatrix()
      mesh.current?.setMatrixAt(i, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <mesh geometry={ribbon} frustumCulled={false}>
        <shaderMaterial
          ref={ribbonMaterial}
          uniforms={RIBBON_UNIFORMS}
          vertexShader={RIBBON_VERTEX}
          fragmentShader={RIBBON_FRAGMENT}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <instancedMesh
        key={count}
        ref={mesh}
        name="coin-stream"
        args={[geometry, material, count]}
        frustumCulled={false}
        castShadow
        dispose={null}
      />
    </>
  )
}

export default CoinStream
