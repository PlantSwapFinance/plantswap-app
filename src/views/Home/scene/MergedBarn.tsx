import * as THREE from 'three'
import React, { useEffect, useMemo } from 'react'
import { ThreeElements } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import useCoinModel from './useCoinModel'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const BARN_URL = '/PlantSwapBarn.glb'
/** The model's origin is at its centre and its walls go down to y = -1. */
const MODEL_FLOOR_OFFSET = 1

/** Swaps two corners of every triangle, which turns its front to the other side. */
const flipWinding = (geometry: THREE.BufferGeometry) => {
  Object.values(geometry.attributes).forEach((attribute) => {
    const values = attribute as THREE.BufferAttribute
    for (let i = 0; i < values.count; i += 3) {
      for (let axis = 0; axis < values.itemSize; axis++) {
        const second = values.getComponent(i + 1, axis)
        values.setComponent(i + 1, axis, values.getComponent(i + 2, axis))
        values.setComponent(i + 2, axis, second)
      }
    }
  })
}

const bake = (mesh: THREE.Mesh): THREE.BufferGeometry => {
  const source = mesh.geometry as THREE.BufferGeometry
  const geometry = source.index ? source.toNonIndexed() : source.clone()
  // Merging needs the same attributes everywhere.
  Object.keys(geometry.attributes).forEach((name) => {
    if (name !== 'position' && name !== 'normal' && name !== 'uv') geometry.deleteAttribute(name)
  })
  if (!geometry.attributes.uv) {
    const empty = new Float32Array(geometry.attributes.position.count * 2)
    geometry.setAttribute('uv', new THREE.BufferAttribute(empty, 2))
  }
  geometry.applyMatrix4(mesh.matrixWorld)
  // Several parts of the model are mirrored with a negative scale.
  if (mesh.matrixWorld.determinant() < 0) flipWinding(geometry)
  return geometry
}

/**
 * The PlantSwap barn with its 17 parts merged into one mesh per material (4),
 * to keep draw calls low. The farm view's Barn keeps the parts separate.
 */
const MergedBarn: React.FC<ThreeElements['group']> = (props) => {
  const { scene } = useGLTF(BARN_URL)
  const coin = useCoinModel()

  const meshes = useMemo(() => {
    const parts = new Map<THREE.Material, THREE.BufferGeometry[]>()
    // Baked relative to the model's own root, wherever another scene may have put it.
    const root = scene.clone()
    root.position.set(0, 0, 0)
    root.updateMatrixWorld(true)
    root.traverse((object) => {
      const mesh = object as THREE.Mesh
      if (!mesh.isMesh || Array.isArray(mesh.material)) return
      parts.set(mesh.material, [...(parts.get(mesh.material) ?? []), bake(mesh)])
    })
    return [...parts].map(([material, geometries]) => {
      const geometry = mergeGeometries(geometries)
      geometries.forEach((part) => part.dispose())
      return { material, geometry }
    })
  }, [scene])
  useEffect(() => () => meshes.forEach(({ geometry }) => geometry.dispose()), [meshes])

  return (
    <group {...props} dispose={null}>
      {meshes.map(({ material, geometry }) => (
        <mesh
          key={material.uuid}
          geometry={geometry}
          material={material}
          position={[0, MODEL_FLOOR_OFFSET, 0]}
          castShadow
          receiveShadow
        />
      ))}
      {/* The model's round sign over the door is blank. */}
      <mesh
        geometry={coin.geometry}
        material={coin.material}
        position={[-1.06, MODEL_FLOOR_OFFSET + 0.93, 0]}
        rotation={[Math.PI / 2, 0, Math.PI / 2]}
        scale={0.5}
      />
    </group>
  )
}

export default MergedBarn
