/** Where crops stand on the land, in the world of the journey. The plant of the hero is at 0, 0. */

export interface LandSpot {
  x: number
  z: number
  yaw: number
}

/** The soil of the land. The rows of the field leave it free. */
export const LAND = { minX: -2.35, maxX: 2.35, minZ: -2.75, maxZ: 1.75 }

/** Half the width a full-grown crop takes. */
export const CROP_RADIUS = 0.36

/**
 * In the order they are given out: beside the plant first, then in front of
 * it, then behind. The far left comes last, as the page's text covers it.
 * There is one for every farm, garden and vertical garden.
 */
export const LAND_SPOTS: LandSpot[] = (
  [
    [0.95, 0.35],
    [-0.95, 0.35],
    [0.5, 1.25],
    [-0.5, 1.25],
    [1.4, 1.2],
    [1.85, 0.3],
    [0.85, -0.65],
    [-0.85, -0.65],
    [1.75, -0.65],
    [0.5, -1.5],
    [-0.5, -1.5],
    [1.4, -1.55],
    [-1.4, -1.55],
    [0.95, -2.35],
    [-0.95, -2.35],
    [1.85, -2.35],
    [-1.85, -2.35],
    [-1.75, -0.65],
    [-1.4, 1.2],
    [-1.85, 0.3],
  ] as const
).map(([x, z], i) => ({ x, z, yaw: Math.sin(i * 12.9) * 0.6 }))
