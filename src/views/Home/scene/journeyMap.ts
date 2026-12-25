/**
 * Maps the page's scroll position to the progress of the journey, 0 to 1.
 * Nothing here touches the DOM or three.js.
 */

/** A page section, in pixels from the top of the document. */
export interface SectionBox {
  top: number
  height: number
}

/** The hero, "Farm $PLANT with us" and the Development Fund. */
export type JourneySections = [SectionBox, SectionBox, SectionBox]

/** Where each stop ends and the next begins. Between two stops the camera travels. */
export const STOPS = {
  seedEnd: 0.3,
  farmStart: 0.4,
  farmEnd: 0.6,
  fundStart: 0.7,
}

/** Progress at each scroll anchor returned by `getScrollAnchors`. */
export const ANCHOR_PROGRESS = [0, STOPS.seedEnd, STOPS.farmStart, STOPS.farmEnd, STOPS.fundStart, 1]

/** Half the length of a transition, as a share of the viewport height. */
const TRANSITION_HALF_VIEWPORT = 0.2

/**
 * The scroll positions at which the journey reaches each value of
 * `ANCHOR_PROGRESS`. A transition is centred on the moment the boundary
 * between two sections crosses the middle of the viewport, so the stops stay
 * with their sections whatever the copy, the banner or the window size.
 *
 * The result always starts at 0, always increases, and ends within reach of
 * the scrollbar.
 */
export const getScrollAnchors = (sections: JourneySections, viewportHeight: number, maxScroll: number): number[] => {
  const [hero, farm, fund] = sections
  const middle = viewportHeight / 2
  const halfTransition = Math.min(
    viewportHeight * TRANSITION_HALF_VIEWPORT,
    Math.min(hero.height, farm.height, fund.height) / 4,
  )
  const anchors = [
    0,
    farm.top - middle - halfTransition,
    farm.top - middle + halfTransition,
    fund.top - middle - halfTransition,
    fund.top - middle + halfTransition,
    fund.top + fund.height - viewportHeight,
  ]
  // Sections much shorter than the viewport would put anchors above the top or out of order.
  for (let i = 1; i < anchors.length; i++) {
    anchors[i] = Math.max(anchors[i], anchors[i - 1] + 1)
  }
  const last = anchors[anchors.length - 1]
  const reach = Math.max(maxScroll, 1)
  return last > reach ? anchors.map((anchor) => (anchor * reach) / last) : anchors
}

export const clamp01 = (value: number): number => Math.min(Math.max(value, 0), 1)

/** 0 before `from`, 1 after `to`, linear in between. */
export const ramp = (value: number, from: number, to: number): number => clamp01((value - from) / (to - from))

/** Like `ramp`, with a soft start and end. */
export const smoothRamp = (value: number, from: number, to: number): number => {
  const x = ramp(value, from, to)
  return x * x * (3 - 2 * x)
}

export const getProgress = (scrollY: number, anchors: number[]): number => {
  if (scrollY <= anchors[0]) return 0
  for (let i = 1; i < anchors.length; i++) {
    if (scrollY <= anchors[i]) {
      const share = (scrollY - anchors[i - 1]) / (anchors[i] - anchors[i - 1])
      return ANCHOR_PROGRESS[i - 1] + share * (ANCHOR_PROGRESS[i] - ANCHOR_PROGRESS[i - 1])
    }
  }
  return 1
}
