import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'

const COIN_URL = '/PLANT.glb'

/** The PLANT coin, ready to be instanced: a flat cylinder 1 wide, with its faces up and down. */
const useCoinModel = (): { geometry: THREE.BufferGeometry; material: THREE.Material } => {
  const { nodes, materials } = useGLTF(COIN_URL) as unknown as {
    nodes: { Cylinder: THREE.Mesh }
    materials: Record<string, THREE.Material>
  }
  return { geometry: nodes.Cylinder.geometry, material: materials['Material.002'] }
}

export default useCoinModel
