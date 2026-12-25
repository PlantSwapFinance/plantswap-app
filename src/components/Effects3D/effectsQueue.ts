import type { Effect } from './types'

export const MAX_RUNNING = 2
/** An effect that could not start this soon after its trigger is dropped: late feedback is confusing. */
export const MAX_WAIT_MS = 4000

export interface EffectsQueue {
  /** Oldest first. */
  running: Effect[]
  waiting: Effect[]
}

export const EMPTY_QUEUE: EffectsQueue = { running: [], waiting: [] }

export const isStale = (effect: Effect, now: number): boolean => now - effect.requestedAt > MAX_WAIT_MS

/**
 * Starts the effect if there is room. If not, it takes the place of the oldest
 * running effect of its type, or waits for its turn when there is none.
 */
export const addEffect = ({ running, waiting }: EffectsQueue, effect: Effect): EffectsQueue => {
  if (running.length < MAX_RUNNING) {
    return { running: [...running, effect], waiting }
  }
  const oldest = running.find(({ type }) => type === effect.type)
  if (oldest) {
    return { running: [...running.filter((other) => other !== oldest), effect], waiting }
  }
  return { running, waiting: [...waiting, effect] }
}

/** Removes the effect and starts the next one that is still worth showing. */
export const removeEffect = (queue: EffectsQueue, id: number, now: number): EffectsQueue => {
  const isOther = (effect: Effect) => effect.id !== id
  if (queue.running.every(isOther) && queue.waiting.every(isOther)) {
    return queue
  }
  const running = queue.running.filter(isOther)
  const waiting = queue.waiting.filter((effect) => isOther(effect) && !isStale(effect, now))
  const free = MAX_RUNNING - running.length
  return { running: [...running, ...waiting.slice(0, free)], waiting: waiting.slice(free) }
}
