import type { Reaction } from './pondModel'

/**
 * Everything that moves in the pond, as plain numbers. The scene calls `step`
 * once per frame and draws the result, so React renders only when the trade
 * changes.
 */

/** What the page asks the pond to show. */
export interface PondTarget {
  radius: number
  /** 0 hides the coin. */
  coinRadius: number
  /** Names the trade: a new value drops the coin. `null` when there is no trade. */
  dropKey: string | null
  /** How the water takes the coin, once it lands. */
  reaction: Reaction
  /** Water in the pond while there is no trade, 0 to 1. */
  restLevel: number
}

export interface Wave {
  age: number
  height: number
}

export interface PondMotion {
  radius: number
  coinRadius: number
  level: number
  /** The coin on its way: 1 hangs above the pond, 0 touches the water, below 0 is under it. */
  coinHeight: number
  /** Turns the coin has made in this drop. */
  coinTurn: number
  waves: Wave[]
  splash: { age: number; speed: number; drops: number } | null
  key: string | null
  /** Seconds left before a new trade drops, so typing a number drops it once. */
  wait: number | null
  /** Seconds since the coin let go. */
  dropTime: number | null
  /** The level the last coin left behind. `null` before the first one lands. */
  landedLevel: number | null
}

/** The coin waits until the visitor has stopped typing for this long. */
export const SETTLE_SECONDS = 0.35
export const FALL_SECONDS = 0.4
export const SINK_SECONDS = 0.2
export const RISE_SECONDS = 0.6
const DROP_SECONDS = FALL_SECONDS + SINK_SECONDS + RISE_SECONDS
export const WAVE_SECONDS = 2.8
export const SPLASH_SECONDS = 1.6
const MAX_WAVES = 3
const SINK_DEPTH = -0.3
/** An idle canvas skips frames; do not let the first one after a pause jump. */
export const MAX_FRAME_SECONDS = 1 / 20
/** Differences smaller than this do not show. */
const STILL = 0.002

const createState = (target: PondTarget): PondMotion => ({
  radius: target.radius,
  coinRadius: 0,
  level: target.restLevel,
  coinHeight: 1,
  coinTurn: 0,
  waves: [],
  splash: null,
  key: null,
  wait: null,
  dropTime: null,
  landedLevel: null,
})

/** Moves a number towards another one, and lands on it. */
export const approach = (current: number, wanted: number, speed: number, delta: number): number => {
  const next = wanted + (current - wanted) * Math.exp(-speed * delta)
  return Math.abs(next - wanted) < STILL ? wanted : next
}

const getCoinHeight = (time: number): number => {
  if (time < FALL_SECONDS) return 1 - (time / FALL_SECONDS) ** 2
  if (time < FALL_SECONDS + SINK_SECONDS) {
    return SINK_DEPTH * Math.sin(((time - FALL_SECONDS) / SINK_SECONDS) * (Math.PI / 2))
  }
  const rise = Math.min((time - FALL_SECONDS - SINK_SECONDS) / RISE_SECONDS, 1)
  return SINK_DEPTH + (1 - SINK_DEPTH) * (1 - (1 - rise) ** 3)
}

/** The age at which a ring of waves is halfway to the shore, for a still picture. */
const STILL_WAVE_AGE = 0.45

export interface PondClock {
  /** Read it, do not write to it. The same object for as long as the pond lives. */
  motion: PondMotion
  /** Moves the pond on by one frame. Returns whether anything is still moving. */
  step: (target: PondTarget, frameSeconds: number) => boolean
  /** The still frame of reduced motion: the coin hangs over the water it would leave behind. */
  settle: (target: PondTarget) => void
}

