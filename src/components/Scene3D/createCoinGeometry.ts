import * as THREE from 'three'

/** A coin of radius 1 whose faces look along +z and -z, with the logo upright on both. */
const createCoinGeometry = (): THREE.BufferGeometry => {
  const geometry = new THREE.CylinderGeometry(1, 1, 0.22, 40)
  geometry.rotateX(Math.PI / 2)
  const { position, normal, uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    const facing = normal.getZ(i)
    if (Math.abs(facing) > 0.5) {
      // Mirror the back face so the logo is not flipped when seen from behind.
      uv.setXY(i, 0.5 + Math.sign(facing) * position.getX(i) * 0.5, 0.5 + position.getY(i) * 0.5)
    } else {
      // The edge takes the colour of the bottom rim of the logo.
      uv.setXY(i, 0.5, 0.015)
    }
  }
  uv.needsUpdate = true
  return geometry
}

export default createCoinGeometry
