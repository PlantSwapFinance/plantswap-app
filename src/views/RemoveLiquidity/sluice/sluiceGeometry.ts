import * as THREE from 'three'
import { WOOD, WOOD_LIGHT } from 'components/Pond/stream'
import { STEM, mergeParts, paint } from 'views/Home/scene/geometry'

/** The frame of the sluice, across the shore in front. Origin on the ground, in its middle. */
export const createFrameGeometry = (): THREE.BufferGeometry =>
  mergeParts([
    ...[-1, 1].map((side) => paint(new THREE.BoxGeometry(0.11, 0.95, 0.12), WOOD, { position: [side * 0.6, 0.42, 0] })),
    paint(new THREE.BoxGeometry(1.4, 0.1, 0.15), WOOD_LIGHT, { position: [0, 0.92, 0] }),
  ])

/** The plank that is lifted, with its middle at the origin. */
export const createSluiceGateGeometry = (): THREE.BufferGeometry =>
  mergeParts([
    ...[-1, 1].map((row) =>
      paint(new THREE.BoxGeometry(1.08, 0.16, 0.07), row > 0 ? WOOD_LIGHT : '#b28250', {
        position: [0, row * 0.085, 0],
      }),
    ),
    ...[-1, 1].map((side) => paint(new THREE.BoxGeometry(0.07, 0.32, 0.1), STEM, { position: [side * 0.3, 0, 0] })),
  ])

export const BUCKET = { top: 0.5, bottom: 0.4, height: 0.8 }

/** An open wooden bucket with two hoops. Origin in the middle of its floor. */
export const createBucketGeometry = (): THREE.BufferGeometry => {
  const { top, bottom, height } = BUCKET
  const hoop = (part: number) =>
    paint(
      new THREE.CylinderGeometry(
        bottom + (top - bottom) * (part + 0.05) + 0.015,
        bottom + (top - bottom) * (part - 0.05) + 0.015,
        height * 0.1,
        16,
        1,
        true,
      ),
      STEM,
      { position: [0, height * part, 0] },
    )
  return mergeParts([
    paint(new THREE.CylinderGeometry(top, bottom, height, 16, 1, true), WOOD_LIGHT, { position: [0, height / 2, 0] }),
    paint(new THREE.CircleGeometry(bottom, 16), WOOD, { position: [0, 0.01, 0], rotation: [-Math.PI / 2, 0, 0] }),
    hoop(0.18),
    hoop(0.86),
  ])
}

/** The jetty the buckets stand on, in front of the island. Origin in the middle of its top. */
export const createJettyGeometry = (): THREE.BufferGeometry =>
  mergeParts([
    ...[-2, -1, 0, 1, 2].map((row) =>
      paint(new THREE.BoxGeometry(2.7, 0.07, 0.2), row % 2 ? WOOD : WOOD_LIGHT, {
        position: [0, -0.035, row * 0.215],
      }),
    ),
    ...[-1, 1].map((side) => paint(new THREE.BoxGeometry(0.12, 0.1, 1.1), STEM, { position: [side * 1.1, -0.11, 0] })),
  ])
