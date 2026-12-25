import * as THREE from 'three'
import React, { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { POSITION_CURVE, TARGET_CURVE } from './cameraPath'
import { LANES, getCoinTrip, getLaneIndex } from './coinFlow'
import { useJourneyState } from './journeyState'
import { LANE_CURVES } from './riverPath'

const LANE_LINE_COLORS = ['#00a63e', '#ff3b00', '#d9a400']

const createLine = (curve: THREE.Curve<THREE.Vector3>, color: string) =>
  new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(curve.getPoints(200)),
    new THREE.LineBasicMaterial({ color, depthTest: false, fog: false }),
  )

const REFRESH_SECONDS = 0.2

/**
 * `?journeyDebug=1`: draws the camera path (blue), what it looks at (magenta)
 * and the lanes of the river, and writes live numbers into `output`.
 */
const JourneyDebug: React.FC<{ output: React.RefObject<HTMLElement | null> }> = ({ output }) => {
  const journey = useJourneyState()
  const lines = useMemo(
    () => [
      createLine(POSITION_CURVE, '#0066ff'),
      createLine(TARGET_CURVE, '#ff00cc'),
      ...LANE_CURVES.map((curve, i) => createLine(curve, LANE_LINE_COLORS[i])),
    ],
    [],
  )
  useEffect(
    () => () =>
      lines.forEach((line) => {
        line.geometry.dispose()
        line.material.dispose()
      }),
    [lines],
  )

  const stats = useMemo(() => ({ elapsed: 0, frames: 0, peakCalls: 0, peakTriangles: 0 }), [])
  useFrame(({ gl, scene }, delta) => {
    const { calls, triangles } = gl.info.render
    stats.elapsed += delta
    stats.frames += 1
    stats.peakCalls = Math.max(stats.peakCalls, calls)
    stats.peakTriangles = Math.max(stats.peakTriangles, triangles)
    if (stats.elapsed < REFRESH_SECONDS || !output.current) return

    // Counts the instances really in the scene, not what they should be.
    const stream = scene.getObjectByName('coin-stream') as THREE.InstancedMesh | undefined
    const total = stream?.count ?? 0
    const counts = LANES.map(() => 0)
    let moving = 0
    for (let i = 0; i < total; i++) {
      counts[getLaneIndex(i)] += 1
      if (getCoinTrip(i, journey.flow) >= 0) moving += 1
    }
    const lanes = LANES.map((lane, i) => `${lane.id} ${counts[i]} (${total ? (counts[i] / total) * 100 : 0}%)`)
    const element = output.current
    element.textContent = [
      `progress ${journey.progress.toFixed(3)}   flow ${journey.flow.toFixed(3)}`,
      `${Math.round(stats.frames / stats.elapsed)} fps`,
      `draw calls ${calls} (peak ${stats.peakCalls})`,
      `triangles ${triangles} (peak ${stats.peakTriangles})`,
      `coins ${total}, ${moving} on their way`,
      ...lanes,
    ].join('\n')
    stats.elapsed = 0
    stats.frames = 0
  })

  return lines.map((line) => <primitive key={line.uuid} object={line} />)
}

export default JourneyDebug
