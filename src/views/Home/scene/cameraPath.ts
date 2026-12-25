import * as THREE from 'three'
import { STOPS, smoothRamp } from './journeyMap'
import type { JourneyState } from './journeyState'
import { FORK } from './world'

interface CameraKey {
  /** What the camera is doing, for whoever tunes the path. */
  note: string
  position: [number, number, number]
  target: [number, number, number]
}

/**
 * Control points, one per tenth of the journey. Open the page with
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
  { note: '0.7 the fork comes into view', position: [30, 11, 15.6], target: [33, 0.2, -3.2] },
  { note: '0.8', position: [33, 11.2, 16], target: [FORK.x, 0, -3.1] },
  { note: '0.9', position: [33.8, 11, 15.8], target: [FORK.x, 0, -2.9] },
  { note: '1.0 the forest', position: [34, 10.8, 15.6], target: [FORK.x, 0, -2.8] },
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
export const getCameraPosition = (progress: number, target: THREE.Vector3) => POSITION_CURVE.getPoint(progress, target)
export const getCameraTarget = (progress: number, target: THREE.Vector3) => TARGET_CURVE.getPoint(progress, target)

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

/** The fields as the header of the Farms page shows them: a wide and low strip, with the page's text on the left. */
const FARMS_VIEW: HeroView = {
  position: new THREE.Vector3(14.4, 4.4, 21),
  target: new THREE.Vector3(17.2, 2.9, -2.4),
}

/** The shape of window the control points were tuned for. Narrower ones see the same width, and more height. */
const BASE_ASPECT = 1.6

/** In narrow windows the text takes more lines: looking up this much more keeps the crops under it. */
const NARROW_LIFT = 3

/** Blends the page's framing in, from 0 to 1. */
export const applyFarmsView = (share: number, aspect: number, position: THREE.Vector3, target: THREE.Vector3) => {
  const lift = Math.max(0, BASE_ASPECT / aspect - 1) * NARROW_LIFT
  position.lerp(FARMS_VIEW.position, share)
  target.lerp(FARMS_VIEW.target, share)
  target.setY(target.y + lift * share)
}

/** Pixels the view moves up by, to put its middle in the middle of the part of the canvas that shows. */
export const getFarmsRise = (height: number, openingHeight: number): number => Math.max(0, (height - openingHeight) / 2)

export const BASE_FOV = 34

export const getFov = (aspect: number): number => {
  const half = Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2)) * Math.max(1, BASE_ASPECT / aspect)
  return THREE.MathUtils.radToDeg(Math.atan(half) * 2)
}

/** The page's text is on the left, so what the camera looks at is moved to the middle of the free half. */
const MAX_SIDE_SHIFT = 440
export const getSideShift = (width: number): number => Math.min(width * 0.235, MAX_SIDE_SHIFT)
