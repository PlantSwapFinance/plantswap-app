import * as THREE from 'three'
import { LEAF_DARK, LEAF_LIGHT, PAINTED } from 'views/Home/scene/geometry'

const LEAVES = [LEAF_LIGHT, LEAF_DARK].map((color) => new THREE.Color(color))

/** How far up a plant the wind still gains on it. */
const MAX_REACH = 3

/** Marks what the wind moves: everything in the colours of leaves, more so the higher it is. */
export const addSway = (geometry: THREE.BufferGeometry): THREE.BufferGeometry => {
  const { position, color } = geometry.attributes
  const sway = new Float32Array(position.count)
  for (let i = 0; i < sway.length; i++) {
    const isLeaf = LEAVES.some(
      (leaf) =>
        Math.abs(color.getX(i) - leaf.r) < 0.004 &&
        Math.abs(color.getY(i) - leaf.g) < 0.004 &&
        Math.abs(color.getZ(i) - leaf.b) < 0.004,
    )
    sway[i] = isLeaf ? Math.max(0, Math.min(MAX_REACH, position.getY(i))) : 0
  }
  geometry.setAttribute('sway', new THREE.BufferAttribute(sway, 1))
  return geometry
}

/** Seconds, shared by every material the wind blows through. */
export const windTime = { value: 0 }

/** The painted material, with leaves that lean in gusts that travel along x. */
export const createWindMaterial = (): THREE.MeshLambertMaterial => {
  const material = new THREE.MeshLambertMaterial(PAINTED)
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { windTime })
    Object.assign(shader, {
      vertexShader: `attribute float sway;\nuniform float windTime;\n${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float gust = sin(windTime * 1.7 - position.x * 0.45 + position.z * 0.3);
        transformed.x += sway * (0.035 + 0.045 * gust);
        transformed.z += sway * 0.025 * sin(windTime * 2.3 + position.x * 0.8);`,
      ),
    })
  }
  return material
}
