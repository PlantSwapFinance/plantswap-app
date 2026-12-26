/**
 * The PlantSwap mark as geometry: the one place that knows its shape. The
 * leaves of the 3D plants, the field of the home page and the drawn logo all
 * come from here. Traced from public/icon.svg, in its own 512 units with y
 * downwards. Nothing here touches the DOM or three.js.
 */

export type Point = readonly [number, number]
/** Start, two control points, end. */
type Cubic = readonly [Point, Point, Point, Point]

export const LOGO_SIZE = 512
export const LOGO_LINE_WIDTH = 12

export const LOGO_COLORS = { light: '#47b85b', dark: '#399349', line: '#4d2419' }

const line = (from: Point, to: Point): Cubic => [from, from, to, to]

/** One of the two leaves: its edges and middle run from the foot to the tip. */
interface LeafPaths {
  foot: Point
  tip: Point
  /** The edge of the light half. */
  light: readonly Cubic[]
  /** The edge of the dark half. */
  dark: readonly Cubic[]
  /** Where the two halves meet. */
  middle: readonly Cubic[]
  veins: readonly Cubic[]
}

const RIGHT_FOOT: Point = [270.1, 316.7]
const RIGHT_TIP: Point = [457, 135.7]
const LEFT_FOOT: Point = [207.4, 226.2]
const LEFT_TIP: Point = [20.5, 45.2]

export const RIGHT_LEAF: LeafPaths = {
  foot: RIGHT_FOOT,
  tip: RIGHT_TIP,
  light: [[RIGHT_FOOT, RIGHT_FOOT, [242.4, 135.7], RIGHT_TIP]],
  dark: [
    [RIGHT_FOOT, RIGHT_FOOT, [361.7, 313.6], [408.7, 268.3]],
    [[408.7, 268.3], [455.8, 223], RIGHT_TIP, RIGHT_TIP],
  ],
  middle: [
    [RIGHT_FOOT, [310.7, 245.8], [365.5, 197.5], [404.9, 168.3]],
    [[404.9, 168.3], [428, 151.1], RIGHT_TIP, RIGHT_TIP],
  ],
  veins: [line([364.6, 201], [423.1, 196.3]), line([334.6, 229], [328.3, 198.2]), line([305.6, 264], [370, 258.9])],
}

export const LEFT_LEAF: LeafPaths = {
  foot: LEFT_FOOT,
  tip: LEFT_TIP,
  light: [[LEFT_FOOT, LEFT_FOOT, [235.1, 45.2], LEFT_TIP]],
  dark: [
    [LEFT_FOOT, LEFT_FOOT, [115.7, 223.1], [68.7, 177.8]],
    [[68.7, 177.8], [21.7, 132.5], LEFT_TIP, LEFT_TIP],
  ],
  middle: [
    [LEFT_FOOT, [183.4, 160.3], [123.2, 109.6], [77.8, 78.6]],
    [[77.8, 78.6], [61.5, 67.6], LEFT_TIP, LEFT_TIP],
  ],
  veins: [line([117, 107.9], [63, 106.7]), line([156.8, 145.8], [151.3, 107.3]), line([178.5, 172.4], [128.4, 172.2])],
}

/** From the ground to the first vein of the left leaf, then the branch of the right one. */
const STEM: readonly Cubic[] = [
  [
    [238.7, 512],
    [238.8, 509.7],
    [248.2, 340],
    [207.4, 226.2],
  ],
  [
    [207.4, 226.2],
    [184, 161],
    [124.3, 110.9],
    [77.8, 78.7],
  ],
]
const BRANCH: readonly Cubic[] = [
  [[236.2, 375.5], [247, 357], [258, 338], RIGHT_FOOT],
  [RIGHT_FOOT, [312, 244], [367.2, 194.5], [404.9, 168.3]],
]

/** Every line of the logo, each drawn from where it grows. */
export const LOGO_LINES: readonly (readonly Cubic[])[] = [
  STEM,
  BRANCH,
  LEFT_LEAF.light,
  LEFT_LEAF.dark,
  RIGHT_LEAF.light,
  RIGHT_LEAF.dark,
  ...LEFT_LEAF.veins.map((vein) => [vein]),
  ...RIGHT_LEAF.veins.map((vein) => [vein]),
]

const getCubicPoint = ([a, b, c, d]: Cubic, t: number): Point => {
  const s = 1 - t
  const at = (axis: 0 | 1) =>
    s * s * s * a[axis] + 3 * s * s * t * b[axis] + 3 * s * t * t * c[axis] + t * t * t * d[axis]
  return [at(0), at(1)]
}

/** A path as points, `steps` for each of its curves. */
export const flatten = (path: readonly Cubic[], steps = 24): Point[] => [
  path[0][0],
  ...path.flatMap((cubic) => Array.from({ length: steps }, (_, i) => getCubicPoint(cubic, (i + 1) / steps))),
]

const formatPoint = ([x, y]: Point) => `${x} ${y}`

/** A path as the `d` of an SVG path. */
export const toSvgPath = (path: readonly Cubic[]): string =>
  `M${formatPoint(path[0][0])}${path.map(([, b, c, d]) => `C${[b, c, d].map(formatPoint).join(' ')}`).join('')}`

