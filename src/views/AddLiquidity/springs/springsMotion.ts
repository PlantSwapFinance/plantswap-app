import type { Reaction } from 'components/Pond/pondModel'
import { PondMotion, PondTarget, createPondClock } from 'components/Pond/pondMotion'

/**
 * Everything that moves around the two springs, as plain numbers. The coin, the waves and the splash
 * are those of the swap pond; this adds the gates, the water they let in and the test that plays the
 * same trade twice.
 */

export interface SampleTest {
  /** A new value starts the test. */
  key: string
  coinRadius: number
  /** `null` when there was no pool before the deposit. */
  before: Reaction | null
  after: Reaction
  /** The pond without the deposit. */
  levelBefore: number
}

/** What the page asks the scene to show. */
export interface SpringsTarget {
  radius: number
  /** How far the gates are up, 0 to 1. */
  openings: [number, number]
  level: number
  /** The level holding both tokens would be worth. The mark only shows while `ratio` is not 1. */
  markLevel: number
  openLilies: number
  /** Part of the water that is the first token. */
  split: number
  /** The first token's price as a multiple of today's. */
  ratio: number
  test: SampleTest | null
}

export type TestPhase = 'before' | 'after' | null

export interface SpringsMotion {
  pond: PondMotion
  openings: [number, number]
  level: number
  markLevel: number
  /** 0 hides the mark, 1 shows it. */
  mark: number
  openLilies: number
  split: number
  /** Where the sun stands: -1 over the first token, 1 over the second, 0 when the price is today's. */
  sun: number
  /** Seconds the streams have run. */
  flow: number
  phase: TestPhase
}

/** Water runs for this long after something changed, then the picture rests. */
const FLOW_SECONDS = 2.5
const FLOW_EASE_SECONDS = 1
/** The pond gets this long to drain or fill before a coin drops into it. */
const LEAD_SECONDS = 0.8
const PHASE_SECONDS = { before: 3.4, after: 3.8 }
const MAX_FRAME_SECONDS = 1 / 20
const STILL = 0.002
const NO_REACTION: Reaction = { wave: 0, drops: 0, splash: 0, level: 1 }

const approach = (current: number, wanted: number, speed: number, delta: number): number => {
  const next = wanted + (current - wanted) * Math.exp(-speed * delta)
  return Math.abs(next - wanted) < STILL ? wanted : next
}

const getSun = (ratio: number): number => {
  if (ratio === 1) return 0
  return ratio > 1 ? -1 : 1
}

/** The pond as it was before the deposit. */
const withoutDeposit = (target: SpringsTarget, levelBefore: number): SpringsTarget => ({
  ...target,
  openings: [0, 0],
  level: levelBefore,
  openLilies: 0,
  split: 0.5,
  ratio: 1,
})

const getPondTarget = (target: SpringsTarget, phase: TestPhase, phaseTime: number): PondTarget => {
  const { radius, test } = target
  const reaction = phase && test ? test[phase] : null
  return {
    radius,
    coinRadius: reaction && test ? test.coinRadius : 0,
    dropKey: reaction && test && phaseTime >= LEAD_SECONDS ? `${test.key} ${phase}` : null,
    reaction: reaction ?? NO_REACTION,
    restLevel: 1,
  }
}

export interface SpringsClock {
  /** Read it, do not write to it. The same object for as long as the scene lives. */
  motion: SpringsMotion
  /** Moves everything on by one frame. Returns whether anything is still moving. */
  step: (target: SpringsTarget, frameSeconds: number) => boolean
  /** The still frame of reduced motion. The test does not play there; the page has its result as text. */
  settle: (target: SpringsTarget) => void
}

export const createSpringsClock = (initial: SpringsTarget): SpringsClock => {
  const pond = createPondClock(getPondTarget(initial, null, 0))
  const motion: SpringsMotion = {
    pond: pond.motion,
    openings: [0, 0],
    level: initial.level,
    markLevel: initial.markLevel,
    mark: 0,
    openLilies: 0,
    split: initial.split,
    sun: 0,
    flow: 0,
    phase: null,
  }
  let testKey: string | null = null
  let phaseTime = 0
  let calmTime = 0

  const setPhase = (phase: TestPhase) => {
    motion.phase = phase
    phaseTime = 0
  }

  const step = (target: SpringsTarget, frameSeconds: number): boolean => {
    const delta = Math.min(frameSeconds, MAX_FRAME_SECONDS)
    const { test } = target

    if ((test?.key ?? null) !== testKey) {
      testKey = test?.key ?? null
      setPhase(test ? (test.before ? 'before' : 'after') : null)
    } else if (motion.phase) {
      phaseTime += delta
      if (phaseTime >= PHASE_SECONDS[motion.phase]) setPhase(motion.phase === 'before' ? 'after' : null)
    }

    const wanted = motion.phase === 'before' && test ? withoutDeposit(target, test.levelBefore) : target
    const before = [...motion.openings, motion.level, motion.markLevel, motion.mark, motion.openLilies]
    before.push(motion.split, motion.sun)

    motion.openings = [
      approach(motion.openings[0], wanted.openings[0], 7, delta),
      approach(motion.openings[1], wanted.openings[1], 7, delta),
    ]
    motion.level = approach(motion.level, wanted.level, 2.5, delta)
    motion.markLevel = approach(motion.markLevel, wanted.markLevel, 2.5, delta)
    motion.mark = approach(motion.mark, wanted.ratio === 1 ? 0 : 1, 6, delta)
    motion.openLilies = approach(motion.openLilies, wanted.openLilies, 3, delta)
    motion.split = approach(motion.split, wanted.split, 3, delta)
    motion.sun = approach(motion.sun, getSun(wanted.ratio), 3.5, delta)

    const after = [...motion.openings, motion.level, motion.markLevel, motion.mark, motion.openLilies]
    after.push(motion.split, motion.sun)
    const changed = after.some((value, i) => value !== before[i])

    calmTime = changed ? 0 : calmTime + delta
    const isOpen = motion.openings.some((opening) => opening > 0)
    const isFlowing = isOpen && calmTime < FLOW_SECONDS + FLOW_EASE_SECONDS
    if (isFlowing) {
      motion.flow += delta * Math.min((FLOW_SECONDS + FLOW_EASE_SECONDS - calmTime) / FLOW_EASE_SECONDS, 1)
    }

    const pondMoves = pond.step(getPondTarget(target, motion.phase, phaseTime), frameSeconds)
    return changed || isFlowing || pondMoves || motion.phase !== null
  }

  const settle = (target: SpringsTarget) => {
    pond.settle(getPondTarget(target, null, 0))
    setPhase(null)
    Object.assign(motion, {
      openings: target.openings,
      level: target.level,
      markLevel: target.markLevel,
      mark: target.ratio === 1 ? 0 : 1,
      openLilies: target.openLilies,
      split: target.split,
      sun: getSun(target.ratio),
    })
  }

  return { motion, step, settle }
}
