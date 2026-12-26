import * as THREE from 'three'
import { JOURNEY_END, STOPS, smoothRamp } from './journeyMap'
import type { JourneyState } from './journeyState'
import { FORK, LOGO_FIELD, STORY } from './world'

interface CameraKey {
  /** What the camera is doing, for whoever tunes the path. */
  note: string
  position: [number, number, number]
  target: [number, number, number]
}

/**
 * Control points, one per 0.1 of progress. Open the page with
 * `?journeyDebug=1` to see both curves and the live progress while tuning.
 */
const KEYS: CameraKey[] = [
  { note: '0.0 hero: close on the sprout', position: [0.2, 1.0, 5.4], target: [0, 0.98, 0] },
  { note: '0.1', position: [0.25, 1.1, 5.5], target: [0, 0.98, 0] },
  { note: '0.2', position: [0.4, 1.35, 5.9], target: [0.05, 0.95, 0] },
  { note: '0.3 leaving the hero', position: [1.4, 2.5, 8], target: [1, 0.9, -0.6] },
  { note: '0.4 arriving at the farm', position: [11.6, 4.7, 11], target: [14.6, 1, -2.2] },
  { note: '0.5 the farm', position: [13.6, 4.4, 11.4], target: [16.2, 1.1, -2.4] },
  { note: '0.6 leaving the farm', position: [16.4, 4.8, 11.4], target: [18.4, 1.3, -2.8] },
  { note: '0.7 the coin of the story', position: [23.4, 3.1, 17.4], target: [STORY.x, 1.7, STORY.z] },
  { note: '0.8', position: [24.8, 2.8, 16.8], target: [STORY.x, 1.65, STORY.z] },
  { note: '0.9', position: [26.4, 2.9, 16.8], target: [STORY.x, 1.6, STORY.z] },
  { note: '1.0 it joins the river', position: [28, 4, 17.6], target: [STORY.x + 0.6, 1.9, STORY.z - 1] },
  { note: '1.1 the fork', position: [33, 11.2, 16], target: [FORK.x, 0, -3.1] },
  { note: '1.2', position: [33.4, 11.1, 15.9], target: [FORK.x, 0, -3] },
  { note: '1.3', position: [33.8, 11, 15.8], target: [FORK.x, 0, -2.9] },
  { note: '1.4 the forest', position: [34, 10.8, 15.6], target: [FORK.x, 0, -2.8] },
  { note: '1.5 up and over it', position: [33.6, 22, 5], target: [FORK.x, 0, -20] },
  { note: '1.6 the field', position: [32.6, 32, -20], target: [LOGO_FIELD.x + 1, 0, LOGO_FIELD.z + 1] },
  { note: '1.7', position: [33, 32.6, -23.4], target: [LOGO_FIELD.x + 1, 0, LOGO_FIELD.z] },
  { note: '1.8', position: [33.6, 32.2, -24.4], target: [LOGO_FIELD.x + 1, 0, LOGO_FIELD.z] },
  { note: '1.9', position: [34.2, 31.8, -25], target: [LOGO_FIELD.x + 1, 0, LOGO_FIELD.z] },
  { note: '2.0 the logo', position: [34.8, 31.4, -25.4], target: [LOGO_FIELD.x + 1, 0, LOGO_FIELD.z] },
]

const toCurve = (points: [number, number, number][]) =>
  new THREE.CatmullRomCurve3(
    points.map((point) => new THREE.Vector3(...point)),
    false,
    'centripetal',
  )

export const POSITION_CURVE = toCurve(KEYS.map((key) => key.position))
export const TARGET_CURVE = toCurve(KEYS.map((key) => key.target))

// `getPoint` and not `getPointAt`: control point i must be reached at progress i / 10, whatever the distances.
export const getCameraPosition = (progress: number, target: THREE.Vector3) =>
  POSITION_CURVE.getPoint(progress / JOURNEY_END, target)
export const getCameraTarget = (progress: number, target: THREE.Vector3) =>
  TARGET_CURVE.getPoint(progress / JOURNEY_END, target)

interface HeroView {
  position: THREE.Vector3
  target: THREE.Vector3
}

/** Further back and higher than the path starts, to take in the whole land. */
const PLOT_VIEW: HeroView = {
  position: new THREE.Vector3(0.35, 2.7, 7.5),
  target: new THREE.Vector3(0.05, 0.62, -0.25),
}
/** Closer than the path starts: a seed alone is small. */
const SEED_VIEW: HeroView = { position: new THREE.Vector3(0.15, 1.05, 3.1), target: new THREE.Vector3(0, 0.36, 0) }

/** How much of the crane over the forest is done: from up there the ground is further than the fog of the valley lets see. */
export const getCrane = (progress: number): number => smoothRamp(progress, STOPS.fundEnd, STOPS.fieldStart)

/** Moves the hero's end of the path to what the land has to show. The rest of the path stays as it is. */
export const applyLandView = (
  { progress, landView }: Pick<JourneyState, 'progress' | 'landView'>,
  position: THREE.Vector3,
  target: THREE.Vector3,
) => {
  const hold = 1 - smoothRamp(progress, 0, STOPS.seedEnd)
  if (hold === 0) return
  position.lerp(PLOT_VIEW.position, landView.plot * hold).lerp(SEED_VIEW.position, landView.seed * hold)
  target.lerp(PLOT_VIEW.target, landView.plot * hold).lerp(SEED_VIEW.target, landView.seed * hold)
}

/** A header taller than this one shows more sky, not more ground: the text needs the room. */
const BASE_OPENING = 380
const SKY_SHARE = 0.35
/** Openings that take up more of the canvas than this are a whole screen, not a header. */
const WHOLE_SCREEN = 0.85

/** Pixels the view moves up by, to put its middle in the middle of the part of the canvas that shows. */
export const getOpeningRise = (height: number, openingHeight: number): number => {
  if (openingHeight > height * WHOLE_SCREEN) return 0
  return (height - openingHeight) / 2 - Math.max(0, openingHeight - BASE_OPENING) * SKY_SHARE
}

export const BASE_FOV = 34
/** The shape of window the control points were tuned for. Narrower ones see the same width, and more height. */
const BASE_ASPECT = 1.6

export const getFov = (aspect: number): number => {
  const half = Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2)) * Math.max(1, BASE_ASPECT / aspect)
  return THREE.MathUtils.radToDeg(Math.atan(half) * 2)
}

/** The page's text is on the left, so what the camera looks at is moved to the middle of the free half. */
const MAX_SIDE_SHIFT = 440
export const getSideShift = (width: number): number => Math.min(width * 0.235, MAX_SIDE_SHIFT)
