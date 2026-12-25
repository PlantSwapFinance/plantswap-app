import * as THREE from 'three'
import { mergeParts, paint } from 'views/Home/scene/geometry'

/** An open water lily of radius 1. The scene squeezes it into a bud. */
export const createLilyGeometry = (): THREE.BufferGeometry => {
  const petal = (angle: number, tilt: number, size: number, color: string) => {
    const shape = new THREE.ConeGeometry(0.27 * size, size, 4)
    // The foot of the petal goes to the origin, so it opens around it.
    shape.scale(1, 1, 0.35)
    shape.translate(0, size / 2, 0)
    shape.rotateX(tilt)
    return paint(shape, color, { rotation: [0, angle, 0] })
  }
  const ring = (count: number, tilt: number, size: number, color: string, turn = 0) =>
    Array.from({ length: count }, (_, i) => petal(turn + (i / count) * Math.PI * 2, tilt, size, color))
  return mergeParts([
    ...ring(7, 1.15, 1, '#f7c3dc'),
    ...ring(5, 0.65, 0.8, '#fde6f0', 0.4),
    paint(new THREE.IcosahedronGeometry(0.2, 0), '#f6d04d', { position: [0, 0.25, 0] }),
  ])
}
