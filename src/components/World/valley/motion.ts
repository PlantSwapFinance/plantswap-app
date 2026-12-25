/** Plain maths for what moves in the valley. Everything is a function of time, so nothing has to be remembered. */

/** 0 to 1 over and over, every `period` seconds. */
export const cycle = (time: number, period: number, offset = 0): number => {
  const turn = (time / period + offset) % 1
  return turn < 0 ? turn + 1 : turn
}

/** The height of a jump that takes the first `share` of a cycle. */
export const hop = (turn: number, height: number, share = 1): number => {
  const inAir = turn / share
  return inAir < 1 ? height * 4 * inAir * (1 - inAir) : 0
}

/** Grows from 0 to 1 at the start of a cycle and shrinks back at its end. `edge` is the share each takes. */
export const inAndOut = (turn: number, edge = 0.12): number => {
  const amount = Math.max(0, Math.min(1, turn / edge, (1 - turn) / edge))
  return amount * amount * (3 - 2 * amount)
}

/** A steady number between 0 and 1 for each index. */
export const scatter = (index: number, salt = 0): number => {
  const value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453
  return value - Math.floor(value)
}

export interface LoopSpot {
  x: number
  z: number
  /** Rotation around y of something that faces +x and drives forward. */
  yaw: number
}

/** A field's two long sides, joined by half circles. `half` is half the length of a side. */
export const LOOP = { half: 3.2, radius: 1.5 }
const SIDE = LOOP.half * 2
const BEND = Math.PI * LOOP.radius
export const LOOP_LENGTH = 2 * (SIDE + BEND)

/** Where one is after `distance` along the loop: right along the front, then left along the back. */
export const getLoopSpot = (distance: number): LoopSpot => {
  const { half, radius } = LOOP
  let d = distance % LOOP_LENGTH
  if (d < 0) d += LOOP_LENGTH
  if (d < SIDE) return { x: d - half, z: radius, yaw: 0 }
  d -= SIDE
  if (d < BEND) {
    const angle = d / radius
    return { x: half + Math.sin(angle) * radius, z: Math.cos(angle) * radius, yaw: angle }
  }
  d -= BEND
  if (d < SIDE) return { x: half - d, z: -radius, yaw: Math.PI }
  const angle = (d - SIDE) / radius
  return { x: -half - Math.sin(angle) * radius, z: -Math.cos(angle) * radius, yaw: Math.PI + angle }
}
