import * as THREE from 'three'
import React, { useEffect, useMemo } from 'react'
import { PAINTED, mergeParts, paint } from './geometry'

/** The heap of soil the plant of the hero grows from, with its seed half out of it. */
const SeedMound: React.FC = () => {
  const soil = useMemo(
    () =>
      mergeParts([
        paint(new THREE.IcosahedronGeometry(1, 2), '#7a5138', { scale: [1.15, 0.17, 0.62] }),
        paint(new THREE.IcosahedronGeometry(1, 1), '#8f6243', {
          position: [0.42, 0.06, 0.22],
          scale: [0.3, 0.12, 0.2],
        }),
        paint(new THREE.IcosahedronGeometry(1, 1), '#694330', {
          position: [-0.5, 0.05, 0.24],
          scale: [0.26, 0.1, 0.2],
        }),
        paint(new THREE.IcosahedronGeometry(1, 2), '#d9a662', {
          position: [0.09, 0.17, 0.16],
          rotation: [0, 0.3, 0.5],
          scale: [0.15, 0.1, 0.1],
        }),
      ]),
    [],
  )
  useEffect(() => () => soil.dispose(), [soil])

  return (
    <mesh geometry={soil} castShadow receiveShadow>
      <meshLambertMaterial {...PAINTED} />
    </mesh>
  )
}

export default SeedMound
