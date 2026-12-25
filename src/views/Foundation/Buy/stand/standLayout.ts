import type { CoinPlace } from './standModel'
import type { CoinPath } from './standMotion'

/** Where everything stands, in scene units. The stand looks along +z and its middle is at x = 0. */

export type Point = [number, number, number]

/** Top of the counter. */
export const COUNTER_Y = 1.2
export const COUNTER_WIDTH = 5.3
/** The front edge of the counter. */
export const COUNTER_FRONT = 0.85
/** The round sign on the front of the awning. */
export const SIGN = { position: [0, 4.12, COUNTER_FRONT + 0.38] as Point, radius: 0.52, depth: 0.08 }

/** The beam turns around this point. */
export const PIVOT: Point = [0, 3.08, 0.05]
export const BEAM_REACH = 1.3
/** From the end of the beam down to the pan. */
export const CHAIN_LENGTH = 1.12
export const PAN_RADIUS = 0.52

export const CRATE = { width: 1.5, height: 0.42, depth: 0.86, z: 1.62 }
export const CRATE_X = [-1.72, 0, 1.72]
/** The straw the sacks lie on. */
const CRATE_FLOOR = 0.17

/** Size of the sacks, big ones first. A big one is about 0.42 high. */
export const SACK_SCALES = [1, 0.84, 0.68]
export const SACK_HEIGHT = 0.42
const CRATE_COLUMNS = 4
const CRATE_ROWS = 2
const CRATE_LAYER = 0.2

/** Fixed per index, so things look irregular and still are the same every time. */
export const jitter = (index: number, salt: number): number => {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453
  return value - Math.floor(value) - 0.5
}

/** The foot of a sack in its crate. */
export const getCratePlace = (crate: number, index: number): Point => {
  const perLayer = CRATE_COLUMNS * CRATE_ROWS
  const layer = Math.floor(index / perLayer)
  const inLayer = index % perLayer
  // The back row first, so that the front one is what is missing.
  const row = Math.floor(inLayer / CRATE_COLUMNS)
  const column = inLayer % CRATE_COLUMNS
  const x = (column - (CRATE_COLUMNS - 1) / 2) * 0.34 + jitter(index, crate) * 0.05
  const z = (row === 0 ? -0.19 : 0.19) + jitter(index, crate + 3) * 0.04
  return [CRATE_X[crate] + x * (layer === 0 ? 1 : 0.9), CRATE_FLOOR + layer * CRATE_LAYER, CRATE.z + z]
}

const PAN_LAYERS = [
  { count: 5, reach: 0.27, y: 0 },
  { count: 4, reach: 0.2, y: 0.24 },
  { count: 3, reach: 0.12, y: 0.48 },
]

/** The foot of a sack on a pan, seen from the middle of the pan. A few sacks lie close together. */
export const getPanPlace = (index: number, total: number): Point => {
  let first = 0
  for (const { count, reach, y } of PAN_LAYERS) {
    if (index < first + count) {
      const inLayer = Math.min(total - first, count)
      if (inLayer === 1) return [0, y, 0]
      const angle = ((index - first) / inLayer) * Math.PI * 2 + (inLayer === 2 ? 0 : Math.PI / 2)
      const spread = inLayer === 2 ? 0.18 : reach
      return [Math.cos(angle) * spread, y, Math.sin(angle) * spread]
    }
    first += count
  }
  return [0, PAN_LAYERS[2].y, 0]
}

/** The hook a pan hangs from. `side` is -1 for the sale, on the left, and 1 for the market. A positive tilt lowers the left. */
export const getPanHook = (side: number, tilt: number): Point => [
  PIVOT[0] + side * BEAM_REACH * Math.cos(tilt),
  PIVOT[1] + side * BEAM_REACH * Math.sin(tilt),
  PIVOT[2],
]

export const JAR = { radius: 0.17, height: 0.44, z: 0.52 }
export const COIN_RADIUS = 0.075
const COIN_LAYER = 0.036

export const getJarX = (jar: number, jars: number): number => {
  const gap = Math.min(0.44, 1.32 / Math.max(jars, 1))
  return (jar - (jars - 1) / 2) * gap
}

/** Jars get narrower when there are many payees. */
export const getJarScale = (jars: number): number => Math.min(1, 3 / Math.max(jars, 1))

export const getCoinPath = ({ jar, slot }: CoinPlace, jars: number): CoinPath => {
  const x = getJarX(jar, jars)
  const angle = (slot % 3) * ((Math.PI * 2) / 3) + Math.floor(slot / 3) * 0.5
  const reach = 0.075 * getJarScale(jars)
  return {
    startX: -COUNTER_WIDTH / 2 + 0.1,
    jarX: x,
    rollY: COUNTER_Y + COIN_RADIUS,
    restY: COUNTER_Y + 0.035 + Math.floor(slot / 3) * COIN_LAYER,
    rollZ: COUNTER_FRONT - 0.08,
    restZ: JAR.z + Math.sin(angle) * reach,
    restX: x + Math.cos(angle) * reach,
    radius: COIN_RADIUS,
  }
}
