/** Plain maths for the farm view's camera, kept free of three.js so it can be tested on its own. */

export type Point = readonly [number, number, number]

export interface CameraFit {
  /** Every one of these has to be in the picture. */
  points: Point[]
  /** What the camera looks at. */
  target: Point
  /** The angle around the farm and above the ground, in radians. */
  yaw: number
  pitch: number
  /** Tangents of the angles from the middle of the picture to where the points have to stay within. */
  side: number
  top: number
  bottom: number
}

export interface CameraAxes {
  right: Point
  up: Point
  /** From the target to the camera. */
  back: Point
}

export const getCameraAxes = (yaw: number, pitch: number): CameraAxes => {
  const [sinYaw, cosYaw] = [Math.sin(yaw), Math.cos(yaw)]
  const [sinPitch, cosPitch] = [Math.sin(pitch), Math.cos(pitch)]
  return {
    right: [cosYaw, 0, -sinYaw],
    up: [-sinYaw * sinPitch, cosPitch, -cosYaw * sinPitch],
    back: [sinYaw * cosPitch, sinPitch, cosYaw * cosPitch],
  }
}

const dot = (a: Point, b: Point): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** The shortest distance from the target at which every point is in the picture. */
export const getFitDistance = ({ points, target, yaw, pitch, side, top, bottom }: CameraFit): number => {
  const { right, up, back } = getCameraAxes(yaw, pitch)
  return points.reduce((distance, point) => {
    const offset: Point = [point[0] - target[0], point[1] - target[1], point[2] - target[2]]
    const above = dot(offset, up)
    const needed = Math.max(Math.abs(dot(offset, right)) / side, above / top, -above / bottom)
    return Math.max(distance, needed + dot(offset, back))
  }, 0)
}

/**
 * How far the target has to rise for the farm to stand `share` of the free
 * space below it lower in the picture: 0 leaves it, 1 puts it at the bottom.
 */
export const getSink = ({ points, target, yaw, pitch, bottom }: CameraFit, distance: number, share: number): number => {
  const { up, back } = getCameraAxes(yaw, pitch)
  const lowest = points.reduce((low, point) => {
    const offset: Point = [point[0] - target[0], point[1] - target[1], point[2] - target[2]]
    return Math.max(low, -dot(offset, up) / (distance - dot(offset, back)))
  }, 0)
  return Math.max(0, bottom - lowest) * distance * share
}