export const createPondClock = (initial: PondTarget): PondClock => {
  const motion = createState(initial)

  const land = ({ reaction }: PondTarget) => {
    motion.landedLevel = reaction.level
    motion.waves = [{ age: 0, height: reaction.wave }, ...motion.waves].slice(0, MAX_WAVES)
    motion.splash = reaction.drops > 0 ? { age: 0, speed: reaction.splash, drops: reaction.drops } : null
  }

  const hangCoin = () => {
    motion.dropTime = null
    motion.coinHeight = 1
    motion.coinTurn = 0
  }

  const takeKey = ({ dropKey }: PondTarget) => {
    if (dropKey === motion.key) return
    motion.key = dropKey
    motion.wait = dropKey === null ? null : SETTLE_SECONDS
    if (dropKey === null) {
      motion.landedLevel = null
      hangCoin()
    }
  }

  const step = (target: PondTarget, frameSeconds: number): boolean => {
    const delta = Math.min(frameSeconds, MAX_FRAME_SECONDS)
    takeKey(target)

    motion.waves = motion.waves
      .map(({ age, height }) => ({ age: age + delta, height }))
      .filter(({ age }) => age < WAVE_SECONDS)
    if (motion.splash) {
      const age = motion.splash.age + delta
      motion.splash = age < SPLASH_SECONDS ? { ...motion.splash, age } : null
    }

    if (motion.wait !== null) {
      motion.wait = Math.max(motion.wait - delta, 0)
      // A coin that is still on its way finishes first.
      if (motion.wait === 0 && motion.dropTime === null) {
        motion.wait = null
        motion.dropTime = 0
      }
    }
    if (motion.dropTime !== null) {
      const before = motion.dropTime
      const time = before + delta
      motion.dropTime = time
      motion.coinHeight = getCoinHeight(time)
      motion.coinTurn = 1 - (1 - Math.min(time / DROP_SECONDS, 1)) ** 2
      if (before < FALL_SECONDS && time >= FALL_SECONDS) land(target)
      if (time >= DROP_SECONDS) hangCoin()
    }

    // The water keeps its level until the coin lands.
    const level = target.dropKey === null ? target.restLevel : (motion.landedLevel ?? 1)
    motion.radius = approach(motion.radius, target.radius, 5, delta)
    motion.coinRadius = approach(motion.coinRadius, target.coinRadius, 10, delta)
    motion.level = approach(motion.level, level, 2.5, delta)

    return (
      motion.wait !== null ||
      motion.dropTime !== null ||
      motion.waves.length > 0 ||
      motion.splash !== null ||
      motion.radius !== target.radius ||
      motion.coinRadius !== target.coinRadius ||
      motion.level !== level
    )
  }

  const settle = (target: PondTarget) => {
    const hasTrade = target.dropKey !== null
    Object.assign(motion, createState(target), {
      coinRadius: target.coinRadius,
      level: hasTrade ? target.reaction.level : target.restLevel,
      key: target.dropKey,
      landedLevel: hasTrade ? target.reaction.level : null,
      waves: hasTrade ? [{ age: STILL_WAVE_AGE, height: target.reaction.wave }] : [],
    })
  }

  return { motion, step, settle }
}

const WAVE_SPEED = 1.15
const WAVE_WIDTH = 0.42
const WAVE_FREQUENCY = 13
const WAVE_FADE = 1.3

/** The same wave as `getWaveHeight`, for the water's vertex shader. x is the age, y the height. */
export const WAVE_GLSL = /* glsl */ `
  float waveHeight(vec2 wave, float distance) {
    float offset = distance - wave.x * ${WAVE_SPEED.toFixed(3)};
    float packet = exp(-pow(offset / ${WAVE_WIDTH.toFixed(3)}, 2.0) - wave.x * ${WAVE_FADE.toFixed(3)});
    return wave.y * packet * cos(offset * ${WAVE_FREQUENCY.toFixed(3)});
  }
`

/** Height of the water, `distance` away from where the coins land. */
export const getWaveHeight = (waves: Wave[], distance: number): number =>
  waves.reduce((sum, { age, height }) => {
    const offset = distance - age * WAVE_SPEED
    const packet = Math.exp(-((offset / WAVE_WIDTH) ** 2) - age * WAVE_FADE)
    return sum + height * packet * Math.cos(offset * WAVE_FREQUENCY)
  }, 0)

const GRAVITY = 5.6
/** Turns between two drops that spread them evenly. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

/** Where a drop of a splash is, compared to the point the coin hit. `y` is below 0 once it fell back. */
export const getDropPosition = (
  index: number,
  { age, speed }: { age: number; speed: number },
  coinRadius: number,
): [number, number, number] => {
  const angle = index * GOLDEN_ANGLE
  // Fixed per drop, so a splash looks irregular and still plays the same every time.
  const lift = 0.62 + 0.38 * Math.abs(Math.sin(index * 12.9898))
  const spread = 0.16 + 0.2 * Math.abs(Math.sin(index * 78.233))
  const reach = coinRadius * 0.7 + speed * spread * age
  return [Math.cos(angle) * reach, speed * lift * age - (GRAVITY / 2) * age * age, Math.sin(angle) * reach]
}
