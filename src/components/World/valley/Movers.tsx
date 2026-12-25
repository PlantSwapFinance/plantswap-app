import * as THREE from 'three'
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { PAINTED } from 'views/Home/scene/geometry'
import { useJourneyState } from 'views/Home/scene/journeyState'

/** Puts one of the copies in its place. It arrives at the origin, upright and at full size. */
export type Move = (copy: THREE.Object3D, index: number, time: number) => void

interface MoversProps {
  /** Both have to be stable: define them outside the component. */
  create: () => THREE.BufferGeometry
  move: Move
  count?: number
  /** Tints the white parts, one colour per copy, over and over. */
  colors?: string[]
}

const dummy = new THREE.Object3D()

/** Copies of one shape that move on their own, in one draw call. A child of a set: it rests while that is hidden. */
const Movers: React.FC<MoversProps> = ({ create, move, count = 1, colors }) => {
  const journey = useJourneyState()
  const mesh = useRef<THREE.InstancedMesh>(null)
  const geometry = useMemo(create, [create])
  useEffect(() => () => geometry.dispose(), [geometry])

  useLayoutEffect(() => {
    if (!mesh.current || !colors) return
    const color = new THREE.Color()
    for (let i = 0; i < count; i++) mesh.current.setColorAt(i, color.set(colors[i % colors.length]))
  }, [colors, count])

  useFrame(() => {
    if (!mesh.current?.parent?.visible) return
    for (let i = 0; i < count; i++) {
      dummy.position.set(0, 0, 0)
      dummy.rotation.set(0, 0, 0, 'YXZ')
      dummy.scale.set(1, 1, 1)
      move(dummy, i, journey.time)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
    }
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, count]} frustumCulled={false}>
      <meshLambertMaterial {...PAINTED} />
    </instancedMesh>
  )
}

export default Movers
