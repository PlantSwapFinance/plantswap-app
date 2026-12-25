import * as THREE from 'three'
import { createRandom } from 'views/Home/scene/forestLayout'
import { mergeParts, paint } from 'views/Home/scene/geometry'
import { Patch } from './patches'
import type { PlanetSurface } from './planetGeometry'
import { LAND_FACET_COUNT } from './scale'
import { getMountains } from './terrain'

/** Leaves are painted from dark at the bottom to light at the top, then tinted per tree. */
const LEAF_BOTTOM = new THREE.Color('#a3b39c')
const LEAF_TOP = new THREE.Color('#ffffff')

/** The greens of the foundation's planet image, from lime to deep green. */
const TREE_TINTS = ['#a9d63f', '#6fd04f', '#4fc255', '#3fae58', '#34985a'].map((color) => new THREE.Color(color))

const shadeLeaves = (geometry: THREE.BufferGeometry): THREE.BufferGeometry => {
  const { position, color } = geometry.attributes
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox!
  const mixed = new THREE.Color()
  for (let i = 0; i < position.count; i++) {
    mixed.lerpColors(LEAF_BOTTOM, LEAF_TOP, (position.getY(i) - min.y) / (max.y - min.y))
    color.setXYZ(i, mixed.r, mixed.g, mixed.b)
  }
  return geometry
}

const blob = (size: [number, number, number], position: [number, number, number], turn = 0) =>
  shadeLeaves(paint(new THREE.IcosahedronGeometry(1, 1), '#ffffff', { scale: size, position, rotation: [0, turn, 0] }))

/** The green tint of a tree also falls on its trunk. This turns brown once tinted, where a brown would turn black. */
const TRUNK = new THREE.Color().setRGB(0.42, 0.13, 0.3)

const trunk = (height: number) =>
  paint(new THREE.CylinderGeometry(0.045, 0.075, height, 5, 1, true), `#${TRUNK.getHexString()}`, {
    position: [0, height / 2, 0],
  })

/** Each kind stands on the origin, grows along +y and is about 1 high. One draw call per kind. */
export const createPlantGeometries = (): THREE.BufferGeometry[] => [
  // A round tree with a second, smaller crown.
  mergeParts([trunk(0.5), blob([0.27, 0.27, 0.27], [0, 0.72, 0]), blob([0.17, 0.16, 0.17], [0.19, 0.54, 0.07], 0.7)]),
  // A tall one, like the pointed trees of the image.
  mergeParts([trunk(0.4), blob([0.17, 0.36, 0.17], [0, 0.66, 0])]),
  // A fir.
  mergeParts([
    trunk(0.3),
    shadeLeaves(paint(new THREE.ConeGeometry(0.32, 0.46, 7), '#ffffff', { position: [0, 0.42, 0] })),
    shadeLeaves(
      paint(new THREE.ConeGeometry(0.24, 0.42, 7), '#ffffff', { position: [0, 0.66, 0], rotation: [0, 0.4, 0] }),
    ),
    shadeLeaves(
      paint(new THREE.ConeGeometry(0.15, 0.32, 7), '#ffffff', { position: [0, 0.88, 0], rotation: [0, 0.8, 0] }),
    ),
  ]),
  // A bush.
  mergeParts([blob([0.5, 0.42, 0.5], [0, 0.3, 0]), blob([0.32, 0.28, 0.32], [0.42, 0.2, 0.1], 0.5)]),
]

const TREE_KINDS = 3
const BUSH = 3
/** Part of the facets with a full-size tree. */
const TREE_CHANCE = 0.62

export interface Plant {
  /** Index in `createPlantGeometries()`. */
  kind: number
  patch: number
  /** Place of its facet in the patch, for when it grows. */
  order: number
  matrix: THREE.Matrix4
  tint: THREE.Color
}

const UP = new THREE.Vector3(0, 1, 0)

/** A spot in the facet with these corners, `spread` 0 being its middle and 1 anywhere in it. */
const pickSpot = (corners: THREE.Vector3[], random: () => number, spread: number): THREE.Vector3 => {
  const weights = corners.map(() => 1 - spread + spread * random())
  const sum = weights[0] + weights[1] + weights[2]
  return corners.reduce((spot, corner, i) => spot.addScaledVector(corner, weights[i] / sum), new THREE.Vector3())
}

const place = (spot: THREE.Vector3, height: number, turn: number): THREE.Matrix4 =>
  new THREE.Matrix4().compose(
    spot,
    new THREE.Quaternion()
      .setFromUnitVectors(UP, spot.clone().normalize())
      .multiply(new THREE.Quaternion().setFromAxisAngle(UP, turn)),
    new THREE.Vector3(height, height, height),
  )

const getCorners = (surface: PlanetSurface, facet: number): THREE.Vector3[] =>
  [0, 1, 2].map((i) => new THREE.Vector3().fromBufferAttribute(surface.geometry.attributes.position, facet * 3 + i))

/**
 * Small trees and bushes on the green facets of a fully grown surface.
 * Decoration only: how many stand on a facet is random, so that nobody can
 * read their number as trees planted. They never leave the green ground.
 */
