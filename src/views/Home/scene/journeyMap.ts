/**
 * Maps the page's scroll position to the progress of the journey, from 0 to
 * `JOURNEY_END`. Nothing here touches the DOM or three.js.
 */

/** A page section, in pixels from the top of the document. */
export interface SectionBox {
  top: number
  height: number
}

/** Where each stop ends and the next begins. Between two stops the camera travels. */
export const STOPS = {
  seedEnd: 0.3,
  farmStart: 0.4,
  farmEnd: 0.6,
  storyStart: 0.7,
  storyEnd: 1,
  fundStart: 1.1,
  fundEnd: 1.4,
  fieldStart: 1.6,
}

export const JOURNEY_END = 2

/** Progress at each scroll anchor returned by `getScrollAnchors`: the start of the page, both ends of every transition, the end. */
export const ANCHOR_PROGRESS = [
  0,
  STOPS.seedEnd,
  STOPS.farmStart,
  STOPS.farmEnd,
  STOPS.storyStart,
  STOPS.storyEnd,
  STOPS.fundStart,
  STOPS.fundEnd,
  STOPS.fieldStart,
  JOURNEY_END,
]

/** The hero, "Farm $PLANT with us", the story of a coin, the Development Fund and the field. */
export const SECTION_COUNT = ANCHOR_PROGRESS.length / 2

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
export const getScrollAnchors = (sections: SectionBox[], viewportHeight: number, maxScroll: number): number[] => {
  const middle = viewportHeight / 2
  const halfTransition = Math.min(
    viewportHeight * TRANSITION_HALF_VIEWPORT,
    Math.min(...sections.map(({ height }) => height)) / 4,
  )
  const end = sections[sections.length - 1]
  const anchors = [
    0,
    ...sections.slice(1).flatMap(({ top }) => [top - middle - halfTransition, top - middle + halfTransition]),
    end.top + end.height - viewportHeight,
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
  return JOURNEY_END
}

export const STORY_STEPS = 3

/** Where the story of a coin is: 0 to `STORY_STEPS`, one whole number per step. */
export const getStoryStep = (progress: number): number => ramp(progress, STOPS.storyStart, STOPS.storyEnd) * STORY_STEPS

/** How much of the logo has been ploughed into the field, then how much has been planted. */
export const getFieldLines = (progress: number): number => smoothRamp(progress, STOPS.fieldStart - 0.12, 1.72)
export const getFieldGrowth = (progress: number): number => ramp(progress, STOPS.fieldStart + 0.02, 1.86)
