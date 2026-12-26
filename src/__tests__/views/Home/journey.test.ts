import * as THREE from 'three'
import {
  ANCHOR_PROGRESS,
  JOURNEY_END,
  SECTION_COUNT,
  STOPS,
  STORY_STEPS,
  SectionBox,
  getFieldGrowth,
  getFieldLines,
  getProgress,
  getScrollAnchors,
  getStoryStep,
} from 'views/Home/scene/journeyMap'
import { getCameraPosition, getCameraTarget } from 'views/Home/scene/cameraPath'
import {
  COIN_COUNT,
  FLOW_SETTLED,
  LANES,
  getChestFill,
  getCoinPhase,
  getCoinTrip,
  getFlow,
  getLaneIndex,
  getTreeAge,
  getTreeCoins,
  stepDwell,
} from 'views/Home/scene/coinFlow'
import { getForestSpots } from 'views/Home/scene/forestLayout'
import { FOREST_SPOTS } from 'views/Home/scene/Forest'
import { BARN, CHEST, FARM_EDGE_X, BURN_BASIN } from 'views/Home/scene/world'

const VIEWPORT = 900
const stack = (offset: number, heights: number[]): SectionBox[] =>
  heights.map((height, i) => ({ top: offset + heights.slice(0, i).reduce((sum, other) => sum + other, 0), height }))
const MAX_SCROLL = 9000

/** Scroll position that puts the middle of a section in the middle of the viewport. */
const centre = ({ top, height }: { top: number; height: number }) => top + height / 2 - VIEWPORT / 2

describe('scroll to progress', () => {
  it.each([
    ['the usual page', stack(64, [900, 900, 2700, 900, 1900])],
    ['a banner that pushes everything down', stack(260, [900, 900, 2700, 900, 1900])],
    ['longer copy', stack(64, [1100, 1500, 3100, 1300, 2300])],
  ])('centres every section on its own stop with %s', (_, sections) => {
    const anchors = getScrollAnchors(sections, VIEWPORT, MAX_SCROLL)
    const progress = sections.map((section) => getProgress(Math.max(centre(section), 0), anchors))

    expect(progress[0]).toBeLessThanOrEqual(STOPS.seedEnd)
    expect(progress[1]).toBeGreaterThanOrEqual(STOPS.farmStart)
    expect(progress[1]).toBeLessThanOrEqual(STOPS.farmEnd)
    expect(progress[2]).toBeGreaterThanOrEqual(STOPS.storyStart)
    expect(progress[2]).toBeLessThanOrEqual(STOPS.storyEnd)
    expect(progress[3]).toBeGreaterThanOrEqual(STOPS.fundStart)
    expect(progress[3]).toBeLessThanOrEqual(STOPS.fundEnd)
    expect(progress[4]).toBeGreaterThanOrEqual(STOPS.fieldStart)
  })

  it('runs from start to end without ever going back', () => {
    const anchors = getScrollAnchors(stack(64, [900, 900, 2700, 900, 1900]), VIEWPORT, MAX_SCROLL)
    expect(getProgress(0, anchors)).toBe(0)
    expect(getProgress(MAX_SCROLL, anchors)).toBe(JOURNEY_END)
    let previous = 0
    for (let y = 0; y <= MAX_SCROLL; y += 10) {
      const progress = getProgress(y, anchors)
      expect(progress).toBeGreaterThanOrEqual(previous)
      previous = progress
    }
  })

  it('still reaches every stop when the window is taller than the sections', () => {
    const maxScroll = 700
    const anchors = getScrollAnchors(stack(64, [400, 500, 600, 400, 500]), 1600, maxScroll)
    expect(anchors).toHaveLength(ANCHOR_PROGRESS.length)
    anchors.slice(1).forEach((anchor, i) => expect(anchor).toBeGreaterThan(anchors[i]))
    expect(getProgress(maxScroll, anchors)).toBe(JOURNEY_END)
  })
})

describe('the stops of the journey', () => {
  it('has two anchors per section', () => {
    expect(getScrollAnchors(stack(64, [900, 900, 2700, 900, 1900]), VIEWPORT, MAX_SCROLL)).toHaveLength(
      SECTION_COUNT * 2,
    )
  })

  it('tells the story of the coin between its two transitions', () => {
    expect(getStoryStep(STOPS.storyStart)).toBe(0)
    expect(getStoryStep(STOPS.storyEnd)).toBe(STORY_STEPS)
  })

  it('has ploughed and planted the whole logo before the page moves on', () => {
    expect(getFieldLines(STOPS.fundEnd)).toBe(0)
    expect(getFieldGrowth(STOPS.fieldStart)).toBe(0)
    expect(getFieldLines(1.9)).toBe(1)
    expect(getFieldGrowth(1.9)).toBe(1)
  })

  it('never flies the camera close to the ground or to what it looks at', () => {
    const position = new THREE.Vector3()
    const target = new THREE.Vector3()
    for (let progress = 0; progress <= JOURNEY_END; progress += 0.01) {
      getCameraPosition(progress, position)
      getCameraTarget(progress, target)
      expect(position.y).toBeGreaterThan(0.9)
      expect(position.distanceTo(target)).toBeGreaterThan(5)
    }
  })
})

