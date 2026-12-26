import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useScene3D } from 'components/Scene3D'
import { createRandom } from './forestLayout'
import { PAINTED, createLeafParts, mergeParts } from './geometry'
import { useJourneyState } from './journeyState'

const COUNT = { full: 34, lite: 14 }
/** The air the leaves fill, around what the camera looks at. A leaf that leaves on one side comes back on the other. */
const AIR = { x: 17, y: 7, z: 11 }
/** How far a scroll through 1 of progress blows them. */
const GUST = 9
const LEAF_SIZE = 0.24

const wrap = (value: number, size: number): number => THREE.MathUtils.euclideanModulo(value, size)

const dummy = new THREE.Object3D()

/** Leaves of the logo in the wind. They hang in the air by themselves and rush past while the visitor scrolls. */
const LeafDrift: React.FC = () => {
  const journey = useJourneyState()
  const { quality } = useScene3D()
  const count = COUNT[quality]
  const mesh = useRef<THREE.InstancedMesh>(null)
  const wind = useRef(0)
  const geometry = useMemo(
    () => mergeParts(createLeafParts(LEAF_SIZE, LEAF_SIZE * 0.62, 4, { position: [0, -LEAF_SIZE / 2, 0] })),
    [],
  )
  useEffect(() => () => geometry.dispose(), [geometry])
  const leaves = useMemo(() => {
    const random = createRandom(63)
    return Array.from({ length: count }, () => ({
      x: random() * AIR.x,
      y: random() * AIR.y,
      z: random() * AIR.z,
      speed: 0.18 + random() * 0.3,
      fall: 0.09 + random() * 0.13,
      turn: random() * Math.PI * 2,
      size: 0.6 + random() * 0.7,
    }))
  }, [count])

  useFrame((_, frameDelta) => {
    if (!mesh.current) return
    mesh.current.visible = journey.framed < 0.5
    if (!mesh.current.visible) return
    wind.current += journey.velocity * Math.min(frameDelta, 0.1) * GUST
    const { time, target } = journey
    leaves.forEach((leaf, i) => {
      // Placed in the world and wrapped around the camera's subject, so they pass by as the camera travels.
      const x = wrap(leaf.x + time * leaf.speed - wind.current - target.x, AIR.x)
      const y = wrap(leaf.y - time * leaf.fall + Math.sin(time * 0.6 + leaf.turn) * 0.25, AIR.y)
      const z = wrap(leaf.z + Math.sin(time * 0.35 + leaf.turn) * 0.4 - target.z, AIR.z)
      // They come and go small at the edges of the air, so none pops up.
      const edge = Math.min(x / 1.5, (AIR.x - x) / 1.5, y / 0.6, (AIR.y - y) / 0.8, z / 1.2, (AIR.z - z) / 1.2, 1)
      dummy.position.set(target.x + x - AIR.x / 2, target.y + y - 0.9, target.z + z - AIR.z / 2 - 1)
      dummy.rotation.set(
        time * 0.7 * leaf.speed * 3 + leaf.turn,
        leaf.turn * 2 + wind.current * 0.6,
        Math.sin(time * 0.9 + leaf.turn) * 0.9,
      )
      dummy.scale.setScalar(leaf.size * edge)
      dummy.updateMatrix()
      mesh.current?.setMatrixAt(i, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh key={count} ref={mesh} args={[geometry, undefined, count]} frustumCulled={false}>
      <meshLambertMaterial {...PAINTED} />
    </instancedMesh>
  )
}

export default LeafDrift
