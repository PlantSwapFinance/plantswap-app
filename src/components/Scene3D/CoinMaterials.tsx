import React from 'react'
import * as THREE from 'three'
import { COIN_GOLD } from 'components/Effects3D/stage'

interface CoinMaterialsProps {
  front: THREE.Texture | undefined
  /** The same as the front if left out. */
  back?: THREE.Texture
}

/** The materials of a mesh with `createCoinGeometry`: a gold rim and the two faces. */
const CoinMaterials: React.FC<CoinMaterialsProps> = ({ front, back = front }) => (
  <>
    <meshStandardMaterial attach="material-0" color={COIN_GOLD} roughness={0.5} toneMapped={false} />
    <meshStandardMaterial attach="material-1" map={front} roughness={0.5} toneMapped={false} />
    <meshStandardMaterial attach="material-2" map={back} roughness={0.5} toneMapped={false} />
  </>
)

export default CoinMaterials
