import * as THREE from 'three'
import { WOOD, WOOD_LIGHT } from 'components/Pond/stream'
import { STEM, mergeParts, paint } from 'views/Home/scene/geometry'

const ROCK = '#a9aba3'
const ROCK_DARK = '#8d9088'

/*
 * A spring and its gate stand around their own origin on the ground. +x leads away from the pond,
 * so the water comes from +x, passes under the gate at 0 and leaves towards -x.
 */

/** Height of the water in the basin of a spring, and where its middle is. */
export const BASIN = { x: 0.42, y: 0.5, radius: 0.27 }

/** The rocks around the spring and the frame its gate slides in. */
export const createSpringGeometry = (): THREE.BufferGeometry => {
  const rock = (x: number, y: number, z: number, size: number, color: string) =>
    paint(new THREE.DodecahedronGeometry(size, 0), color, { position: [x, y, z], rotation: [x * 5, z * 7, y * 3] })
  return mergeParts([
    paint(new THREE.CylinderGeometry(0.34, 0.5, 0.46, 9), ROCK_DARK, { position: [BASIN.x, 0.22, 0] }),
    rock(0.72, 0.36, 0.1, 0.26, ROCK),
    rock(0.62, 0.34, -0.3, 0.24, ROCK_DARK),
    rock(0.55, 0.3, 0.36, 0.22, ROCK),
    rock(0.24, 0.24, 0.46, 0.18, ROCK_DARK),
    rock(0.26, 0.24, -0.46, 0.18, ROCK),
    ...[-1, 1].map((side) =>
      paint(new THREE.BoxGeometry(0.13, 1.95, 0.13), WOOD, { position: [0, 0.95, side * 0.42] }),
    ),
    paint(new THREE.BoxGeometry(0.17, 0.13, 1.1), WOOD_LIGHT, { position: [0, 1.93, 0] }),
  ])
}

/** The plank that is lifted, with its middle at the origin. */
export const createGateGeometry = (): THREE.BufferGeometry =>
  mergeParts([
    ...[-1, 0, 1].map((row) =>
      paint(new THREE.BoxGeometry(0.08, 0.17, 0.72), row ? WOOD_LIGHT : '#b28250', { position: [0, row * 0.18, 0] }),
    ),
    ...[-1, 1].map((side) =>
      paint(new THREE.BoxGeometry(0.11, 0.54, 0.07), STEM, { position: [-0.01, 0, side * 0.2] }),
    ),
  ])

export const createCloudGeometry = (): THREE.BufferGeometry =>
  mergeParts(
    (
      [
        [0, 0, 0, 0.3],
        [0.32, -0.05, 0.02, 0.22],
        [-0.32, -0.04, 0, 0.23],
        [0.12, 0.17, -0.04, 0.2],
      ] as const
    ).map(([x, y, z, size]) => paint(new THREE.IcosahedronGeometry(size, 1), '#ffffff', { position: [x, y, z] })),
  )
