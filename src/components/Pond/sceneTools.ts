import * as THREE from 'three'
import { useEffect, useState } from 'react'
import { createFace, loadLogo } from 'components/Scene3D/coinFace'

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
