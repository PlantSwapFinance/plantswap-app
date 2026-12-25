import type { Direction } from './patches'

/** A made-up world: its seas and mountains are not those of the Earth, so no patch looks like a real place. */

/** Longitude and latitude of the middle of each sea, then how far it reaches, in radians. */
const SEAS: [number, number, number][] = [
  [-1.0, -0.3, 0.72],
  [0.75, -0.85, 0.55],
  [1.75, 0.35, 0.5],
  [3.0, -0.35, 0.72],
  [-2.2, 0.55, 0.45],
  [0.1, 0.95, 0.3],
]

/** Where mountains rise, in the same form. */
const RANGES: [number, number, number][] = [
  [-0.75, 0.72, 0.42],
  [2.3, 0.2, 0.4],
  [-1.95, -0.25, 0.35],
  [1.3, -0.35, 0.3],
  [-2.9, 0.75, 0.4],
]

const toDirection = (longitude: number, latitude: number): Direction => [
  Math.sin(longitude) * Math.cos(latitude),
  Math.sin(latitude),
  Math.cos(longitude) * Math.cos(latitude),
]

const toSpots = (list: [number, number, number][]) =>
  list.map(([longitude, latitude, reach]) => ({ center: toDirection(longitude, latitude), reach }))

const SEA_SPOTS = toSpots(SEAS)
const RANGE_SPOTS = toSpots(RANGES)

const angleBetween = (a: Direction, b: Direction): number =>
  Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])))

/** Uneven coasts instead of round ones. */
const getWobble = ([x, y, z]: Direction): number =>
  (Math.sin(x * 6.1 + y * 4.3 + 1.3) + Math.sin(y * 7.7 - z * 5.2 + 0.4) + Math.sin(z * 8.3 + x * 3.9 + 2.1)) / 3

/** Lowest in the middle of a sea, higher the further from any of them. The lowest facets become water. */
export const getElevation = (direction: Direction): number =>
  Math.min(...SEA_SPOTS.map(({ center, reach }) => angleBetween(direction, center) - reach)) +
  getWobble(direction) * 0.16

/** 1 in the middle of a mountain range, 0 away from it. */
export const getMountains = (direction: Direction): number =>
  Math.max(0, ...RANGE_SPOTS.map(({ center, reach }) => 1 - angleBetween(direction, center) / reach))

/** Beyond this latitude the ground and the water are covered in ice. */
const ICE_LATITUDE = 1.2

export const isIce = (direction: Direction): boolean =>
  Math.abs(Math.asin(Math.min(1, Math.max(-1, direction[1])))) + getWobble(direction) * 0.1 > ICE_LATITUDE
