import type { Place } from './places'

export type Vector = [number, number, number]

/** Everything the camera needs to know about where it is. */
export interface WorldPose {
  position: Vector
  target: Vector
  /** Progress along the home journey, 0 to 1. It decides what has grown. */
  progress: number
  /** 1 on pages that show the valley through a part of the screen, 0 at home. */
  framed: number
}

/** Where the sets that only this valley has stand, in two rows behind and beside the home journey. */
export const SETS = {
  gardens: { x: -42, z: 0 },
  greatTree: { x: 78, z: 0 },
  greenhouse: { x: -28, z: -80 },
  pond: { x: 12, z: -80 },
  fair: { x: 52, z: -80 },
  windmill: { x: -28, z: -160 },
  village: { x: 12, z: -160 },
  council: { x: 52, z: -160 },
  camp: { x: 92, z: -80 },
  grove: { x: 92, z: -160 },
  gallery: { x: 132, z: -80 },
  yard: { x: 132, z: -160 },
  library: { x: 132, z: 0 },
  podium: { x: 172, z: 0 },
  nursery: { x: 172, z: -80 },
  sorting: { x: 172, z: -160 },
}

interface View {
  x: number
  z: number
  /** 1 is the distance of the fields; less is closer. */
  distance?: number
  /** Raises what the camera looks at, which lowers the ground on screen. */
  lift?: number
}

/** The middle of a set as the camera sees it: what stands tall is right of its origin. */
const facing = (set: { x: number; z: number }, shift = 3): View => ({ x: set.x + shift, z: set.z })

const VIEWS: Record<Exclude<Place, 'home'>, View> = {
  farms: { x: 16, z: 0 },
  gardens: facing(SETS.gardens),
  verticalGardens: facing(SETS.greenhouse),
  finishedPools: facing(SETS.pond, 2.6),
  trade: { ...facing(SETS.pond, 2), lift: -0.9 },
  collectibles: { ...facing(SETS.gallery, 5.4), distance: 1.22 },
  collectiblesFarms: { ...facing(SETS.yard, 5.4), distance: 1.12 },
  market: facing(SETS.fair, 4.5),
  foundation: { ...facing(SETS.grove, 1), distance: 1.2, lift: 0.8 },
  fund: { ...facing(SETS.grove, 2), distance: 1.15 },
  treasury: { ...facing(SETS.sorting, 3.8), distance: 1.05 },
  roadmap: { ...facing(SETS.greatTree, 2), distance: 1.25 },
  treeToken: { ...facing(SETS.nursery, 2.8), distance: 1.1 },
  project: { ...facing(SETS.windmill, 3.2), distance: 1.35, lift: 0.7 },
  council: facing(SETS.council),
  library: { ...facing(SETS.library, 3), distance: 1.1 },
  mailbox: { ...facing(SETS.village, 5), distance: 1.15 },
  teams: { ...facing(SETS.camp, 3.6), distance: 1.1 },
  cabin: { ...facing(SETS.podium, 3.4), distance: 1.1 },
}

/** The shape of window the views were made for. Narrower ones see the same width, and more height. */
const BASE_ASPECT = 1.6
/** In narrow windows the text takes more lines: looking up this much more keeps the ground under it. */
const NARROW_LIFT = 3

/** Away from home the fields stand as they do at the farm stop. */
const FIELDS_GROWN = 0.5

/** The pose of any place but home, whose camera follows the scrollbar. */
export const getPlacePose = (place: Exclude<Place, 'home'>, aspect: number): WorldPose => {
  const { x, z, distance = 1, lift = 0 } = VIEWS[place]
  const up = lift + Math.max(0, BASE_ASPECT / aspect - 1) * NARROW_LIFT
  return {
    position: [x - 1.6 * distance, 1.4 + 3 * distance, z - 2.4 + 23.4 * distance],
    target: [x + 1.2, 1.4 + 1.5 * distance + up, z - 2.4],
    progress: FIELDS_GROWN,
    framed: 1,
  }
}

/** The set a place looks at, if it is one of this valley's own. */
export const getSet = (place: Place | null): keyof typeof SETS | null => {
  if (place === null || place === 'home') return null
  const { x, z } = VIEWS[place]
  const names = Object.keys(SETS) as (keyof typeof SETS)[]
  return names.find((name) => Math.abs(SETS[name].z - z) < 10 && Math.abs(SETS[name].x - x) < 12) ?? null
}
