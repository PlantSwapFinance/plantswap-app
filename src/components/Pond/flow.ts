/** Water runs for this long after something changed, then the picture rests. */
const FLOW_SECONDS = 2.5
const EASE_SECONDS = 1

export interface Flow {
  /** Seconds the water has run. */
  time: number
  /** Moves the water on by one frame. Returns whether it still runs. */
  step: (isOpen: boolean, changed: boolean, delta: number) => boolean
}

/** The clock of running water: it starts with a change, and eases to a stop. */
export const createFlow = (): Flow => {
  let calm = 0
  const flow: Flow = {
    time: 0,
    step: (isOpen, changed, delta) => {
      calm = changed ? 0 : calm + delta
      const left = FLOW_SECONDS + EASE_SECONDS - calm
      if (!isOpen || left <= 0) return false
      flow.time += delta * Math.min(left / EASE_SECONDS, 1)
      return true
    },
  }
  return flow
}
