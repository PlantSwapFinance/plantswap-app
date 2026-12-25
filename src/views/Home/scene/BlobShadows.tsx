import * as THREE from 'three'
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'

export interface Blob {
  x: number
  z: number
  width: number
  depth: number
}

const dummy = new THREE.Object3D()

export const createBlobGeometry = () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)

/** A soft dark spot, drawn once and shared. */
export const createBlobTexture = (): THREE.CanvasTexture => {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    gradient.addColorStop(0, 'rgba(20, 30, 15, 0.5)')
    gradient.addColorStop(0.6, 'rgba(20, 30, 15, 0.26)')
    gradient.addColorStop(1, 'rgba(20, 30, 15, 0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, size, size)
  }
  return new THREE.CanvasTexture(canvas)
}

/** Shadows that cost one draw call for the lot, in place of real-time ones. */
const BlobShadows: React.FC<{ blobs: Blob[] }> = ({ blobs }) => {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const geometry = useMemo(createBlobGeometry, [])
  const texture = useMemo(createBlobTexture, [])
  useEffect(() => () => texture.dispose(), [texture])

  useLayoutEffect(() => {
    if (!mesh.current) return
    blobs.forEach((blob, i) => {
      dummy.position.set(blob.x, 0.03, blob.z)
      dummy.scale.set(blob.width, 1, blob.depth)
      dummy.updateMatrix()
      mesh.current?.setMatrixAt(i, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  }, [blobs])

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, blobs.length]} frustumCulled={false}>
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </instancedMesh>
  )
}

export default BlobShadows
