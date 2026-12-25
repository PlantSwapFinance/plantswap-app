import type { Sack } from './standModel'

/**
 * Everything that moves on the stand, as plain numbers. The scene calls `step`
 * once per frame and draws the result, so React renders only when the numbers
 * of the sale change.
 */

export interface StandTarget {
  /** Where the beam should lean, in radians. */
  tilt: number
  /** The quote is being updated: the beam stays where it is until the new one is there. */
  hold: boolean
  /** What lies on each of the two pans. */
  sacks: Sack[]
  /** Counts the purchases of this visit. A new one sends the coins off; 0 leaves the jars empty. */
  purchase: number
  /** How long the coins of a purchase take. */
  coinSeconds: number
}

export interface StandMotion {
  tilt: number
  speed: number
  /** Where the beam is heading: the last target that was not on hold. */
  aim: number
  /** Seconds since each sack was put on the pan. */
  sackAges: number[]
  /** Seconds since the last purchase, `null` before the first one. */
  coinTime: number | null
}

export interface StandClock {
  /** Read it, do not write to it. The same object for as long as the stand lives. */
  motion: StandMotion
  /** Moves the stand on by one frame. Returns whether anything is still moving. */
  step: (target: StandTarget, frameSeconds: number) => boolean
  /** The still frame of reduced motion: everything where it ends up. */
  settle: (target: StandTarget) => void
}

export const SACK_DROP_SECONDS = 0.32
const SACK_STAGGER_SECONDS = 0.05
/** A damped spring: the beam swings past its place a little and comes to rest. */
const STIFFNESS = 26
const DAMPING = 3.6
const MAX_FRAME_SECONDS = 1 / 20
const STILL = 0.0006

const isSameSack = (a: Sack | undefined, b: Sack | undefined): boolean => a?.kind === b?.kind && a?.fill === b?.fill

export const createStandClock = (): StandClock => {
  const motion: StandMotion = { tilt: 0, speed: 0, aim: 0, sackAges: [], coinTime: null }
  let sacks: Sack[] = []
  let purchase = 0

  const takeSacks = (next: Sack[]) => {
    if (next === sacks) return
    let fresh = 0
    motion.sackAges = next.map((sack, i) => {
      if (isSameSack(sack, sacks[i])) return motion.sackAges[i]
      fresh += 1
      return -(fresh - 1) * SACK_STAGGER_SECONDS
    })
    sacks = next
  }

  const step = (target: StandTarget, frameSeconds: number): boolean => {
    const delta = Math.min(frameSeconds, MAX_FRAME_SECONDS)
    takeSacks(target.sacks)
    motion.sackAges = motion.sackAges.map((age) => Math.min(age + delta, SACK_DROP_SECONDS))

    if (!target.hold) motion.aim = target.tilt
    motion.speed += ((motion.aim - motion.tilt) * STIFFNESS - motion.speed * DAMPING) * delta
    motion.tilt += motion.speed * delta
    const isBeamStill = Math.abs(motion.aim - motion.tilt) < STILL && Math.abs(motion.speed) < STILL * 5
    if (isBeamStill) {
      motion.tilt = motion.aim
      motion.speed = 0
    }

    if (target.purchase !== purchase) {
      purchase = target.purchase
      motion.coinTime = purchase > 0 ? 0 : null
    } else if (motion.coinTime !== null) {
      motion.coinTime = Math.min(motion.coinTime + delta, target.coinSeconds)
    }

    return (
      !isBeamStill ||
      motion.sackAges.some((age) => age < SACK_DROP_SECONDS) ||
      (motion.coinTime !== null && motion.coinTime < target.coinSeconds)
    )
  }

  const settle = (target: StandTarget) => {
    sacks = target.sacks
    purchase = target.purchase
    motion.sackAges = sacks.map(() => SACK_DROP_SECONDS)
    if (!target.hold) motion.aim = target.tilt
    motion.tilt = motion.aim
    motion.speed = 0
    motion.coinTime = purchase > 0 ? target.coinSeconds : null
  }

  return { motion, step, settle }
}

/** How far above its place on the pan a sack still is, from 1 to 0. Below 0 seconds it is not there yet. */
export const getSackLift = (age: number): number => 1 - Math.min(Math.max(age / SACK_DROP_SECONDS, 0), 1) ** 2

const COIN_STAGGER_SECONDS = 0.07
/** Units per second along the counter. */
const ROLL_SPEED = 2.6
const HOP_SECONDS = 0.45
const HOP_HEIGHT = 0.42

export interface CoinPath {
  /** Where the coin comes onto the counter. */
  startX: number
  /** Where it leaves the edge of the counter, in front of its jar. */
  jarX: number
  /** Heights: its middle while it rolls, and once it lies in the jar. */
  rollY: number
  restY: number
  /** Depths: along the edge of the counter, and in the jar. */
  rollZ: number
  restZ: number
  /** Where in the jar it lies, sideways. */
  restX: number
  radius: number
}

const getRollSeconds = ({ startX, jarX }: CoinPath): number => Math.abs(jarX - startX) / ROLL_SPEED

export const getCoinSeconds = (paths: CoinPath[]): number =>
  paths.reduce(
    (longest, path, i) => Math.max(longest, i * COIN_STAGGER_SECONDS + getRollSeconds(path) + HOP_SECONDS),
    0,
  )

export interface CoinPose {
  x: number
  y: number
  z: number
  /** How far it has rolled, in radians. */
  roll: number
  /** 0 stands on its edge, 1 lies flat. */
  lie: number
}

/** Where a coin is, `null` before its turn. It rolls along the counter, hops into its jar and lies down. */
export const getCoinPose = (index: number, time: number, path: CoinPath): CoinPose | null => {
  const age = time - index * COIN_STAGGER_SECONDS
  if (age < 0) return null
  const rollSeconds = getRollSeconds(path)
  const { startX, jarX, rollY, restY, rollZ, restZ, restX, radius } = path
  const rolled = Math.min(age / rollSeconds, 1)
  const x = startX + (jarX - startX) * rolled
  const roll = -(x - startX) / radius
  if (rolled < 1) return { x, y: rollY, z: rollZ, roll, lie: 0 }
  const hop = Math.min((age - rollSeconds) / HOP_SECONDS, 1)
  return {
    x: jarX + (restX - jarX) * hop,
    y: rollY + (restY - rollY) * hop + 4 * HOP_HEIGHT * hop * (1 - hop),
    z: rollZ + (restZ - rollZ) * Math.min(hop * 1.6, 1),
    roll,
    lie: hop,
  }
}
