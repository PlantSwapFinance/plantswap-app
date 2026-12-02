import * as THREE from 'three'
import React, { useLayoutEffect } from 'react'
import { ThreeElements } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'

const MODEL_URL = '/PlantSwapBarn.glb'
/** The model's origin is at its centre and its walls go down to y = -1. */
const MODEL_FLOOR_OFFSET = 1

/** The PlantSwap barn, standing on the ground at the group's position. */
const Barn: React.FC<ThreeElements['group']> = (props) => {
  const { scene } = useGLTF(MODEL_URL)

  useLayoutEffect(() => {
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh
      if (mesh.isMesh) {
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })
  }, [scene])

  return (
    <group {...props}>
      <primitive object={scene} position={[0, MODEL_FLOOR_OFFSET, 0]} />
    </group>
  )
}

export default Barn
