import { FarmTowerSize } from './types'

/** Distance between two plot centres in a row, in world units. */
export const PLOT_SPACING = 4.8
/** Distance between two rows. More than in a row: from the camera's low angle the front row covers the one behind. */
export const ROW_SPACING = 7
/** Radius of the lawn under a structure. Nothing of a structure stands outside of it. */
export const PLOT_RADIUS = 2.25
/** From the last row to the middle of the scenery behind it. */
export const BACK_STRIP_DEPTH = 6.5
/** From the middle of the landmark to its far side. */
export const LANDMARK_REACH = 5
/** Up to this many plots stand side by side in one row. */
const SINGLE_ROW = 5
const MAX_COLUMNS = 9
/** The scenery needs this much room to either side, however few plots there are. */
const MIN_HALF_WIDTH = 8.6

/** Total value staked (USD) from which a tower counts as medium, then large. */
export const SIZE_THRESHOLDS_USD = [1000, 25000]

export const getTowerSize = (totalStakedUsd: number): FarmTowerSize => {
  if (totalStakedUsd >= SIZE_THRESHOLDS_USD[1]) return 2
  if (totalStakedUsd >= SIZE_THRESHOLDS_USD[0]) return 1
  return 0
}

export interface FarmPlot {
  id: number
  x: number
  z: number
}

export interface FarmLayout {
  /** In the order of the ids given. */
  plots: FarmPlot[]
  rows: number
  /** Half the width of everything the camera has to show. */
  halfWidth: number
  /** The front edge of the first row and the middle of the scenery behind the last. */
  frontZ: number
  backZ: number
  /** The page's landmark (barn, orchard, greenhouses), behind the plots on the right as in the page's header. */
  landmark: { x: number; z: number }
  /** The sign with the numbers, behind the plots on the left. */
  billboard: { x: number; z: number }
}

const getColumns = (count: number): number =>
  count <= SINGLE_ROW
    ? Math.max(1, count)
    : Math.min(MAX_COLUMNS, Math.max(SINGLE_ROW, Math.ceil(Math.sqrt(count * 3))))

/**
 * Places the plots in wide rows, centred on the origin. The camera looks from
 * +z, so the first row is at the front. Every other row is shifted by half a
 * plot: its plots show through the gaps of the row before it.
 *
 * Plots are handed out by ascending id, so a garden keeps its plot when the
 * list is sorted differently.
 */
export const getFarmLayout = (ids: number[]): FarmLayout => {
  const count = ids.length
  const columns = getColumns(count)
  const rows = Math.max(1, Math.ceil(count / columns))

  const rankById = new Map<number, number>()
  ;[...ids].sort((a, b) => a - b).forEach((id, rank) => rankById.set(id, rank))

  // Where each row starts: centred, then moved to the nearest place that puts it in the gaps of the row before it.
  const starts: number[] = []
  for (let row = 0; row < rows; row++) {
    const inRow = Math.min(columns, count - row * columns)
    const centred = -((inRow - 1) / 2) * PLOT_SPACING
    if (row === 0) {
      starts.push(centred - (rows > 1 ? PLOT_SPACING / 4 : 0))
    } else {
      const gap = starts[row - 1] + PLOT_SPACING / 2
      starts.push(gap + Math.round((centred - gap) / PLOT_SPACING) * PLOT_SPACING)
    }
  }

  const plots = ids.map((id) => {
    const rank = rankById.get(id) ?? 0
    const row = Math.floor(rank / columns)
    return {
      id,
      x: starts[row] + (rank % columns) * PLOT_SPACING,
      z: ((rows - 1) / 2 - row) * ROW_SPACING,
    }
  })

  const reach = plots.reduce((widest, { x }) => Math.max(widest, Math.abs(x) + PLOT_RADIUS), 0)
  const halfWidth = Math.max(MIN_HALF_WIDTH, reach)
  const edgeZ = ((rows - 1) / 2) * ROW_SPACING
  const backZ = -edgeZ - BACK_STRIP_DEPTH

  return {
    plots,
    rows,
    halfWidth,
    frontZ: edgeZ + PLOT_RADIUS,
    backZ,
    landmark: { x: halfWidth - LANDMARK_REACH + 1.6, z: backZ },
    billboard: { x: -halfWidth * 0.6, z: backZ + 1.4 },
  }
}