/** The closed shape between two paths that share their ends. */
export const toSvgShape = (there: readonly Cubic[], back: readonly Cubic[]): string => {
  const reversed = [...back].reverse().map(([a, b, c, d]): Cubic => [d, c, b, a])
  return `${toSvgPath([...there, ...reversed])}Z`
}

const isInside = (polygon: readonly Point[], [x, y]: Point): boolean => {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i]
    const [xj, yj] = polygon[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

const toPolygon = (there: readonly Cubic[], back: readonly Cubic[]): Point[] => [
  ...flatten(there),
  ...flatten(back).reverse(),
]
const LIGHT_HALVES = [LEFT_LEAF, RIGHT_LEAF].map(({ light, middle }) => toPolygon(light, middle))
const DARK_HALVES = [LEFT_LEAF, RIGHT_LEAF].map(({ dark, middle }) => toPolygon(dark, middle))

/** What the logo shows at a point between its lines. */
export const getLeafTone = (point: Point): 'light' | 'dark' | null => {
  if (LIGHT_HALVES.some((half) => isInside(half, point))) return 'light'
  if (DARK_HALVES.some((half) => isInside(half, point))) return 'dark'
  return null
}

const LINE_POINTS = LOGO_LINES.map((path) => flatten(path))

const getSegmentDistance = ([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): number => {
  const dx = bx - ax
  const dy = by - ay
  const length = dx * dx + dy * dy
  const t = length === 0 ? 0 : Math.min(Math.max(((x - ax) * dx + (y - ay) * dy) / length, 0), 1)
  return Math.hypot(x - ax - dx * t, y - ay - dy * t)
}

/** How far a point is from the nearest line of the logo. */
export const getLineDistance = (point: Point): number =>
  Math.min(
    ...LINE_POINTS.map((points) =>
      Math.min(...points.slice(1).map((next, i) => getSegmentDistance(point, points[i], next))),
    ),
  )

export interface LogoSpot {
  /** From -0.5 to 0.5, the middle of the logo being 0. y points up. */
  x: number
  y: number
  tone: 'light' | 'dark'
}

/** The middle of the logo as drawn, which is not the middle of its box. */
export const LOGO_CENTER: Point = [240, 278]

export const toUnit = ([x, y]: Point): Point => [(x - LOGO_CENTER[0]) / LOGO_SIZE, (LOGO_CENTER[1] - y) / LOGO_SIZE]

/** Fills the leaves with evenly spaced spots, clear of the lines. `spacing` is in units of the logo. */
export const getLogoSpots = (spacing: number): LogoSpot[] => {
  const spots: LogoSpot[] = []
  const rowHeight = spacing * Math.sqrt(0.75)
  for (let row = 0; row * rowHeight < LOGO_SIZE; row++) {
    for (let x = (row % 2) * (spacing / 2); x < LOGO_SIZE; x += spacing) {
      const point: Point = [x, row * rowHeight]
      const tone = getLeafTone(point)
      if (tone && getLineDistance(point) > LOGO_LINE_WIDTH * 0.85) {
        const [unitX, unitY] = toUnit(point)
        spots.push({ x: unitX, y: unitY, tone })
      }
    }
  }
  return spots
}

/** A leaf of the logo stood upright: its foot at 0, 0 and its tip at 0, 1. The light half is at negative x. */
const toUpright = ({ foot, tip }: LeafPaths, [x, y]: Point): Point => {
  const ax = tip[0] - foot[0]
  const ay = tip[1] - foot[1]
  const length = ax * ax + ay * ay
  const dx = x - foot[0]
  const dy = y - foot[1]
  return [(dx * -ay + dy * ax) / length, (dx * ax + dy * ay) / length]
}

const EDGES = { light: RIGHT_LEAF.light, dark: RIGHT_LEAF.dark }
const uprightEdges = {
  light: flatten(EDGES.light, 48).map((point) => toUpright(RIGHT_LEAF, point)),
  dark: flatten(EDGES.dark, 48).map((point) => toUpright(RIGHT_LEAF, point)),
}

/** How far a half of the leaf reaches from the line between foot and tip, at a share of its length. */
export const getLeafReach = (share: number, half: 'light' | 'dark'): number => {
  const points = uprightEdges[half]
  if (share <= 0 || share >= 1) return 0
  let reach = 0
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1]
    const [bx, by] = points[i]
    if ((ay <= share && by >= share) || (by <= share && ay >= share)) {
      const mix = by === ay ? 0 : (share - ay) / (by - ay)
      reach = Math.max(reach, Math.abs(ax + (bx - ax) * mix))
    }
  }
  return reach
}

/** The veins of the upright leaf, the long middle one first. */
export const LEAF_VEINS: readonly (readonly Point[])[] = [
  flatten([RIGHT_LEAF.middle[0]], 8).map((point) => toUpright(RIGHT_LEAF, point)),
  ...RIGHT_LEAF.veins.map((vein) => [vein[0], vein[3]].map((point) => toUpright(RIGHT_LEAF, point))),
]
