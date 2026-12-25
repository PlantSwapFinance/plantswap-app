import type { Direction } from './patches'

/** How the planet is turned: `yaw` around its axis, `pitch` towards or away from the visitor. */
export interface Turn {
  yaw: number
  pitch: number
}

/** The planet never tips over far enough to be seen from a pole. */
export const MAX_PITCH = 0.9

export const clampPitch = (pitch: number): number => Math.min(MAX_PITCH, Math.max(-MAX_PITCH, pitch))

/** The turn that brings `direction` to the front, the short way round from `from`. */
export const getTurnTo = (direction: Direction, from: Turn): Turn => {
  const [x, y, z] = direction
  const difference = -Math.atan2(x, z) - from.yaw
  const shortest = difference - Math.round(difference / (2 * Math.PI)) * 2 * Math.PI
  return { yaw: from.yaw + shortest, pitch: clampPitch(Math.asin(y)) }
}
