import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import type { Point } from './burst'
import useEffectClock from './useEffectClock'

const SECONDS = 0.8
const LEAVES = 8
const LEAF_LENGTH = 34
/** Distance from the middle of the button to the foot of each leaf. */
const FROM_RADIUS = 6
const TO_RADIUS = 66
const COLORS = ['#5fc24a', '#2b8f45']

/** A leaf with its foot at 0, pointing up, a little cupped. */
const createLeafGeometry = (): THREE.BufferGeometry => {
  const shape = new THREE.Shape()
  shape.moveTo(0, 0)
  shape.bezierCurveTo(0.42, 0.22, 0.4, 0.68, 0, 1)
  shape.bezierCurveTo(-0.4, 0.68, -0.42, 0.22, 0, 0)
  const geometry = new THREE.ShapeGeometry(shape, 10)
  const { position } = geometry.attributes
  for (let i = 0; i < position.count; i++) position.setZ(i, Math.abs(position.getX(i)) * 0.6)
  geometry.computeVertexNormals()
  return geometry
}

const dummy = new THREE.Object3D()
dummy.rotation.order = 'ZXY'

interface LeafRingProps {
  start: Point
  /** 1 fits around a button. */
  scale?: number
  onDone: () => void
}

/** A ring of leaves that opens around the wallet button, or the plant of the home page, and fades. */
const LeafRing: React.FC<LeafRingProps> = ({ start, scale = 1, onDone }) => {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const material = useRef<THREE.MeshStandardMaterial>(null)

  const geometry = useMemo(createLeafGeometry, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  const colors = useMemo(() => {
    const color = new THREE.Color()
    return new Float32Array(Array.from({ length: LEAVES }, (_, i) => color.set(COLORS[i % 2]).toArray()).flat())
  }, [])

  useEffectClock(
    SECONDS,
    (time) => {
      if (!mesh.current || !material.current) return
      const progress = Math.min(time / SECONDS, 1)
      const opening = 1 - (1 - progress) ** 3
      const radius = (FROM_RADIUS + (TO_RADIUS - FROM_RADIUS) * opening) * scale
      for (let i = 0; i < LEAVES; i++) {
        const angle = (i / LEAVES) * Math.PI * 2 + 0.5 * opening
        dummy.position.set(start.x - Math.sin(angle) * radius, start.y + Math.cos(angle) * radius, 0)
        // Each leaf unfolds towards the viewer while it turns around its own stem.
        dummy.rotation.set((1 - opening) * 1.3, (1 - opening) * 1.6, angle)
        dummy.scale.setScalar(LEAF_LENGTH * scale * Math.min(progress * 5, 1))
        dummy.updateMatrix()
        mesh.current.setMatrixAt(i, dummy.matrix)
      }
      mesh.current.instanceMatrix.needsUpdate = true
      material.current.opacity = 1 - Math.max(progress - 0.45, 0) / 0.55
    },
    onDone,
  )

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, LEAVES]} frustumCulled={false}>
      <meshStandardMaterial ref={material} side={THREE.DoubleSide} transparent roughness={0.6} toneMapped={false} />
      <instancedBufferAttribute attach="instanceColor" args={[colors, 3]} />
    </instancedMesh>
  )
}

export default LeafRing
