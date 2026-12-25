import type { TreeRecord } from './types'

/**
 * Turns dated records into the rings of a tree. Nothing here touches the DOM
 * or three.js. Lengths are in scene units, angles in radians: a year is one
 * full turn, starting on January 1.
 */

const TURN = Math.PI * 2

/** The pith, inside the first ring. */
export const PITH_RADIUS = 0.35
/** Width of a ring with nothing on it: thin, but always there. */
export const RING_BASE_WIDTH = 0.34
/** Room each mark gets on its ring. */
const MARK_SPACING = 0.46

/**
 * The one rule for how wide a ring is: a thin base, plus as much again times
 * the square root of the number of records of that year. One record doubles a
 * ring, four triple it, and no year can push the others out of sight.
 */
export const getRingWidth = (recordCount: number): number => RING_BASE_WIDTH * (1 + Math.sqrt(recordCount))

export interface RingMark {
  record: TreeRecord
  /** Close to the date of the record. Records of the same days are moved apart just enough to tell them apart. */
  angle: number
  radius: number
}

/**
 * - `recorded`: the ring has records.
 * - `empty`: every source was read, and none has anything for this year.
 * - `unknown`: nothing was found, but a source is missing, so the year may not be empty.
 */
export type RingStatus = 'recorded' | 'empty' | 'unknown'

export interface Ring {
  year: number
  status: RingStatus
  innerRadius: number
  outerRadius: number
  /** By date. */
  marks: RingMark[]
}

export const getYear = (date: string): number => new Date(date).getUTCFullYear()

/** The angle of a date in its year. A date known only by month or year sits in the middle of it. */
export const getDateAngle = (date: string): number => {
  const start = new Date(date)
  const year = start.getUTCFullYear()
  const yearStart = Date.UTC(year, 0)
  const yearEnd = Date.UTC(year + 1, 0)
  let time = start.getTime()
  if (date.length === 4) time = (yearStart + yearEnd) / 2
  else if (date.length === 7) time = (time + Date.UTC(year, start.getUTCMonth() + 1)) / 2
  return ((time - yearStart) / (yearEnd - yearStart)) * TURN
}

/**
 * Moves sorted angles apart until they are `gap` from each other, each as
 * little as possible, and keeps them within one turn. When they cannot all
 * have `gap`, they share the turn evenly.
 */
export const spreadAngles = (angles: number[], gap: number): number[] => {
  const step = Math.min(gap, TURN / Math.max(angles.length, 1))
  // Without the steps, "at least a step apart" becomes "never decreasing": average every run that decreases.
  const runs: { sum: number; count: number }[] = []
  angles.forEach((angle, i) => {
    let run = { sum: angle - i * step, count: 1 }
    let previous = runs[runs.length - 1]
    while (previous && previous.sum / previous.count > run.sum / run.count) {
      runs.pop()
      run = { sum: previous.sum + run.sum, count: previous.count + run.count }
      previous = runs[runs.length - 1]
    }
    runs.push(run)
  })
  const last = TURN - angles.length * step
  return runs
    .flatMap(({ sum, count }) => new Array<number>(count).fill(Math.min(Math.max(sum / count, 0), last)))
    .map((angle, i) => angle + i * step)
}

const layMarks = (records: TreeRecord[], innerRadius: number, width: number): RingMark[] => {
  const sorted = records
    .map((record) => ({ record, angle: getDateAngle(record.date) }))
    .sort((a, b) => a.angle - b.angle)
  // Neighbours take turns on the lanes of a wide ring, so more of them fit near their date.
  const lanes = Math.max(1, Math.floor(width / MARK_SPACING))
  const gap = MARK_SPACING / (lanes * (innerRadius + width / 2))
  const angles = spreadAngles(
    sorted.map(({ angle }) => angle),
    gap,
  )
  return sorted.map(({ record }, i) => ({
    record,
    angle: angles[i],
    radius: innerRadius + (width * ((i % lanes) + 0.5)) / lanes,
  }))
}

/**
 * One ring per year, from the first record to `currentYear`, whether or not
 * anything happened. `complete` is false while a source of records is missing.
 */
export const growRings = (records: TreeRecord[], currentYear: number, complete: boolean): Ring[] => {
  const byYear = new Map<number, TreeRecord[]>()
  records.forEach((record) => {
    const year = getYear(record.date)
    byYear.set(year, [...(byYear.get(year) ?? []), record])
  })
  const firstYear = Math.min(currentYear, ...byYear.keys())
  const lastYear = Math.max(currentYear, ...byYear.keys())

  const rings: Ring[] = []
  let radius = PITH_RADIUS
  for (let year = firstYear; year <= lastYear; year++) {
    const ofYear = byYear.get(year) ?? []
    const width = getRingWidth(ofYear.length)
    let status: RingStatus = 'recorded'
    if (!ofYear.length) status = complete ? 'empty' : 'unknown'
    rings.push({
      year,
      status,
      innerRadius: radius,
      outerRadius: radius + width,
      marks: layMarks(ofYear, radius, width),
    })
    radius += width
  }
  return rings
}

/** Tree trunks are not round: multiplies a radius, the same way for every ring. */
export const getOutline = (angle: number): number =>
  1 + 0.03 * Math.sin(2 * angle + 1) + 0.02 * Math.sin(3 * angle + 4) + 0.012 * Math.sin(7 * angle + 2)

/** A point on the cut, seen from above. Angle 0 is on the +z axis. */
export const getPoint = (radius: number, angle: number): { x: number; z: number } => {
  const reach = radius * getOutline(angle)
  return { x: reach * Math.sin(angle), z: reach * Math.cos(angle) }
}