export const getPlants = (surface: PlanetSurface, patches: Patch[]): Plant[] => {
  const random = createRandom(23)
  const pickTint = () => TREE_TINTS[Math.floor(random() * TREE_TINTS.length)]
  return patches.flatMap((patch, i) =>
    patch.facets.flatMap((facet, order) => {
      const corners = getCorners(surface, facet)
      const plants: Plant[] = []
      // Clearings let the green ground show, which is what stands for the dollars.
      if (order === 0 || random() < TREE_CHANCE) {
        // Tallest in the middle of a patch.
        const height = (0.14 + random() * 0.07) * (1 - (0.3 * order) / patch.facets.length)
        plants.push({
          kind: Math.floor(random() * TREE_KINDS),
          patch: i,
          order,
          matrix: place(pickSpot(corners, random, 0.7), height, random() * Math.PI * 2),
          tint: pickTint(),
        })
      }
      const extras = Math.floor(random() * 2.4)
      for (let extra = 0; extra < extras; extra++) {
        const isBush = random() < 0.65
        plants.push({
          kind: isBush ? BUSH : Math.floor(random() * TREE_KINDS),
          patch: i,
          order,
          matrix: place(
            pickSpot(corners, random, 1),
            isBush ? 0.025 + random() * 0.02 : 0.07 + random() * 0.04,
            random() * Math.PI * 2,
          ),
          tint: pickTint(),
        })
      }
      return plants
    }),
  )
}

const ROCK_COUNT = 60
const ROCK_COLORS = ['#a8896a', '#8f7459', '#c2a27c']

const MOUNTAIN_COUNT = 26
/** Room between two mountains, and between a mountain and a patch, in radians. */
const MOUNTAIN_GAP = 0.105
const MOUNTAIN_COLORS = ['#a9785a', '#97694f', '#b98a68']

/** A peak with a snow cap, or a lower one without. Origin in the middle of its foot. */
const createMountain = (random: () => number, hasSnow: boolean): THREE.BufferGeometry[] => {
  const sides = 5 + Math.floor(random() * 3)
  const color = MOUNTAIN_COLORS[Math.floor(random() * MOUNTAIN_COLORS.length)]
  const base = paint(new THREE.ConeGeometry(0.62, 1, sides, 1, true), color, { position: [0, 0.42, 0] })
  if (!hasSnow) return [base]
  // The cap is the top of the same cone, a little wider so it lies on it.
  const cap = paint(new THREE.ConeGeometry(0.245, 0.36, sides, 1, true), '#ffffff', { position: [0, 0.755, 0] })
  return [base, cap]
}

/** Mountains and stones on the bare land, one merged geometry. A patch that grows there replaces them. */
export const createRocks = (surface: PlanetSurface): THREE.BufferGeometry => {
  const random = createRandom(5)
  const centers = Array.from({ length: LAND_FACET_COUNT }, (_, facet) =>
    pickSpot(getCorners(surface, facet), random, 0).normalize(),
  )
  const isBare = (facet: number) => surface.patchOfFacet[facet] < 0
  const bare = centers.map((_, facet) => facet).filter(isBare)
  if (bare.length === 0) return new THREE.BufferGeometry()
  const green = centers.filter((_, facet) => !isBare(facet))

  const peaks: THREE.Vector3[] = []
  bare
    .map((facet) => ({ facet, height: getMountains(centers[facet].toArray()) }))
    .filter(({ height }) => height > 0.2)
    .sort((a, b) => b.height - a.height)
    .forEach(({ facet }) => {
      const isClear = [...peaks, ...green].every((other) => other.angleTo(centers[facet]) > MOUNTAIN_GAP)
      if (peaks.length < MOUNTAIN_COUNT && isClear) peaks.push(centers[facet])
    })
  const mountains = peaks.flatMap((peak) => {
    const height = 0.07 + getMountains(peak.toArray()) * 0.09 + random() * 0.025
    const matrix = place(peak.clone().multiplyScalar(0.99), height, random() * Math.PI * 2)
    return createMountain(random, height > 0.115).map((part) => part.applyMatrix4(matrix))
  })

  const rocks = Array.from({ length: ROCK_COUNT }, () => {
    const spot = pickSpot(getCorners(surface, bare[Math.floor(random() * bare.length)]), random, 0.4)
    const rock = paint(new THREE.IcosahedronGeometry(1, 0), ROCK_COLORS[Math.floor(random() * ROCK_COLORS.length)], {
      scale: [0.6 + random() * 0.5, 0.4 + random() * 0.4, 0.6 + random() * 0.5],
    })
    return rock.applyMatrix4(place(spot, 0.014 + random() * 0.02, random() * Math.PI * 2))
  })
  return mergeParts([...mountains, ...rocks])
}

/** Longitude, latitude and size. High and low, so they pass above and below most patches. */
const CLOUDS: [number, number, number][] = [
  [-0.75, 0.85, 1],
  [1.5, -0.75, 0.9],
  [2.6, 0.55, 1.15],
  [-2.3, -0.4, 1],
  [-1.6, 0.2, 0.75],
]

const puff = (size: [number, number, number], position: [number, number, number]) =>
  paint(new THREE.IcosahedronGeometry(1, 2), '#ffffff', { scale: size, position })

/** Flat below and rounded above, one merged geometry. */
export const createClouds = (): THREE.BufferGeometry =>
  mergeParts(
    CLOUDS.flatMap(([longitude, latitude, size]) => {
      const spot = new THREE.Vector3(
        Math.sin(longitude) * Math.cos(latitude),
        Math.sin(latitude),
        Math.cos(longitude) * Math.cos(latitude),
      ).multiplyScalar(1.15)
      const matrix = place(spot, size * 0.15, longitude)
      return [
        puff([1, 0.26, 0.5], [0, 0, 0]),
        puff([0.45, 0.32, 0.4], [-0.35, 0.18, 0]),
        puff([0.36, 0.26, 0.34], [0.3, 0.16, 0.05]),
      ].map((part) => part.applyMatrix4(matrix))
    }),
  )
