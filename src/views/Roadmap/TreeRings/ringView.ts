import type { Ring } from './ringLayout'
import type { TreePlan } from './types'

/**
 * Where the camera is for each part of the text. The text decides: every
 * heading and entry is a stop, and scrolling from one to the next moves the
 * camera the same way. Nothing here touches the DOM or three.js.
 */

export interface RingView {
  /** Turn of the trunk that brings this angle to the front. */
  angle: number
  /** What the camera looks at, from the centre outward. */
  radius: number
  /** From the camera to what it looks at. */
  distance: number
  /** Of the camera above the cut, in radians. */
  elevation: number
  /** Index of the ring in view, which stands out of the wood. The bark comes after the last ring. */
  ring: number
  /** How many rings the tree has grown. The later ones are pale and bare until the text gets there. */
  grown: number
  /** Index of the planned entry in view, far from all of them when negative. */
  plan: number
}

export interface TreeStop {
  id: string
  view: RingView
}

export const START_STOP = 'start'
export const PLANNED_STOP = 'planned'
export const WHOLE_TREE_STOP = 'whole-tree'
export const getRingStop = (year: number): string => `ring-${year}`

export const BARK_WIDTH = 0.6
/** Far enough from every index that no ring or plate reacts. */
const NONE = -2

/**
 * Distances and radii are shares of the trunk, bark included. The visitor
 * always sees the tree and not a close-up of it: the camera only leans in,
 * and what is being read stands out by itself.
 */
const WHOLE = { distance: 3.3, elevation: 1.05 }
const READING = { distance: 2.75, elevation: 0.92 }
/** How far towards the place being read the camera leans, from the centre. */
const LEAN = 0.45

const TURN = Math.PI * 2

/** Middle of the bark plate of a planned entry. The plates share the turn evenly: a plan has no date. */
export const getPlateAngle = (index: number, count: number): number => ((index + 0.5) / count) * TURN

/** The same direction as `angle`, at most half a turn from `from`, so the trunk never spins the long way round. */
export const getNearestAngle = (from: number, angle: number): number =>
  from + Math.atan2(Math.sin(angle - from), Math.cos(angle - from))

/** One stop per heading and entry, in the order of the text. */
export const getStops = (rings: Ring[], plans: TreePlan[]): TreeStop[] => {
  const stops: TreeStop[] = []
  const trunkRadius = rings[rings.length - 1].outerRadius
  let angle = rings[0].marks[0]?.angle ?? 0
  const add = (id: string, view: Omit<RingView, 'angle'>, towards = angle) => {
    angle = getNearestAngle(angle, towards)
    stops.push({ id, view: { ...view, angle } })
  }

  const reach = trunkRadius + BARK_WIDTH
  const whole = { distance: WHOLE.distance * reach, elevation: WHOLE.elevation, radius: 0, grown: rings.length }
  const reading = { distance: READING.distance * reach, elevation: READING.elevation }

  add(START_STOP, { ...whole, ring: NONE, plan: NONE })
  rings.forEach(({ year, innerRadius, outerRadius, marks }, ring) => {
    const radius = ((innerRadius + outerRadius) / 2) * LEAN
    const view = { ...reading, radius, ring, grown: ring + 1, plan: NONE }
    add(getRingStop(year), view, marks[0]?.angle)
    marks.forEach((mark) => add(mark.record.id, view, mark.angle))
  })
  const bark = { ...reading, radius: reach * LEAN, ring: rings.length, grown: rings.length }
  add(PLANNED_STOP, { ...bark, plan: NONE }, plans.length ? getPlateAngle(0, plans.length) : undefined)
  plans.forEach(({ id }, plan) => add(id, { ...bark, plan }, getPlateAngle(plan, plans.length)))
  add(WHOLE_TREE_STOP, { ...whole, ring: rings.length + 1, plan: plans.length + 1 })
  return stops
}

/**
 * How far along the stops the text is, as a decimal index. `positions` are
 * the middles of the stops on the page, top to bottom, and `focus` is the
 * height at which the visitor reads.
 */
export const getStopProgress = (positions: number[], focus: number): number => {
  const next = positions.findIndex((position) => position > focus)
  if (next === 0) return 0
  if (next < 0) return Math.max(positions.length - 1, 0)
  const from = positions[next - 1]
  return next - 1 + (focus - from) / (positions[next] - from)
}

const mix = (from: number, to: number, share: number) => from + (to - from) * share

/** Share of the way to the next stop, on both ends, in which the camera rests. */
const REST = 0.25

/** Holds the view while an entry is being read, and moves softly between two of them. */
export const getViewAt = (stops: TreeStop[], progress: number): RingView => {
  const index = Math.min(Math.max(Math.floor(progress), 0), stops.length - 1)
  const from = stops[index].view
  const to = stops[Math.min(index + 1, stops.length - 1)].view
  const linear = Math.min(Math.max((progress - index - REST) / (1 - 2 * REST), 0), 1)
  const share = linear * linear * (3 - 2 * linear)
  return {
    angle: mix(from.angle, to.angle, share),
    radius: mix(from.radius, to.radius, share),
    distance: mix(from.distance, to.distance, share),
    elevation: mix(from.elevation, to.elevation, share),
    ring: mix(from.ring, to.ring, share),
    grown: mix(from.grown, to.grown, share),
    plan: mix(from.plan, to.plan, share),
  }
}

/** 1 when `value` is on `index`, down to 0 one step away. */
export const getCloseness = (value: number, index: number): number => Math.max(0, 1 - Math.abs(value - index))
