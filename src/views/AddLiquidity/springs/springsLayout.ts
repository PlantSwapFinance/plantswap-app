/** Where things stand around the pond. No three.js here: the page places its controls with these numbers too. */

/** The island is wider than the one of the swap page, to leave room for the springs. */
export const SPRINGS_ISLAND = 3.15

export const CAMERA = { position: [0, 6.1, 9.9] as [number, number, number], fov: 30, near: 0.1, far: 40 }
/** Moves the whole scene down, so the tops of the gates fit. */
export const SCENE_Y = -0.4
export const STAGE_ASPECT = 1.1

/** The first token's spring is at the back on the left, the second one's on the right. */
export const SPRING_ANGLES: [number, number] = [Math.PI + 0.56, -0.56]
/** Distance of the gates from the middle of the pond. */
export const GATE_REACH = 2.5
/** Height of a gate's middle when it is shut, and how much higher it is when it is all the way up. */
export const GATE_HEIGHT = 0.52
export const GATE_LIFT = 1.05

export const getSpringPlace = (index: number, reach: number): [number, number] => [
  Math.cos(SPRING_ANGLES[index]) * reach,
  Math.sin(SPRING_ANGLES[index]) * reach,
]

/** Where a point of the scene shows on the stage, as parts of its width and height. The camera looks at the origin. */
export const projectToStage = ([x, y, z]: [number, number, number]): { left: number; top: number } => {
  const [, cameraY, cameraZ] = CAMERA.position
  const length = Math.hypot(cameraY, cameraZ)
  const [sin, cos] = [cameraY / length, cameraZ / length]
  const depth = length - (y * sin + z * cos)
  const up = y * cos - z * sin
  const half = Math.tan((CAMERA.fov * Math.PI) / 360) * depth
  return { left: 0.5 + x / (half * STAGE_ASPECT) / 2, top: 0.5 - up / half / 2 }
}
