import * as THREE from 'three'
import { useCallback, useEffect, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { createFace, loadLogo } from 'components/Scene3D/coinFace'
import { createStream, createStreamMaterial } from './stream'

const place = new THREE.Object3D()
/** Places one copy of an instanced mesh. */
export const setInstance = (
  mesh: THREE.InstancedMesh,
  index: number,
  position: [number, number, number],
  size: number,
  turn = 0,
) => {
  place.position.set(...position)
  place.rotation.set(0, turn, 0)
  place.scale.setScalar(size)
  place.updateMatrix()
  mesh.setMatrixAt(index, place.matrix)
}

/** A geometry or material that lives as long as the component. */
export const useDisposable = <T extends { dispose: () => void }>(create: () => T): T => {
  const [resource] = useState(create)
  useEffect(() => () => resource.dispose(), [resource])
  return resource
}

/** Asks for the render loop, and for a frame while it rests. */
export const useWake = (onActiveChange: (active: boolean) => void): (() => void) => {
  const invalidate = useThree((state) => state.invalidate)
  return useCallback(() => {
    onActiveChange(true)
    invalidate()
  }, [onActiveChange, invalidate])
}

/** A ribbon of water in the colours of its pond. */
export const useStream = (color: string, foam: string) => {
  const streamMaterial = useDisposable(createStreamMaterial)
  const [stream] = useState(createStream)
  useEffect(() => () => stream.geometry.dispose(), [stream])

  useEffect(() => {
    streamMaterial.uniforms.uColor.value.set(color)
    streamMaterial.uniforms.uFoam.value.set(foam)
  }, [streamMaterial, color, foam])

  return { stream, streamMaterial }
}

/** The face of the coin. It turns plain gold until the logo of a new token has loaded. */
export const useCoinFace = (logos: string[], onDraw: () => void): THREE.Texture => {
  const [face] = useState(createFace)
  const key = logos.join()
  useEffect(() => {
    let current = true
    face.clear()
    onDraw()
    loadLogo(key.split(',')).then((logo) => {
      if (!logo || !current) return
      face.draw(logo)
      onDraw()
    })
    return () => {
      current = false
    }
  }, [face, key, onDraw])
  return face.texture
}
