/** Where things stand in the journey's world: x to the right, z towards the camera, the ground at y = 0. */

export const FARM = { x: 16, z: 0 }
export const BARN = { x: 18.4, z: -6.2 }
/** The farm's buildings and hay end here, to the right. */
export const FARM_EDGE_X = 23.4

/** The fork of the river, and where each lane ends. */
export const FORK = { x: 34, z: -6.4 }
export const TREES_LANE_END = { x: 31.3, z: 0.2 }
export const BURN_BASIN = { x: 34, z: 0.9 }
export const CHEST = { x: 36.6, z: 0.7 }

/** Where the coin of the story is swapped and planted: in front of the river, between the farm and the fork. */
export const STORY = { x: 26, z: 5.6 }

/** The field behind the forest that is planted as the logo. `size` is what the logo's own box would be. */
export const LOGO_FIELD = { x: 34, z: -44, size: 19.5, stretch: 1.14 }

export const RIVER_WIDTH = 2.6

/** Rows of crops around the sprout, which stands in one of them at x = 0, z = 0. */
export const FIELD = { minX: -10.4, maxX: 12.6, stepX: 1.3, minZ: -10.5, maxZ: 1.5, stepZ: 1.5 }
