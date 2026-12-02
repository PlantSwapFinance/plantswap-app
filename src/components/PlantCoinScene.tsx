import * as THREE from 'three'
import React, { useRef } from 'react'
import { ThreeElements, useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import Scene3D from 'components/Scene3D/Scene3D'
import { useScene3D } from 'components/Scene3D'

type GLTFResult = GLTF & {
  nodes: {
    Cylinder: THREE.Mesh
  }
  materials: {
    ['Material.002']: THREE.MeshStandardMaterial
  }
}

function Model(props: ThreeElements['group']) {
  const { reducedMotion } = useScene3D()
  const { nodes, materials } = useGLTF('/PLANT.glb') as unknown as GLTFResult
  const mesh = useRef<THREE.Mesh>(null)
  useFrame(() => {
    // With reduced motion the coin stays still and the scene only renders when it changes.
    if (reducedMotion || !mesh.current) return
    mesh.current.rotation.z += 0.01
    mesh.current.rotation.x += 0.001
  })
  return (
    <group {...props} dispose={null}>
      <mesh
        ref={mesh}
        geometry={nodes.Cylinder.geometry}
        scale={4}
        material={materials['Material.002']}
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 0, 1]}
      />
    </group>
  )
}

// three r155+ removed legacy lighting: intensities are no longer implicitly
// scaled by PI and point lights fall off with distance squared (decay = 2).
// Scale by PI and disable decay to keep the original look of the scene.
const PlantCoinScene: React.FC<{ ariaLabel: string }> = ({ ariaLabel }) => (
  <Scene3D ariaLabel={ariaLabel}>
    <ambientLight intensity={0.25 * Math.PI} />
    <pointLight castShadow intensity={0.7 * Math.PI} decay={0} position={[0, 0, 12]} />
    <Model />
  </Scene3D>
)

export default PlantCoinScene

useGLTF.preload('/PLANT.glb')