describe('the fork', () => {
  it.each(Object.entries(COIN_COUNT))('splits the %s coin count exactly 45/45/10', (_, count) => {
    const counts = LANES.map(() => 0)
    for (let i = 0; i < count; i++) counts[getLaneIndex(i)] += 1
    expect(LANES.map((lane) => lane.id)).toEqual(['trees', 'burn', 'treasury'])
    expect(counts).toEqual([count * 0.45, count * 0.45, count * 0.1])
  })

  it('lands a coin exactly when its tree starts to grow', () => {
    getTreeCoins(COIN_COUNT.full).forEach((coin) => {
      const landing = getCoinPhase(coin) + 1
      expect(getCoinTrip(coin, landing - 0.001)).toBeGreaterThan(0.99)
      expect(getTreeAge(coin, landing - 0.001)).toBeLessThan(0)
      expect(getTreeAge(coin, landing + 0.001)).toBeGreaterThan(0)
    })
  })

  it('has grown every tree and filled the chest once settled', () => {
    getTreeCoins(COIN_COUNT.full).forEach((coin) => expect(getTreeAge(coin, FLOW_SETTLED)).toBeGreaterThan(0.09))
    expect(getChestFill(FLOW_SETTLED)).toBe(1)
  })

  it('keeps everything settled, and no coin jumps, however long the visitor stays', () => {
    let dwell = 0
    let previous = getFlow(JOURNEY_END, dwell)
    for (let second = 0; second < 600; second += 0.1) {
      dwell = stepDwell(dwell, JOURNEY_END, 0.1)
      const flow = getFlow(JOURNEY_END, dwell)
      if (second > 60) expect(flow).toBeGreaterThan(FLOW_SETTLED)
      for (let coin = 0; coin < 20 && previous >= 1; coin++) {
        const moved = Math.abs(getCoinTrip(coin, flow) - getCoinTrip(coin, previous))
        expect(Math.min(moved, 1 - moved)).toBeLessThan(0.01)
      }
      previous = flow
    }
  })

  it('is fully undone by the time the camera is back at the farm', () => {
    let dwell = 0
    for (let i = 0; i < 600; i++) dwell = stepDwell(dwell, JOURNEY_END, 0.1)
    let previous = getFlow(JOURNEY_END, dwell)
    for (let progress = JOURNEY_END; progress >= 0.5; progress -= 0.01) {
      dwell = stepDwell(dwell, progress, 0)
      const flow = getFlow(progress, dwell)
      expect(flow).toBeLessThanOrEqual(previous)
      previous = flow
    }
    expect(previous).toBe(0)
  })
})

describe('getForestSpots', () => {
  const area = { minX: 0, maxX: 20, minZ: 0, maxZ: 12, isFree: (x: number) => x < 8 || x > 11 }

  it('gives the same forest every time, off the reserved ground', () => {
    const spots = getForestSpots(60, area, 1.2)
    expect(spots).toHaveLength(60)
    expect(getForestSpots(60, area, 1.2)).toEqual(spots)
    spots.forEach(({ x }) => expect(area.isFree(x)).toBe(true))
  })

  it('always places every tree, closer together when there is little room', () => {
    expect(getForestSpots(200, area, 3)).toHaveLength(200)
  })
})

describe('the planted forest', () => {
  it('has one tree per coin of the trees lane', () => {
    expect(FOREST_SPOTS).toHaveLength(COIN_COUNT.full * 0.45)
    expect(new Set(FOREST_SPOTS.map(({ x, z }) => `${x}:${z}`)).size).toBe(FOREST_SPOTS.length)
  })

  it('stays off the farm buildings, the basin and the chest', () => {
    FOREST_SPOTS.forEach(({ x, z }) => {
      expect(x < FARM_EDGE_X && z > BARN.z - 4).toBe(false)
      expect(Math.hypot(x - BURN_BASIN.x, z - BURN_BASIN.z)).toBeGreaterThan(1.4)
      expect(Math.hypot(x - CHEST.x, z - CHEST.z)).toBeGreaterThan(1.4)
    })
  })
})
